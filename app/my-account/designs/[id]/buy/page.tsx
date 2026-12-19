'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeftIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import Script from 'next/script';
import { applyDesignSnapshot } from '#/lib/project-serializer';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';

type ShippingForm = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  paymentType: 'credit-card' | 'other';
  notes: string;
};

type Project = {
  id: string;
  title: string;
  description?: string | null;
  totalPriceCents?: number | null;
  screenshotPath?: string | null;
  thumbnailPath?: string | null;
};

type StripeNamespace = {
  redirectToCheckout(input: { sessionId: string }): Promise<unknown>;
};

const currencyFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 2,
});

export default function BuyDesignPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  // A return URL is not payment confirmation. The payment provider must confirm
  // the order server-side before this page can show a successful purchase.
  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'success') {
      setError(
        'Payment is being verified. We will confirm your order once payment has been received.',
      );
    }
    if (payment === 'cancel')
      setError('Payment was cancelled. You can try again.');
  }, [searchParams]);

  const [project, setProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [confirmedPrice, setConfirmedPrice] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [returningToDesign, setReturningToDesign] = useState(false);
  const [isLocalhost, setIsLocalhost] = useState(false);
  const testOrderRef = useRef(false);

  const [form, setForm] = useState<ShippingForm>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postcode: '',
    country: 'Australia',
    paymentType: 'credit-card',
    notes: '',
  });

  useEffect(() => {
    const hostname = window.location.hostname;
    setIsLocalhost(hostname === 'localhost' || hostname === '127.0.0.1');
  }, []);

  // Pre-fill from invoice/profile
  useEffect(() => {
    async function fetchData() {
      try {
        const [projectRes, profileRes, invoiceRes] = await Promise.all([
          fetch(`/api/projects/${id}`),
          fetch('/api/account/profile'),
          fetch('/api/account/invoice'),
        ]);

        if (projectRes.ok) {
          const data = (await projectRes.json()) as { project?: Project };
          setProject(data.project ?? null);
        }

        const profilePrefill: Partial<ShippingForm> = {};
        if (profileRes.ok) {
          const { profile, account } = await profileRes.json();
          if (profile?.firstName || profile?.lastName)
            profilePrefill.fullName = [profile.firstName, profile.lastName]
              .filter(Boolean)
              .join(' ');
          if (account?.email) profilePrefill.email = account.email;
          if (profile?.phone) profilePrefill.phone = profile.phone;
        }

        const invoicePrefill: Partial<ShippingForm> = {};
        if (invoiceRes.ok) {
          const { invoiceDetails } = await invoiceRes.json();
          if (invoiceDetails?.address)
            invoicePrefill.address = invoiceDetails.address;
          if (invoiceDetails?.city) invoicePrefill.city = invoiceDetails.city;
          if (invoiceDetails?.state)
            invoicePrefill.state = invoiceDetails.state;
          if (invoiceDetails?.postcode)
            invoicePrefill.postcode = invoiceDetails.postcode;
          if (invoiceDetails?.country)
            invoicePrefill.country = invoiceDetails.country;
        }

        setForm((f) => ({ ...f, ...profilePrefill, ...invoicePrefill }));
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingProject(false);
      }
    }
    fetchData();
  }, [id]);

  const effectiveAmountCents = project?.totalPriceCents ?? 0;

  function set(field: keyof ShippingForm, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    const testOrder = testOrderRef.current;
    testOrderRef.current = false;
    if (
      !form.fullName ||
      !form.email ||
      !form.address ||
      !form.city ||
      !form.postcode
    ) {
      setError('Please fill in all required fields.');
      return;
    }
    setError('');
    setPlacing(true);

    try {
      if (form.paymentType === 'credit-card') {
        // Create order in DB first (pending), then redirect to Stripe
        const orderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: id,
            paymentMethod: 'stripe',
            testOrder,
            shippingDetails: form,
          }),
        });
        const orderData = (await orderRes.json()) as {
          orderId?: string;
          error?: string;
          totalCents?: number;
          currency?: string;
        };
        if (!orderRes.ok || !orderData.orderId) {
          setError(orderData.error ?? 'Could not create your order');
          return;
        }
        sessionStorage.setItem('pendingOrderId', orderData.orderId);

        // Create Stripe Checkout session
        const res = await fetch('/api/checkout/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: id,
            orderId: orderData.orderId,
            customerEmail: form.email,
          }),
        });
        const data = (await res.json()) as {
          sessionId?: string;
          error?: string;
        };
        if (!res.ok || !data.sessionId) {
          setError(data.error ?? 'Could not create payment session');
          return;
        }
        const stripeFactory = (
          window as Window & {
            Stripe?: (publishableKey: string | undefined) => StripeNamespace;
          }
        ).Stripe;
        if (!stripeFactory) {
          setError('Payment system is unavailable. Please try again later.');
          return;
        }
        const stripe = stripeFactory(
          process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        );
        await stripe.redirectToCheckout({ sessionId: data.sessionId });
        return;
      }

      if (form.paymentType === 'other') {
        // Save order to DB then show confirmation
        const orderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: id,
            paymentMethod: 'other',
            testOrder,
            shippingDetails: form,
          }),
        });
        const orderData = (await orderRes.json()) as {
          orderId?: string;
          error?: string;
          totalCents?: number;
          currency?: string;
        };
        if (!orderRes.ok || !orderData.orderId) {
          setError(orderData.error ?? 'Could not create your order');
          return;
        }
        if (typeof orderData.totalCents === 'number') {
          setConfirmedPrice(
            new Intl.NumberFormat('en-AU', {
              style: 'currency',
              currency: orderData.currency || 'AUD',
            }).format(orderData.totalCents / 100),
          );
        }
        setPlaced(true);
        return;
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setPlacing(false);
    }
  }

  const price = effectiveAmountCents
    ? currencyFormatter.format(effectiveAmountCents / 100)
    : null;

  const preview = project?.thumbnailPath || project?.screenshotPath || null;

  const inputClass =
    'day:border-[#d8cfc2] day:bg-white day:text-[#2a2118] day:placeholder-[#8b7d6b] w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/30 focus:border-[#D4A84F]/60 focus:outline-none focus:ring-1 focus:ring-[#D4A84F]/40';
  const labelClass =
    'day:text-[#5d5042] mb-1 block text-xs font-medium text-white/70';
  const requiredMark = <span className="text-[#D4A84F]">*</span>;

  if (placed) {
    return (
      <div className="day:bg-[#f4f1eb] day:text-[#2a2118] relative min-h-screen bg-[#050301] text-white">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(244,160,80,0.18),_transparent_45%)]"
          aria-hidden
        />
        <div className="relative mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-10 text-center">
          <CheckCircleIcon className="mb-6 h-16 w-16 text-[#D4A84F]" />
          <h1 className="mb-3 text-3xl font-semibold">Order Received!</h1>
          <p className="day:text-[#6b5d4d] mb-8 text-white/60">
            Thank you for your order. Our team will review your design and be in
            touch shortly to confirm production details.
          </p>
          {confirmedPrice && (
            <p className="mb-8 rounded-lg border border-[#D4A84F]/30 bg-[#D4A84F]/10 px-4 py-3 text-sm">
              Confirmed order total: <strong>{confirmedPrice}</strong>
            </p>
          )}
          <Link
            href="/my-account"
            className="rounded-lg bg-[#D4A84F] px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e0b86a]"
          >
            Back to Saved Designs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="day:bg-[#f4f1eb] day:text-[#2a2118] relative min-h-screen bg-[#050301] text-white">
      <Script src="https://js.stripe.com/v3/" strategy="lazyOnload" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(244,160,80,0.18),_transparent_45%),radial-gradient(circle_at_bottom,_rgba(88,144,255,0.18),_transparent_40%)]"
        aria-hidden
      />
      <div className="relative mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
        <button
          type="button"
          disabled={returningToDesign}
          onClick={async () => {
            setReturningToDesign(true);
            try {
              const response = await fetch(`/api/projects/${id}`);
              if (!response.ok) throw new Error('Failed to load design');
              const { project: savedProject } = await response.json();
              const snapshot = {
                ...savedProject.designState,
                metadata: {
                  ...savedProject.designState?.metadata,
                  currentProjectId: savedProject.id,
                  currentProjectTitle: savedProject.title,
                },
              };
              await applyDesignSnapshot(snapshot);
              router.push(
                getDesignerProductStepHref('select-size', snapshot.productId),
              );
            } catch {
              setError('Could not return to your design. Please try again.');
              setReturningToDesign(false);
            }
          }}
          className="day:text-[#6b5d4d] day:hover:text-[#2a2118] mb-6 inline-flex items-center gap-2 text-sm text-white/70 transition hover:text-white disabled:opacity-50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {returningToDesign ? 'Loading design…' : 'Back to Design'}
        </button>

        <div className="day:border-[#d8cfc2] day:bg-white/95 day:shadow-[0_14px_38px_rgba(73,57,43,0.12)] rounded-2xl border border-white/10 bg-[#0c0805]/85 px-4 py-6 shadow-[0_25px_65px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:rounded-[32px] sm:px-10 sm:py-8">
          <header className="mb-0 pb-6">
            <h1 className="py-[10px] text-3xl font-semibold tracking-tight">
              Place Order
            </h1>
          </header>

          {loadingProject ? (
            <p className="day:text-[#7a6c5b] text-sm text-white/40">Loading…</p>
          ) : (
            <form onSubmit={handlePlaceOrder} className="space-y-6">
              {/* Design Summary */}
              <section className="day:border-[#ded5c9] day:bg-[#fbf9f5] rounded-2xl border border-white/10 bg-white/5 p-5">
                <h2 className="day:text-[#2a2118] mb-4 text-base font-semibold text-white/90">
                  Summary
                </h2>
                <div className="flex items-start gap-3 sm:gap-5">
                  {preview && (
                    <div className="day:bg-[#eee8df] h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/50 sm:h-20 sm:w-20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preview}
                        alt={project?.title || 'Design preview'}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="day:text-[#2a2118] min-w-0 text-base leading-snug font-medium break-words text-white">
                        {project?.title || 'Untitled Design'}
                      </p>
                      {price && (
                        <p className="shrink-0 text-right text-lg font-bold text-[#D4A84F] sm:text-xl">
                          {price}
                        </p>
                      )}
                    </div>
                    {project?.description && (
                      <p className="day:text-[#786a5a] mt-0.5 text-sm break-words text-white/50">
                        {project.description}
                      </p>
                    )}
                  </div>
                </div>
                <dl className="day:border-[#ded5c9] mt-4 space-y-1.5 border-t border-white/10 pt-3 text-sm">
                  <div className="day:text-[#6b5d4d] flex items-center justify-between gap-4 text-white/65">
                    <dt>Product</dt>
                    <dd>{price ?? 'Price TBD'}</dd>
                  </div>
                  <div className="day:text-[#6b5d4d] flex items-center justify-between gap-4 text-white/65">
                    <dt>Shipping</dt>
                    <dd className="day:text-[#3f3429] font-medium text-white/85">
                      Free
                    </dd>
                  </div>
                  <div className="day:text-[#2a2118] flex items-center justify-between gap-4 pt-1 text-base font-semibold text-white">
                    <dt>Estimated total</dt>
                    <dd className="text-[#D4A84F]">{price ?? 'Price TBD'}</dd>
                  </div>
                </dl>
                <p className="day:text-[#786a5a] mt-3 text-xs leading-relaxed text-white/50">
                  Your final total is recalculated from the saved design on our
                  server when you place the order, before payment begins.
                </p>
              </section>

              {/* Shipping Details */}
              <section className="day:border-[#ded5c9] day:bg-[#fbf9f5] rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
                <h2 className="day:text-[#2a2118] mb-4 text-base font-semibold text-white/90">
                  Shipping Details
                </h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label className={labelClass}>
                        Full Name {requiredMark}
                      </label>
                      <input
                        className={inputClass}
                        autoComplete="name"
                        value={form.fullName}
                        onChange={(e) => set('fullName', e.target.value)}
                        placeholder="John Smith"
                        required
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelClass}>Email {requiredMark}</label>
                      <input
                        className={inputClass}
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => set('email', e.target.value)}
                        placeholder="john@example.com"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Phone</label>
                    <input
                      className={inputClass}
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => set('phone', e.target.value)}
                      placeholder="+61 400 000 000"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>
                      Street Address {requiredMark}
                    </label>
                    <input
                      className={inputClass}
                      autoComplete="street-address"
                      value={form.address}
                      onChange={(e) => set('address', e.target.value)}
                      placeholder="123 Example Street"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="min-w-0">
                      <label className={labelClass}>City {requiredMark}</label>
                      <input
                        className={inputClass}
                        autoComplete="address-level2"
                        value={form.city}
                        onChange={(e) => set('city', e.target.value)}
                        placeholder="Sydney"
                        required
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelClass}>State</label>
                      <input
                        className={inputClass}
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={(e) => set('state', e.target.value)}
                        placeholder="NSW"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={`${labelClass} whitespace-nowrap`}>
                        Postcode {requiredMark}
                      </label>
                      <input
                        className={inputClass}
                        autoComplete="postal-code"
                        value={form.postcode}
                        onChange={(e) => set('postcode', e.target.value)}
                        placeholder="2000"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Country {requiredMark}</label>
                    <select
                      className={inputClass}
                      value={form.country}
                      onChange={(e) => set('country', e.target.value)}
                      autoComplete="country-name"
                      required
                    >
                      <option value="Australia">Australia</option>
                      <option value="New Zealand">New Zealand</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Payment Type */}
              <section className="day:border-[#ded5c9] day:bg-[#fbf9f5] rounded-2xl border border-white/10 bg-white/5 p-6">
                <h2 className="day:text-[#2a2118] mb-4 text-base font-semibold text-white/90">
                  Payment Type
                </h2>
                <div className="flex flex-wrap gap-3">
                  {(['credit-card', 'other'] as const).map((type) => {
                    const active = form.paymentType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => set('paymentType', type)}
                        className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition ${
                          active
                            ? 'border-[#D4A84F] bg-[#D4A84F]/10 text-[#D4A84F]'
                            : 'day:border-[#d8cfc2] day:bg-white day:text-[#5d5042] day:hover:border-[#bda98b] day:hover:text-[#2a2118] border-white/20 bg-white/5 text-white/60 hover:border-white/40 hover:text-white'
                        }`}
                      >
                        {type === 'credit-card' ? (
                          <>
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <rect x="1" y="4" width="22" height="16" rx="2" />
                              <line x1="1" y1="10" x2="23" y2="10" />
                            </svg>
                            Credit Card
                          </>
                        ) : (
                          <>
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path d="M3 5h18M3 12h18M3 19h18" />
                            </svg>
                            Pay by Phone / BPAY / Cheque
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
                {form.paymentType === 'other' && (
                  <div className="day:border-[#ded5c9] day:bg-white day:text-[#6b5d4d] mt-4 space-y-3 rounded-xl border border-white/10 bg-white/5 p-5 text-sm text-white/70">
                    <p className="day:text-[#2a2118] text-base font-semibold text-white/90">
                      Alternative payment options:
                    </p>

                    <div>
                      <p className="day:text-[#3f3429] font-medium text-white/80">
                        📞 Credit Card by Phone
                      </p>
                      <p className="day:text-[#6b5d4d] ml-6 text-white/60">
                        (08) 6191 0396 &nbsp;/&nbsp; 0419 945 950 &nbsp;/&nbsp;
                        1300 851 181 (local rate)
                        <br />
                        International: +61 8 6191 0396
                      </p>
                    </div>

                    <div>
                      <p className="day:text-[#3f3429] font-medium text-white/80">
                        🏦 BPAY
                      </p>
                      <p className="day:text-[#6b5d4d] ml-6 text-white/60">
                        Biller Code:{' '}
                        <strong className="day:text-[#3f3429] text-white/80">
                          566380
                        </strong>
                        <br />
                        Your BPAY Reference:{' '}
                        <strong className="day:text-[#3f3429] text-white/80">
                          provided in your invoice
                        </strong>
                      </p>
                    </div>

                    <div>
                      <p className="day:text-[#3f3429] font-medium text-white/80">
                        💳 Direct Deposit
                      </p>
                      <p className="day:text-[#6b5d4d] ml-6 text-white/60">
                        The Stainless Steel Monument Company Pty Ltd
                        <br />
                        BSB:{' '}
                        <strong className="day:text-[#3f3429] text-white/80">
                          034-604
                        </strong>{' '}
                        &nbsp; Account:{' '}
                        <strong className="day:text-[#3f3429] text-white/80">
                          192-715
                        </strong>
                      </p>
                    </div>

                    <div>
                      <p className="day:text-[#3f3429] font-medium text-white/80">
                        ✉️ Cheque
                      </p>
                      <p className="day:text-[#6b5d4d] ml-6 text-white/60">
                        Payable to:{' '}
                        <em>The Stainless Steel Monument Company</em>
                        <br />
                        PO Box 1268, Bibra Lake, WA 6965
                      </p>
                    </div>

                    <p className="day:border-[#ded5c9] day:text-[#806f5d] border-t border-white/10 pt-1 text-xs text-white/40">
                      We will commence with your order once we have confirmation
                      of payment. Questions? Call us or use the{' '}
                      <a
                        href="https://www.forevershining.com.au/contact/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#D4A84F] hover:underline"
                      >
                        contact form
                      </a>
                      .
                    </p>
                  </div>
                )}
              </section>

              {/* Order Notes */}
              <section className="day:border-[#ded5c9] day:bg-[#fbf9f5] rounded-2xl border border-white/10 bg-white/5 p-6">
                <h2 className="day:text-[#2a2118] mb-4 text-base font-semibold text-white/90">
                  Order Notes
                </h2>
                <div>
                  <label className={labelClass}>
                    Special instructions or comments
                  </label>
                  <textarea
                    className={`${inputClass} resize-none`}
                    rows={4}
                    value={form.notes}
                    onChange={(e) => set('notes', e.target.value)}
                    placeholder="Any special requirements, delivery instructions, or messages for our team…"
                  />
                </div>
              </section>

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {error}
                </p>
              )}

              <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center">
                <>
                  <button
                    type="submit"
                    onClick={() => {
                      testOrderRef.current = false;
                    }}
                    disabled={placing}
                    className="w-full rounded-lg bg-[#D4A84F] px-8 py-3 text-sm font-semibold text-black transition hover:bg-[#e0b86a] disabled:opacity-50 sm:w-auto"
                  >
                    {placing
                      ? 'Processing…'
                      : form.paymentType === 'credit-card'
                        ? `Continue to Payment${price ? ` (${price})` : ''}`
                        : 'Place Order'}
                  </button>
                  {isLocalhost && (
                    <button
                      type="submit"
                      onClick={() => {
                        testOrderRef.current = true;
                      }}
                      disabled={placing}
                      className="day:text-sky-800 w-full rounded-lg border border-sky-400/60 bg-sky-400/10 px-8 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-400/20 disabled:opacity-50 sm:w-auto"
                    >
                      {placing ? 'Processing…' : 'Test Order ($1.00)'}
                    </button>
                  )}
                </>
                <Link
                  href={`/my-account/designs/${id}`}
                  className="day:text-[#6b5d4d] day:hover:text-[#2a2118] text-sm text-white/50 transition hover:text-white"
                >
                  Cancel
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
