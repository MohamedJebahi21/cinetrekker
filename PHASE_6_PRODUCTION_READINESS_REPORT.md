# Phase 6 — Independent Production Readiness Verification Report

**Project:** CineTrekker  
**Live Deployment Tested:** `https://cinetrekker.vercel.app`  
**Local Working Tree:** `F:/My Own Games/CineTrekker/cinetrekker` (`main` @ `0a0e561` + uncommitted Phase 2/3/5 working-tree changes)  
**Date:** 2026-11-25

---

## 1. Executive Verdict

**Verdict: CONDITIONALLY READY (Local Working Tree) / NOT READY AS CURRENTLY DEPLOYED (`https://cinetrekker.vercel.app`)**

- **Live Production (`https://cinetrekker.vercel.app`) is currently NOT production-ready** because none of the Phase 2 security fixes or Phase 5 browser/localization/performance remediations have been committed or deployed to Vercel yet. Live `/api/recommend` currently responds `400 {"error":"Missing prompt"}` to unauthenticated `POST` requests (confirming no auth gate is live), and all 4 Phase 4 browser defects (`ERR_BLOCKED_BY_ORB` TMDB footer SVG, 3 broken Quick Start posters, untranslated Arabic Quick Start/Tonight's Pick, and older CSP `style-src`) are reproducible on the live site today.
- **Local Working Tree** passes all automated CI, unit (`160/160`), security (`20/20`), privacy (`5/5`), i18n, and production bundle checks (`1123.1 KiB` preload graph, `0` prod vulnerabilities), and fixes all Phase 4 browser defects. However, **three operational/database gaps** prevent an unconditional "Production-Ready" sign-off:
  1. `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` is untracked locally and unverified against production Supabase.
  2. Live authenticated E2E flows (signup/login/OAuth, Supabase RLS writes, follow/notifications, `/api/recommend` with live JWT) and real load/concurrency testing could not be executed in this audit.
  3. External error tracking (e.g., Sentry) remains unwired, and `@vitejs/plugin-react` (Babel) is swapped in `package.json` / `vite.config.ts` for Windows SWC compatibility.

---

## 2. Verified Phase 5 Fixes (Local Working Tree)

| Item | Verification Method | Result |
|---|---|---|
| **TMDB Footer Attribution (`DEF-01`)** | `git diff`, `public/tmdb-logo.svg` (2,065 B), Playwright DOM check | **Verified**: `Footer.tsx` uses `/tmdb-logo.svg`; `naturalWidth: 300`, `0` broken images across 43 local routes. |
| **Quick Start Posters & Fallback (`DEF-02`)** | `OnboardingQuickStart.tsx` inspection + Playwright `quickStartBroken` | **Verified**: 3 updated TMDB paths + `getImageUrl(..., "w342")` + `failedPosters` `onError` fallback (`12/12` loaded locally). |
| **Translations & RTL (`DEF-03`)** | `en/ar/fr/es/de/tr.json` diff, `i18n:verify`, `locale-copy-regression.test.mjs`, `home_ar_rtl.png` | **Verified**: All 54 keys present and translated across 6 locales; `text-start`, `end-1.5`, `rtl:rotate-180` applied. |
| **Dynamic Validation Imports (`IMP-04`)** | Inspected `main.tsx`, `UserListsContext.tsx`, `AuthenticatedUserListsProvider.tsx`, `useSearch.ts`, `useWatchedQueries.ts`, `useFollowedShows.ts` | **Verified with minor note**: `z.config({ jitless: true })` remains in `validation.ts` and `credentialValidation.ts`. Validation runs before every `supabase.from(...)` / `localStorage` write in async handlers. |
| **Details Polish (`IMP-01`)** | `Details.tsx` diff inspection | **Verified**: Duplicate runtime removed from hero meta row (`quickFacts` pill preserved); `"Watch Trailer"` localized. |
| **Calendar Next Release (`IMP-03`)** | `Calendar.tsx` diff inspection | **Verified**: `calendarSummary.nextRelease` scopes to `targetDays` and `>= todayKey` with fallback. |

---

## 3. Reproduced Regressions & Live-vs-Local Discrepancies

No regressions were reproduced in the local working tree. However, testing `https://cinetrekker.vercel.app` directly reproduced these **live production defects**:

1. **Unauthenticated `/api/recommend` on Live Production:**
   - `POST https://cinetrekker.vercel.app/api/recommend` with `{"query":"sci-fi","language":"en-US"}` and no `Authorization` header returned `400 {"error":"Missing prompt"}` instead of `401 Unauthorized`.
2. **Broken Images on Live Production (`ERR_BLOCKED_BY_ORB`):**
   - Live `/` failed 4 image requests (`blue_short-...svg` footer logo + `The Last of Us`, `Spirited Away`, `True Detective` Quick Start posters).
3. **Untranslated Arabic UI on Live Production:**
   - Setting `i18nextLng=ar` on `https://cinetrekker.vercel.app/` still rendered English `"Welcome to CineTrekker"` and `"Decide What to Watch"`.

---

## 4. Security Findings (Ranked)

### Critical
- **`SEC-01` — Live Production Deployment Lacks Phase 2 Auth & Rate-Limit Controls on `/api/recommend`**
  - **Severity:** Critical (Live Production) / Resolved Locally
  - **Endpoint:** `POST https://cinetrekker.vercel.app/api/recommend` (`api/recommend.js`)
  - **Evidence:** Unauthenticated `POST` to live `/api/recommend` returned `400 {"error":"Missing prompt"}` rather than `401`. Local `api/recommend.js` enforces `authenticateRequest`, `enforceAuthenticatedRequestSecurity`, `LANGUAGE_PATTERN`, and `10_000` ms OpenAI timeout.
  - **Reproduction:** `curl -X POST https://cinetrekker.vercel.app/api/recommend -H "Content-Type: application/json" -d '{"query":"sci-fi"}'`
  - **Recommendation:** Commit and deploy the Phase 2 & Phase 5 changes to Vercel immediately, and verify `POST /api/recommend` without Bearer token returns `401`.

### High
- **`SEC-02` — Live Production Uses Pre-Remediation `check-followed-updates.js`, `requestSecurity.js`, `health.js`, and `trustedTypes.ts`**
  - **Severity:** High (Live Production) / Resolved Locally
  - **Files:** `api/jobs/check-followed-updates.js`, `api/_lib/requestSecurity.js`, `api/health.js`, `src/lib/trustedTypes.ts`
  - **Evidence:** Live `/api/recommend` behavior confirms Vercel is serving pre-Phase-2 code (`0a0e561` or earlier), meaning Upstash Redis distributed rate limiting, timing-safe Cron auth + cursor fix, live Supabase health probe, and DOMPurify Trusted Types are not yet active in production.
  - **Recommendation:** Deploy the verified local working tree and smoke-test `/api/health`, `/api/recommend`, and Cron execution after deployment.

### Medium
- **`SEC-03` — CSP `style-src 'unsafe-inline'` & Broad `img-src https:`**
  - **Severity:** Medium
  - **File:** `vercel.json` (line 133)
  - **Evidence:** Live CSP header and `vercel.json` allow `style-src 'self' 'unsafe-inline'` (and live header omitted `https://fonts.googleapis.com`) and `img-src ... https:`.
  - **Recommendation:** Acceptable trade-off for Tailwind/Radix inline styles and external poster CDNs, while `script-src` and `require-trusted-types-for 'script'` remain strictly enforced.

### Low
- **`SEC-04` — Unhandled Chunk Failure Edge Case on Dynamic Validation Import**
  - **Severity:** Low
  - **Files:** `src/contexts/UserListsContext.tsx`, `src/contexts/AuthenticatedUserListsProvider.tsx`, `src/hooks/useWatchedQueries.ts`, `src/hooks/useFollowedShows.ts`, `src/hooks/useSearch.ts`
  - **Evidence:** `await import("@/lib/validation")` assumes the validation chunk is reachable; if a deployment rolls over mid-session and the chunk hash 404s, the async mutation/query throws (caught by React Query `onError` or global chunk error recovery, except `UserListsContext.addToWatched` which has no local `try/catch` around `import`).
  - **Recommendation:** Acceptable given `chunkErrorRecovery.ts` handles chunk load failures globally; monitor client error telemetry after deploy.

---

## 5. Performance & Scalability Findings

- **Bundle & Preload Graph:** Local `check:bundle` dropped from `1204.9 KiB` to **`1123.1 KiB`** (`-81.8 KiB` via deferred Zod). `vendor-charts` (`406.94 kB`) and `vendor-motion` (`125.32 kB`) remain properly lazy-loaded.
- **Web Vitals:**
  - Local `vite preview` (`1440×900`): `TTFB 9 ms`, `FCP 500 ms`, `LCP 2448 ms`, `CLS 0.0078`.
  - Live production (`https://cinetrekker.vercel.app`, `1440×900`): `TTFB 185 ms`, `FCP 1048 ms`, `LCP 1916 ms`, `CLS 0`.
- **Remaining Heavy Startup Chunk:** `vendor-supabase` (`209.8 KiB`) is eagerly preloaded via `AuthContext` on first paint.
- **Scalability Limits (Unverified Without Load Testing):**
  - Vercel Hobby limit: `api/` currently has **12 / 12** serverless functions (maximum reached; no new top-level files can be added to `api/` without consolidating).
  - Rate limiting: `api/_lib/requestSecurity.js` falls back to per-instance in-memory counters if `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are unset or unreachable.
  - Concurrency / throughput claims (e.g., simultaneous users) **cannot** be established without dedicated load testing.

---

## 6. Database & Operational Risks

- **Unapplied / Untracked Migration (`DB-01` — High):**
  - `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` (`CREATE EXTENSION IF NOT EXISTS pg_trgm; CREATE INDEX IF NOT EXISTS idx_profiles_public_display_name_trgm ...`) exists locally as an untracked file and has **not** been committed or verified in production Supabase.
- **Health Check:** Live `GET https://cinetrekker.vercel.app/api/health` returned `200` with `{"status":"ok",...,"dependencies":{"database":true,"contentProvider":true,"scheduledJobs":true,"rateLimiting":true}}` (note: live deployment still uses the env-presence check rather than the restored live DB probe).
- **Observability Gap (`OPS-01` — Medium):** No external error-tracking sink (e.g., Sentry) or log aggregator is wired for client incidents or serverless 5xx spikes.

---

## 7. Tests Actually Executed (Phase 6)

| Check | Result | Notes |
|---|---|---|
| `npm run test:ci` | **Passed** | `eslint .`, `tsc --noEmit`, `test:security` (20/20), `test:privacy` (5/5), `test:professionalization` (7/7), `i18n:verify` |
| `npm run test:unit` | **Passed (160/160)** | 0 failed, 0 skipped |
| `npm run build` + `npm run check:bundle` | **Passed** | Built in `1.66s`; `1123.1 KiB` total preload graph |
| `npm audit --omit=dev` | **Passed** | `0` vulnerabilities |
| Live Production Playwright (`https://cinetrekker.vercel.app`) | **Executed** | 7 routes, `/api/health`, unauthenticated `/api/recommend`, Arabic RTL, Web Vitals |

---

## 8. Checks That Could Not Be Performed

- **Authenticated Live Flows:** Signup, login, Google OAuth, password recovery, Supabase-synced watchlist/watched mutations, follow/unfollow, notifications inbox, and authenticated `/api/recommend` calls could not be tested without valid test credentials.
- **Live Vercel Cron Execution & Supabase RLS Introspection:** Cannot be triggered or queried directly without production `CRON_SECRET` and Supabase service-role/CLI access.
- **Real Load / Stress Testing & INP Under Contention:** Not possible without a dedicated load-testing harness.

---

## 9. Prioritized Remediation Plan

1. **P0 — Commit & Deploy Phase 2 + Phase 5 Changes:** Stage, review, commit, and deploy the working tree (excluding local audit `.md` reports if desired) so `/api/recommend` auth, Redis rate limiting, Cron cursor/timing-safe auth, DOMPurify Trusted Types, local TMDB logo, Quick Start posters, and 6-locale translations go live.
2. **P1 — Apply & Track Database Migration:** Commit `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql` and apply it via `supabase db push` in the deployment pipeline.
3. **P2 — Post-Deploy Authenticated Smoke Test:** Run an authenticated E2E check against production (login, Watchlist sync, `/api/recommend` 401 vs 200, `/api/health` live DB probe).
4. **P3 — Wire External Observability:** Connect `api/client-errors.js` and serverless error logging to an external alerting sink (e.g., Sentry).
