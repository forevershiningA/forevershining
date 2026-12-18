# Follow-up test plan for Forever Shining

Prepared 2026-12-18. Use the [runbook](business-health.md) for environments, commands and report locations. The checks below are proposed work. Record results against the commit and deployed build tested.

## P0 — Next session

- [ ] **Confirm delivery of the personalised quote.** Check the existing message for `FS-3D-a5d1b59da7dc` before considering another send. Verify one inline preview, legible “ALEX MORGAN” lettering, the same design in the PDF, and AUD 2,392.20 + 239.22 = 2,631.42 in both formats. Record inbox placement and any clipping. SMTP acceptance alone leaves this item open.
- [ ] **Reproduce the full run.** With migrated local PostgreSQL, run `pnpm health:operations`, `pnpm health:delivery`, `pnpm health:live` and `pnpm health:designer`. Review the new capture in `test-results/FS-3D-*/`. Confirm that all checks pass, the JPEG and PDF show the same lettering and the catalogue includes 16 distinct products. Retain the report for the first failure if a retry passes.
- [ ] **Validate automation.** Once the workflow is available in GitHub Actions, dispatch `full`. Confirm that the disposable database migrates, the browser suite and delivery job both finish, and their HTML, XML, preview and PDF artifacts open. Check failure notifications with an isolated failing fixture. Review runner costs and the first scheduled runs on the default branch. Confirm zero external messages from scheduled runs.

## P0 — Before accepting orders on a migrated domain

| Scenario | Environment and procedure | Pass criteria |
| --- | --- | --- |
| Save, edit and reopen | Dedicated staging deployment with disposable accounts, private object storage and a mail sink. Save twice, finish the older upload last, then reopen in a fresh authenticated browser. | Latest design, dimensions, lettering, price, thumbnail and JSON agree. Previous uploads cannot overwrite them. A second account cannot read the project. |
| Price and PDF | Start with traditional headstone 124, bronze plaque 5, full monument 101 and pet plaque 9. Repeat with AUD and USD display settings and record the actual settlement currency. | Reconcile line items, discounts if applicable, tax and total to the cent. Explicitly label any currency change. Compare the stored estimate with the authoritative checkout quote. Explain or resolve every difference. |
| Payment and recovery | Use Stripe test mode, a test webhook and a disposable order. Cover success, cancellation, decline, mismatched amount, delayed event and duplicate event. | One paid order for a valid success. No duplicate payment or fulfilment. Cancelled, declined and mismatched attempts cannot mark an order paid. |
| Supplier and customer mail | Route every To, Cc and Bcc address to a private sink. Inspect order confirmation, supplier instructions, shared-design access and links. Simulate an SMTP failure after saving. | Correct recipient, order reference, dimensions, attachments and links. Recovery preserves the project and avoids duplicate orders. No real supplier contact. |
| Mobile completion | On physical iPhone Safari and Android Chrome, personalise, rotate, background, resume, save, reopen and reach checkout over a throttled connection. | No lost edits, blank scene, unhandled WebGL loss, clipped action or blocked form. Confirm the saved preview matches the final screen. |

Keep production payment credentials, real customer records and supplier addresses out of the staging test. Remove test accounts, objects and orders after the run. Exclude synthetic traffic from sales and conversion reports.

## P1 — Performance and catalogue coverage

- [ ] Recheck the six mobile warnings first. Product IDs 4, 8, 23, 100, 101 and 124 exceeded five seconds in the recorded run. Repeat five cold starts per product with the same device, network and one worker. Report median and worst times, separating first visible model from screenshot encoding and file writing.
- [ ] Compare the captured PNGs for all 16 products with approved references. Check geometry, scale, material and lettering. Add a negative control with missing lettering to ensure a nonblank but incorrect image fails.
- [ ] Repeat product switching and rotation ten times on a lower-memory phone. Record frame rate, memory trend where available, context loss and recovery. Investigate progressive slowdown or tab reloads.
- [ ] Extend the saved-project and PDF comparison to the remaining products. Test long names, diacritics, multiple inscriptions, motifs and portraits. Check for cropping, overlapping lines, missing images and incorrect tax rows.

## Migration decision

For each candidate domain, test regional content, prices, contact routing, old URL redirects and canonical links. Start with a smaller catalogue. Before switching the Australian flagship, compare revenue per visitor, saved quotes, completed purchases and organic traffic by device over the planned 3–4 week parallel trial. Synthetic checks alone cannot establish conversion parity.

Pause rollout for a reproducible lost save, incorrect total, duplicate order, unintended recipient or blocked purchase. Record the affected build, product, device, steps and redacted evidence. Re-run the failing case and the complete purchase journey after a fix.

| Date / build | Domain / device | Scenario | Expected vs actual | Evidence | Owner / next action |
| --- | --- | --- | --- | --- | --- |
| 2026-12-18 / local integration | Deployed designer + temporary database | Personalised quote | SMTP accepted, inbox confirmation pending | `FS-3D-a5d1b59da7dc` | Check the existing message |
