# Phase 7 — Deployment Preparation & Safe Release Report

**Project:** CineTrekker  
**Live Deployment:** `https://cinetrekker.vercel.app`  
**Local Repository:** `F:/My Own Games/CineTrekker/cinetrekker`  
**Date:** 2026-11-25

---

## 1. Git State & Branch

- **Current Branch:** `main` (HEAD at `0a0e561` — `"fix(perf,design): load required fonts and enable edge CDN caching for catalog routes"`)
- **Staged Changes (`git diff --cached`):** None (empty)
- **Stashes (`git stash list`):** 5 preserved entries (`stash@{0}` through `stash@{4}` — none touched or dropped)
- **Working Tree:** 27 modified tracked files + 11 untracked files

---

## 2. Complete Release Manifest

| File Path | Category | Purpose | Deploy? | Unrelated Work? | Special Handling |
|---|---|---|---|---|---|
| `api/recommend.js` | Phase 2 Security | Auth, per-user/IP rate limit, language validation, 10s OpenAI timeout | **Yes** | No | Requires `OPENAI_API_KEY`, Supabase env vars |
| `api/jobs/check-followed-updates.js` | Phase 2 Security | `GET`+`POST` Cron, `timingSafeEqual`, `computeNextCursor` | **Yes** | No | Requires `CRON_SECRET` |
| `api/_lib/requestSecurity.js` | Phase 2 Security | Upstash Redis distributed rate limiting + in-memory fallback | **Yes** | No | Uses `UPSTASH_REDIS_REST_URL/TOKEN` |
| `api/health.js` | Phase 2 Reliability | Live Supabase REST `HEAD` probe (`PROBE_TIMEOUT_MS=1500`) | **Yes** | No | None |
| `src/lib/trustedTypes.ts` | Phase 2 Security | DOMPurify HTML sanitization + strict `ALLOWED_SCRIPT_ORIGINS` | **Yes** | No | Keep `dompurify` in `vendor-ui` |
| `src/contexts/AuthenticatedUserListsProvider.tsx` | Phase 2 + Phase 5 | Safe `localStorage` JSON parse + dynamic validation import | **Yes** | No | None |
| `src/contexts/UserListsContext.tsx` | Phase 5 Perf | Dynamic `@/lib/validation` import | **Yes** | No | None |
| `src/hooks/useSearch.ts` | Phase 5 Perf | Dynamic `@/lib/validation` import | **Yes** | No | None |
| `src/hooks/useWatchedQueries.ts` | Phase 5 Perf | Dynamic `@/lib/validation` import | **Yes** | No | None |
| `src/hooks/useFollowedShows.ts` | Phase 5 Perf | Dynamic `@/lib/validation` import | **Yes** | No | None |
| `src/main.tsx` | Phase 5 Perf | Removed eager `zod` startup import | **Yes** | No | `jitless` stays in `validation.ts` |
| `src/components/Footer.tsx` | Phase 5 Browser | Use local `/tmdb-logo.svg` instead of hotlinked external SVG | **Yes** | No | Pair with `public/tmdb-logo.svg` |
| `public/tmdb-logo.svg` | Phase 5 Browser | Official TMDB attribution SVG stored locally | **Yes** | No | Untracked; must stage explicitly |
| `src/components/OnboardingQuickStart.tsx` | Phase 5 Browser | Fixed 3 broken poster paths, `getImageUrl`, `onError` fallback, RTL | **Yes** | No | None |
| `src/components/home/TonightsPick.tsx` | Phase 5 i18n/RTL | Localized vibe/format/era options + RTL alignment/icons | **Yes** | No | None |
| `src/locales/{en,ar,fr,es,de,tr}.json` | Phase 5 i18n | Added 54 missing Quick Start & Tonight's Pick keys | **Yes** | No | Verified via `i18n:verify` |
| `src/pages/Details.tsx` | Phase 5 Polish | Removed duplicate runtime in meta row; localized Watch Trailer | **Yes** | No | None |
| `src/pages/Calendar.tsx` | Phase 5 Polish | Scoped `nextRelease` to active period & `>= todayKey` | **Yes** | No | None |
| `vite.config.ts` | Build / Windows | `dompurify` in `vendor-ui` + `@vitejs/plugin-react` (Windows SWC fix) | **Yes** | Contains Windows Babel swap | Safe on Vercel Linux CI too |
| `package.json` | Build / Tests | `@vitejs/plugin-react` swap + `phase5-browser-remediations.test.mjs` | **Yes** | Contains Windows Babel swap | Check `package-lock.json` sync before CI |
| `tests/notification-worker-runtime.test.mjs` | Phase 2 Tests | Cron auth + `computeNextCursor` tests | **Yes** (repo) | No | Test only |
| `tests/security-api.test.mjs` | Phase 2 Tests | `/api/health` probe + `/api/recommend` auth/rate-limit tests | **Yes** (repo) | No | Test only |
| `tests/user-experience-remediations.test.mjs` | Phase 5 Tests | Updated `jitless` check for deferred Zod | **Yes** (repo) | No | Test only |
| `tests/phase5-browser-remediations.test.mjs` | Phase 5 Tests | Regression tests for `DEF-01..03`, `IMP-03`, `IMP-04` | **Yes** (repo) | No | Untracked; must stage explicitly |
| `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` | DB Migration | `pg_trgm` GIN index on `profiles` for `list_public_profiles()` | **Separate DB step** | Pre-existing untracked | Apply to Supabase with authorization |
| `src/pages/profile.utils.ts`, `tsconfig.api.json`, `tests/validation.test.mjs` | Pre-existing | Unused/unrelated untracked files from earlier work | **No** | Yes | Leave unstaged unless needed |
| `FULL_TECHNICAL_AUDIT.md`, `REMEDIATION_REPORT.md`, `RESTORED_SECURITY_FIXES.md`, `PHASE_4_BROWSER_QA_REPORT.md`, `PHASE_5_REMEDIATION_REPORT.md`, `PHASE_6_PRODUCTION_READINESS_REPORT.md`, `PHASE_7_RELEASE_PREPARATION_REPORT.md` | Audit Reports | Local audit & QA documentation | **No** | Documentation only | Exclude from production commit |

