import { emailMarket } from '#/lib/email/market';
import { NextRequest, NextResponse, after } from 'next/server';
import { db } from '#/lib/db/index';
import { enquiries, projects } from '#/lib/db/schema';
import { getServerSession } from '#/lib/auth/session';
import { sendEmail } from '#/lib/email';
import { getCountryConfig } from '#/lib/email/config/countries';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const multipart = request.headers
      .get('content-type')
      ?.startsWith('multipart/form-data');
    const invalidFile = () =>
      NextResponse.json(
        { error: 'Please attach one JPG, PNG or PDF up to 3 MB.' },
        { status: 400 },
      );
    if (
      multipart &&
      Number(request.headers.get('content-length')) > 4 * 1024 * 1024
    ) {
      return invalidFile();
    }
    const form = multipart ? await request.formData() : null;
    const file = form?.get('attachment');
    let attachment: import('#/lib/email/types').EnquiryEmailData['attachment'];
    if (form && form.getAll('attachment').length > 1) return invalidFile();
    if (file && typeof file !== 'string' && file.name) {
      if (!file.size || file.size > 3 * 1024 * 1024) return invalidFile();
      const content = Buffer.from(await file.arrayBuffer());
      const format = [
        {
          type: 'image/jpeg',
          ext: 'jpg',
          signature: Buffer.from('ffd8ff', 'hex'),
        },
        {
          type: 'image/png',
          ext: 'png',
          signature: Buffer.from('89504e470d0a1a0a', 'hex'),
        },
        {
          type: 'application/pdf',
          ext: 'pdf',
          signature: Buffer.from('%PDF-'),
        },
      ].find(
        ({ type, signature }) =>
          file.type === type &&
          content.subarray(0, signature.length).equals(signature),
      );
      if (!format) return invalidFile();
      attachment = {
        filename: 'enquiry.' + format.ext,
        content,
        contentType: format.type,
      };
    }
    const body = form ? Object.fromEntries(form) : await request.json();
    const { name, email, phone, message, projectId } = body as {
      name?: string;
      email: string;
      phone?: string;
      message: string;
      projectId?: string;
    };

    if (!email?.trim())
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    if (!message?.trim())
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 },
      );

    // Optionally attach to logged-in account
    let accountId: string | undefined;
    try {
      const session = await getServerSession();
      if (session?.accountId) accountId = session.accountId;
    } catch {
      // unauthenticated — fine
    }

    const fullMessage = name ? `From: ${name}\n\n${message}` : message;
    const cleanEmail = email.trim();
    const cleanPhone = phone?.trim() || undefined;
    const cleanMessage = message.trim();
    const cleanName = name?.trim() || undefined;

    const project = projectId
      ? await db!.query.projects.findFirst({
          where: eq(projects.id, projectId),
        })
      : null;

    const [enquiry] = await db!
      .insert(enquiries)
      .values({
        email: cleanEmail,
        phone: cleanPhone || null,
        message: fullMessage.trim(),
        projectId: projectId || null,
        accountId: accountId || null,
        status: 'new',
      })
      .returning({ id: enquiries.id });

    const notifyTeam = async () => {
      const countryCode = emailMarket();
      const config = getCountryConfig(countryCode);
      const result = await sendEmail({
        type: 'enquiry',
        attachment,
        recipientEmail: config.email,
        recipientName: config.company,
        countryCode,
        designName: project?.title ?? 'Quick Enquiry',
        screenshotUrl: project?.screenshotPath ?? undefined,
        message: cleanMessage,
        customerEmail: cleanEmail,
        customerName: cleanName,
        customerPhone: cleanPhone,
      });

      if (!result.success) {
        console.error('[api/enquiries] Email send failed:', result.error);
      }
      return result.success;
    };

    if (attachment) {
      const delivered = await notifyTeam();
      return NextResponse.json(
        { id: enquiry.id, attachmentFailed: !delivered },
        { status: 201 },
      );
    }
    after(async () => {
      await notifyTeam();
    });
    return NextResponse.json({ id: enquiry.id }, { status: 201 });
  } catch (err: unknown) {
    console.error('POST /api/enquiries error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 },
    );
  }
}
