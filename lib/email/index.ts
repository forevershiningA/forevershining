/**
 * Main email sending function.
 *
 * Renders React Email templates to HTML, generates PDF attachments when needed,
 * and sends via Nodemailer with country-specific SMTP configuration.
 */

import { render } from '@react-email/components';
import { createElement } from 'react';
import { getCountryConfig } from './config/countries';
import { getTranslationMap } from './config/translations';
import { appendDesignName } from './helpers';
import { generateEmailPDF } from './pdf-email';
import { getTransporter } from './transport';
import type {
  EmailData,
  CountryEmailConfig,
  SendEmailResult,
  SavedDesignEmailData,
  OrderEmailData,
  EnquiryEmailData,
  RegistrationEmailData,
  PasswordResetEmailData,
} from './types';

// ---------------------------------------------------------------------------
// Inline image (CID) handling
// ---------------------------------------------------------------------------
//
// Gmail clips messages >102 KB and strips `data:` URIs from <img src> in many
// cases. Embedding a 100–300 KB base64 screenshot directly in the HTML body
// breaks delivery (recipient sees the raw `<img src="data:…">` as text).
//
// The standard fix is a CID inline attachment:
//   html: `<img src="cid:design-screenshot">`
//   attachments: [{ filename, content: Buffer, cid: 'design-screenshot', ... }]
// Gmail, Outlook, Apple Mail, Thunderbird, and all major clients render this.

const SCREENSHOT_CID = 'design-screenshot';

interface InlineImage {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
}

function dataUriToInlineImage(dataUri: string | undefined): InlineImage | null {
  if (!dataUri) return null;
  const match = dataUri.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/,
  );
  if (!match) return null;
  const contentType = match[1];
  const b64 = match[2];
  const ext = contentType.includes('png')
    ? 'png'
    : contentType.includes('webp')
      ? 'webp'
      : 'jpg';
  return {
    filename: `design-screenshot.${ext}`,
    content: Buffer.from(b64, 'base64'),
    contentType,
    cid: SCREENSHOT_CID,
  };
}
import { SavedDesignEmail } from './templates/SavedDesignEmail';
import { OrderInvoiceEmail } from './templates/OrderInvoiceEmail';
import { EnquiryEmail } from './templates/EnquiryEmail';
import { RegistrationEmail } from './templates/RegistrationEmail';
import { PasswordResetEmail } from './templates/PasswordResetEmail';
import { CreatorReportEmail } from './templates/CreatorReportEmail';

// ---------------------------------------------------------------------------
// Template rendering
// ---------------------------------------------------------------------------

async function renderTemplate(
  data: EmailData,
  config: CountryEmailConfig,
  translations: Record<string, string>,
): Promise<{ html: string; text: string }> {
  let element: React.ReactElement;

  switch (data.type) {
    case 'creator-report':
      element = createElement(CreatorReportEmail, { data, config });
      break;
    case 'saved-design':
      element = createElement(SavedDesignEmail, { data, config, translations });
      break;
    case 'order':
      element = createElement(OrderInvoiceEmail, {
        data,
        config,
        translations,
      });
      break;
    case 'enquiry':
      element = createElement(EnquiryEmail, { data, config, translations });
      break;
    case 'registration':
      element = createElement(RegistrationEmail, {
        data,
        config,
        translations,
      });
      break;
    case 'password-reset':
      element = createElement(PasswordResetEmail, {
        data,
        config,
        translations,
      });
      break;
  }

  const html = await render(element);
  const text = await render(element, { plainText: true });
  return { html, text };
}

// ---------------------------------------------------------------------------
// Subject generation
// ---------------------------------------------------------------------------

function getSubject(
  data: EmailData,
  translations: Record<string, string>,
): string {
  const t = (key: string) => translations[key] ?? key;

  switch (data.type) {
    case 'creator-report':
      return 'Your design activity report';
    case 'saved-design':
      if (data.reviewUrl) return 'A memorial design has been shared with you';
      return `${appendDesignName(t('your_design_have_been_saved'), data.designName)} - ${data.recipientEmail}`;
    case 'order':
      return `${t('invoice')} - ${data.invoiceNumber} - ${data.recipientEmail}`;
    case 'enquiry':
      return `${t('enquiry')} - ${data.designName} - ${data.customerEmail ?? data.recipientEmail}`;
    case 'registration':
      return t('customer_registration');
    case 'password-reset':
      return t('reset_password') || 'Reset Your Password';
  }
}

// ---------------------------------------------------------------------------
// BCC resolution
// ---------------------------------------------------------------------------

function getBcc(data: EmailData, config: CountryEmailConfig): string[] {
  if (
    data.type === 'creator-report' ||
    (data.type === 'saved-design' && (data.accessCode || data.reviewUrl))
  )
    return [];
  const bcc: string[] = [];

  switch (data.type) {
    case 'saved-design':
      bcc.push(config.bcc.savedDesigns);
      break;
    case 'order':
      bcc.push(config.bcc.orders);
      break;
    case 'enquiry':
      bcc.push(config.bcc.admin);
      break;
    // registration & password-reset: no extra BCC
  }

  return bcc.filter(
    (address) =>
      address && address.toLowerCase() !== data.recipientEmail.toLowerCase(),
  );
}

// ---------------------------------------------------------------------------
// PDF attachment
// ---------------------------------------------------------------------------