---

## 3. Changes Safe to Commit

Stage explicitly by path (never `git add .`):
- All `api/**` modified files (`api/recommend.js`, `api/jobs/check-followed-updates.js`, `api/_lib/requestSecurity.js`, `api/health.js`)
- All `src/**` modified files + `public/tmdb-logo.svg`
- `vite.config.ts`, `package.json`
- `tests/notification-worker-runtime.test.mjs`, `tests/security-api.test.mjs`, `tests/user-experience-remediations.test.mjs`, `tests/phase5-browser-remediations.test.mjs`
- `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` *(only when ready to track & apply the migration)*

## 4. Changes That Must NOT Be Committed to Production Release

- All 7 local audit/remediation markdown reports (`FULL_TECHNICAL_AUDIT.md`, `REMEDIATION_REPORT.md`, `RESTORED_SECURITY_FIXES.md`, `PHASE_4_BROWSER_QA_REPORT.md`, `PHASE_5_REMEDIATION_REPORT.md`, `PHASE_6_PRODUCTION_READINESS_REPORT.md`, `PHASE_7_RELEASE_PREPARATION_REPORT.md`)
- Pre-existing unrelated untracked files: `src/pages/profile.utils.ts`, `tsconfig.api.json`, `tests/validation.test.mjs`

---

## 5. Security Verification

- **`api/recommend.js`**: Verified `authenticateRequest(req)` runs before `parseBody(req)` and prompt checks (returns `401` on missing/invalid Bearer token); `enforceAuthenticatedRequestSecurity` enforces per-user (`10/min`) and IP (`15/min`) limits; `LANGUAGE_PATTERN` validates `language`; OpenAI requests use `OPENAI_TIMEOUT_MS = 10_000` (`504` on `AbortError`).
- **`api/jobs/check-followed-updates.js`**: Verified `GET` (`Authorization: Bearer <CRON_SECRET>`) and `POST` (`x-cron-secret`) with `crypto.timingSafeEqual`, plus `computeNextCursor` using `lastProcessedIndex`.
- **`api/_lib/requestSecurity.js`**: Verified Upstash Redis REST `INCR` + `PTTL` pipeline (`1500` ms timeout) with safe fallback to in-memory counters.
- **`src/lib/trustedTypes.ts`**: Verified DOMPurify HTML sanitization and strict `ALLOWED_SCRIPT_ORIGINS`.
- **`api/health.js`**: Verified live Supabase REST `HEAD` probe (`1500` ms timeout) with coarse boolean readiness only (no secret names/values exposed).
- **Security Headers (`vercel.json`)**: `HSTS` (`preload`), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `COOP: same-origin`, `CORP: same-origin`, `require-trusted-types-for 'script'`, `trusted-types cinetrekker default dompurify`.

---

## 6. Environment Variable Requirements (Names Only)

