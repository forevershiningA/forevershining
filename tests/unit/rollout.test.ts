import { afterEach, expect, it, vi } from 'vitest';
import { resolveSiteUrl, getAppOrigin } from '#/lib/site-url';
import { emailMarket } from '#/lib/email/market';
import type { EmailData } from '#/lib/email/types';
import { sendEmail } from '#/lib/email';

const smtp = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ messageId: 'capture' }),
);
vi.mock('#/lib/email/transport', () => ({
  getTransporter: () => ({ sendMail: smtp }),
}));
afterEach(() => {
  vi.unstubAllEnvs();
  smtp.mockClear();
});
it('normalizes public origins and rejects unsafe configuration', () => {
  expect(resolveSiteUrl()).toBe('https://forevershining.org');
  expect(resolveSiteUrl('https://forevershining.com/')).toBe(
    'https://forevershining.com',
  );
  for (const url of [
    'http://example.org',
    'https://user@example.org',
    'https://example.org/path',
    'https://example.org?q=x',
  ])
    expect(() => resolveSiteUrl(url)).toThrow();
});
it('pins the configured market across order destinations', () => {
  vi.stubEnv('STOREFRONT_EMAIL_MARKET', 'US');
  expect(emailMarket('au')).toBe('us');
});
const base = { recipientEmail: 'test@example.invalid', countryCode: 'us' };
const quote = {
  designName: 'Sample',
  totalCents: 10000,
  currency: 'USD',
  quoteItems: [
    {
      description: 'Plaque',
      quantity: 1,
      unitPriceCents: 10000,
      totalCents: 10000,
    },
  ],
};
const cases: EmailData[] = [
  { ...base, type: 'registration' },
  {
    ...base,
    type: 'password-reset',
    resetUrl: getAppOrigin() + '/reset-password/example',
  },
  {
    ...base,
    type: 'saved-design',
    ...quote,
    designId: 'sample',
    reviewUrl: getAppOrigin() + '/shared/sample',
    accessCode: '123456',
  },
  {
    ...base,
    type: 'order',
    ...quote,
    orderId: '1',
    invoiceNumber: '123',
    taxCents: 0,
    subtotalCents: 10000,
  },
  {
    ...base,
    type: 'enquiry',
    designName: 'Sample',
    message: 'Please check dimensions',
  },
  {
    ...base,
    type: 'creator-report',
    periodLabel: 'December',
    views: 1,
    uses: 0,
    paidOrders: 0,
    topDesigns: [],
    profileUrl: getAppOrigin(),
    settingsUrl: getAppOrigin(),
  },
];
it.each(cases)('renders $type without missing fields', async (data) => {
  vi.stubEnv('SMTP_HOST', 'capture.invalid');
  expect((await sendEmail(data)).success).toBe(true);
  const [message] = smtp.mock.calls[0];
  expect(message.to).toBe(base.recipientEmail);
  expect([message.subject, message.text, message.html].join(' ')).not.toMatch(
    /\bundefined\b|\bNaN\b|if_you_have_any_questions|ABN 12|10-year|30-year/i,
  );
  expect(message.html).toContain(getAppOrigin());
  if (data.type !== 'order' && data.type !== 'enquiry')
    expect(message.bcc).toBeUndefined();
  if (data.type === 'saved-design' && data.reviewUrl) {
    expect(message.subject).toContain('shared');
    expect(message.html).not.toContain('/my-account');
  }
  if (data.type === 'registration')
    expect(message.html).toContain(getAppOrigin() + '/login');
  if (data.type === 'password-reset')
    expect(message.html).toContain(data.resetUrl);
  if (data.type === 'order' || data.type === 'saved-design')
    expect(message.text).toContain('USD');
});
