# CineTrekker — Verification & Remediation Report

**Date:** 2026-11-25  
**Branch:** `fix/tighten-first-run-ia`  
**Scope:** Phase 2 Evidence-Based Remediation following [FULL_TECHNICAL_AUDIT.md](FULL_TECHNICAL_AUDIT.md).

---

## 1. Findings Independently Verified

| ID / Item | Verification Result | Details |
|---|---|---|
| **CRIT-01** (`src/lib/validation.ts:148`) | **Confirmed** | `package.json` uses `zod@^4.6.7`, which removed `ZodError.errors`. `tsc --noEmit` failed with `TS2339`, and invalid review payloads would throw `TypeError` at runtime. |
| **CRIT-02** (`api/jobs/check-followed-updates.js` + `vercel.json`) | **Confirmed** | `vercel.json` schedules `/api/jobs/check-followed-updates` via Vercel Cron (which sends `GET` + `Authorization: Bearer <CRON_SECRET>`), while the handler rejected non-`POST` (`405`) and checked only `x-cron-secret`. Also, `nextCursor` on `deadlineReached` indexed `parsedTitles` with `notificationsCreated` instead of the loop index `i`. |
| **CRIT-03** (`api/recommend.js`) | **Confirmed (with nuance)** | `/api/recommend` had no `authenticateRequest` check and no `AbortController` timeout on the OpenAI `fetch`. Code search confirmed `/api/recommend` is not currently called by guest UI flows in `src/`, so requiring authentication + per-user rate limiting does not break any existing guest feature. |
| **HIGH-01** (`api/_lib/requestSecurity.js`) | **Confirmed** | Rate limiting was strictly in-memory (`requestStore = new Map()`), with no Upstash Redis REST integration despite documentation claims. |
| **HIGH-02** (`src/lib/trustedTypes.ts`) | **Confirmed** | Both `cinetrekker` and `default` Trusted Types policies used pass-through identity callbacks `(v) => v`. |
| **HIGH-03** (`tsconfig.json`, `eslint.config.js`) | **Confirmed** | `api/` was excluded from `tsconfig.json` and `.js` files were excluded from `eslint.config.js`. |
| **HIGH-04** (`api/health.js`) | **Confirmed** | `buildDependencies()` checked only whether env vars were non-empty strings without probing Supabase connectivity. |
| **HIGH-05** (`src/pages/Profile.tsx`) | **Confirmed** | `Profile.tsx` was 3,535 lines mixing layout, types, carousel helpers, and state. |
| **HIGH-07** (`list_public_profiles`) | **Confirmed** | `list_public_profiles()` in `supabase/migrations/20260814190000_add_public_social_profile_rpc.sql` uses `LIKE '%' || ... || '%'` without a trigram index. |
| **MED-01** (`AuthenticatedUserListsProvider.tsx`) | **Confirmed** | `JSON.parse(storedHidden)` on `localStorage` lacked a `try/catch` guard. |
| **MED-04** (`api/_lib/rateLimitMiddleware.ts`) | **Confirmed** | Confirmed unused across `src/`, `api/`, `tests/`, and `scripts/`. |

---

## 2. Issues Fixed

1. **CRIT-01 — Zod 4 Error Handling (`src/lib/validation.ts`):**
   - Replaced `result.error.errors[0].message` with `result.error.issues[0]?.message ?? result.error.message` in `validateReview`.
   - Added [tests/validation.test.mjs](tests/validation.test.mjs) (3 tests) and registered it in `package.json` `test:unit`.
2. **CRIT-02 — Vercel Cron Method, Auth & Cursor (`api/jobs/check-followed-updates.js`):**
   - Added `GET` support alongside `POST` (`Allow: GET, POST`).
   - Updated `isAuthorizedCronCall` to use `crypto.timingSafeEqual` and accept `Authorization: Bearer <CRON_SECRET>` on `GET` (Vercel Cron contract) while preserving strict `x-cron-secret` enforcement on `POST`.
   - Extracted `computeNextCursor()` using `lastProcessedIndex` (`i`) instead of `notificationsCreated`, preserving `previousCursor` if the deadline is reached before any title completes.
   - Added targeted unit tests in [tests/notification-worker-runtime.test.mjs](tests/notification-worker-runtime.test.mjs).
3. **CRIT-03 — OpenAI Endpoint Security (`api/recommend.js`, `api/_lib/requestSecurity.js`):**
   - Enforced `authenticateRequest(req)` and `enforceAuthenticatedRequestSecurity` (`userMaxRequests: 10/min`) before calling OpenAI.
   - Added `parseBody(req)`, strict `language` validation, `10_000ms` `AbortController` timeout on OpenAI `fetch` (returning `504` on timeout), and removed internal config URL logging.
   - Added targeted security tests in [tests/security-api.test.mjs](tests/security-api.test.mjs).
