# Forever Shining | 2027 engineering handoff

Updated 21 December 2026. Last recorded production checks were on 19 December. Verify the deployed revision before checking Custom Projects on the live site.

**Next session.** Review the [production build checklist](#production-build-checklist) before importing another DWG.

[2026 archive](STARTER_2026.md) · [Active backlog](docs/backlog/current.md) · [Business health](docs/operations/business-health.md) · [CI](.github/workflows/ci.yml)

## Start here

Forever Shining combines a public memorial catalogue, a browser-based 3D designer, saved projects, quotes and orders. Customers can start from a product or personalise a published design. Keep the same design state across editing, preview, pricing and save/load.

- **Production** runs at [forevershining.org](https://forevershining.org) on Vercel project `forevershiningas-projects/forevershining`. A push to `main` in [forevershiningA/forevershining](https://github.com/forevershiningA/forevershining) can deploy to production.
- **Recorded baseline** was Next.js 16.5.2 on production on 17 December. By 19 December, `main` and the upgrade branch shared commit `b76bc653dc`. [CI](https://github.com/forevershiningA/forevershining/actions/runs/50532676139) and [Business health](https://github.com/forevershiningA/forevershining/actions/runs/50532676133) passed. Verify the deployed revision before diagnosing a live issue.
- **Local setup** uses Node 22.x, pnpm 9.6.0, Next.js App Router with Webpack, React 19, TypeScript, Tailwind, Zustand, Three.js and React Three Fiber. Use `package.json` and `pnpm-lock.yaml` for exact versions. Check `git status --short` before editing. Use a local PostgreSQL database for development and confirm the target before migrations or imports.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Select Product](http://localhost:3000/select-product). For browser checks, install Chromium once with `pnpm exec playwright install chromium`.

## Where to make changes

| Area                | Start with                                                                                               | Preserve                                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public catalogue    | `app/memorials/`, `app/designs/`, `lib/product-card-image.ts`                                            | Server-rendered links, canonical URLs, accurate structured data and real catalogue artwork. The photo gallery and editable designs are separate collections. |
| Product definitions | `app/_internal/_data.ts`, `public/xml/catalog-id-*.xml`, `lib/designer-product-routes.ts`                | Stable IDs, product slugs, catalogue limits, default colours and supported options.                                                                          |
| Navigation          | `lib/designer-route-state.ts`, `components/app-shell/`, `components/designer/navigation/DesignerNav.tsx` | Product-prefixed steps, shared desktop sidebar, mobile sheets and day/night controls.                                                                        |
| State               | `lib/headstone-store.ts`, `lib/headstone-store/`                                                         | Async product loading through `setProductId`, per-surface selection and protection against stale responses.                                                  |
| Rendering           | `components/three/ThreeScene.tsx`, `Scene.tsx`, `headstone/HeadstoneAssembly.tsx` in the same directory  | Shared canvas, camera fitting, lighting, surface references and preview readiness.                                                                           |
| Pricing             | `lib/server/design-pricing.ts`, `lib/pricing-contract.ts`, `lib/headstone-store/pricing-slice.ts`        | Server-calculated amounts, catalogue quantities and matching quote, tax, PDF and checkout totals.                                                            |
| Saved designs       | `lib/canonical-design-source.ts`, `lib/saved-design-loader-utils.ts`, `app/api/projects/`                | Canonical and legacy coordinates, ownership checks and timestamp-guarded asset updates.                                                                      |
| Delivery            | `app/contact/`, `lib/email/`, `docs/operations/`                                                         | Separate project persistence, file uploads, SMTP acceptance and actual inbox delivery when troubleshooting.                                                  |

## Designer contracts

**Product flow.** Select Product starts a fresh design and clears the previous local draft. Shape and template galleries lead into the editable scene. Changing a template within a project preserves the selected product and shape. Test both a fresh start and reopening an existing design.

**Catalogue.** The 2026 public picker exposed 16 products. Headstones use IDs `1, 4, 22, 23, 124`, plaques `5, 30, 32, 34, 52`, full monuments `100, 101`, pet memorials `8, 9, 135` and urns `2350`. Product `103` is an additional routed Polish double-monument demonstrator, excluded from the public picker. Its multi-tablet personalisation and ordering remain incomplete.

**Dimensions.** Store physical dimensions in millimetres. Convert to metres at the scene boundary and respect local mesh scale. Use `lib/unit-system.ts` for display. The designer shows imperial units for USD and metric for other currencies. Cemetery selection is optional. Reference guidance does not resize a memorial. Preserve explicit fit and undo for compatible presets.

**Geometry and assets.** Keep the mesh stable during material changes. Clone shared texture maps before configuring sRGB and repeat wrapping. Dispose owned resources on cleanup. Preserve `scene.coordinateSystem` when importing legacy designs. Check text, images, motifs and additions on the intended surface after resizing and reloading. Use catalogue decorations in renders and keep customer inscriptions out of public metadata.

## Full Monuments · Custom Projects

Open **Select Shape → Custom Projects → Pediment & Twin Pillars** under Laser-Etched Black Granite (`100`) or Traditional Engraved (`101`). Both development and production builds include the category by default. Choosing a template opens **Select Size** with overall width, length and height. The separate Custom tab accepts SVG uploads. The hidden Polish demonstrator (`103`) is independent of the DWGs.

- `lib/monument-construction.ts` resolves `pediment-single` revision 1. The optional `construction` snapshot stores overall width × length × height in millimetres, initially 895 × 2435 × 1600. Derive surface dimensions from these values. Preserve legacy SVG saves and clear construction when switching to a standard shape.
- `components/three/headstone/StructuralStones.tsx` renders the structure. Keep the existing tablet editor, `FullMonumentFit` camera transitions and 3D Additions. Preserve accessory instance IDs, mounting surfaces, offsets and purchasable sizes.
- The editor and server use the catalogue models in `lib/check-price-calculations.ts`. Charge the tablet and each pillar as Headstone, the plinth and pediment as Base, and the ledger and kerbset by actual width. Keep drawings and identifying details in ignored `private/dwg/`.

Changing length alone does not affect the width-based rates. The pilot uses the standard purchase flow. Live payment, mounting, drilling and fabrication tolerances remain unverified. After the build and commit, choose a DWG with two independently editable tablets. Verify per-tablet content, selection, resizing and save/reopen before adapting further drawings. See the [assembly plan](docs/implementation/full-monument-assemblies.md).

### Production build checklist

1. Review `git status --short`. Run the release checks below. Keep the separate TypeScript check because `next.config.ts` sets `ignoreBuildErrors: true`.
2. Build and start the app locally in PowerShell. No feature flag is required.

```powershell
pnpm build
if ($LASTEXITCODE -eq 0) { pnpm start -p 3100 }
```

3. Wait for the production server on port 3100. In a second local PowerShell window, target that server explicitly so Playwright does not reuse the development server on port 3000.

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:3100'
pnpm exec playwright test tests/e2e/monument-construction.unauth.spec.ts --project=api-unauth --workers=1
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

4. Repeat cold loads and check the browser console for the intermittent `Invalid or unexpected token` error seen in development. If it recurs, record the failing script URL and response. Check ledger inscription alignment at an oblique angle, double-click on empty scenery, resize, save/reopen, quote and PDF totals, then switch to a standard shape.
5. Once checks pass, review the diff and commit the verified changes locally. Include the new source files, tests, SVG and both preview directories. Keep private drawings, temporary captures in `tmp/` and unrelated changes out of the commit.

## Release checks and outstanding work

```sh
pnpm type-check
pnpm lint
pnpm format:check
pnpm test
pnpm exec playwright test --project=visual-mobile --grep @smoke
pnpm build
```

For designer changes, check desktop and mobile, both themes, a rendered WebGL frame, product switching, personalisation, quote and save/reopen. For gallery changes, run `pnpm designs:manifests:check`. Keep large static galleries out of serverless function traces and review build memory before changing Webpack settings.

[Business health](.github/workflows/business-health.yml) checks the homepage every 15 minutes, broader journeys every six hours and the full suite at 03:07 UTC. Run **Actions → Business health → Run workflow → full** on `main` to repeat it. Match both workflow images to the installed Playwright version. The delivery check intercepts saves and uses disposable PostgreSQL and SMTP capture. Live inbox delivery needs separate verification.

**Carry forward.** Review slow 3D preview timings before changing warning thresholds. Reconcile older backlog items with December evidence. Track outstanding gallery approvals, Terms review and mailbox consolidation in the backlog. Historical checkboxes are context.

## 2027 status log

Add the newest dated entry directly below this heading. Record the decision, affected paths, checks run, deployment status and unresolved risks. Link detailed investigations separately.

### 21 December 2026 · Custom Projects in production builds

Removed the development-only gate in `lib/monument-construction.ts` and `app/select-shape/_ui/ShapeSelectionGrid.tsx` and the matching CI skip. The category and shape are available by default for products 100 and 101. TypeScript, a standard local production build and both Playwright scenarios on port 3100 passed. No deployment. Check the deployed revision after release.

### 21 December 2026 · Gallery, camera and editing

- `lib/studio-products.ts` and `components/designer/TemplateSelectionGallery.tsx` now select 24 WebP renders, 12 per style, under `public/images/template-previews/studio/{laser-monument,traditional-monument}/pediment-single/`. The category CTA in `app/memorials/[type]/page.tsx` reads “Design now”.
- `components/three/FullMonumentFit.tsx` frames the complete monument roughly 30% closer in Select Size. Double-clicking empty scenery clears selection and restores the overview. `HeadstoneInscription.tsx` and `ObjectSelectionBox.tsx` use local units for the inscription controls so they stay aligned on the horizontal ledger.
- The full unit suite passed 216 tests after pricing changes. After gallery and camera changes, TypeScript, 21 focused unit tests and both desktop and mobile Playwright scenarios passed locally. Full lint and a fresh full suite remain pending. No deployment.

### 21 December 2026 · Custom Projects pricing

Pediment & Twin Pillars uses seven catalogue lines in both styles. The default construction is AUD 11,481.35 before tax and AUD 12,629.49 including tax. Local only. Unit checks cover both catalogues, resizing, server totals and PDF line items. Live checkout and fabrication remain unverified.

### 20 December 2026 · Baseline for 2027

Integrated the first construction into Select Shape and the existing designer for products `100` and `101`. Local only, no deployment. TypeScript, targeted ESLint, 215 unit tests and both browser scenarios passed. Checked desktop and mobile framing and confirmed that changing width to 995 mm updated both quote dialogs. A local page load intermittently reported `Invalid or unexpected token` during retesting. Recheck on a clean preview build.

Run `pnpm exec playwright test tests/e2e/monument-construction.unauth.spec.ts --project=api-unauth --workers=1` against the pilot to repeat the two browser scenarios.
