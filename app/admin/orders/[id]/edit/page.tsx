import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Edit Order' };
import { db } from '#/lib/db/index';
import {
  accounts,
  orders,
  payments,
  profiles,
  projects,
} from '#/lib/db/schema';
import { buildPdfQuoteFromProject } from '#/lib/design-quote';
import type { PricingBreakdown } from '#/lib/project-schemas';
import { requireAdminSession } from '../../../_components/admin-utils';
import { ThumbnailModal } from '../../_components/ThumbnailModal';
import { CancelOrderButton } from './_cancel-order-button';
import { DesignElementsSection } from './_design-elements-section';

type Props = { params: Promise<{ id: string }> };

function toDateInputValue(d: Date | null | undefined): string {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

async function saveOrderAction(formData: FormData) {
  'use server';
  await requireAdminSession();

  const id = String(formData.get('orderId') ?? '');
  if (!id) return;

  const parseDate = (key: string): Date | null => {
    const v = String(formData.get(key) ?? '').trim();
    if (!v) return null;
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };

  await db
    .update(orders)
    .set({
      notes: String(formData.get('notes') ?? '') || null,
      paidAt: parseDate('paidAt'),
      factoryOrderAt: parseDate('factoryOrderAt'),
      factoryFinishAt: parseDate('factoryFinishAt'),
      shippedAt: parseDate('shippedAt'),
      processedAt: parseDate('processedAt'),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id));

  revalidatePath(`/admin/orders/${id}/edit`);
  revalidatePath(`/admin/orders/${id}`);
}

async function cancelOrderAction(formData: FormData) {
  'use server';
  await requireAdminSession();
  const id = String(formData.get('orderId') ?? '');
  if (!id) return;
  await db
    .update(orders)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(orders.id, id));
  revalidatePath(`/admin/orders`);
  redirect(`/admin/orders`);
}

