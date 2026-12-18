import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { createHmac } from 'node:crypto';
import { POST as save } from '#/app/api/projects/route';
import { GET as reopen } from '#/app/api/projects/[id]/route';
import { POST as order } from '#/app/api/orders/route';
import { POST as checkout } from '#/app/api/checkout/stripe/route';
import { POST as webhook } from '#/app/api/webhooks/stripe/route';
import { POST as supplier } from '#/app/api/orders/[id]/send-supplier/route';
import { POST as enquiry } from '#/app/api/enquiries/route';
import { sendEmail } from '#/lib/email';

const user = { accountId: 'health', email: 'buyer@example.invalid' };
const price = {
  totalCents: 132000,
  currency: 'AUD',
  breakdown: { subtotal: 1200, tax: 120, total: 1320 },
};
type Row = Record<string, unknown>;
type Mail = {
  to: string;
  subject: string;
  html: string;
  attachments?: { content: Buffer; filename: string; cid?: string }[];
};
const state = vi.hoisted(() => ({
  jobs: [] as (() => Promise<void>)[],
  files: new Map<string, File>(),
  rows: new Map<unknown, Row>(),
  mails: [] as Mail[],
  project: {} as Row,
  create: vi.fn(),
}));
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (job: () => Promise<void>) => state.jobs.push(job),
}));
vi.mock('#/lib/auth/session', () => ({ getServerSession: async () => user }));
vi.mock('#/app/admin/_components/admin-utils', () => ({
  requireAdminSession: vi.fn(),
}));
vi.mock('#/lib/creator-design-attribution', () => ({
  getCreatorDesignAttribution: async () => null,
}));
vi.mock('#/lib/server/design-pricing', () => ({
  calculateAuthoritativeQuote: async () => price,
}));
vi.mock('#/lib/projects-db', () => ({
  saveProjectRecord: async (row: Row) =>
    (state.project = { ...row, id: 'design' }),
  getProjectRecord: async (id: string, account: string) =>
    id === state.project.id && account === state.project.accountId
      ? state.project
      : null,
  updateProjectAssetPaths: async (
    _id: string,
    _account: string,
    _date: unknown,
    paths: Row,
  ) => Object.assign(state.project, paths),
}));
vi.mock('#/lib/upload/proxy', () => ({
  uploadToStorage: async (file: File) => {
    const path = 'https://storage.invalid/' + file.name;
    state.files.set(path, file);
    return path;
  },
}));
vi.mock('#/lib/email/transport', () => ({
  getTransporter: () => ({
    sendMail: async (mail: Mail) => {
      state.mails.push(mail);
      return { messageId: 'health' };
    },
  }),
}));
vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }));
vi.mock('stripe', async (original) => {
  const Stripe = (await original<typeof import('stripe')>()).default;
  return {
    default: class {
      webhooks = new Stripe('sk_test_isolated').webhooks;
      checkout = { sessions: { create: state.create } };
    },
  };
});
vi.mock('#/lib/db/index', async () => {
  const { orders } = await import('#/lib/db/schema');
  const db = {
    transaction: (fn: (tx: unknown) => Promise<unknown>) => fn(db),
    query: { orders: { findFirst: async () => state.rows.get(orders) } },
    insert: (table: unknown) => ({
      values: (row: Row) => {
        const record = { ...row, id: 'record' };
        state.rows.set(table, record);
        return { returning: () => [record] };
      },
    }),
    update: (table: unknown) => ({
      set: (row: Row) => ({
        where: () => Object.assign(state.rows.get(table)!, row),
      }),
    }),
    select: () => db,
    from: () => db,
    leftJoin: () => db,
    where: () => db,
    limit: () => [state.rows.get(orders)],
  };
  return { db };
});
import { orders, payments, orderItems } from '#/lib/db/schema';

