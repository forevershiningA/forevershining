import { getAppOrigin } from '#/lib/site-url';
import { timingSafeEqual } from 'node:crypto';
import { sendDueCreatorReports } from '#/lib/creator-activity-reports';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return Response.json({ error: 'Cron unavailable' }, { status: 503 });

  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const baseUrl = new URL(getAppOrigin());
    const totals = await sendDueCreatorReports(new Date(), baseUrl);
    return Response.json(totals, { status: totals.failed ? 503 : 200 });
  } catch (error) {
    console.error('Creator activity reports unavailable', error);
    return Response.json({ error: 'Reports unavailable' }, { status: 503 });
  }
}
