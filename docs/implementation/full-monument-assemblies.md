# Full Monuments · audit and proposed assembly support

20 December 2026 · Engineering decision record for the 2027 handoff. Static review of the local working tree plus targeted tests. No production change.

## Local pilot

In development, open Select Shape → Custom Projects → Pediment & Twin Pillars for product 100 or 101. For a preview build set `NEXT_PUBLIC_MONUMENT_PILOT=1` at build time. Leave it unset for normal production builds. Source drawings stay in `private/dwg`.

The pilot stores `pediment-single` revision 1 and overall dimensions in millimetres. It uses the existing tablet editor and additions. On 21 December the pilot adopted per-component catalogue pricing. Independent editing of multiple faces remains open.

Run `tests/e2e/monument-construction.unauth.spec.ts` with the api-unauth Playwright project to check both entry paths and quote dialogs.

## Decision

Offer the same construction as a shape under **100 Laser-Etched** and **101 Traditional** in the existing **Select Shape** gallery. Continue to Select Template and the current designer. The product owns engraving, allowed materials, artwork and commercial rules. The selected shape can additionally specify a construction. Keep existing SVG shapes and hidden product 103 working as today. The Polish demonstrator was developed independently of the DWGs.

Start with the single monument with a pediment and two pillars. It tests structural dimensions, a recessed inscription face, a ledger and independently mounted additions without first solving every family layout. A second pilot with two independently editable faces must pass before generalising to the other drawings.

**Scope.** The gallery and catalogue work is small. The main work is coordinating dimensions, mounting surfaces, persistence and pricing. A separate editor, extra product IDs, browser DWG reader and a rewrite of the standard renderer are unnecessary. Retain the local prototype as reference during development. Its independent canvas, quote parameters and product-picker branch are outside the accepted design.

## Findings in the current implementation

| Area | Observed behaviour | Implication |
| --- | --- | --- |
| [Shape page](../../app/select-shape/page.tsx) and [grid](../../app/select-shape/_ui/ShapeSelectionGrid.tsx) | The page asks for up to 100 shapes. The grid deduplicates by image, filters by category, sets an SVG URL and advances to templates. Product presets can bypass the click handler. | Merge eligible construction cards into the existing results before search, counts and filtering. Handle presets and ordinary clicks through the same transition. |
| [XML parser](../../lib/xml-parser.ts) and catalogues [100](../../public/xml/catalog-id-100.xml), [101](../../public/xml/catalog-id-101.xml) | Each XML contains 40 full-monument shape records and 39 distinct URLs. Shapes 206 and 211 share the image path ending in 206.png. The parser reads stand, table, kerb and lid. | Image paths and names cannot reliably identify constructions. XML entries alone do not populate this gallery. |
| [Product selection](../../lib/headstone-store/product-selection-slice.ts) and [appearance](../../lib/headstone-store/product-appearance-slice.ts) | Selection starts from the first catalogue shape. Setting an SVG attempts a filename match and updates tablet width and height. | Apply a whole construction after the matching catalogue resolves. Do not rely on sequential SVG and size setter calls. |
| [Configuration](../../lib/headstone-store/product-configuration-slice.ts), [constants](../../lib/headstone-constants.ts) and [size panel](../../components/designer/navigation/SelectSizePanel.tsx) | Standard setters couple widths, heights and depths with fixed offsets and clamps. The panel and store allow 3000 mm kerb depth and 2900 mm ledger depth. The 100/101 XML kerb maximum is 2400 mm. | Resolve dimensions per construction. Raising a global maximum would leave incorrect joints and slab sizes. |
| [Assembly](../../components/three/headstone/HeadstoneAssembly.tsx), [scene](../../components/three/Scene.tsx) and [camera](../../components/three/FullMonumentFit.tsx) | One standard upright, base, ledger and kerbset. The Polish branch uses a product-level assembly marker. Foundation placement and pivot use standard depth assumptions. | Dispatch by selected construction inside the existing group. Use resolved bounds for the foundation and camera. Keep the 103 branch isolated. |
| [Ledger content](../../components/three/headstone/LedgerSurfaceContent.tsx), [addition model](../../components/three/AdditionModel.tsx) and [saved types](../../lib/project-schemas.ts) | Content targets headstone, base or ledger. Additions use targetSurface. The kerbset is a size/selection target. Ledger content uses one mesh reference. | Two tablets or ledgers need distinct face IDs and local coordinate frames. Repeating a renderer without changing filtering would duplicate content. |
| [Templates](../../lib/designer-templates.ts) and [gallery](../../components/designer/TemplateSelectionGallery.tsx) | Products 100 and 101 use different template families. Preview lookup also considers shapeUrl. | Resolve layout against the usable face of the selected assembly. Provide an accurate preview or an explicit blank layout. |
| [Serializer](../../lib/project-serializer.ts), [local drafts](../../lib/use-local-design-draft.ts) and [save](../../lib/save-designer-project.ts) | Snapshot version 1 stores shapeUrl, fixed component dimensions and material URLs. Restore can reuse current store values. Save compares snapshots while preparing a screenshot. | Persist construction inputs and face references. Clear stale selections even when restoring another project for the same product. |
| [Price calculation](../../lib/check-price-calculations.ts), [estimate](../../lib/estimated-design-pricing.ts), [server quote](../../lib/server/design-pricing.ts) | Shape lookup uses exact URL equality with first-shape fallback. The two stone lines for ledger and kerbset use catalogue initial widths or upright width. Actual ledger and kerb dimensions are absent from the shared input. | A new structure could receive a plausible standard estimate. Existing commercial rates and their intended basis require separate confirmation. |
| [Projects](../../app/api/projects/route.ts), [orders](../../app/api/orders/route.ts) and [Stripe](../../app/api/checkout/stripe/route.ts) | Project save passes estimated amounts to summaries and email. Order creation recalculates from saved state. Stripe reads a pending order. | Enforce the pricing decision before creating an order. Also handle saved designs, shared links, PDFs, email and reorder paths. |

