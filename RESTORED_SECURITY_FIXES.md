# Restored Security & Reliability Fixes

**Branch:** `main` (`0a0e561` + restored working-tree changes)  
**Date:** 2026-11-25

## 1. Findings: Pulled Branch State vs. Restored Fixes

### Already Present on Pulled Branch
- **Zod v4 compatibility (`src/lib/validation.ts`)**: `.issues` handling and jitless mode were already present via pulled commit `72e78a1`.
- **Partial Vercel Cron auth (`api/jobs/check-followed-updates.js`)**: `isAuthorizedCronCall` already accepted both `x-cron-secret` and `Authorization: Bearer <CRON_SECRET>`, but used string equality rather than `crypto.timingSafeEqual`, the handler still rejected non-`POST` requests with `405`, and cursor advancement still used `notificationsCreated` instead of the last processed loop index.

### Restored on Current Branch
1. **Vercel Cron (`api/jobs/check-followed-updates.js`)**:
   - Added `crypto.timingSafeEqual` for secret comparison.
   - Allowed both `GET` (Vercel Cron `Authorization: Bearer <CRON_SECRET>`) and `POST` (`x-cron-secret`).
   - Added `computeNextCursor` using `lastProcessedIndex` so deadline-truncated batches advance accurately without skipping or duplicating titles.
2. **AI Recommendation Endpoint (`api/recommend.js`)**:
   - Verified `src/` has no frontend callers of `/api/recommend` (the Recommendations page uses client-side TMDB queries).
   - Restored `authenticateRequest(req)` and `enforceAuthenticatedRequestSecurity` (per-user + IP rate limiting).
   - Restored `parseBody(req)` and `LANGUAGE_PATTERN` (`^[a-z]{2}(?:-[A-Z]{2})?$`) validation.
   - Added `OPENAI_TIMEOUT_MS = 10_000` with `fetchWithTimeout` and `504` response on `AbortError`.
   - Removed debug logging while preserving TMDB v3/v4 helpers (`formatTmdbRequest`, `fetchTmdb`, `__testables`).
3. **Distributed Rate Limiting (`api/_lib/requestSecurity.js`)**:
   - Added `recommend` rate-limit policy (`windowMs: 60_000`, `ipMaxRequests: 15`, `userMaxRequests: 10`).
   - Restored `isRateLimitedDistributed` using Upstash Redis REST `INCR` + `PTTL` pipeline with a `1500ms` timeout and safe fallback to in-memory rate limiting when Redis is unconfigured or unavailable.
4. **Trusted Types (`src/lib/trustedTypes.ts`)**:
   - Replaced unsafe pass-through `(v) => v` policies with `DOMPurify.sanitize(..., { RETURN_TRUSTED_TYPE: false })` via `isomorphic-dompurify`.
   - Restricted `createScriptURL` to an explicit `ALLOWED_SCRIPT_ORIGINS` allowlist (`vercel.live`, `va.vercel-scripts.com`, `challenges.cloudflare.com`, `cloud.umami.is`), throwing `TypeError` for untrusted origins.
   - Blocked `default` policy `createScript` calls with `TypeError`.
5. **Health & Local Storage Resilience (`api/health.js`, `src/contexts/AuthenticatedUserListsProvider.tsx`)**:
   - Restored live Supabase REST `HEAD` database probe (`PROBE_TIMEOUT_MS = 1500`) in `api/health.js` with test-injection helpers (`setDatabaseProbeForTests`, `resetDatabaseProbeForTests`).
   - Guarded `JSON.parse(storedHidden)` in `AuthenticatedUserListsProvider.tsx` with `try/catch` and `Array.isArray` validation, falling back to `[]` with `logger.warn` on corrupted storage.
6. **Windows Build & Bundle Budget (`package.json`, `vite.config.ts`)**:
   - Kept `@vitejs/plugin-react` (replacing `@vitejs/plugin-react-swc` due to Windows `@swc/core` DACL cache failure).
   - Added `dompurify` and `isomorphic-dompurify` to the `vendor-ui` manual chunk in `vite.config.ts` to keep the entry chunk within the bundle budget.

## 2. Files Changed

- `api/jobs/check-followed-updates.js`
- `api/recommend.js`
- `api/_lib/requestSecurity.js`
- `src/lib/trustedTypes.ts`
- `api/health.js`
- `src/contexts/AuthenticatedUserListsProvider.tsx`
- `vite.config.ts`
- `package.json` (existing unstaged `@vitejs/plugin-react` swap)
- `tests/security-api.test.mjs`
- `tests/notification-worker-runtime.test.mjs`

## 3. Conflicts Resolved

None. All restored changes were applied via targeted edits onto the updated `main` branch without overwriting newer features or dropping any stashes.

## 4. Tests & Verification Executed

All checks were executed after the final edits on `main`:

| Check | Command | Result |
|---|---|---|
| CI Suite | `npm run test:ci` | Passed (`eslint .`, `tsc --noEmit`, `i18n:verify`) |
| Security Tests | `npm run test:security` (via `test:ci`) | 20/20 passed |
| Privacy Tests | `npm run test:privacy` (via `test:ci`) | 5/5 passed |
| Professionalization Tests | `npm run test:professionalization` (via `test:ci`) | 7/7 passed |
| Unit Tests | `npm run test:unit` | 155/155 passed (0 failed, 0 skipped) |
| Production Build & Budget | `npm run build` | Passed in 1.99s (`index` 321.2 KiB, preload graph 1204.9 KiB) |
| Production Dependency Audit | `npm audit --omit=dev` | 0 vulnerabilities |
| Local Dev Server | `npm run dev` (`http://localhost:8080/`) | Running, HTTP 200 |

## 5. Newer Features Preserved

- **Tonight's Pick** 3-tap decision engine, guided modal flow, and styling (`93e286b`, `e388a07`, `76981ac`)
- **Typography & Edge CDN Caching** for catalog routes and sitemaps (`0a0e561`)
- **Design System & Navigation Deduplication** (`2986c85`, `d4ce355`)

## 6. Remaining Security / Engineering Concerns

- Per-user notification state duplication and `followed_title_state_user` fan-out at scale.
- Client error / observability external sink (e.g., Sentry) remains unwired.
