# CineTrekker — Prioritized Refactoring Roadmap

**Date:** 2026-11-25  
**Execution Principle:** Each phase is independent, testable, and reversible without breaking existing production behavior or exceeding Vercel Hobby limits.

---

## P0 — Critical Correctness, Security & Deployment Parity

| ID | Task | Files Affected | Est. Effort | Regression Risk | Required Tests & Acceptance Criteria |
|---|---|---|---|---|---|
| **P0-1** | **Deduplicate remaining RLS policies & wrap `auth.uid()`** on `comments`, `comment_likes`, `user_preferences` | New Supabase migration | 1h | Low–Med (test CRUD as `anon` & `authenticated`) | Apply via SQL Editor/migration; `get_advisors("performance")` shows 0 `multiple_permissive_policies` / `auth_rls_initplan` on those tables; comment/like/pref CRUD works. |
| **P0-2** | **Enable Leaked Password Protection & Vercel Preview env parity** | Supabase Auth Dashboard; Vercel Env Settings | 15m | None | Leaked password protection enabled; `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `OMDB_API_KEY` set for `Preview`. |

---

## P1 — High-Value Structural & API Improvements

| ID | Task | Files Affected | Est. Effort | Regression Risk | Required Tests & Acceptance Criteria |
|---|---|---|---|---|---|
| **P1-1** | **Consolidate `api/user/followed.js` into `api/follow.ts`** | `api/follow.ts`, `api/user/followed.js` (remove), `vercel.json` | 1h | Low | `npm run test:security`, `npm run test:unit`; `/api/user/followed?user_id=...` returns identical JSON; function count drops `12/12` → `11/12`. |
| **P1-2** | **Extract shared `requireAuthenticatedUser` guard in `api/_lib/requestSecurity.js`** | `api/_lib/requestSecurity.js`, `api/follow.ts`, `api/notifications.js`, `api/recommend.js` | 1.5h | Low | `npm run test:security` (20/20) and `tests/notification-worker-runtime.test.mjs` pass; auth/rate-limit responses unchanged. |
| **P1-3** | **Enable `api/` type-checking & ESLint unused-vars rule** | `tsconfig.json`, `tsconfig.api.json`, `eslint.config.js` | 2h | Low | `npm run lint` and `npm run type-check` pass with `api/` included and `no-unused-vars` active. |
| **P1-4** | **Defer Zod import in `Profile.tsx` & `Settings.tsx`** | `src/pages/Profile.tsx`, `src/pages/Settings.tsx` | 30m | Low | `npm run build` + `check:bundle`; `vendor-validation` no longer eagerly loaded on Profile/Settings initial render; invalid display names still rejected. |

---

## P2 — Maintainability & Performance Improvements

| ID | Task | Files Affected | Est. Effort | Regression Risk | Required Tests & Acceptance Criteria |
|---|---|---|---|---|---|
| **P2-1** | **Decompose `src/pages/Profile.tsx` (3,668 lines)** into `src/components/profile/*` + `useProfilePageData.ts` | `src/pages/Profile.tsx`, `src/components/profile/*`, `src/hooks/` | 4–6h | Medium | `npm run test:ci`, `npm run test:unit`, Playwright profile & visual regression tests pass; zero UI/state regression. |
| **P2-2** | **Decompose `Details.tsx` (1,760), `Search.tsx` (1,625), `Settings.tsx` (1,566), `Calendar.tsx` (1,525)** | `src/pages/{Details,Search,Settings,Calendar}.tsx`, `src/components/*` | 6–8h | Medium | Full `npm run test:ci`, `npm run test:unit`, `npm run test:smoke`, `visual-regression.spec.ts` pass. |
| **P2-3** | **Wire unwired unit tests into `test:unit`** (`edge-meta-shell`, `site-name-structured-data`, `suggested-people-watched`, `validation`) | `package.json`, `tests/*.test.mjs` | 30m | None | All 4 tests pass inside `npm run test:unit`. |
| **P2-4** | **Remove unused runtime/dev dependencies** (`@sentry/node`, `@sentry/react`, `html-to-image`, `lodash`, `@types/lodash`, `picomatch`, `scheduler`, redundant `playwright`, unused `@radix-ui/*`) | `package.json`, `package-lock.json` | 1h | Low | Clean `npm ci`, `npm run build`, `npm run test:ci`, `npm run test:unit` all pass; `npm audit --omit=dev` = 0. |

---

## P3 — Optional Cleanup & Documentation Polish

| ID | Task | Files Affected | Est. Effort | Regression Risk | Required Tests & Acceptance Criteria |
|---|---|---|---|---|---|
| **P3-1** | **Remove 38 verified dead files** (16 unused `src/components/ui/*`, 4 orphaned `details/*`, 6 unused hooks, `lib/tmdbSsr.js`, `src/lib/{sentry,idb,cardNormalization}.ts`, `src/utils/helpers.ts`, `MediaPreviewModal.tsx`, `DailyReleaseHighlight.tsx`, `WatchlistStats.tsx`, `StreamingBadges.tsx`, `OnboardingTooltip.tsx`, `RatingInput.tsx`, `mood-result.utils.ts`, `src/pages/profile.utils.ts`) | Listed in `FILE_CLEANUP_MANIFEST.md` §1.1–1.2 | 1h | Low | `npm run lint`, `npm run type-check`, `npm run build`, `npm run test:ci`, `npm run test:unit` pass. |
| **P3-2** | **Remove `_headers` & archive historical audit docs** | `_headers`, `scripts/verify-security-config.mjs`, `tests/catalog-caching-and-fonts.test.mjs`, `docs/archive/*`, root `*.md` audit reports | 1h | None | `npm run test:ci` & `test:unit` pass; `docs/` root contains only canonical guides. |
| **P3-3** | **Reconcile Supabase remote migration history & audit `supabase/functions/`** | `supabase/migrations/`, `supabase/functions/`, `vite.config.ts` | 1h | Low | `npx supabase migration list --remote` cleanly aligned; dev TMDB proxy verified. |