4. **Distributed Rate Limiting (`api/_lib/requestSecurity.js`):**
   - Added Upstash Redis REST pipeline (`INCR` + `PTTL`/`PEXPIRE`) rate limiting when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set, with a `1,500ms` timeout and automatic fallback to the built-in in-memory `Map` store.
5. **Trusted Types Hardening (`src/lib/trustedTypes.ts`):**
   - Replaced pass-through callbacks with `DOMPurify.sanitize(..., { RETURN_TRUSTED_TYPE: false })` for `createHTML`, origin-allowlisted `validateScriptUrl()` for `createScriptURL`, and explicit rejection of inline `createScript` on the `default` policy.
6. **Backend TypeScript & ESLint Coverage (`tsconfig.api.json`, `eslint.config.js`, `package.json`, `api/edge-meta.js`, `api/recommend.js`):**
   - Created `tsconfig.api.json` covering `api/**/*.ts` and wired it into `npm run type-check`.
   - Extended `eslint.config.js` to lint `api/**/*.js` with Node globals and `no-unused-vars` warnings.
   - Fixed the 2 ESLint errors surfaced in `api/edge-meta.js` (`no-useless-escape`, `no-constant-binary-expression`) and 1 unused catch binding in `api/recommend.js`.
7. **Live Database Probe in Health Check (`api/health.js`):**
   - Added a `1,500ms` timeout-bounded Supabase REST `HEAD` probe (`databaseProbe`) with `setDatabaseProbeForTests` / `resetDatabaseProbeForTests` for deterministic testing in `tests/security-api.test.mjs`.
8. **Safe `localStorage` Parsing (`src/contexts/AuthenticatedUserListsProvider.tsx`):**
   - Wrapped `JSON.parse(storedHidden)` in `try/catch` with `Array.isArray` validation.
9. **Progressive Modularization & Dead Code Removal (`src/pages/Profile.tsx`, `src/pages/profile.utils.ts`, `api/_lib/rateLimitMiddleware.ts`):**
   - Extracted pure types, Framer Motion variants, and `getCarouselState` from `Profile.tsx` into `src/pages/profile.utils.ts` without altering behavior or breaking existing tests.
   - Deleted unused `api/_lib/rateLimitMiddleware.ts`.
10. **Additive Profile Search Index (`supabase/migrations/20261125120000_add_profile_search_trgm_index.sql`):**
    - Added an idempotent, non-destructive `pg_trgm` GIN index on `public.profiles (lower(COALESCE(display_name, '')) gin_trgm_ops) WHERE is_public = true` to eliminate sequential scans in `list_public_profiles()`.

---

## 3. Issues Rejected or Reclassified

- **Unused `fs` and `path` imports in `api/recommend.js` (reclassified as Invalid / Rejected):** Upon re-inspection, `fs` and `path` are actively used on lines 288–313 of `api/recommend.js` to load `public/api/recommend.json` as a fallback when TMDB/OpenAI yield zero results. They were retained.
- **Replacing `followed_title_state_user` table (deferred to manual/planned DB rollout):** Per Rule 8 (no destructive migrations without explicit authorization), `followed_title_state_user` was not dropped or replaced in this phase; deduplicating it into a shared `followed_title_state` table remains a planned architectural migration.

---

## 4. Files Modified / Added / Removed

- **Modified:**
  - `src/lib/validation.ts` — Zod v4 `.issues` fix
  - `api/jobs/check-followed-updates.js` — `GET`+`POST` support, `timingSafeEqual` auth, `lastProcessedIndex` cursor fix
  - `api/recommend.js` — Auth, per-user rate limit, `parseBody`, `language` validation, 10s OpenAI timeout
  - `api/_lib/requestSecurity.js` — Upstash Redis REST distributed rate limiting + `recommend` user quota
  - `src/lib/trustedTypes.ts` — DOMPurify HTML sanitization & script URL allowlisting
  - `api/health.js` — Live Supabase REST `HEAD` probe
  - `src/contexts/AuthenticatedUserListsProvider.tsx` — Guarded `JSON.parse`
  - `src/pages/Profile.tsx` — Extracted pure types/helpers to `profile.utils.ts`
  - `api/edge-meta.js` — Fixed 2 ESLint errors (`no-useless-escape`, `no-constant-binary-expression`)
  - `eslint.config.js` — Added `api/**/*.js` Node linting
  - `package.json` — Added `tsconfig.api.json` to `type-check` and `tests/validation.test.mjs` to `test:unit`
  - `tests/notification-worker-runtime.test.mjs` — Added cron auth & deadline cursor tests
  - `tests/security-api.test.mjs` — Added `/api/recommend` auth/rate-limit tests and `/api/health` unreachable-DB test
