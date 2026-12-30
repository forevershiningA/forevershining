# Forever Shining | 2027 engineering handoff

Updated 30 December 2026. **Product and template carousels, shape selection and size controls.** The production branch is `upgrade/nextjs-16`. Confirm the deployment for this commit and verify [forevershining.org](https://forevershining.org/) before treating it as live. The .com migration remains pending.

**Next session — My Account.** Start at `app/my-account/page.tsx`. Review the existing signed-in and guest flows for saved designs, quotes, orders and account details. Prioritise reopening a saved design with its preview, personalisation and price intact. Check ownership and sign-in redirects on desktop and mobile. Run the [release checks](#release-checks-and-outstanding-work) after changes. Keep deployment separate.

**Public site follow-up.** Investigate mobile LCP (3.4 s) and variation in blocking time. Check video playback, deferred MP4 requests, filters, transcripts and designer links on live mobile and desktop browsers. The automated video checks below ran against a local production build.

Run the [production build checklist](#production-build-checklist) for Twin Gable selection, camera reset and authenticated save/reopen before importing another DWG. Review [domain readiness](docs/operations/domain-readiness.md) for historical reset email copies and builder memory before the .com migration.

[2026 archive](STARTER_2026.md) · [Active backlog](docs/backlog/current.md) · [Business health](docs/operations/business-health.md) · [CI](.github/workflows/ci.yml)

## Start here

Forever Shining combines a public memorial catalogue, a browser-based 3D designer, saved projects, quotes and orders. Customers can start from a product or personalise a published design. Keep the same design state across editing, preview, pricing and save/load.

- **Production** runs at [forevershining.org](https://forevershining.org) on Vercel project `forevershiningas-projects/forevershining`. Pushes to `upgrade/nextjs-16` triggered production as recently as 27 December. Verify the production branch before pushing or running branch-specific checks.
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

**Product flow.** Select Product clears the previous local draft. Standard products open Select Template (`?setup=1`) → Select Shape (`?template=<id>` or `?template=blank`) → Material when supported → Size. Apply the layout after choosing the outline. Direct shape links, architectural models and template changes within an existing project retain their separate flows. Test both a fresh start and reopening an existing design.

**Catalogue.** The 2026 public picker exposed 16 products. Headstones use IDs `1, 4, 22, 23, 124`, plaques `5, 30, 32, 34, 52`, full monuments `100, 101`, pet memorials `8, 9, 135` and urns `2350`. Product `103` is an additional routed Polish double-monument demonstrator, excluded from the public picker. Its multi-tablet personalisation and ordering remain incomplete.

**Dimensions.** Store physical dimensions in millimetres. Convert to metres at the scene boundary and respect local mesh scale. Use `lib/unit-system.ts` for display. The designer shows imperial units for USD and metric for other currencies. Cemetery selection is optional. Reference guidance does not resize a memorial. Preserve explicit fit and undo for compatible presets.

**Geometry and assets.** Keep the mesh stable during material changes. Clone shared texture maps before configuring sRGB and repeat wrapping. Dispose owned resources on cleanup. Preserve `scene.coordinateSystem` when importing legacy designs. Check text, images, motifs and additions on the intended surface after resizing and reloading. Use catalogue decorations in renders and keep customer inscriptions out of public metadata.

## Architectural Monuments

In the local working tree, open **Select Product → Architectural Monuments**. Choose **Pediment & Twin Pillars** (`/pediment-twin-pillars`) or **Twin Chapel** (`/twin-chapel`), then **Finish → Template → Material (when available) → Size**. Both use Laser-Etched Black Granite (`100`) or Traditional Engraved (`101`). The standard Full Monuments shape gallery retains custom SVG uploads. Legacy `?shapeId=` links for these assemblies redirect to the template gallery with `?construction=`. Keep the Twin Gable assembly ID `twin-gable` for existing designs. The hidden Polish demonstrator (`103`) remains independent.

**Geometry and persistence.** `lib/monument-construction.ts` resolves both revision 1 assemblies from `construction.dimensionsMm`. Derive the editable surfaces from the overall dimensions. Preserve legacy SVG saves and clear `construction` when switching to a standard shape. Keep drawings and identifying details in ignored `private/dwg/`.

| Shape                   | ID                | Default width × length × height (mm) | Editable surfaces                     |
| ----------------------- | ----------------- | ------------------------------------ | ------------------------------------- |
| Pediment & Twin Pillars | `pediment-single` | 895 × 2435 × 1600                    | Tablet, base, ledger                  |
| Twin Gable              | `twin-gable`      | 2700 × 2465 × 2633                   | Two tablets, shared base, two ledgers |

**Twin Gable controls.** Select a tablet or ledger directly in the scene. The designer has no Left side or Right side buttons. `StructuralStones.tsx` and `HeadstoneAssembly.tsx` call `selectTwinSide` in `lib/headstone-store.ts`. Preserve `construction.activeSide`, `construction.rightItems`, accessory instance IDs, mounting surfaces, offsets and purchasable sizes through resize and reload. Double-click empty scenery to clear selection and restore the opening Select Size framing, including from Select Material.

**Pricing.** The editor and server share `lib/check-price-calculations.ts`. Charge each tablet and support as Headstone, the plinth and upper stonework as Base, each ledger by its own width and the kerbset once by overall width. Length alone does not affect width-based rates. Only Twin Gable extends the outer linear catalogue tiers beyond their limits. Its six supports form one quote line and the cornice, gables, roof and cross form another. Both models use the standard purchase flow. Live payment, mounting, drilling and fabrication tolerances remain unverified. See the [assembly plan](docs/implementation/full-monument-assemblies.md).

### Production build checklist

1. Review `git status --short`. Run the release checks below. Keep the separate TypeScript check because `next.config.ts` sets `ignoreBuildErrors: true`.
2. Stop any previous local preview on port 3100 before rebuilding. The following PowerShell commands reproduce the 24 December .org build with an 8192 MB Node heap. The standard `pnpm build` script sets its own 5120 MB limit. Choose the intended origin before building.

```powershell
$env:NEXT_PUBLIC_SITE_URL = 'https://forevershining.org'
$env:NODE_OPTIONS = '--max-old-space-size=8192'
pnpm exec next build --webpack
if ($LASTEXITCODE -eq 0) { pnpm start -H 127.0.0.1 -p 3100 }
```

3. Wait for the production server on port 3100. In a second local PowerShell window, target that server explicitly so Playwright does not reuse the development server on port 3000.

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:3100'
pnpm exec playwright test tests/e2e/home-accessibility.visual.spec.ts tests/e2e/home-interactions.visual.spec.ts --project=visual-mobile --workers=1
pnpm exec playwright test tests/e2e/monument-construction.unauth.spec.ts --project=api-unauth --workers=1
pnpm exec playwright test tests/e2e/price-summary.unauth.spec.ts tests/e2e/designer-navigation.unauth.spec.ts tests/e2e/designer-templates.unauth.spec.ts tests/e2e/designer-draft-start.unauth.spec.ts --project=api-unauth --workers=1
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

4. Test cold loads, then select each tablet and ledger directly. Compare the opening view with the view after double-clicking empty scenery from a close-up in Select Material. Check ledger lettering at an oblique angle. Resize a two-person template, save it while signed in, reopen it and confirm that names, photos and additions remain on their assigned sides. Compare quote and PDF totals, then switch to a standard shape.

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

### 30 December 2026 · Catalogue galleries and size controls

- **Galleries.** Product and template pickers share `components/designer/GalleryCarousel.tsx` with three desktop cards per row. Templates can appear in several categories. Count unique layouts across the one and two person rows. Select Shape uses plain outlines, including the shape shown on the template card. All 71 laser headstone shapes remain available. See `lib/designer-templates.ts` and `lib/laser-template-layouts.ts` for layout fitting.
- **Size.** `StandardSizePresets.tsx` starts collapsed. Expand Standard sizes before selecting a headstone or base preset. The scene summary shows the shape and dimensions in bold.
- **Checks.** TypeScript, 19 focused unit tests and targeted Playwright checks passed locally during development. Chromium checks covered desktop and mobile carousels, filters, blank designs, Rose Garden Heart on Serpentine and market presets. These checks included separate local scene changes. Verify the production build, authenticated save/reopen and visual fit on unusual outlines. Deployment pending at commit time.

### 29 December 2026 · Photographic laser templates and desktop Steps

- **Gallery.** Product 4 offers Still Waters and Wings of Peace on Serpentine (shape 10), plus Rose Garden Heart and Rose Garden Heart Premium on Heart (38). Both galleries now have 14 cards. The Laser art filter selects the photographic layouts. See `lib/laser-template-layouts.ts`, `lib/designer-templates.ts`, `lib/laser-etching.ts` and `scripts/capture-laser-gallery.ts`.
- **Editing.** Add Photo on Still Waters opens the granite portrait workflow. The sample portrait appears only in the gallery. Select the landscape in Images to change its scene or intensity. `LaserEtchingMaterial.tsx` renders monochrome coverage from catalogue photos and existing Additions renders. These layers use Granite Image (21) with the existing zero charge. Confirm physical engraving quality and commercial terms before promising a finished result.
- **Navigation.** Desktop Steps expands Design and Personalisation. Price and save stay accessible when the scene is ready. Select Template now opens Material when supported and Size otherwise, including blank layouts. Back to Design still goes to the menu. The Size panel adapts to laptop heights.
- **Verification.** TypeScript, 18 focused unit tests and two gallery Playwright tests passed locally. Chromium checks included 1366×768 and 1440×900, mobile navigation, a mocked portrait upload, WebGL landscape replacement and intensity controls. Snapshot round trips were tested in memory. Targeted ESLint reported warnings only. Check authenticated save/reopen, real uploads, pricing and the production build. Deployment status pending at commit time.
- **Local work.** Separate product and shape picker edits, main menu summaries, scene tools, dimension guides and granite loading changes remain in the working tree. Local checks included these edits. Review them separately before publishing.

Add the newest dated entry directly below this heading. Record the decision, affected paths, checks run, deployment status and unresolved risks. Link detailed investigations separately.

### 28 December 2026 · Granite slabs and architectural studio lighting

- **Materials.** The 30 named stone swatches in `lib/granite-slab-names.json` have 90 WebP files in `public/textures/forever/slabs/` (about 197 MB total). Append names to preserve generation seeds. Run `node scripts/generate-granite-slabs.mjs Paradiso` followed by `node scripts/generate-granite-detail.mjs Paradiso` to rebuild one material. Omit the name in both commands to rebuild all. Directional samples retain their vein orientation. Relief and roughness are visual estimates.
- **Rendering.** `lib/granite-slabs.ts` resolves catalogue URLs at render time. A slab spans 2.8 m. Compact or coarse-pointer devices use 2K, other screens use 4K. Uprights and bases also use 1K detail maps. Keep saved material URLs unchanged. Laser black retains its flat swatch outside the 3D studio. Check GPU memory after switching several materials on a phone.
- **Designer.** `Scene.tsx` and `StudioLighting.tsx` use diffuse rear fill for architectural constructions to reduce glare on ledgers. `lib/monument-construction.ts` centralises both model definitions. Ascending Rails remains a private study. `HomeMemorialCarousel.tsx` emphasises product names.
- **Verification.** TypeScript and all 292 unit tests passed locally. Targeted ESLint reported warnings only. Chromium checks covered desktop Paradiso, mobile Glory Black and rotated views of Twin Chapel and Pediment & Twin Pillars. Recheck the mobile price overlay on heart shapes, authenticated save/reopen and the production build. Deployment confirmation is pending at commit time.

### 27 December 2026 · Public site release and mobile audit

- **Published changes.** `0d24822e21` made the Warm Stone carousel the default. `dd1c097ba2` updated all 11 video guides, posters and recording scripts. Verified the deployed MP4 sizes and poster contents against local files. `f9fb957067` normalised formatting and excluded private DWG inspection files from lint and formatting checks.
- **Header and hero images.** `bc52a46b2c` aligned the homepage logo with category pages and preserved scroll position when switching categories. `MemorialFlagshipCard` now uses `StudioProductImage` on `/memorials` and all five product categories. Live desktop navigation from the homepage to Headstones kept the 96 px logo and scroll position at zero. The Warm Stone image loaded.
- **Local verification.** TypeScript, ESLint, Prettier and all 230 unit tests passed on the final runs. The Webpack production build generated 121 static pages. On port 3127, five mobile smoke tests and six homepage and video tests passed. Checked 25 memorial URLs at 390 and 1440 px for successful responses, a single H1, header imagery and horizontal overflow. Reviewed all six hero layouts. The temporary server was stopped.
- **Production Lighthouse.** Three fresh mobile Chrome runs on .org scored 86, 85 and 75 for performance. Median performance improved from 76 on 24 December to 85. Median TBT fell from 1,190 ms to 320 ms (240, 320 and 680 ms). LCP was 3.4 s and CLS was zero in each run. Accessibility, Best Practices and SEO scored 100 throughout. Use installed Chrome for comparison. Bundled Chromium aborted the document request and produced no valid scores.

### 27 December 2026 · Warm Stone homepage and catalogue monitoring

- **Homepage.** The selected B design is now the default at `/`. The preview query switch was removed. No traffic split or conversion experiment ran. `app/_ui/HomeSplash.tsx` and `HomeMemorialCarousel.module.css` use the Warm Stone backdrop. The first slide uses `public/visuals/home-carousel/twin-chapel.webp` with transparency. The other ten use SVG outlines from `app/_ui/memorial-masks.ts`. Recheck those outlines if replacing or recropping a 4:3 source.
- **Layout.** The price wrapped below the Engraved Stone Memorial Plaque title, adding 32 px at 1440 px. `HomeMemorialCarousel.tsx` stacks captions in one grid cell and loads only the active image. All 11 slides held the same hero height at each tested width (320, 390, 1024 and 1440 px). The height regression in `tests/e2e/home-interactions.visual.spec.ts` and both theme accessibility checks passed on the local production build.
- **Monitoring.** [9e6c928232](https://github.com/forevershiningA/forevershining/commit/9e6c928232732a2e9e4b09a04b2988de7494c32c) was pushed to `main` for scheduled Business health checks. This branch carries the same catalogue assertion in `tests/health/public.spec.ts` for 16 standard products plus Pediment & Twin Pillars and Twin Chapel. All eight hourly checks passed locally against .org. Verify the subsequent scheduled runs and the quote dialog name on `main` before the next full run.

### 26 December 2026 · Local designer and catalogue changes

The working tree on `upgrade/nextjs-16` is based on `2e1e04b1f5`. No checkpoint commit, push or deployment was made. Review new untracked files alongside tracked changes. The development server used port 3001 during the latest checks.

- **Catalogue.** Homepage and product cards use Warm Stone imagery. `lib/architectural-monuments.ts`, `app/_ui/MonumentFinish.tsx` and `lib/server/product-pricing.ts` provide the two model entries, finish selection and starting prices. `components/designer/TemplateSelectionGallery.tsx` adds counted filters, full-card selection and a current-template indicator.
- **Designer.** The navigation and editing panels were restyled. Save Design and Check Price appear once the interactive Three.js scene is visible. Keep them hidden in pickers and during cropping. `ImageSelector.tsx`, `useImageCropState.ts` and `CropCanvas.tsx` now provide reset, pinned actions and a larger mobile preview.
- **Price Summary.** `components/designer/quote/CheckPricePanel.tsx` fixes a stale mount flag that could discard image prices. Missing prices are explicitly excluded from a partial estimate. Continue Designing closes the dialog and Save Design uses the existing save workflow. `tests/e2e/price-summary.unauth.spec.ts` checks the AUD 816 increase for a 240 × 300 mm ceramic photo and an unavailable image catalogue.
- **Verification.** TypeScript passed. Targeted ESLint checks found no errors, with warnings in scene and crop code. Targeted Playwright checks passed across the session for both models and finishes, template selection, navigation and pricing. Two desktop navigation checks passed on rerun. Desktop and mobile crop checks used a mocked upload endpoint. The full lint and test suites, production build, real upload and authenticated save/reopen still need verification on the combined changes.

### 25 December 2026 · Homepage and video guides in production

Vercel deployment `dpl_DZYYSdBYPARvc8L6aNsp8jzDnvkZ` reached **Ready** for `2e1e04b1f5` and received the `forevershining.org` alias. Production HTTP checks returned 200 for `/` (eight video cards), `/memorials/video-guides` (eleven cards) and `/memorials/video-guides/position-inscription` (video player). A byte-range request for the inscription MP4 returned 206. Live browser playback and post-release Lighthouse measurements remain unverified.

The homepage keeps Twin Chapel first, shortens the mobile header and product cards, moves reviews above the tutorials and shows four installation photos. Popular shapes moved to `/memorials/headstones`. The AI prompt, FAQ and consultant contact follow the gallery.

**Video workflow.** See [video guide operations](docs/operations/video-guides.md). Edit the ordered publication list in `scripts/video/guides.mjs`, run `pnpm video:guides` and verify with `pnpm video:guides --check`. Commit the generated `app/_internal/video-guides.json` with scenarios, MP4s and WebP posters. Unlisted files under `public/videos/social/` remain accessible by direct URL. Social captures use USD. The old desktop inscription recording and its letterboxed copy were removed.

**Local checks.** TypeScript, mobile accessibility in both themes and interaction tests passed during development. The video tests passed on rerun after an initial playback timeout. The final eleven-guide catalog passed the generator check. Repeat `pnpm exec playwright test tests/e2e/video-guides.visual.spec.ts --project=visual-mobile --workers=1` against a fresh build when changing the library.

### 24 December 2026 · Production release 0c35e11f29

Vercel deployment `dpl_GUTys13uM8h6JuhKe2DV4o2J7XDi` reached **Ready** and received the `forevershining.org` alias. This release published the homepage performance and accessibility changes, shared navigation and memorial guides described below. The local and GitHub branch heads matched after the push. The private Lighthouse report, temporary screenshots and `tmp/lh24/` stayed on disk and were excluded from the commit.

Public HTTP checks returned 200 for `/`, `/memorials/pricing` and `/memorials/buying-guide`. The two former URLs under `/designs/guide/` returned 308 to their corresponding new pages. Post-release Lighthouse results and authenticated designer checks remain pending.

### 24 December 2026 · Homepage carousel and font loading

`HomeSplash` passes slide data to `HomeMemorialCarousel`, which renders the active card and keeps alternate links in a noscript list. Reduced route prefetching and deferred the duplicate review track until near the viewport. In `app/layout.tsx`, Geist and Playfair Display use optional display across the site. Slow connections may keep fallback fonts for the current page view. Geist Mono loads on demand.

Local .org production build on port 3100, no deployment. Three clean mobile Chrome Lighthouse runs scored 95/89/93 with TBT 240/450/300 ms, CLS 0 and 626 KiB transferred. The third run warned about CPU speed. Compared with the preceding local build, requests fell from 75 to 39. The first run finished loading fonts after 8.9 seconds without shifting content. Check the deployed results and remaining framework startup work.

TypeScript, targeted ESLint, 107 static pages, four mobile accessibility and interaction checks passed. All 230 unit tests passed with two workers after a concurrent run hit a child process timeout. Verified 11 slides, links without JavaScript and delayed fonts at 320, 412 and 1440 px.

### 24 December 2026 · Homepage JavaScript and accessibility

`app/layout.tsx` now delegates navigation to `components/app-shell/ClientShell.tsx`. Its dynamic `RouteNavigation.tsx` skips the homepage so the editor store and design tree stay out of the initial scripts. Adjusted tutorial and footer contrast, social link names and product image sizes in `app/_ui`. No CSP changes or deployment.

Mobile Lighthouse 13.6 in clean Chrome measured 76 performance and 1,190 ms TBT on .org. Local .org production build on port 3100 measured 72/92/86 and 830/340/550 ms. Font requests took over eight seconds in the first run (CLS 0.155), then under 450 ms (CLS 0). All three local runs scored 100 for accessibility, best practices and SEO. Script transfer was 296,515 bytes locally and 1,167,639 on .org. Recheck after deployment under comparable conditions, especially cold fonts and framework startup.

The 8 GB heap Webpack build generated 107 pages. TypeScript, targeted ESLint, 230 unit tests and both mobile axe themes passed. Checked product selection, back navigation and the size panel with a canvas at 390 and 1440 px. Repeat authenticated designer checks before release.

### 24 December 2026 · Memorial catalog and guides

`app/memorials/page.tsx` now matches the category pages in both themes and features Twin Chapel. Chromium checks at 320, 390, 1024 and 1440 px found no horizontal overflow.

`/memorials/pricing` and `/memorials/buying-guide` share `app/memorials/_guide.tsx` and `lib/guide-seo.tsx`. Updated the sitemap, footer and design links. The old URLs under `/designs/guide/` redirect permanently via `next.config.ts`. Keep `/designs/guide/design-your-own` at its existing address. Local production checks confirmed both 308 redirects preserve query parameters and both destination pages return 200 with .org canonicals. No deployment.

### 24 December 2026 · Storefront copy and editable designs

Updated cemetery guidance, US terminology, product 101 copy and regional contact references in the homepage, contact and memorial pages. Local Chromium showed one visible FAQ on each of the headstone and full monument pages. Kept the FAQ structured data.

`lib/design-publication.ts` now excludes personalization holds from listings and sitemap. Direct detail URLs retain their previous access rules. Of 2,974 previously listed designs, 62 had product ID conflicts. All 2,912 remaining entries passed source readiness and route resolution checks in `tests/unit/storefront-catalog.test.ts`. Refreshing the source manifest updated 16 records without changing readiness. The design detail page also avoids repeating the product noun in legacy titles.

TypeScript, 230 unit tests and manifest checks passed locally. No deployment. See [storefront follow-up](docs/backlog/current.md#storefront-follow-up) for legacy mail, contact decisions, access checks and template review.

### 24 December 2026 · Homepage headings and US terminology

The homepage carousel calls the companion monument **Twin Chapel**. Keep the designer name **Twin Gable** and route ID `twin-gable`. The homepage now uses US memorial terminology and distinguishes choosing a product, browsing editable designs and viewing installation photos.

In `app/_ui/HomeProductSection.tsx` and `app/_ui/HomeGallery.tsx`, responsive font sizes and wider heading containers keep “Headstones, Plaques & Monuments” and “Headstone and Memorial Photo Gallery” on one line. The standalone gallery heading is unchanged. Local Chromium checks at 320, 375, 390, 640, 768, 1024, 1100, 1200 and 1440 px confirmed one line for both headings with no horizontal page overflow. No deployment.

### 23 December 2026 · Storefront migration rehearsal

See [domain readiness](docs/operations/domain-readiness.md) for P0 findings, email routing and release checks. Updated account and email handling, public estimates and service descriptions. The shared origin in `lib/site-url.ts` defaults to .org. No DNS, deployment or mailbox changes. The local .next production output targets .com for verification only. Rebuild before using it with a different origin.

TypeScript, 228 unit tests, local PostgreSQL and SMTP capture, and both storefront price scenarios passed. The local Vercel profile exhausted 5120 MB. With an 8192 MB Node heap it built all 107 static pages. Confirm builder capacity and investigate previous reset mail copies before release.

### 22 December 2026 · Twin Gable homepage carousel

`app/_ui/HomeSplash.tsx` shows Twin Gable first (1 of 11). The dedicated 1200 × 900 WebP at `public/visuals/home-carousel/twin-gable.webp` was rendered from `buildTwin(twinSize)` in `lib/monument-twin.ts`. The camera looks slightly down from the front right to match the other cards. The designer still uses its original front views.

`app/select-shape/_ui/ShapeSelectionGrid.tsx` handles `?shapeId=twin-gable`. TypeScript passed and local Chromium confirmed that the first slide opened the Twin Gable templates for product 100. These checks preceded the final image swap. The new render was visually inspected and its dimensions verified. Check the final crop on desktop and mobile before release. No deployment.

### 22 December 2026 · Twin Gable selection and camera

- Removed the side buttons from `components/designer/navigation/DesignerNav.tsx`. In desktop Chromium, clicking the right tablet and then the left selected the correct sides. Updated `tests/e2e/monument-construction.unauth.spec.ts` to check that the buttons are absent.
- `components/three/FullMonumentFit.tsx` reuses the Select Size framing on overview requests. `components/designer/selectors/MaterialSelector.tsx` keeps the material tab open without reselecting a stone. Development browser checks at 1440 and 390 px confirmed that the camera position and orientation matched the opening view after double-clicking the background.
- Local development only. Rerun the release checks and all four browser scenarios on a fresh build. The earlier passing build predates these changes. No deployment.

### 22 December 2026 · Twin Gable in Custom Projects

Products 100 and 101 use the shared designer. The earlier `/dev/twin-monument` prototype uses separate browser storage. Test customer workflows through Select Shape. To regenerate only the 24 Twin Gable previews, run the following in PowerShell.

```powershell
$env:STUDIO_SHAPE = 'twin-gable'
try { pnpm exec tsx scripts/render-studio-catalog.ts 100 101 }
finally { Remove-Item Env:STUDIO_SHAPE }
```

The default structure costs AUD 37,614.95 before tax and AUD 41,376.45 including tax. Both catalogues agreed with the server and PDF at the minimum, default and maximum sizes. TypeScript, 220 unit tests, targeted ESLint (warnings only), a production build and four Playwright cases on port 3100 passed locally before the later UI changes. The two-person layout retained separate names and dates after resizing to 2705 mm. No deployment.

**Development diagnostics.** Cold loads intermittently failed with `Invalid or unexpected token` in `/_next/static/chunks/app/layout.js`. Repeat HTTP 200 responses varied in length. Capture the failing response and compare it with a fresh load. The old `Twin Gable requires an individual quote` error came from an intermediate version. If it recurs, check the served bundle and reload the tab. A fresh product 100 session displayed the itemised quote.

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

Run `pnpm exec playwright test tests/e2e/monument-construction.unauth.spec.ts --project=api-unauth --workers=1` to repeat the four browser scenarios.
