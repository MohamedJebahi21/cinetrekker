# Complete audit verification

The [checklist](../CINETREKKER_COMPLETE_AUDIT_TODO.md) records implementation and operational status. The original audit is a historical record.

## Local verification

Use Node 22 and npm. Run `npm run test:ci`, `npm run test:unit`, `npm run test:audit`, `npm run test:readiness`, `npm run audit:runtime` and `npm run build`. After building, run `npm run test:smoke -- --workers=2`, `npm run test:analytics-privacy` and `npm exec -- playwright test tests/audit-roadmap.spec.ts tests/media-card-watched.spec.ts --project=chromium --workers=2`. Check the Edge function with `deno check --no-lock supabase/functions/tmdb-proxy/index.ts`.

The audit suite runs the two new migrations in an isolated PostgreSQL engine with synthetic users. It checks cross-user reads and writes, anonymous access and trigger execution. This does not replace a full Supabase migration replay or authenticated integration testing. Browser checks cover guest diary and filter persistence, date validation, keyboard focus return, enlarged text, RTL and viewport widths. The trailer test verifies the selected embed URL without playing external video. Linux CI owns the visual baselines.

## Production rollout

On 2026-12-27, the cursor permission migration and additive diary migration were applied individually. Their production versions are `20261227135500` and `20261227135712`. Catalog checks confirmed the cursor helper is not executable by anon or authenticated roles, diary RLS is enabled, anon cannot select, and authenticated has a single owner policy. The production migration history differs from the repository history. Do not run a blanket database push without reconciling it.

The hardened `tmdb-proxy` was deployed as version 20 with JWT verification retained. Missing authorization returned 401, an invalid path 400, POST 405, and an allowed search 200. The previous function source is saved locally outside the repository for rollback. The Edge limiter uses a hash of the first forwarded address. Gateway rewriting and distributed quota behavior still need validation in an isolated environment.

A new random `CRON_SECRET` was installed in Cloudflare Pages and GitHub Actions. The workflow is on the default branch. Production readiness and security-header checks passed after deployment. A manual dispatch initially reported title processing errors. The scheduled worker now uses the shared TMDB authentication helper, and the [second dispatch](https://github.com/MohamedJebahi21/cinetrekker/actions/runs/52123535289) completed successfully. Timed runs on 2026-12-28, 29 and 30 also succeeded. Notification delivery remains unverified.

The [release quality gate](https://github.com/MohamedJebahi21/cinetrekker/actions/runs/52123476210) passed on the default branch. Read-only live browser checks at 390 and 1440 pixels opened search, diary and a title without horizontal overflow or page errors.
Feedback requires `RESEND_API_KEY`, `FEEDBACK_TO_EMAIL`, a verified `FEEDBACK_FROM_EMAIL` and matching Turnstile or reCAPTCHA keys. These credentials were unavailable during the audit. Check the public GET availability response after configuration without sending a message.

## Staging and recovery

Use an isolated Supabase project and two synthetic accounts with owned fixtures. Set `AUDIT_STAGING_URL`, `AUDIT_STAGING_ANON_KEY`, `AUDIT_STAGING_TOKEN_A`, `AUDIT_STAGING_TOKEN_B` and `AUDIT_STAGING_ACK=synthetic-staging-accounts`, then run `npm run check:staging-isolation`. Replay the full migration history there. Exercise authenticated diary imports, interrupted imports, duplicate records, account switching, reload and cross-device sync.

Review backup retention and recovery objectives with the database owner. Rehearse a restore and a known-good deployment rollback in staging. Preserve diary data during application rollback. No isolated staging project or backup restore access was available for these checks.

## Security and performance

The production advisor still reports nine anonymous and twelve authenticated executable definer functions. The public profile and aggregate RPCs are intentional and enforce visibility or return aggregates. Episode mutation RPCs derive the user from `auth.uid()`. The event-trigger function cannot be called as an ordinary RPC. Review future grants against these contracts. The [function grant guidance](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) explains the warning.

The advisor also reports a public extension, disabled [leaked-password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), repeated RLS evaluation and overlapping policies. Review Auth configuration and measure policy changes before changing production behavior.

If shared limiting is required, provision both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for each active runtime. Verify cross-instance quotas and failure behavior with isolated traffic. For a small HTTP probe, set `AUDIT_LOAD_ACK=staging-only`, `AUDIT_STAGING_BASE_URL` and optional `AUDIT_LOAD_USERS`, `AUDIT_LOAD_SECONDS` and `AUDIT_LOAD_PROVIDER=true`, then run `npm run measure:staging`. Provider mode consumes quota. Record representative user journeys, p50/p95/p99, error rates, upstream usage and database saturation before setting capacity targets.

Collect aggregate search misses and demand before choosing a dedicated index. The maturity setting remains a preference. Age authorization and hosted public collections require product decisions about unknown ratings, visibility and abuse controls. Shared collection links are explicit snapshots and cannot be revoked.

## Accessibility review

Automated checks cover focus return, enlarged text, date validation and RTL. Manual screen-reader testing, actual browser zoom, episode controls with authenticated data, real trailer playback and settings persistence still require an assisted review.