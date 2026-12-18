# Business health checks

See the [follow-up test plan](business-health-plan.md) for outstanding checks and migration criteria.

Use Node 22, pnpm 9 and the locked dependencies. Run `pnpm exec playwright install chromium` once locally. No production credentials are needed.

| GitHub Actions choice | Scheduled start (UTC) | Coverage |
| --- | --- | --- |
| smoke | :22, :37, :52 | Homepage on mobile and desktop |
| hourly | :07 except the four runs below | Smoke plus catalogue, contact validation and bronze plaque WebGL |
| journey | 09:07, 15:07, 21:07 | Hourly plus personalisation, quote, save sign-in, guest checkout and isolated operations |
| full | 03:07 | Journey plus all remaining product scenes on mobile |
| operations | Manual or included in journey and full | Isolated Vitest checks plus PostgreSQL and SMTP delivery |

The workflow runs on the default branch once merged with GitHub Actions enabled. Use **Actions → Business health → Run workflow** to repeat a suite. GitHub may delay scheduled runs. The workflow reports failures in Actions and uses the repository's existing notification settings. It has read-only repository permissions and sends no separate alerts. Review runner usage before enabling frequent runs on a metered account.

## Local commands

```sh
pnpm health:live --grep '@smoke'
pnpm health:live --grep '@journey'
pnpm health:live
pnpm health:operations
pnpm health:delivery
pnpm exec playwright show-report playwright-report/health
```

The dedicated Playwright config starts no local server and loads no account state. The browser allows GET and HEAD requests to https://forevershining.org only, intercepts other requests, blocks service workers and closes WebSockets. The public journeys stop at the sign-in and guest checkout screens. Keep write tests out of this project. The ordinary E2E suite includes real writes and must not be pointed at live.

The hourly catalogue check expects 16 cards. Pet Plaque and Pet Rock may show pricing after configuration. The 3D checks inspect the active renderer, triangle count and pixel variation including alpha. Inspect the attached PNG for geometry or material defects. This is a blank-frame check, not a visual baseline comparison.

## Investigating a failure

1. Download the run artifact within seven days. Open the HTML report and inspect the failing step, screenshot, trace and CI video. The operations results are in `operations.xml`.
2. Compare `health.json` across the same browser profile. LCP over 2.5 seconds and observed render time over 5 seconds are warnings. Render time includes test capture overhead. Layout shift is a raw sum. These synthetic runs use Chromium emulation and do not measure real device INP, conversion or revenue.
3. For operational failures, reproduce with `pnpm health:operations`. The suite exercises route handlers, thumbnail generation, email rendering, PDF content, payment amounts, signed webhook processing and supplier messages. The negative webhook case deliberately submits a mismatched amount to the handler and expects the order to remain pending.
4. The operations unit suite isolates database, session, storage, authoritative checkout quote, Stripe session creation and SMTP in memory. The separate delivery job exercises real PostgreSQL and local SMTP. Neither suite confirms production mail delivery, remote storage, Stripe connectivity or supplier receipt. Keep production credentials out of CI.

## Manual inbox check

The full run includes `pnpm health:designer`. It enters a fictional inscription on the deployed configurator, intercepts the save request and passes its body to the isolated PostgreSQL delivery test. No production project is created. Inspect `preview.jpg` and `local-quote.pdf` in the printed test-results folder. The PDF uses a disposable customer identity. The browser session is simulated, and the amount is a designer estimate.

To send a reviewed capture manually, append its exact ID to the SMTP command, for example `pnpm health:inbox:smtp FS-3D-0123456789ab`. The mailer uses the saved preview, line items and totals, regenerates the PDF for the configured recipient and links to the product selector. The temporary project cannot be reopened on the public site. Omitting the ID uses the static plaque fixture.

For a single synthetic quote without mailbox access, run `pnpm health:inbox:smtp`. Set the five SMTP variables below and use `HEALTH_IMAP_USER` as the sole destination address. This mode requires no recipient password. SMTP acceptance does not confirm inbox delivery.

Run `pnpm health:inbox` to render a synthetic saved-design email through local SMTP and validate its MIME content offline. This requires Python 3.10+ and uses only the Python standard library.

For an actual delivery check, configure the optional variables listed in `.env.test.local.example` in the ignored `.env.test.local` or via environment variables. SMTP settings can also come from `.env.local`. Use a dedicated inbox with IMAP over TLS on port 993 and an app password where supported. The full email address in `HEALTH_IMAP_USER` is the only recipient. Use an authorised bare mailbox address for `SMTP_FROM` and an authenticated SMTP endpoint on port 465 (TLS) or 587 (STARTTLS).

Run `pnpm health:inbox:send` once to check the inbox and send one message. The script captures the application's original SMTP envelope locally, checks for unexpected recipients in the MIME headers and sends the generated message using a new single-recipient SMTP envelope. No project or account is created. The script checks INBOX for a unique subject marker for up to 60 seconds, verifies HTML and compares the SHA-256 hashes of the quote PDF and inline JPEG. It leaves the message unread and does not delete mail. After SMTP acceptance, a timeout may mean delayed delivery or spam filtering. Check the test inbox before repeating the command. No scheduled job sends external mail.

## PostgreSQL and SMTP delivery

Run `pnpm health:delivery` against a migrated local PostgreSQL instance. Set `HEALTH_DATABASE_URL` or use the existing `DATABASE_URL` in `.env.local`. Only localhost and 127.0.0.1 are accepted. CI migrates a fresh PostgreSQL 16 service and uploads `delivery.xml` separately. The local test itself never runs migrations.

Every run registers a random customer under `example.invalid` in connection-local temporary tables copied from the application schema. It does not need the legacy admin account, seed script or Playwright credentials. Closing the connection removes the tables. The route handlers run in Vitest with Next's cookie context and background task queue supplied by the test. The upload backend is in memory.

The test checks login and JWT verification, the initial screenshot fallback, background preview and thumbnail persistence, stale update rejection, reopening the saved design and refusing anonymous reads. Nodemailer delivers all messages, including BCC envelopes, to a loopback-only SMTP listener with no relay. The test verifies the welcome message, quote PDF and inline JPEG, enquiry attachment and single-use password reset link. If the preview remains a data URI after the jobs complete, compare the PostgreSQL version timestamp with the millisecond timestamp in the project summary.
