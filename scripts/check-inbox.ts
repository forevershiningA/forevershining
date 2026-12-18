import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import sharp from 'sharp';
import { openInbox } from '../tests/delivery/inbox';

async function main() {
  const captureId = process.argv[3];
  if (captureId !== undefined && !/^FS-3D-[a-f0-9]{12}$/.test(captureId))
    throw Error('Invalid capture id.');
  const design = captureId
    ? JSON.parse(
        readFileSync('test-results/' + captureId + '/verified.json', 'utf8'),
      )
    : null;
  if (
    captureId &&
    (design?.designName !== captureId ||
      design.currency !== 'AUD' ||
      !Number.isSafeInteger(design.totalCents) ||
      design.totalCents <= 0 ||
      !design.quoteItems?.length ||
      !design.screenshotUrl?.startsWith('data:image/jpeg;base64,'))
  )
    throw Error('Invalid saved design.');
  const amount = design?.totalCents ?? 132000;
  const mode = process.argv[2];
  if (
    process.argv.length !== (captureId ? 4 : 3) ||
    !['--send', '--smtp-only', '--dry-run'].includes(mode)
  )
    throw Error('Use --dry-run, --smtp-only or --send.');
  const send = mode !== '--dry-run';
  const config: Record<string, string> = {};
  if (send) {
    for (const file of ['.env.local', '.env.test.local']) {
      if (existsSync(file)) Object.assign(config, parse(readFileSync(file)));
    }
    const keys = [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_FROM',
      'SMTP_USER',
      'SMTP_PASS',
      'HEALTH_IMAP_USER',
      ...(mode === '--send' ? ['HEALTH_IMAP_HOST', 'HEALTH_IMAP_PASS'] : []),
    ];
    for (const key of keys) config[key] = process.env[key] || config[key] || '';
    const missing = keys.filter((key) => !config[key]);
    if (missing.length)
      throw Error('Missing configuration: ' + missing.join(', '));
  }
  const marker = captureId ?? 'FS-TEST-' + randomBytes(10).toString('hex');
  const recipient = send ? config.HEALTH_IMAP_USER : 'test@example.invalid';
  const sender = send ? config.SMTP_FROM : 'sender@example.invalid';
  for (const address of [recipient, sender]) {
    if (!/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address))
      throw Error('Expected a single mailbox address.');
  }
  // Always generate the real template through a private local transport, BCC included.
  // Only the verified MIME message can leave this process, with a new one-address envelope.
  const sink = await openInbox();
  let source: string;
  try {
    for (const prefix of ['SMTP', 'SMTP_AU']) {
      process.env[prefix + '_HOST'] = '127.0.0.1';
      process.env[prefix + '_PORT'] = String(sink.port);
      process.env[prefix + '_USER'] = '';
      process.env[prefix + '_PASS'] = '';
      process.env[prefix + '_FROM'] = sender;
    }
    const { sendEmail } = await import('../lib/email');
    const jpeg = design
      ? Buffer.from(design.screenshotUrl.split(',')[1], 'base64')
      : await sharp('public/visuals/home-styles/5.webp')
          .resize(640)
          .jpeg()
          .toBuffer();
    const result = await sendEmail({
      type: 'saved-design',
      countryCode: 'au',
      recipientEmail: recipient,
      recipientName: 'Test',
      designId: marker,
      designName: marker,
      reviewUrl: 'https://forevershining.org/select-product',
      screenshotUrl: 'data:image/jpeg;base64,' + jpeg.toString('base64'),
      quoteItems: design?.quoteItems ?? [
        {
          description: 'Test plaque',
          unitPriceCents: 132000,
          totalCents: 132000,
          quantity: 1,
        },
      ],
      subtotalCents: design?.subtotalCents,
      taxCents: design?.taxCents,
      totalCents: amount,
      currency: 'AUD',
    });
    if (!result.success || sink.messages.length !== 1)
      throw Error('Could not render test message.');
    source = sink.messages[0].source;
  } finally {
    await sink.close();
  }
  // Keep credentials away from command arguments, disk, logs and process listings.
  const child = spawnSync(
    process.platform === 'win32' ? 'python' : 'python3',
    ['-I', '-B', 'scripts/verify-inbox.py', mode],
    {
      input: JSON.stringify({
        marker,
        totalCents: amount,
        source,
        recipient,
        sender,
        config: send
          ? {
              host: config.SMTP_HOST,
              port: config.SMTP_PORT,
              user: config.SMTP_USER,
              password: config.SMTP_PASS,
              inbox: mode === '--send' ? config.HEALTH_IMAP_HOST : undefined,
              inboxPassword:
                mode === '--send' ? config.HEALTH_IMAP_PASS : undefined,
            }
          : null,
      }),
      stdio: ['pipe', 'inherit', 'inherit'],
      timeout: 120000,
    },
  );
  if (child.error) throw Error('Python 3 failed to start or timed out.');
  process.exitCode = child.status ?? 1;
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
