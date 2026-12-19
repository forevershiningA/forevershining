# Forever Shining — Development Directions & Rollout Plan

## Main Goal

Safely migrate an established, revenue-generating multi-domain business (`forevershining.com.au`, `bronze-plaque.com`, `headstonesdesigner.com`, and additional brands) onto a single shared, modern Next.js + 3D engine (currently being tested on `forevershining.org`), and launch expansion into the US/global market under the recovered `forevershining.com` domain — **without losing SEO rankings and while maintaining or improving conversion rates compared to the legacy stack**.

---

## 1. Business Context

- **80% of the business is already working**: existing domains (`forevershining.com.au`, `bronze-plaque.com`, `headstonesdesigner.com`, and others) have established traffic, relationships, fulfilment, and generate sales on the older tech stack.
- **Role of `forevershining.org`**: test environment / proving ground ahead of production rollouts on live domains.
- **Role of technology (20%)**: to support and scale existing sales, reduce legacy maintenance costs, and lift conversion — not to distract from distribution and sales.

---

## 2. Domain Strategy & Recovering `forevershining.com`

### Acquiring `forevershining.com`

- **Anonymous negotiations**: do not contact the current owner from a company `@forevershining.com.au` email address or on behalf of a 16-year-old operating business (risk of the asking price being inflated several times over).
- **Acquisition channel**: domain broker (e.g. Sedo, Afternic/GoDaddy, private broker) or a neutral contact + secure settlement via Escrow.com.
- **Pre-purchase audit**: check the domain's history (Wayback Machine, backlink profile via Ahrefs / Majestic) for any spam, PBNs, or Google penalties over the past 16 years.

### Target Domain Split & SEO

- **`forevershining.com.au`** — remains dedicated to the Australian market (`en-AU`, AUD, local cemetery regulations, shipping, AU SMTP). Do not redirect to `.com` — preserve 16 years of SEO authority in Google AU.
- **`forevershining.com`** — primary commercial domain for the US / global market (`en-US` / `x-default`, USD, US standards, US SMTP).
- **`hreflang`**: implement proper `en-AU` ↔ `en-US` / `x-default` mapping between `.com.au` and `.com` to avoid keyword cannibalisation and duplicate content issues.
- **`forevershining.org`** — once `.com` launches, either set up a `301` redirect to `forevershining.com` or keep it set to `noindex` strictly as a staging environment.
- **`bronze-plaque.com`, `headstonesdesigner.com`, and satellite domains** — maintain as specialised niche brands running on the same engine.

---

## 3. Multi-Brand Architecture (One Engine, Multiple Domains)

- **No cloning the repository per domain** — a single shared codebase (Next.js + R3F + Drizzle/PostgreSQL) driven by per-domain/regional configuration:
  - branding, logo, copy, and SEO metadata,
  - currency and exchange rates (`exchange-rates`),
  - active product catalogue (e.g. bronze focus for `bronze-plaque.com`),
  - per-country SMTP configuration,
  - pricing and shipping rules.
- Every improvement to 3D, UX, checkout, or SEO automatically lifts performance across all domains simultaneously.

---

## 4. Rollout Plan (No "Big Bang")

1. **Stabilisation on `forevershining.org`**
   - Verify critical paths: mobile UX, WebGL stability on lower-end devices, saving designs, pricing consistency across currencies, Stripe checkout, and preview generation.
2. **First live deployment on a narrower domain**
   - Launch the new engine first on `bronze-plaque.com` or `headstonesdesigner.com` (smaller product scope, lower risk to core cash flow, fast validation on real traffic).
3. **SEO protection for every migration**
   - Complete `301` redirect map from legacy URLs.
   - SEO pages (landing pages, categories, gallery) must load lightly (Core Web Vitals / mobile LCP and INP) — the heavy 3D bundle must not block initial rendering.
4. **Parallel test on `forevershining.com.au`**
   - Before a full cutover, compare **Revenue per Visitor**, saved-quote rate, and mobile/desktop conversion between the legacy stack and the new engine (3–4 weeks).
5. **Full migration of the flagship domain + `forevershining.com` launch**
   - Proceed only after confirming that the new engine delivers at least the same (or higher) conversion rate and does not lose Google traffic.

---

## 5. Technology Priorities (What to Do Now vs. Defer)

### High Priority (Direct Impact on Sales & Costs)

- **Conversion & mobile UX**: speed, 3D stability on mobile phones, and a clear path from "save design → quote → contact/purchase".
- **B2C trust**: real photos of completed memorials alongside 3D renders, clear communication of cemetery regulations (_Cemetery Approval Guarantee_), and straightforward consultant support.
- **Operational automation**: reliable previews of saved designs, PDFs, order and supplier workflows, and consistent transactional emails.
- **Retiring legacy systems**: progressively phasing out maintenance of the old stack (PHP/Flash/Haxe) following successful migrations.

### Low Priority / R&D (Defer Until Migrations Succeed)

- AI/MCP experiments and side tools not directly tied to conversion, domain migration, or traffic.
- Unnecessary rewrites of working modules that have no impact on UX, SEO, or stability.

---

## 6. Further Growth Directions Post-Rollout

- **GSC data-driven SEO**: expand existing high-purchase-intent collections (e.g. butterfly, dove, serpentine, military/first responders motifs) rather than duplicating pages.
- **B2B / B2B2C channel**: provide the 3D configurator to funeral homes, cemeteries, and local monumental masons as a sales tool (white-label / partner portal).
- **"Low-friction" products**: leverage bronze plaques and _pet memorials_ (no cemetery red tape, lower barrier to entry) to rapidly scale paid traffic and gather reviews in the US.