beforeEach(() => {
  vi.stubEnv('SMTP_HOST', 'mail.invalid');
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_isolated');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_isolated');
  state.files.clear();
  state.rows.clear();
  state.jobs.length = state.mails.length = 0;
  state.project = {};
  state.create.mockReset().mockResolvedValue({ id: 'cs_test_health' });
});
afterEach(() => vi.unstubAllEnvs());
const post = (body: unknown) =>
  new NextRequest('https://health.invalid/', {
    method: 'POST',
    body: JSON.stringify(body),
  });
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const flush = async () => {
  for (const job of state.jobs.splice(0)) await job();
};
function checkPdf(mail: Mail, filename: string) {
  expect(mail.to).toBe(user.email);
  expect(mail.html).toContain('Health design');
  const pdf = mail.attachments
    ?.find((a) => a.filename === filename)
    ?.content.toString('latin1');
  expect(pdf).toMatch(/^%PDF-/);
  expect(pdf).toContain('Health design');
  expect(pdf).toMatch(/1,?320\.00/);
  expect(pdf).toContain('%%EOF');
  return pdf;
}

it('saves and reopens the design, generates a thumbnail and emails the quote with an inline preview', async () => {
  const jpeg = await sharp('public/visuals/home-styles/5.webp')
    .resize(640)
    .jpeg()
    .toBuffer();
  const screenshot = 'data:image/jpeg;base64,' + jpeg.toString('base64');
  const designState = {
    productId: '5',
    metadata: { screenshot },
    inscriptions: [{ text: 'Health test' }],
  };
  const response = await save(
    post({
      title: 'Health design',
      designState,
      totalPriceCents: price.totalCents,
      currency: price.currency,
    }),
  );
  expect(response.status).toBe(200);
  expect(state.project.screenshotPath).toBe(screenshot);
  await flush();
  const { project } = await (
    await reopen(new NextRequest('https://health.invalid/'), params('design'))
  ).json();
  expect(project.designState.inscriptions).toEqual(designState.inscriptions);
  expect(project.designState.metadata.screenshot).toBeUndefined();
  expect(project.totalPriceCents).toBe(price.totalCents);
  expect(project.screenshotPath).not.toBe(project.thumbnailPath);
  for (const path of [project.screenshotPath, project.thumbnailPath]) {
    const image = await state.files.get(path)!.arrayBuffer();
    expect(
      (await sharp(Buffer.from(image)).stats()).channels[0].stdev,
    ).toBeGreaterThan(5);
  }
  expect(checkPdf(state.mails[0], 'saved-design-design.pdf')).toContain(
    '/Subtype /Image',
  );
  expect(state.mails[0].html).toContain('cid:design-screenshot');
  expect(
    state.mails[0].attachments?.find((a) => a.cid)?.content.equals(jpeg),
  ).toBe(true);
});

async function createOrder(paymentMethod: string) {
  state.project = {
    id: 'design',
    accountId: user.accountId,
    title: 'Health design',
    designState: { productId: '5' },
  };
  const shippingDetails = {
    fullName: 'Health Test',
    email: user.email,
    address: 'Test',
    city: 'Perth',
    country: 'Australia',
    postcode: '6000',
  };
  const response = await order(
    post({
      projectId: 'design',
      shippingDetails,
      paymentMethod,
      totalCents: 1,
    }),
  );
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result).toMatchObject({
    totalCents: price.totalCents,
    currency: price.currency,
  });
  expect(state.rows.get(orderItems)?.unitPriceCents).toBe(price.totalCents);
  expect(state.rows.get(payments)?.amountCents).toBe(price.totalCents);
  return result;
}

it('creates an invoice and addresses manufacturing instructions to the selected supplier', async () => {
  const result = await createOrder('other');
  await flush();
  checkPdf(state.mails[0], 'invoice-' + result.invoiceNumber + '.pdf');
  const supplierEmail = 'supplier@example.invalid';
  const res = await supplier(
    post({
      supplierEmail,
      supplierName: 'Test',
      elements: [{ kind: 'shape', label: 'Plaque', detail: '400 x 300 mm' }],
    }),
    params(result.orderId),
  );
  expect(res.status).toBe(200);
  expect(state.mails[1].to).toBe(supplierEmail);
  expect(state.mails[1].subject).toContain(result.invoiceNumber);
  expect(state.mails[1].html).toContain('400 x 300 mm');
});