## Worked example · why the shape needs a construction

Dimensions below are millimetres. The local [reference model](../../lib/monument-lp.ts) represents ten structural parts and three accessories. The second set of solids in the source is an exploded drawing. Count each installed part once. The original measurements are the baseline. The resizing formulas are design proposals inferred from one example.

| Property | Single pediment pilot | Standard setter behaviour |
| --- | --- | --- |
| Outside width × length × height | 895 × 2435 × 1600 | Several controls drive linked dimensions |
| Ledger width | 795, inset 50 per side | Kerb width minus 200 before minimum clamps gives 695 |
| Ledger length | 2090, front margin 45, plinth depth 300 | Setting kerb depth to 2435 produces 2335, an excess of 245 |
| Tablet width × height × thickness | 595 × 1000 × 50 | Setting upright width also changes the base, ledger and kerb widths |
| Upright | Two 100 × 280 pillars, tablet recessed 230 behind their fronts, cap 70 at eaves and 200 at ridge | A change of silhouette alone cannot express these parts |

For overall W, L, H, derive the ledger as (W − 100) × (L − 345) × 50 and tablet as (W − 300) × (H − 600) × 50. Keep kerb height 300 and plinth thickness 100. At W = 995, expect ledger width 895 and tablet width 695. Pillars retain their section. The stone cap spans the outer width. Existing prototype slider limits, edge details, fixings, tolerances and structural feasibility have no manufacturing approval.

## Proposed contract

Keep one shared registry keyed by stable construction ID and revision. Store the product allowlist, defaults, permitted dimensions, material slots, part builders, usable faces and pricing policy once. Resolve the product-specific options from its existing catalogue. A gallery card references the registry by ID. Images, CAD filenames and translated labels are presentation data.

Example of the **optional** snapshot field for the first pilot, independent of the existing snapshot version:

```json
{
  "construction": {
    "id": "pediment-single",
    "revision": 1,
    "dimensionsMm": { "width": 895, "length": 2435, "height": 1600 },
    "materialOverrides": {}
  }
}
```

- **Inputs.** Product ID remains on the existing snapshot. Material overrides map stable part or group IDs to allowed catalogue finish IDs. Resolve part override → group override → product default, subject to product restrictions. Retain shapeUrl for its original SVG purpose. Clear obsolete SVG state when entering an assembly that has no SVG.
- **Resolver.** A pure shared function takes product, construction and validated inputs. Return parts, local transforms, usable faces, material assignments, overall bounds and bill of materials, or explicit validation errors. The same calculation feeds editor, preview and server. Persist only editable inputs and content. Ignore client-supplied derived costs, meshes or quantities.
- **Units.** Keep design dimensions in mm. In the pilot frame x goes right, y goes from foot to head, z goes up. In a centred Three.js group use (x − W/2, z, L/2 − y) / 1000 exactly once. Apply the existing scene placement at the parent. Do not also apply the standard ledger offset. Compute full and selected bounds after transforms.
- **Faces.** Give each permitted face a stable ID such as tablet.main.front or ledger.main.top, owning part ID, origin, orthonormal local axes, outward normal, usable outline, exclusions and allowed content. A pair of tablets exposes tablet.left.front and tablet.right.front. Three.js refs live only in the mounted scene. Use actual surfaces for raycasts and maintain existing group names for fitting.
- **Placement.** Keep the existing instance ID, size variant, target role and offset semantics. Add optional surfaceId to each saved placement including motif and addition offsets. For new faces convert existing offsets through an adapter to local millimetres. Anchor text to the usable region, keep physical accessory sizes, and validate footprints, gaps and collisions after resizing. Flag invalid placements before committing a change. Never copy a name onto a second tablet implicitly.
- **Additions.** The pair of vases and holder are optional instances. Use the existing catalogue and generated sizes. A replacement model requires an explicit selection. An unmatched accessory stays unavailable pending a catalogue entry. Exclude these from structural quantities to avoid double charging.

