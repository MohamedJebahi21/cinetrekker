# CineTrekker audit remediation

Source [full audit](CINETREKKER_FULL_AUDIT.md). Checked items have local implementation and verification. Unchecked items require production verification.

## Local verification

Node 22 passed `npm run test:ci`, `npm run test:unit` (174 tests), `npm run test:smoke` (20 tests), `npm run build` and `npm audit` with zero advisories. The initial static JavaScript graph measured 975.1 KiB raw and 311.2 KiB gzip.

Cloudflare production checks on 2026-12-25 confirmed title metadata, sitemap catalog URLs, JSON health and HTML 404 responses. Health remains degraded because scheduled jobs are not configured, and rate limits are instance-local. Follow [the release checks](docs/audit-remediation.md) before closing the remaining items.

- [x] **CT-01 — Guest import can overwrite account history**
  Guest import uses conflict-ignore inserts, removes only acknowledged unchanged snapshots, and retains conflicting entries locally. `AuthenticatedUserListsProvider.tsx` and `useGuestMediaLists.ts`.

- [x] **CT-02 — Title pages are served as noindex fallbacks**
  Shared TMDB authentication and timeouts now serve title metadata. Mocked Worker tests and live movie, TV and person pages were verified.

- [x] **CT-03 — Sitemap omits catalog pages**
  Sitemap generation uses the shared TMDB client, retains the last good result and returns 503 when unavailable. The live index and catalog chunk contain movie and TV URLs.

- [x] **CT-04 — Health route is missing from the Pages adapter**
  The Pages adapter registers the health handler and returns JSON for unknown APIs. The live health endpoint returns JSON with HTTP 503 and reports degraded dependencies.

- [ ] **CT-05 — Feedback is unavailable in production**
  CAPTCHA configuration now requires a matching provider key pair. Production secrets and controlled email delivery still require verification. See `docs/audit-remediation.md`.

- [x] **CT-06 — Security events include raw IP and URL**
  Security and operational events use route templates and allowlisted details. Webhook redaction is covered by `test:audit`.

- [x] **CT-07 — High advisory in production dependency tree**
  Updated the npm lockfile to a fixed parse5 version. Production dependency audit reports zero advisories.

- [x] **CT-08 — Text search does not apply all active filters**
  Text searches apply runtime and US subscription-provider filters using bounded detail requests. Empty filtered pages retain a load-more control.

- [x] **CT-09 — Search page does not return people**
  Text searches include a separate People section linking to person pages.

- [x] **CT-10 — Mobile spotlight pagination overlaps the CTA**
  Spotlight pagination now occupies normal layout flow and can wrap on narrow screens.

- [x] **CT-11 — Cards nest buttons inside links**
  Card links and action buttons are siblings. The stretched detail link has a screen-reader title and focused actions remain visible.

- [x] **CT-12 — Guest watched edits have an empty handler**
  Guest watched edits now persist validated rating, note and status changes.

- [x] **CT-13 — Worker parses bodies before security checks**
  The Worker checks request security before reading mutation bodies and enforces a 64 KiB streaming limit. The secret-protected cron ignores request bodies.

- [ ] **CT-14 — Rate limits degrade silently across instances**
  Health reports the configured limiter mode. Local fallback emits a warning, and sensitive endpoints return 503 when a configured distributed limiter fails. Production Upstash configuration and cross-instance enforcement remain to be verified.

- [x] **CT-15 — Unknown URLs and API paths can return HTML 200**
  Unknown API paths return JSON 404. Unknown HTML routes return a 404 shell. Worker-first routing is enabled for Pages assets.

- [x] **CT-16 — Locale smoke tests fail at desktop width**
  Locale smoke tests check translated Discover headings and document direction. All browser smoke tests passed.

- [x] **CT-17 — Discover contains hardcoded English and a stale spotlight label**
  Discover labels use translations across six locales. Spotlight content and badges follow the selected view.

- [x] **CT-18 — Initial JavaScript remains substantial**
  Deferred notification and push imports and automatic vendor splitting reduce eager bundle coupling. The bundle check follows static imports and enforces raw and gzip budgets.

- [x] **CT-19 — Dependency advisories also affect development tooling**
  Updated compatible dependencies and the selector-parser override. Full npm audit reports zero advisories.

- [x] **CT-20 — Recap can display unavailable data as zero**
  Recap shows unavailable runtime and genre data as unknown and labels runtime as an estimate.

- [x] **CT-21 — Canonicals inherit query strings by default**
  Default client canonicals omit query strings. Explicit canonical overrides remain supported.

- [x] **CT-22 — CAPTCHA options disagree with script allowlists**
  CAPTCHA provider selection requires matching keys. Trusted Types and hosting policies allow the required provider origins.

- [x] **CT-23 — Share popup lacks explicit isolation**
  Share windows use noopener and noreferrer.

- [x] **CT-24 — Deployment policies and integration tests diverge**
  Bundled Worker tests verify routing and CSP compatibility with static and Vercel headers.

- [x] **CT-25 — Quick Start commits a rating when a selection is toggled**
  Quick Start stages selections until completion and retains unsaved selections after failure.

- [x] **CT-26 — Annual statistics use a partial and potentially inflated runtime sample**
  Recap fetches all title details with bounded concurrency and counts only logged episodes from the selected year. Missing runtimes are excluded and the estimate is labeled.

- [x] **CT-27 — Account history remains in local storage after sign-out**
  Account library data no longer persists in localStorage. Legacy account caches are removed at startup and sign-out. Guest storage is preserved.

- [x] **CT-28 — Storage failures can be reported as successful guest saves**
  Guest writes propagate storage errors and notify the app. Invalid stored data is preserved instead of overwritten.

- [x] **CT-29 — Printable library identifies the other deployment**
  The printable watchlist uses the configured site URL. The recap canonical uses it as well.
