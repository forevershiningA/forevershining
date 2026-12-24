import { emailMarket } from '#/lib/email/market';
import {
  and,
  asc,
  count,
  eq,
  gte,
  gt,
  lt,
  lte,
  isNull,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import {
  accounts,
  creatorDesignEvents,
  creatorProfiles,
  db,
  orders,
} from '#/lib/db/index';
import {
  creatorProfileHref,
  foreverShiningCreator,
} from '#/lib/design-creators';
import {
  creatorOrderFilter,
  creatorOrderPaidAt,
} from '#/lib/creator-order-attribution';
import { getCreatorReportPeriod } from '#/lib/creator-report-schedule';
import { formatSlug } from '#/lib/design-seo';
import { getSavedDesign, getDesignUrl } from '#/lib/saved-designs-data';
import { isHiddenDesign } from '#/lib/design-hidden';
import { sendEmail } from '#/lib/email';

const dateFormat = new Intl.DateTimeFormat('en-AU', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

async function getReport(creatorSlug: string, start: Date, end: Date) {
  const [activity, sales] = await Promise.all([
    db
      .select({
        designId: creatorDesignEvents.designId,
        kind: creatorDesignEvents.kind,
        total: count(),
      })
      .from(creatorDesignEvents)
      .where(
        and(
          eq(creatorDesignEvents.creatorSlug, creatorSlug),
          gte(creatorDesignEvents.createdAt, start),
          lt(creatorDesignEvents.createdAt, end),
        ),
      )
      .groupBy(creatorDesignEvents.designId, creatorDesignEvents.kind),
    db
      .select({ total: count() })
      .from(orders)
      .where(
        and(
          creatorOrderFilter(creatorSlug),
          gte(creatorOrderPaidAt, start.toISOString()),
          lt(creatorOrderPaidAt, end.toISOString()),
        ),
      ),
  ]);

  const configuratorUses = activity.filter(
    (row) => row.kind === 'configurator_use',
  );
  return {
    views: activity.reduce(
      (sum, row) => sum + (row.kind === 'view' ? row.total : 0),
      0,
    ),
    uses: configuratorUses.reduce((sum, row) => sum + row.total, 0),
    paidOrders: sales[0]?.total ?? 0,
    topDesigns: configuratorUses
      .sort((a, b) => b.total - a.total || a.designId.localeCompare(b.designId))
      .flatMap(({ designId, total }) => {
        const design = getSavedDesign(designId);
        return design && !isHiddenDesign(designId)
          ? [
              {
                title: formatSlug(design.slug),
                href: getDesignUrl(design),
                uses: total,
              },
            ]
          : [];
      })
      .slice(0, 3),
  };
}

type DueCreator = Pick<
  typeof creatorProfiles.$inferSelect,
  'accountId' | 'reportFrequency' | 'reportNextAt'
>;
type ReportResult = 'sent' | 'skipped' | 'failed';

async function deliverReport(
  creator: DueCreator,
  now: Date,
  baseUrl: URL,
  studio: boolean,
): Promise<ReportResult> {
  const { accountId, reportNextAt, reportFrequency } = creator;
  if (!reportNextAt || reportFrequency === 'off') return 'skipped';

  const period = getCreatorReportPeriod(reportFrequency, now);
  const firstDuePeriod = getCreatorReportPeriod(reportFrequency, reportNextAt);
  const leaseUntil = new Date(Math.max(Date.now(), now.getTime()) + 5 * 60_000);
  const claim = and(
    eq(creatorProfiles.accountId, accountId),
    eq(creatorProfiles.reportNextAt, reportNextAt),
    eq(creatorProfiles.reportFrequency, reportFrequency),
  );
  const [claimed] = await db
    .update(creatorProfiles)
    .set({ reportLeaseUntil: leaseUntil })
    .where(
      and(
        claim,
        or(
          isNull(creatorProfiles.reportLeaseUntil),
          lte(creatorProfiles.reportLeaseUntil, now),
        ),
      ),
    )
    .returning({ slug: creatorProfiles.slug });
  if (!claimed) return 'skipped';

  const ownedClaim = and(
    claim,
    eq(creatorProfiles.reportLeaseUntil, leaseUntil),
  );
  let result: ReportResult = 'skipped';
  try {
    const slug = studio ? foreverShiningCreator.slug : claimed.slug;
    const report = await getReport(slug, firstDuePeriod.start, period.end);
    if (report.views || report.uses || report.paidOrders) {
      const [recipient] = await db
        .select({ name: creatorProfiles.displayName, email: accounts.email })
        .from(creatorProfiles)
        .innerJoin(accounts, eq(accounts.id, creatorProfiles.accountId))
        .where(
          and(
            ownedClaim,
            eq(accounts.status, 'active'),
            studio ? undefined : eq(creatorProfiles.published, true),
          ),
        );
      if (recipient) {
        const lastDay = new Date(period.end.getTime() - 1);
        const delivery = await sendEmail({
          ...report,
          type: 'creator-report',
          countryCode: emailMarket(),
          recipientName: studio
            ? foreverShiningCreator.displayName
            : recipient.name,
          recipientEmail: recipient.email,
          periodLabel:
            firstDuePeriod.start.getTime() === period.end.getTime() - 86_400_000
              ? `${dateFormat.format(firstDuePeriod.start)} (UTC)`
              : `${dateFormat.formatRange(firstDuePeriod.start, lastDay)} (UTC)`,
          topDesigns: report.topDesigns.map((design) => ({
            ...design,
            href: new URL(design.href, baseUrl).href,
          })),
          profileUrl: new URL(creatorProfileHref(slug), baseUrl).href,
          settingsUrl: new URL('/my-account/creator#report-settings', baseUrl)
            .href,
        });
        result = delivery.success ? 'sent' : 'failed';
      }
    }
  } catch (error) {
    console.error('Creator activity report failed', error);
    result = 'failed';
  }

  await db
    .update(creatorProfiles)
    .set({
      reportLeaseUntil: null,
      ...(result !== 'failed' ? { reportNextAt: period.next } : {}),
    })
    .where(ownedClaim);
  return result;
}

export async function sendDueCreatorReports(now: Date, baseUrl: URL) {
  const totals = { sent: 0, skipped: 0, failed: 0 };
  const studioAccountId =
    process.env.CREATOR_STUDIO_ACCOUNT_ID?.trim().toLowerCase();
  const isStudio = studioAccountId
    ? sql`${accounts.id}::text = ${studioAccountId}`
    : undefined;
  let cursor: string | undefined;
  const deadline = Date.now() + 40_000;

  while (Date.now() < deadline) {
    const due: DueCreator[] = await db
      .select({
        accountId: creatorProfiles.accountId,
        reportFrequency: creatorProfiles.reportFrequency,
        reportNextAt: creatorProfiles.reportNextAt,
      })
      .from(creatorProfiles)
      .innerJoin(accounts, eq(accounts.id, creatorProfiles.accountId))
      .where(
        and(
          eq(accounts.status, 'active'),
          ne(creatorProfiles.reportFrequency, 'off'),
          lte(creatorProfiles.reportNextAt, now),
          or(
            isNull(creatorProfiles.reportLeaseUntil),
            lte(creatorProfiles.reportLeaseUntil, now),
          ),
          or(
            isStudio,
            and(
              eq(creatorProfiles.published, true),
              ne(creatorProfiles.slug, foreverShiningCreator.slug),
            ),
          ),
          cursor ? gt(creatorProfiles.accountId, cursor) : undefined,
        ),
      )
      .orderBy(asc(creatorProfiles.accountId))
      .limit(5);
    if (!due.length) break;
    cursor = due.at(-1)?.accountId;

    const results = await Promise.allSettled(
      due.map((creator) =>
        deliverReport(
          creator,
          now,
          baseUrl,
          creator.accountId === studioAccountId,
        ),
      ),
    );
    for (const result of results) {
      if (result.status === 'fulfilled') totals[result.value]++;
      else {
        totals.failed++;
        console.error('Creator activity report job failed', result.reason);
      }
    }
  }
  return totals;
}
