# Complete audit remediation

Source: [Complete audit](CINETREKKER_COMPLETE_AUDIT.md). Checked items have a local implementation or verification. Deployment and staging tasks remain open until verified in those environments.

## P0 and security

- [x] S1 Harden the optional Supabase TMDB proxy with the application allowlist, GET-only handling, timeout, filtered blocked responses and client/global limits. Share the allowlist with the application and local proxy.
- [x] S1 Inventory deployed Supabase Edge Functions. The production `tmdb-proxy` is active at version 19 and lacks the new allowlist, timeout and rate limiter.
- [x] S1 Deploy the hardened proxy as version 20. Verify missing authorization returns 401, invalid paths 400, POST 405 and an allowed search 200.
- [x] S2 Document the maturity setting as a preference. Keep existing filtering behavior and avoid treating it as age authorization.
- [ ] S2 If age-restricted access becomes a product requirement, define the server policy and unknown-rating behavior with the owner before enforcing it.
- [x] S3 Retain distributed rate limiting and test failure behavior. The optional Edge proxy fails closed if configured Redis is unavailable.
- [ ] S3 Verify Redis bindings, failure handling and quota behavior in staging and production.
- [x] S4 Separate request envelope checks from endpoint quotas in the Pages adapter.
- [x] S5 Scope follow and unfollow database operations to the caller's authenticated client.
- [x] S6 Bound enrichment and provider caches with expiry and eviction.
- [x] S7 Use the Pages-provided client address in the adapter. Hash the optional Edge proxy client key and cap local and configured shared budgets.
- [ ] S7 Verify gateway header rewriting for the deployed Edge and any Vercel paths.
- [x] S8 Align Pages and static security headers and add a deployed-header checker.
- [x] S8 Check current public headers with `npm run check:deployment-headers`.
- [x] S9 Accept public Supabase keys and HTTPS custom domains, rejecting privileged keys.
- [x] P0 Inspect production migration history, RLS policies and function grants through the read-only connector. RLS is enabled on the inspected library tables. The cursor helper is directly executable by anonymous and signed-in roles.
- [x] P0 Add a migration revoking direct client execution of the internal cursor helper. Its trigger continues to run with definer privileges.
- [x] P0 Apply the cursor permission fix and reconcile its migration version. Production catalog checks confirm direct client execution is denied. The trigger and two-user diary policies pass isolated PostgreSQL tests. Full migration replay and authenticated staging verification remain open under P0/P3.
- [x] Review remaining production advisor warnings and intended RPC grants. Public profile and aggregate RPCs enforce their intended visibility, and episode RPCs use auth.uid(). Leaked-password protection and broader policy performance work remain configuration and optimization decisions.

## P1

- [x] Paginate watchlist and watched reads by stable ID through the server row cap, then sort by date. Test capped pages and errors.
- [x] Expose health and feedback handlers in local Vite development and preview. Check public health without sending feedback.
- [x] Probe production health and feedback without submitting a message. Health returned 503 with scheduled jobs unconfigured, and feedback reported unavailable.
- [x] Verify production health after deployment. Readiness returns 200 and the security-header check passes.
- [ ] Configure production feedback bindings. The public availability response remains false because the required credentials were unavailable.
- [ ] Verify distributed limiter behavior and mutation quotas under staging traffic.
- [x] Add bounded, resumable scheduled-update batches and a failure-reporting GitHub Actions workflow.
- [x] Merge the workflow to the default branch, align `CRON_SECRET` in Actions and Pages, and verify a successful manual dispatch. The failed dispatch surfaced a TMDB authentication issue that was fixed. Timed runs succeeded on 2026-12-28, 29 and 30. Notification delivery remains unverified.
- [x] Check the fresh initial bundle budget, deduplicate direct recommendation searches and cap fallback expansions. Add optional aggregate provider metrics without search text.
- [ ] Collect real staging request counts, latency, chunk attribution and upstream quota usage before setting capacity targets.

## P2

- [x] Test bounded cache eviction and expiry.
- [x] Scope query retries to each request instead of a global authentication breaker.
- [x] Validate hidden-recommendation storage, isolate it by account and narrow malformed translation detection.
- [x] Associate search filter labels with controls. Test narrow and wide layouts and Arabic RTL in Chromium.
- [ ] Complete manual screen-reader and real browser 200% zoom checks across dialogs and episode controls. Automated keyboard focus-return, enlarged-text, and date validation checks pass for diary and trailer dialogs. Episode checkboxes now have accessible names.
- [x] Keep Continue Watching and Tonight's Pick prominent; move the daily check-in below discovery. Keep direct card actions.
- [x] Check a populated production title at the top on desktop and mobile. Remove the delayed reveal from the action panel and reduce its top margin. Add local viewport regression checks.
- [x] Extract profile actor matches and use bounded, failure-aware season updates in Details. Continue extracting independent sections as those areas change.

## P3 and product opportunities

- [x] Export followed releases as an opt-in calendar file, including valid date handling and line folding.
- [x] Save discovery filters locally without storing free-text searches.
- [x] Explain Tonight's Pick and allow dismissal.
- [x] Share selected collection snapshots through an explicit preview. Links contain the selected titles and are copyable by anyone who receives them.
- [x] Add optional dated diary entries and rewatches separately from watched-title and episode state, with opt-in guest import.
- [ ] Verify authenticated diary import in an isolated staging project. The additive migration is applied in production and its RLS and grants are verified. Two-user policy tests pass in isolated PostgreSQL.
- [ ] Measure search misses and demand before deciding whether a dedicated index is justified. A consent-gated `search_outcome` count is implemented locally; deployment and data collection are pending.
- [ ] Review sharing abuse controls and privacy with the product owner before introducing hosted public lists.

## Operational verification

- [x] Run the CI, unit, audit, readiness, build, bundle, browser smoke and analytics privacy checks locally. Check the Edge function with Deno.
- [x] Add a read-only staging isolation checker and an opt-in staging traffic measurement script with tests.
- [ ] Run the staging checks with synthetic fixtures. Record p50/p95/p99, errors, rate limits, upstream usage and database saturation for representative workloads. The included HTTP probe is a starting point, not a full user-journey load test.
- [ ] Exercise authenticated writes, interrupted imports, account switching, refresh and cross-device sync using isolated accounts.
- [ ] Review backup retention, restore objectives and rollback with the database owner. Rehearse restore and a previous known-good deployment in staging.
- [ ] Complete authenticated journeys, real trailer playback and assisted accessibility review. Live read-only search, diary and title navigation passed at mobile and desktop widths with no page errors. Automated tests cover date validation and dialog focus return.

See [the verification runbook](docs/complete-audit-remediation.md) for commands and configuration.