- **Required in Vercel:** `SUPABASE_URL` (or `VITE_SUPABASE_URL`), `SUPABASE_ANON_KEY` (or `VITE_SUPABASE_ANON_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `CRON_SECRET`
- **Recommended / Feature-Specific:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (for distributed rate limiting across serverless instances), `OMDB_API_KEY`, `RESEND_API_KEY`, `FEEDBACK_FROM_EMAIL`, `FEEDBACK_TO_EMAIL`, `TURNSTILE_SECRET_KEY` (or `RECAPTCHA_SECRET_KEY`), `APP_BASE_URL`, `SECURITY_ALERT_WEBHOOK_URL`, `OPERATIONAL_ALERT_WEBHOOK_URL`
- **Verification Status:** `npx vercel env ls` failed because the local Vercel CLI token is invalid/expired (`Error: The specified token is not valid. Use vercel login`). Remote Vercel env presence **must be verified in the Vercel Dashboard** before deploying.

---

## 7. Database Migration Assessment

**File:** `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql`
- **SQL & Compatibility:** Valid PostgreSQL (`CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE INDEX IF NOT EXISTS idx_profiles_public_display_name_trgm ON public.profiles USING gin (lower(COALESCE(display_name, '')) gin_trgm_ops) WHERE is_public = true;`). Matches the exact expression and `WHERE p.is_public = true` predicate in `public.list_public_profiles()` (`20260814190000_add_public_social_profile_rpc.sql`).
- **Idempotency & Locking:** Safe to re-run (`IF NOT EXISTS`). Note: standard `CREATE INDEX` briefly takes a `SHARE` lock (blocks writes during index build; reads continue). For large production tables, `CREATE INDEX CONCURRENTLY` outside a transaction is preferred.
- **Check if Already Applied:** Run in Supabase SQL Editor:
  ```sql
  SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_profiles_public_display_name_trgm';
  ```
- **Recommended Procedure (only with authorization):** Verify via `SELECT` above → run `supabase db push` (or execute in SQL Editor) during low-traffic window → re-run `SELECT` to confirm index exists.

---

## 8. Vercel Serverless Function Limit (12 / 12 Hobby Cap)

**Current Deployed Functions (12 / 12):**
1. `api/health.js` *(essential)*
2. `api/tmdb-proxy.js` *(essential)*
3. `api/edge-meta.js` *(essential — SEO/OG meta)*
4. `api/sitemap.js` *(essential — `/sitemap.xml`)*
5. `api/follow.ts` *(essential — handles `/api/follow` + `/api/unfollow`)*
6. `api/notifications.js` *(essential — consolidated unread-count + mark-read)*
7. `api/enrichment.ts` *(essential — consolidated ratings + TVmaze routes)*
8. `api/recommend.js` *(essential — AI recommendations)*
9. `api/feedback.js` *(essential — contact/feedback)*
10. `api/client-errors.js` *(essential — client telemetry)*
11. `api/user/followed.js` *(candidate for future consolidation)*
12. `api/jobs/check-followed-updates.js` *(essential — daily Vercel Cron)*

**Cost-Free Recommendation:** Do **not** upgrade to Vercel Pro. All 12 slots are full; if a new endpoint is ever needed in the future, consolidate `api/user/followed.js` into `api/follow.ts` (or `api/notifications.js` via `vercel.json` rewrite) without changing external API URLs.

---

## 9. Release Verification Results (Phase 7 vs. Phase 6)

| Check | Phase 6 | Phase 7 (Current) |
|---|---|---|
| `npm run test:ci` | Passed | **Passed** (`eslint .`, `tsc --noEmit`, `test:security` 20/20, `test:privacy` 5/5, `test:professionalization` 7/7, `i18n:verify`) |
| `npm run test:unit` | 160/160 passed | **160/160 passed** (0 failed, 0 skipped) |
| `npm run build` + `check:bundle` | Passed (`1123.1 KiB`) | **Passed** (`1.71s`, `1123.1 KiB` total preload graph) |
| `npm audit --omit=dev` | 0 vulnerabilities | **0 vulnerabilities** |

---

## 10. Exact Deployment Procedure (Wait for Authorization)

1. Confirm `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CRON_SECRET`, `OPENAI_API_KEY`, and Supabase env vars are set in Vercel Dashboard.
2. Stage only the release files listed in Section 3 (explicit paths, **not** `git add .`).
3. Commit on `main` and push to `origin/main` to trigger Vercel production build (or deploy via authenticated `vercel --prod`).
4. With explicit DB authorization, verify/apply `20261125120000_add_profile_search_trgm_index.sql`.
5. Post-deploy smoke test:
   - `GET https://cinetrekker.vercel.app/api/health` → `200` with `database: true`.
   - `POST https://cinetrekker.vercel.app/api/recommend` (unauthenticated) → `401`.
   - Load `https://cinetrekker.vercel.app/` in browser → verify `/tmdb-logo.svg`, 12/12 Quick Start posters, and Arabic (`ar`) localization.

## 11. Rollback Procedure

- **Application Rollback (Zero-downtime):** In Vercel Dashboard → Deployments → promote the previous `0a0e561` production deployment to Production ("Instant Rollback"), or `git revert <release-commit-sha>` and push `main`.
- **Database Rollback (if migration was applied):** `DROP INDEX IF EXISTS public.idx_profiles_public_display_name_trgm;` (additive index only; dropping it is non-destructive).

## 12. Outstanding Risks

- **Vercel CLI token expired locally:** Remote Vercel env vars could not be inspected automatically.
- **`package-lock.json`:** `package.json` replaced `@vitejs/plugin-react-swc` with `@vitejs/plugin-react` without updating `package-lock.json`; Vercel uses `npm ci` or `npm install` — if `npm ci` runs on Vercel, `package-lock.json` mismatch could fail CI unless `package-lock.json` is synchronized or `plugin-react-swc` is kept for Linux.
- **Unverified authenticated E2E & load testing:** Live Supabase auth flows and concurrent load behavior remain unmeasured.

---

**Ready for your explicit authorization** before committing, pushing, applying migrations, or deploying.