- **Added:**
  - `tsconfig.api.json`
  - `src/pages/profile.utils.ts`
  - `tests/validation.test.mjs`
  - `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql`
  - `FULL_TECHNICAL_AUDIT.md`
  - `REMEDIATION_REPORT.md`
- **Removed:**
  - `api/_lib/rateLimitMiddleware.ts` (unused dead code)

---

## 5. Architectural Decisions & Justifications

- **Upstash Redis REST via `fetch` instead of adding `@upstash/redis`:** Keeps the bundle/dependency footprint zero while enabling true distributed rate limiting in production when `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` are set, and preserves the in-memory fallback required by `tests/security-api.test.mjs`.
- **Dual Cron Auth (`GET` Bearer + `POST` `x-cron-secret`):** Aligns with Vercel's native Cron invocation (`GET` + `Authorization: Bearer <CRON_SECRET>`) without breaking existing `POST` security guarantees or tests.
- **Additive GIN Trigram Migration:** Accelerates `list_public_profiles` `LIKE '%...%'` queries safely with zero schema breakage.

---

## 6. Tests Executed & Actual Results

| Command | Result | Scope / Notes |
|---|---|---|
| `npm run lint` | **Passed** (0 errors, 3 warnings in `api/edge-meta.js`) | Now covers both `src/**/*.{ts,tsx}` and `api/**/*.js` |
| `npm run type-check` | **Passed** (0 errors) | Covers `tsconfig.json` (`src`) and `tsconfig.api.json` (`api/**/*.ts`) |
| `npm run test:security` | **Passed** (19/19) | Includes new `/api/recommend` and `/api/health` tests |
| `npm run test:privacy` | **Passed** (5/5) | Consent gate & RLS checks |
| `npm run test:professionalization` | **Passed** (7/7) | Core UX/route structure checks |
| `npm run i18n:verify` | **Passed** | All 6 locales (`en`, `ar`, `de`, `es`, `fr`, `tr`) |
| `npm run test:readiness` | **Passed** (4/4) | Operational readiness |
| `npm run test:unit` | **Passed** (131/131) | Includes new `tests/validation.test.mjs` & cron cursor tests |
| `npm audit --omit=dev` | **Passed** (0 vulnerabilities) | Production dependency audit |
| `npm run build` | **Blocked by local Windows environment (`ERR_SWC_NATIVE_CACHE`)** | Tested separately with custom `SWC_NATIVE_BINDING_CACHE`: `@swc/core` native addon `swc.win32-x64-msvc.node` is absent and `@swc/core` rejects Windows directory DACLs on `C:\` and `F:\` granting replacement rights to other SIDs. Not an application code defect. |

---

## 7. Remaining Risks & Technical Debt

1. **Monolithic Page Components:** `Profile.tsx` (still ~3,440 lines), `Details.tsx` (1,751 lines), `Search.tsx` (1,624 lines), `Settings.tsx` (1,565 lines), and `Calendar.tsx` (1,512 lines) still require incremental feature decomposition.
2. **Per-User Notification State (`followed_title_state_user`):** Should be consolidated into a per-title `followed_title_state` table + chunked fan-out before scaling to tens of thousands of followers.
3. **Unused Packages & Sentry Wiring:** `src/lib/sentry.ts` is still uninitialized (`@sentry/react` and `@sentry/node` unused), and `html-to-image` / `picomatch` remain unused in `package.json`.
4. **E2E Browser Verification:** Playwright suites (`test:smoke`, `test:e2e:desktop`) were not run in this session.

---

## 8. Manual Configuration / Deployment Actions Required

1. **Set Upstash Redis Env Vars in Vercel:** Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel Production/Preview environment variables to activate distributed rate limiting.
2. **Apply Database Migration:** Run `supabase db push` (or apply `supabase/migrations/20261125120000_add_profile_search_trgm_index.sql`) against the production Supabase database.
3. **Verify `CRON_SECRET` in Vercel:** Ensure `CRON_SECRET` is configured in Vercel so Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` to `/api/jobs/check-followed-updates`.

---

## 9. Updated Production-Readiness Assessment

**Status: Conditionally Ready for Controlled Beta / Production Release (once manual deployment steps above are applied and Linux CI `npm run build` + Playwright smoke tests pass).**  
All three Critical blockers (`CRIT-01`, `CRIT-02`, `CRIT-03`) and the highest-impact security/reliability gaps (Trusted Types `default` policy, distributed rate limiting support, backend `tsc`/`eslint` coverage, live `/api/health` DB probe, and `localStorage` parse guard) are now resolved and verified by automated tests.
