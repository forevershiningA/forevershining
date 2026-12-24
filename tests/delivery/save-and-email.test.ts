import { expect, it, vi } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'dotenv';
import postgres from 'postgres';
import sharp from 'sharp';
import { NextRequest } from 'next/server';
import { openInbox } from './inbox';

const state = vi.hoisted(() => ({
  session: '',
  jobs: [] as (() => Promise<void>)[],
  files: new Map<string, File>(),
}));
// Supply Next's request context and background task queue, keeping JWT verification.
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) =>
      key === 'session' ? { value: state.session } : undefined,
  }),
}));
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (job: () => Promise<void>) => state.jobs.push(job),
}));
vi.mock('#/lib/upload/proxy', () => ({
  uploadToStorage: async (file: File) => {
    const path = '/fixture/' + file.name;
    state.files.set(path, file);
    return path;
  },
}));

function localDatabase() {
  const url = new URL(
    process.env.HEALTH_DATABASE_URL ||
      parse(readFileSync('.env.local')).DATABASE_URL,
  );
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1'].includes(url.hostname)
  )
    throw Error('Delivery checks require a loopback PostgreSQL instance.');
  // Never fall back to permanent tables, even if a connection is replaced.
  return postgres({
    host: '127.0.0.1',
    port: Number(url.port || 5432),
    database: decodeURIComponent(url.pathname.slice(1)),
    username: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    max: 1,
    prepare: false,
    connect_timeout: 5,
    connection: { search_path: 'pg_temp' },
  });
}

