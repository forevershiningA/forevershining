# Forever Shining storefront readiness

Reviewed on 23 December 2026. Scope covers the Next.js application. This review does not establish which revision is deployed or what the legacy PHP service sent. Keep DNS and the Australian site unchanged during verification.

## P0 findings and release checks

1. **Accounts.** Registration and login use bcrypt. The welcome payload contains no password. Reset uses a random token with a 24-hour lifetime, stores its hash and now claims it once in the password update transaction. A legacy blanket BCC included reset emails. The sender now excludes account emails and family review codes from copies. Check deployed revisions and mail logs promptly. If affected, investigate access to historical copies, revoke affected outstanding links, and review retention and incident handling with the mailbox owner. Confirm the origin of any plaintext password messages separately.
2. **Uploads.** No PHP log forwarding was found in the Next.js upload routes. Upload failures use generic messages. Check PHP mail rules and monitoring at the legacy host independently. Keep diagnostic records free of customer files and credentials.
3. **Email.** Six transaction templates are covered by render tests. Use a single approved market and SMTP account. Confirm From, Reply-To, actual support recipients and operational BCC addresses with the business owner. Saved quotes, enquiries and orders can still generate operational copies. Verify the supplier workflow separately. Capture SMTP locally before a controlled inbox test.
4. **Prices.** The carousel converted AUD while product cards printed the source amount. Both now share the currency, rounding and dimension display with the catalog and designs index. These are sample estimates for the catalog shape and any priced stand. Verify the selected design, taxes, freight, permits, foundation, installation and final payment against a written quote. Do not equate the sample with a configured order.
5. **Timing.** Public estimates now separate proof review, manufacturing, freight and any agreed installation. Obtain product and destination schedules before publishing numeric commitments.
6. **Coverage.** Removed conflicting 10-year and 30-year promises and unconditional cemetery approval. Confirm the legal seller, coverage period, exclusions, transport and removal costs before publishing warranty details. The cemetery decides approval.

## Deployment configuration

Keep the current production origin until domain ownership, DNS and TLS are confirmed. Set these variables on the intended deployment only. Rebuild when changing a public variable.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | HTTPS origin without a path. Use `https://forevershining.org` during verification and `https://forevershining.com` for the future release. Legacy fallbacks are `NEXT_PUBLIC_BASE_URL` and `NEXT_PUBLIC_APP_URL`, in that order. Clear conflicting values. |
| `STOREFRONT_EMAIL_MARKET` | Set to `us` for the proposed US pilot after confirming routing. When unset, legacy market selection remains active. |
| `SMTP_US_HOST`, `SMTP_US_PORT`, `SMTP_US_USER`, `SMTP_US_PASS` | Configure the approved sender in the deployment secret store. Check generic SMTP fallbacks. |
| `SMTP_US_FROM`, `SMTP_US_REPLY_TO` | Use a verified sending mailbox and the monitored address for replies and direct enquiries. Review separate operational copies in `lib/email/config/countries.ts`. |

Check canonical and social URLs, JSON-LD, robots, sitemap, reset and family links, account access, Stripe return URLs and provider webhook settings on the target deployment. Verify the sender domain and delivery before accepting live orders. Keep the prior deployment available for rollback. Existing links and sessions on the old host need a migration plan before any redirect.

Run `pnpm type-check`, `pnpm test`, `pnpm health:delivery` with local PostgreSQL, and `pnpm build`. Test the build locally with `pnpm start -p 3100`. Use a separate test origin for transactional tests so that links stay within the test environment.

## Local rehearsal on 23 December

The local Vercel profile reached the Node heap limit at 5120 MB. The following process settings completed the build with 107 static pages. They do not change the hosted build configuration. Verify memory headroom on the target builder before migration.

```powershell
$env:VERCEL = '1'
$env:NEXT_PUBLIC_SITE_URL = 'https://forevershining.com'
$env:STOREFRONT_EMAIL_MARKET = 'us'
$env:SENTRY_BUILD_SOURCEMAPS = '0'
$env:NODE_OPTIONS = '--max-old-space-size=8192'
pnpm exec next build --webpack
```

The local server on port 3100 returned the intended .com origin in canonical metadata, Open Graph, JSON-LD, robots and sitemap. The homepage, full monuments, designs and contact pages returned HTTP 200. With a fixed USD rate of 0.6942, the bronze plaque displayed USD 636 or AUD 916 consistently. Repeat the carousel and catalog comparison with `PLAYWRIGHT_BASE_URL` set to the local server and `pnpm exec playwright test tests/e2e/storefront-prices.unauth.spec.ts --project=api-unauth --workers=1`.