export default async function AdminOrderEditPage({ params }: Props) {
  await requireAdminSession();
  const { id } = await params;

  const [order] = await db
    .select({
      id: orders.id,
      accountId: orders.accountId,
      invoiceNumber: orders.invoiceNumber,
      status: orders.status,
      totalCents: orders.totalCents,
      notes: orders.notes,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      factoryOrderAt: orders.factoryOrderAt,
      factoryFinishAt: orders.factoryFinishAt,
      shippedAt: orders.shippedAt,
      processedAt: orders.processedAt,
      email: accounts.email,
      firstName: profiles.firstName,
      lastName: profiles.lastName,
      organization: profiles.organization,
      phone: profiles.phone,
      address: profiles.address,
      city: profiles.city,
      state: profiles.state,
      postcode: profiles.postcode,
      country: profiles.country,
      projectId: projects.id,
      projectTitle: projects.title,
      screenshotPath: projects.screenshotPath,
      designState: projects.designState,
      pricingBreakdown: projects.pricingBreakdown,
      totalPriceCents: projects.totalPriceCents,
      currency: projects.currency,
    })
    .from(orders)
    .leftJoin(accounts, eq(orders.accountId, accounts.id))
    .leftJoin(profiles, eq(accounts.id, profiles.accountId))
    .leftJoin(projects, eq(orders.projectId, projects.id))
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) notFound();

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, id))
    .orderBy(desc(payments.createdAt));

  const customerName =
    [order.firstName, order.lastName].filter(Boolean).join(' ') ||
    order.organization ||
    order.email ||
    '—';

  const orderLabel = order.invoiceNumber || `#${id.slice(0, 8).toUpperCase()}`;

  return (
    <div className="space-y-6 px-6 py-6 md:px-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
          Edit Order {orderLabel}
        </h1>
        <CancelOrderButton
          orderId={order.id}
          cancelOrderAction={cancelOrderAction}
        />
      </div>

      {/* Dates form */}
      <form
        action={saveOrderAction}
        className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800"
      >
        <input type="hidden" name="orderId" value={order.id} />

        {/* Date milestone row */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: 'Ordered',
              name: 'createdAt',
              value: toDateInputValue(order.createdAt),
              readOnly: true,
            },
            {
              label: 'Paid',
              name: 'paidAt',
              value: toDateInputValue(order.paidAt),
            },
            {
              label: 'Factory Order',
              name: 'factoryOrderAt',
              value: toDateInputValue(order.factoryOrderAt),
            },
            {
              label: 'Factory Finish',
              name: 'factoryFinishAt',
              value: toDateInputValue(order.factoryFinishAt),
            },
            {
              label: 'Shipped',
              name: 'shippedAt',
              value: toDateInputValue(order.shippedAt),
            },
            {
              label: 'Processed',
              name: 'processedAt',
              value: toDateInputValue(order.processedAt),
            },
          ].map(({ label, name, value, readOnly }) => (
            <div key={name} className="space-y-1">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {label}
              </label>
              <input
                type="date"
                name={readOnly ? undefined : name}
                defaultValue={value}
                readOnly={readOnly}
                className={`w-full rounded-lg border px-2 py-1.5 text-xs text-gray-800 focus:ring-1 focus:ring-blue-400 focus:outline-none dark:bg-gray-700 dark:text-gray-100 ${
                  readOnly
                    ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400 dark:border-gray-600 dark:bg-gray-700/50'
                    : 'border-gray-300 bg-white dark:border-gray-600'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="space-y-1">
          <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">
            Notes
          </label>
          <textarea
            name="notes"
            defaultValue={order.notes ?? ''}
            rows={3}
            placeholder={`Notes for order ${orderLabel}`}
            className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:ring-1 focus:ring-blue-400 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Save Changes
          </button>
          <Link
            href="/admin/orders"
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300"
          >
            Back to List
          </Link>
          <Link
            href={`/admin/orders/${id}/invoice`}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300"
          >
            View Invoice
          </Link>
        </div>
      </form>

      {/* Design preview + customer info */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-start gap-6">
          {order.screenshotPath ? (
            <div className="flex-shrink-0">
              <ThumbnailModal
                src={order.screenshotPath}
                fullSrc={order.screenshotPath}
                alt="Design preview"
                thumbSize="h-40 w-40"
              />
            </div>
          ) : (
            <div className="flex h-40 w-40 flex-shrink-0 items-center justify-center rounded-lg border border-dashed border-gray-300 text-xs text-gray-400 dark:border-gray-600">
              No preview
            </div>
          )}

          <div className="space-y-1.5 text-sm text-gray-700 dark:text-gray-300">
            <p>
              <span className="mr-2 text-xs tracking-wide text-gray-400 uppercase dark:text-gray-500">
                Design Name
              </span>
              {order.projectTitle || '—'}
            </p>
            <p>
              <span className="mr-2 text-xs tracking-wide text-gray-400 uppercase dark:text-gray-500">
                Customer No
              </span>
              {order.accountId?.slice(0, 8).toUpperCase() ?? '—'}
            </p>
            <p>
              <span className="mr-2 text-xs tracking-wide text-gray-400 uppercase dark:text-gray-500">
                Customer Name
              </span>
              {customerName}
            </p>
            <p>
              <span className="mr-2 text-xs tracking-wide text-gray-400 uppercase dark:text-gray-500">
                Email
              </span>
              {order.email ?? '—'}
            </p>
            <p>
              <span className="mr-2 text-xs tracking-wide text-gray-400 uppercase dark:text-gray-500">
                Status
              </span>
              {order.status}
            </p>
          </div>
        </div>
      </div>

      {/* Design Elements with checkboxes + supplier mail */}
      {(() => {
        const quote = buildPdfQuoteFromProject({
          totalPriceCents: order.totalPriceCents,
          currency: order.currency,
          pricingBreakdown:
            (order.pricingBreakdown as PricingBreakdown | null) ?? {},
          designState: order.designState as Parameters<
            typeof buildPdfQuoteFromProject
          >[0]['designState'],
        });
        return (
          <DesignElementsSection
            orderId={id}
            inscriptions={quote.inscriptions}
            motifs={quote.motifs}
            additions={quote.additions}
          />
        );
      })()}

      {/* Billing / Payment / Delivery info */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Billing */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-3 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
            Billing Information
          </h3>
          <dl className="space-y-1 text-xs text-gray-700 dark:text-gray-300">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">First Name</dt>
              <dd>{order.firstName || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Last Name</dt>
              <dd>{order.lastName || '—'}</dd>
            </div>
            {order.organization && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-gray-400">Organisation</dt>
                <dd>{order.organization}</dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Address</dt>
              <dd>{order.address || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">City</dt>
              <dd>{order.city || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">State</dt>
              <dd>{order.state || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Postcode</dt>
              <dd>{order.postcode || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Country</dt>
              <dd>{order.country || 'Australia'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Email</dt>
              <dd>
                <a
                  href={`mailto:${order.email}`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  {order.email || '—'}
                </a>
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Phone</dt>
              <dd>{order.phone || '—'}</dd>
            </div>
          </dl>
        </div>

        {/* Payment */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-3 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
            Payment Information
          </h3>
          {paymentRows.length === 0 ? (
            <p className="text-xs text-gray-400">No payments recorded.</p>
          ) : (
            <dl className="space-y-1 text-xs text-gray-700 dark:text-gray-300">
              {paymentRows.map((p) => (
                <div key={p.id} className="flex gap-2">
                  <dt className="w-24 shrink-0 text-gray-400 capitalize">
                    {p.provider}
                  </dt>
                  <dd>
                    <span
                      className={
                        p.status === 'completed'
                          ? 'font-medium text-green-600'
                          : 'text-orange-500'
                      }
                    >
                      {p.status}
                    </span>
                    {' — '}A$ {(p.amountCents / 100).toFixed(2)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Delivery */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
          <h3 className="mb-3 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
            Delivery Information
          </h3>
          <dl className="space-y-1 text-xs text-gray-700 dark:text-gray-300">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Method</dt>
              <dd>Courier</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Name</dt>
              <dd>{customerName}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Address</dt>
              <dd>{order.address || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">City</dt>
              <dd>{order.city || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">State</dt>
              <dd>{order.state || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Postcode</dt>
              <dd>{order.postcode || '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-gray-400">Country</dt>
              <dd>{order.country || 'Australia'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