it('registers a temporary customer, logs in, saves and reopens a design, and receives the welcome and quote emails over SMTP', async () => {
  const sql = localDatabase();
  const inbox = await openInbox();
  const email = 'health-' + randomUUID() + '@example.invalid';
  const password = randomBytes(24).toString('hex');
  try {
    for (const prefix of ['SMTP', 'SMTP_AU']) {
      vi.stubEnv(prefix + '_HOST', '127.0.0.1');
      vi.stubEnv(prefix + '_PORT', String(inbox.port));
      vi.stubEnv(prefix + '_USER', '');
      vi.stubEnv(prefix + '_PASS', '');
      vi.stubEnv(prefix + '_FROM', 'sender@example.invalid');
    }
    vi.stubEnv('STOREFRONT_EMAIL_MARKET', 'au');
    vi.stubEnv('SESSION_SECRET', randomBytes(32).toString('hex'));
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://health.invalid');
    vi.stubEnv('DATABASE_URL', 'postgres://127.0.0.1/health');
    vi.stubGlobal('__postgresClient', sql);
    await sql`CREATE TEMP TABLE accounts (LIKE public.accounts INCLUDING ALL)`;
    await sql`CREATE TEMP TABLE profiles (LIKE public.profiles INCLUDING ALL)`;
    await sql`CREATE TEMP TABLE projects (LIKE public.projects INCLUDING ALL)`;
    await sql`CREATE TEMP TABLE password_resets (LIKE public.password_resets INCLUDING ALL)`;
    await sql`CREATE TEMP TABLE enquiries (LIKE public.enquiries INCLUDING ALL)`;
    const { db } = await import('#/lib/db/index');
    expect(db.$client === sql).toBe(true);
    const { POST: register } = await import('#/app/api/auth/register/route');
    const { POST: login } = await import('#/app/api/auth/login/route');
    const { GET: session } = await import('#/app/api/auth/session/route');
    const outbound = vi.spyOn(await import('#/lib/email'), 'sendEmail');
    const { POST: save } = await import('#/app/api/projects/route');
    const { GET: open } = await import('#/app/api/projects/[id]/route');
    const post = (body: unknown) =>
      new NextRequest('http://127.0.0.1/', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    const registered = await register(post({ email, password }));
    expect(registered.ok).toBe(true);
    await expect.poll(() => inbox.messages.length, { timeout: 5000 }).toBe(1);
    const loggedIn = await login(post({ email, password }));
    expect(loggedIn.ok).toBe(true);
    state.session = loggedIn.cookies.get('session')?.value || '';
    const auth = await (await session()).json();
    expect(auth.session).toMatchObject({ email, role: 'client' });
    const marker = process.env.HEALTH_DESIGNER_ID;
    if (marker && !/^FS-3D-[a-f0-9]{12}$/.test(marker))
      throw Error('Invalid capture id');
    const folder = 'test-results/' + marker;
    const payload = marker
      ? JSON.parse(readFileSync(folder + '/payload.json', 'utf8'))
      : null;
    const jpeg = marker
      ? readFileSync(folder + '/preview.jpg')
      : await sharp('public/visuals/home-styles/5.webp')
          .resize(640)
          .jpeg()
          .toBuffer();
    const screenshot = 'data:image/jpeg;base64,' + jpeg.toString('base64');
    const title = marker || 'Delivery test';
    const amount = payload?.totalPriceCents ?? 132000;
    const response = await save(
      post(
        payload ?? {
          title,
          totalPriceCents: 132000,
          currency: 'AUD',
          designState: {
            productId: '5',
            metadata: { screenshot },
            inscriptions: [{ text: 'Forever remembered' }],
          },
        },
      ),
    );
    expect(response.status).toBe(200);
    const {
      project: { id, updatedAt },
    } = await response.json();
    const read = () =>
      open(new NextRequest('http://127.0.0.1/'), {
        params: Promise.resolve({ id }),
      });
    expect(
      (await (await read()).json()).project.screenshotPath === screenshot,
    ).toBe(true);
    for (const job of state.jobs) await job();
    const { project } = await (await read()).json();
    expect(project.title).toBe(title);
    expect(project.designState.inscriptions[0].text).toBe(
      marker ? 'ALEX MORGAN' : 'Forever remembered',
    );
    expect(project.totalPriceCents).toBe(amount);
    expect(state.files.has(project.screenshotPath)).toBe(true);
    const thumb = state.files.get(project.thumbnailPath)!;
    expect(
      await sharp(Buffer.from(await thumb.arrayBuffer())).metadata(),
    ).toMatchObject({ width: 300, height: 200 });
    expect(inbox.messages).toHaveLength(2);
    expect(inbox.messages[0].recipients).toEqual([email]);
    for (const mail of inbox.messages) {
      expect(mail.recipients).toContain(email);
      expect(mail.source).toMatch(/^Subject: .+/m);
      expect(mail.source).toContain('text/html');
      expect(mail.source).not.toMatch(/^Bcc:/im);
    }
    const quote = inbox.messages[1].source;
    expect(quote).toContain('saved-design-' + id + '.pdf');
    expect(quote).toContain('Content-ID: <design-screenshot>');
    const parts = quote.split(/\r\n--[^\r\n]+\r\n/);
    const decode = (type: string) => {
      const part = parts.find((p) => p.includes('Content-Type: ' + type));
      if (!part) throw Error('Missing ' + type);
      return Buffer.from(part.split('\r\n\r\n')[1], 'base64');
    };
    expect(decode('image/jpeg').equals(jpeg)).toBe(true);
    const pdf = decode('application/pdf').toString('latin1');
    expect(pdf).toMatch(/^%PDF-/);
    expect(pdf).toContain(title);
    expect(pdf).toContain((amount / 100).toFixed(2));
    expect(pdf).toContain('%%EOF');
    const { POST: enquire } = await import('#/app/api/enquiries/route');
    const form = new FormData();
    form.set('email', email);
    form.set('message', 'Can you check this design?');
    form.set('projectId', id);
    form.set(
      'attachment',
      new File([new Uint8Array(jpeg)], 'design.jpg', { type: 'image/jpeg' }),
    );
    const contact = await enquire(
      new NextRequest('http://127.0.0.1/', { method: 'POST', body: form }),
    );
    expect(contact.status).toBe(201);
    expect((await contact.json()).attachmentFailed).toBe(false);
    const enquiries = await sql`SELECT account_id, project_id FROM enquiries`;
    expect(enquiries[0]).toMatchObject({
      account_id: auth.session.accountId,
      project_id: id,
    });
    expect(inbox.messages[2].source).toContain('enquiry.jpg');
    expect(
      inbox.messages[2].source
        .replace(/\r\n/g, '')
        .includes(jpeg.toString('base64')),
    ).toBe(true);
    const { updateProjectAssetPaths } = await import('#/lib/projects-db');
    expect(
      await updateProjectAssetPaths(id, auth.session.accountId, updatedAt, {
        thumbnailPath: '/obsolete.jpg',
      }),
    ).toBeNull();
    expect((await (await read()).json()).project.thumbnailPath).toBe(
      project.thumbnailPath,
    );
    state.session = '';
    expect((await read()).status).toBe(401);
    const { POST: forgot } = await import(
      '#/app/api/auth/forgot-password/route'
    );
    const { POST: reset } = await import('#/app/api/auth/reset-password/route');
    expect((await forgot(post({ email }))).ok).toBe(true);
    await expect.poll(() => inbox.messages.length, { timeout: 5000 }).toBe(4);
    const mail = inbox.messages[3];
    expect(mail.recipients).toEqual([email]);
    const token = mail.source
      .replace(/=\r\n/g, '')
      .match(/https:\/\/health\.invalid\/reset-password\/([a-f0-9]{64})/)?.[1];
    expect(Boolean(token)).toBe(true);
    const nextPassword = randomBytes(24).toString('hex');
    const change = () => reset(post({ token, password: nextPassword }));
    const attempts = await Promise.all([change(), change()]);
    expect(attempts.map((response) => response.status).sort()).toEqual([
      200, 400,
    ]);
    expect((await change()).status).toBe(400);
    expect((await login(post({ email, password: nextPassword }))).ok).toBe(
      true,
    );
    expect(inbox.messages).toHaveLength(4);
    if (marker) {
      const quoteData = outbound.mock.calls
        .map(([data]) => data)
        .find((data) => data.type === 'saved-design');
      if (!quoteData || quoteData.type !== 'saved-design')
        throw Error('Missing saved quote');
      const {
        designName,
        screenshotUrl,
        quoteItems,
        subtotalCents,
        taxCents,
        totalCents,
        currency,
      } = quoteData;
      expect(designName).toBe(marker);
      expect(totalCents).toBe(amount);
      expect(currency).toBe('AUD');
      expect(subtotalCents! + taxCents!).toBe(totalCents);
      expect(quoteItems.reduce((sum, item) => sum + item.totalCents, 0)).toBe(
        subtotalCents,
      );
      expect(pdf).toContain('Tax:');
      expect(pdf).toContain((taxCents! / 100).toFixed(2));
      expect(pdf).toContain('ALEX MORGAN');
      expect(quoteItems.length).toBeGreaterThan(0);
      writeFileSync(folder + '/local-quote.pdf', Buffer.from(pdf, 'latin1'));
      writeFileSync(
        folder + '/verified.json',
        JSON.stringify({
          designName,
          screenshotUrl,
          quoteItems,
          subtotalCents,
          taxCents,
          totalCents,
          currency,
        }),
      );
    }
  } finally {
    await Promise.all([sql.end({ timeout: 2 }), inbox.close()]);
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