it('passes server totals to checkout and reconciles a signed Stripe event', async () => {
  const { orderId } = await createOrder('stripe');
  const res = await checkout(
    post({ orderId, projectId: 'design', customerEmail: user.email }),
  );
  expect(await res.json()).toEqual({ sessionId: 'cs_test_health' });
  const args = state.create.mock.calls[0][0];
  expect(args.line_items[0].price_data).toMatchObject({
    currency: 'aud',
    unit_amount: price.totalCents,
  });
  expect(args.metadata).toEqual({
    accountId: user.accountId,
    orderId,
    projectId: 'design',
  });
  async function notify(amount: number) {
    const body = JSON.stringify({
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_health',
          metadata: args.metadata,
          payment_status: 'paid',
          amount_total: amount,
          currency: 'aud',
        },
      },
    });
    const t = Math.floor(Date.now() / 1000);
    const sig = createHmac('sha256', 'whsec_isolated')
      .update(t + '.' + body)
      .digest('hex');
    const result = await webhook(
      new Request('https://health.invalid/', {
        method: 'POST',
        body,
        headers: { 'stripe-signature': 't=' + t + ',v1=' + sig },
      }),
    );
    expect(result.status).toBe(200);
  }
  await notify(1);
  expect(state.rows.get(orders)?.status).toBe('pending');
  await notify(price.totalCents);
  expect(state.rows.get(orders)?.status).toBe('paid');
  expect(state.rows.get(payments)).toMatchObject({
    status: 'completed',
    providerRef: 'cs_test_health',
  });
});

it('delivers an enquiry attachment to the isolated transport', async () => {
  const body = new FormData();
  body.set('email', user.email);
  body.set('message', 'Quote request');
  body.set(
    'attachment',
    new File(['%PDF-1.6'], 'document.pdf', { type: 'application/pdf' }),
  );
  const result = await enquiry(
    new NextRequest('https://health.invalid/', { method: 'POST', body }),
  );
  expect(result.status).toBe(201);
  expect(state.mails[0].html).toContain('Quote request');
  expect(state.mails[0].attachments?.[0].content.toString()).toBe('%PDF-1.6');
});

it('renders registration and password reset messages', async () => {
  const base = { countryCode: 'au', recipientEmail: user.email };
  const resetUrl = 'https://health.invalid/reset/test';
  await sendEmail({ ...base, type: 'registration' });
  await sendEmail({ ...base, type: 'password-reset', resetUrl });
  expect(state.mails.map((m) => m.to)).toEqual([user.email, user.email]);
  expect(state.mails[1].html).toContain(resetUrl);
  expect(state.mails[0].subject).not.toBe(state.mails[1].subject);
});

it('includes the review link and access code in shared design mail', async () => {
  const reviewUrl = 'https://health.invalid/shared/family';
  const result = await sendEmail({
    type: 'saved-design',
    countryCode: 'au',
    recipientEmail: user.email,
    designId: 'family',
    designName: 'Health design',
    accessCode: '395721',
    reviewUrl,
    quoteItems: [],
    totalCents: price.totalCents,
    currency: price.currency,
  });
  expect(result.success).toBe(true);
  expect(state.mails[0].html).toContain(reviewUrl);
  expect(state.mails[0].html).toContain('395721');
});

it('rejects a mislabeled attachment before persisting or sending', async () => {
  const form = new FormData();
  form.set(
    'attachment',
    new File(['not a PDF'], 'sample.pdf', { type: 'application/pdf' }),
  );
  form.set('email', user.email);
  form.set('message', 'Quote request');
  const response = await enquiry(
    new NextRequest('https://health.invalid/', { method: 'POST', body: form }),
  );
  expect(response.status).toBe(400);
  expect(state.rows.size).toBe(0);
  expect(state.mails).toHaveLength(0);
});