function generateAttachment(
  data: EmailData,
  config: CountryEmailConfig,
): { filename: string; content: Buffer } | null {
  if (data.type === 'saved-design') {
    const sd = data as SavedDesignEmailData;
    const pdfBuffer = generateEmailPDF(
      {
        title: 'Design Quote',
        designName: sd.designName,
        screenshotDataUri: sd.screenshotUrl,
        quoteItems: sd.quoteItems,
        subtotalCents: sd.subtotalCents,
        taxCents: sd.taxCents,
        totalCents: sd.totalCents,
        currency: sd.currency,
        customerEmail: sd.recipientEmail,
        customerName: sd.recipientName,
      },
      config,
    );
    return { filename: `saved-design-${sd.designId}.pdf`, content: pdfBuffer };
  }

  if (data.type === 'order') {
    const od = data as OrderEmailData;
    const pdfBuffer = generateEmailPDF(
      {
        title: `Invoice - ${od.invoiceNumber}`,
        designName: od.designName,
        screenshotDataUri: od.screenshotUrl,
        quoteItems: od.quoteItems,
        totalCents: od.totalCents,
        currency: od.currency,
        subtotalCents: od.subtotalCents,
        taxCents: od.taxCents,
        invoiceNumber: od.invoiceNumber,
        customerEmail: od.recipientEmail,
        customerName: od.recipientName,
        customerAddress: od.customerAddress,
      },
      config,
    );
    return { filename: `invoice-${od.invoiceNumber}.pdf`, content: pdfBuffer };
  }

  return null;
}

// ---------------------------------------------------------------------------
// Main send function
// ---------------------------------------------------------------------------

/**
 * Send an email using the appropriate template, SMTP config, and PDF attachment.
 *
 * @param data - Type-discriminated email payload
 * @returns Result with success status and optional messageId
 */
export async function sendEmail(data: EmailData): Promise<SendEmailResult> {
  try {
    // Early guard: if SMTP host is not configured, skip gracefully.
    // This is common on localhost or when env vars haven't been set yet.
    const countryPrefix = `SMTP_${data.countryCode.toUpperCase()}_HOST`;
    const hasHost =
      Boolean(process.env[countryPrefix]) || Boolean(process.env.SMTP_HOST);
    if (!hasHost) {
      console.warn(
        `[Email] Skipping send (type=${data.type}): ` +
          `no SMTP host configured. Set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS ` +
          `(or ${countryPrefix} etc.) in environment variables.`,
      );
      return { success: false, error: 'SMTP not configured' };
    }

    const market = getCountryConfig(data.countryCode);
    const config =
      data.type === 'saved-design' || data.type === 'order'
        ? {
            ...market,
            currencySymbol: data.currency.toUpperCase() + ' ',
            currencySide: 0,
          }
        : market;
    const locale = data.locale ?? config.language;
    const translations = await getTranslationMap(locale);

    // If the payload carries a base64 data-URI screenshot, convert it to a
    // CID inline attachment and rewrite the template's screenshotUrl to
    // `cid:design-screenshot`. Large data URIs inside <img src> break Gmail
    // (clip threshold, data: URI stripping).
    let renderData: EmailData = data;
    let inlineScreenshot: InlineImage | null = null;
    if (
      (data.type === 'saved-design' ||
        data.type === 'order' ||
        data.type === 'enquiry') &&
      data.screenshotUrl?.startsWith('data:image/')
    ) {
      inlineScreenshot = dataUriToInlineImage(data.screenshotUrl);
      if (inlineScreenshot) {
        renderData = {
          ...data,
          screenshotUrl: `cid:${SCREENSHOT_CID}`,
        } as EmailData;
      }
    }

    // Render template
    const { html, text } = await renderTemplate(
      renderData,
      config,
      translations,
    );
    const subject = getSubject(renderData, translations);

    // Build mail options.
    //
    // The envelope MAIL FROM must match the authenticated SMTP account
    // (many providers, e.g. home.pl, reject cross-domain From headers with
    // "553 5.7.1 Sender address rejected: not owned by user"). We therefore
    // use the authenticated mailbox as the From address and put the
    // country-specific admin email in Reply-To so replies still reach the
    // right inbox.
    const countryPrefixUpper = `SMTP_${data.countryCode.toUpperCase()}`;
    const senderAddress =
      process.env[`${countryPrefixUpper}_FROM`] ??
      process.env.SMTP_FROM ??
      process.env[`${countryPrefixUpper}_USER`] ??
      process.env.SMTP_USER ??
      config.email;
    const from = `${config.company} <${senderAddress}>`;
    const bcc = getBcc(data, config);
    const attachment = generateAttachment(data, config);

    const mailOptions: Record<string, unknown> = {
      from,
      to: data.recipientEmail,
      replyTo: config.email,
      subject,
      html,
      text,
      ...(bcc.length ? { bcc } : {}),
    };

    if (attachment) {
      mailOptions.attachments = [
        {
          filename: attachment.filename,
          content: attachment.content,
          contentType: 'application/pdf',
        },
      ];
    }

    if (data.type === 'enquiry' && data.attachment) {
      mailOptions.attachments = [data.attachment];
    }

    if (inlineScreenshot) {
      const existing = (mailOptions.attachments as unknown[] | undefined) ?? [];
      mailOptions.attachments = [
        ...existing,
        {
          filename: inlineScreenshot.filename,
          content: inlineScreenshot.content,
          contentType: inlineScreenshot.contentType,
          cid: inlineScreenshot.cid,
          contentDisposition: 'inline',
        },
      ];
    }

    // Send
    const transporter = getTransporter(data.countryCode);
    const info = await transporter.sendMail(mailOptions);

    return { success: true, messageId: info.messageId };
  } catch {
    console.error('[Email] Send failed:', data.type);
    return { success: false, error: 'Email delivery failed' };
  }
}