### Transitions and compatibility

1. Wait for the selected product to be ready and reject stale catalogue responses. Validate the choice and commit its ID, defaults, compatible materials and initial target together. The standard path clears the optional construction field. Use the same logic for presets, reset, undo where supported and cemetery-driven changes.
2. On switching 100 ↔ 101 with an existing design, retain compatible construction inputs. Preview incompatible finishes, artwork or placements before conversion. Cancel leaves the previous design intact. Preserve the existing fresh-start behaviour of Select Product.
3. For old snapshots with no construction, clear any active assembly and use original role-based rendering. For a known construction, validate the revision and resolve before applying content. Map missing face IDs only when a role has exactly one compatible face. Ambiguous, unknown or retired references require recovery with the original snapshot preserved. Block ordering and silent fallback to the first XML shape.
4. Test reading and writing the extra fields through local drafts, account, share, creator copies and admin reopen. Check older clients preserve them before enabling writes. If they strip data, introduce an explicit compatible reader and version gate before rollout. No bulk rewrite of legacy projects is planned.

### Commercial boundary

For revision 1, use the product 100 or 101 Headstone model separately for the tablet and each pillar. Apply Base to the plinth and pediment separately. Use the actual ledger and kerbset widths for their respective models. Length alone does not affect the price. Round each stone line to cents and apply the existing 10% tax to the subtotal.

The server reconstructs the dimensions before quoting. Missing construction data or an unsupported revision prevents checkout. Accessories and personalisation use the existing designer rules.

## Delivery sequence and acceptance

| Step | Scope | Exit check |
| --- | --- | --- |
| 1 · Establish baseline | Capture representative 100/101 saves, quotes, screenshots and one hidden 103 fixture. Separate the local standalone experiment from reusable geometry. | Standard designs reopen unchanged. No public 103 card or additional editor. |
| 2 · Internal pilot | Add the resolver and revisioned snapshot reader, component pricing and one gated gallery card in each style. Start at the measured size. | Same shape appears exactly once in both styles and nowhere else. It opens the normal template step and mounts in the existing canvas. Unsupported revisions cannot order. |
| 3 · Edit and save | Connect size, materials, template, inscription, portrait, motif and addition panels. Update camera, screenshot readiness and cemetery fit checks. | Both styles round-trip a populated design, including a ledger addition. Resize, switch shape, cancel conversion and reopen without shifted, missing or duplicated content. |
| 4 · Multi-face proof | Add a second verified drawing with two independent faces. Test names, portraits, additions and face selection. | Editing or deleting content on one face leaves the other unchanged after save, share, restore and resize. |
| 5 · Release by construction | Verify each remaining drawing independently, approve public names and previews, validate commercial policy. | Desktop and mobile journeys pass in both themes. Turning off new selection preserves existing project reads. No private source files or identifying details are published. |

**First implementation task.** Create the measured resolver fixture and tests before exposing any card. Include the 895 and 995 width cases, invalid dimensions, a stale product response, unknown revision, duplicate face IDs and a legacy project restored after a custom one. Defer any global changes to standard sizing or pricing.

## Verification record

Six existing Vitest files passed locally, 52 tests total. This checks baseline behaviour and reference arithmetic. It does not establish an integrated DWG journey, fabrication readiness or production pricing.

```sh
pnpm exec vitest run tests/unit/monument-lp.test.ts tests/unit/estimated-design-pricing.test.ts tests/unit/save-designer-project.test.ts tests/unit/studio-templates.test.ts tests/unit/xml-parser-price.test.ts tests/unit/standard-memorial-sizes.test.ts
```

For implementation, extend the existing template, draft-start and size-framing Playwright suites under [tests/e2e](../../tests/e2e/). Compare both product flows at 390 and 1440 px, test direct order denial with an isolated database, and run the [standard release checks](../../starter.md#release-checks-and-outstanding-work). Keep drawings and customer data outside test fixtures.
