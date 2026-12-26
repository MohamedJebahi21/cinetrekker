# CineTrekker — Complete Codebase Audit Report

**Repository:** `https://github.com/MohamedJebahi21/cinetrekker` (`main` @ `1f5a66a`)  
**Live URL:** `https://cinetrekker.vercel.app`  
**Audit Date:** 2026-11-25  
**Mode:** Strictly Read-Only Engineering Investigation

---

## 1. Executive Summary & Overall Assessment

CineTrekker is a feature-rich, production-deployed React 19 + TypeScript + Vite + Supabase + Vercel Hobby SPA with strong security fundamentals (CSP with Trusted Types, DOMPurify, timing-safe Cron auth, Upstash Redis distributed rate limiting, Zod validation, and owner-scoped RLS) and unusually thorough regression/i18n/privacy test gates.

However, rapid iterative feature development and multiple audit/remediation cycles have left significant **structural bloat, dead code, oversized page components, and repository clutter**:
- **Frontend:** 10 pages/components exceed 700 lines, led by `src/pages/Profile.tsx` (3,668 lines), `src/pages/Details.tsx` (1,760 lines), `src/pages/Search.tsx` (1,625 lines), `src/pages/Settings.tsx` (1,566 lines), and `src/pages/Calendar.tsx` (1,525 lines).
- **Dead Code & Unused Assets:** 38 unreferenced source/lib files (including 16 unused `src/components/ui/*` primitives, 4 orphaned `src/components/details/*` files, 6 unused hooks, `lib/tmdbSsr.js`, `src/lib/sentry.ts`, `src/lib/idb.ts`, `src/lib/cardNormalization.ts`, `src/utils/helpers.ts`), plus unused runtime dependencies (`@sentry/node`, `@sentry/react`, `html-to-image`, `lodash`, `picomatch`, `scheduler`).
- **Backend (`api/`):** Reaches the **12 / 12 Vercel Hobby serverless function cap**, mixes `.js` and `.ts` without `tsc` or ESLint coverage (`tsconfig.json` excludes `api/` and `eslint.config.js` only lints `**/*.{ts,tsx}`), and duplicates auth + rate-limit boilerplate across endpoints.
- **Documentation & Root Clutter:** `docs/` contains 132 files (~120 dated point-in-time audit/remediation reports alongside 6 canonical guides), plus 8 untracked root audit `.md` files and legacy `_headers` / `lib/tmdbSsr.js`.

---

## 2. Repository Baseline

| Dimension | Current State |
|---|---|
| **Stack** | React `19.3.1`, TypeScript `5.9.3` (`strict: true`), Vite `8.3.5` (`@vitejs/plugin-react` `6.0.1`), Tailwind CSS `3.4.19`, TanStack Query `5.105.1`, React Router `7.18.5`, i18next `26.7.1` (6 locales: `en`, `ar`, `fr`, `es`, `de`, `tr`), Zod `4.6.7`, Supabase JS `2.118.0` |
| **Runtime / Pinning** | Node `22.x` pinned in `.nvmrc`, `package.json`, GitHub Actions, and Vercel project settings; `npm` (`legacy-peer-deps=true` in `.npmrc` for `eslint-plugin-react-hooks@5.2.0` vs `eslint@^10.14.0`) |
| **Codebase Size** | 343 TS/TSX/JS files in `src/` & `api/`; 43 lazy-loaded pages in `src/AppRoutes.tsx`; 12 serverless functions + 17 helper modules in `api/`; 36 SQL migrations in `supabase/migrations/` |
| **Git State** | Clean `main` @ `1f5a66a`; 11 untracked local files (8 audit `.md` reports + `src/pages/profile.utils.ts`, `tests/validation.test.mjs`, `tsconfig.api.json`); 5 preserved stashes (`stash@{0}`–`stash@{4}`) |

---

## 3. Architecture Evaluation

### 3.1 Frontend Architecture
- **Strengths:**
  - All 43 route pages in `src/AppRoutes.tsx` are `React.lazy()`-loaded with route-aware skeleton fallbacks (`RouteSpinner`).
  - Zero real inter-file circular imports in `src/`.
  - `src/App.tsx` defers non-critical UI enhancements (`CommandPalette`, `KeyboardShortcuts`, `FollowNotificationMonitor`, `Footer`, `MobileBottomNav`, `CookieConsent`) via `scheduleIdleTask`.
  - Dynamic Zod validation imports in `UserListsContext`, `AuthenticatedUserListsProvider`, `useSearch`, `useWatchedQueries`, and `useFollowedShows` keep the initial preload graph at `1123.1 KiB`.
- **Weaknesses:**
  - **Monolithic Page Components:** `src/pages/Profile.tsx` (3,668 lines, 16 `useState`/`useQuery`/`useMutation` calls) mixes profile editing, avatar upload, pinned favorites, carousel state, stats/charts, social followers, actor matches, and activity feeds into one file, and statically imports `validateDisplayName` from `@/lib/validation` (pulling Zod eagerly into the Profile chunk). Same pattern in `Details.tsx` (1,760 lines), `Search.tsx` (1,625 lines), `Settings.tsx` (1,566 lines), and `Calendar.tsx` (1,525 lines).
  - **Context Coupling:** `AuthContext`, `UserListsContext`, `AuthenticatedUserListsProvider`, `ContentPolicyContext`, and `ThemeContext` wrap the entire app; `UserListsContext` delegates to `AuthenticatedUserListsProvider` but shares query invalidation keys manually across `App.tsx` (`refreshableQueryKeys` Set), hooks, and pages.
  - **Orphaned Refactor Artifacts:** `src/components/details/{ActionButtons,DetailsInfo,MediaGallery,StreamingInfo}.tsx` exist alongside a 1,760-line `Details.tsx` that no longer imports them.

### 3.2 Backend & API Architecture (`api/`)
- **Vercel Hobby 12/12 Function Cap:** Currently at **12 / 12** (`health.js`, `tmdb-proxy.js`, `edge-meta.js`, `sitemap.js`, `follow.ts`, `notifications.js`, `enrichment.ts`, `recommend.js`, `feedback.js`, `client-errors.js`, `user/followed.js`, `jobs/check-followed-updates.js`).
- **Consolidation Opportunity:** `api/user/followed.js` (87 lines, `GET` on `movie_followers`) duplicates the exact domain, `UUID_REGEX`, and auth/rate-limit checks of `api/follow.ts` (141 lines, `POST`/`DELETE` on `movie_followers`). Consolidating `GET /api/user/followed` into `api/follow.ts` via a `vercel.json` rewrite frees **1 serverless function slot** (`11/12`) with zero API contract change.
- **Repeated Endpoint Boilerplate:** `follow.ts`, `user/followed.js`, `notifications.js`, and `recommend.js` each repeat the 3-step `enforceRequestSecurity` → `authenticateRequest` → `enforceAuthenticatedRequestSecurity` guard (~30 lines each).
- **No TypeScript/ESLint Gate on `api/`:** `tsconfig.json` explicitly excludes `api` (and `tsconfig.api.json` is untracked and unused by CI), while `eslint.config.js` only matches `**/*.{ts,tsx}` — leaving 9 `.js` endpoints and 11 `.js` `_lib/` helpers unlinted and untype-checked.

### 3.3 Database & Auth Architecture (Supabase)
- **Strengths:**
  - Live `api/health.js` probe (`profiles` `HEAD` query) verified `200 OK` with `SUPABASE_SERVICE_ROLE_KEY`.
  - `20261125120000_add_profile_search_trgm_index.sql` and `20261125233000_harden_functions_and_rls.sql` are applied in production (`function_search_path_mutable` = 0; `notifications` RLS cleaned to 4 owner-only policies).
- **Remaining Database Debt:**
  - **Duplicate Permissive RLS Policies & `auth_rls_initplan`:** `public.comments`, `public.comment_likes`, `public.user_preferences`, `public.profiles`, and `public.new_episodes_cache` still have overlapping permissive policies and unwrapped `auth.uid()` calls.
  - **Migration History Drift:** `npx supabase migration list --remote` shows 11 migrations recorded in `supabase_migrations.schema_migrations` vs 36 local migration files (earlier migrations were applied outside `supabase db push`).
  - **Leaked Password Protection:** Disabled in Supabase Auth (`WARN: auth_leaked_password_protection`).
  - **Legacy Edge Functions (`supabase/functions/`):** `tmdb-proxy`, `check-new-episodes`, and `notification-delivery` overlap conceptually with `api/tmdb-proxy.js` and `api/jobs/check-followed-updates.js`; `vite.config.ts` and `src/lib/envValidation.ts` still reference `/functions/v1/tmdb-proxy` as a dev fallback.

---

## 4. Code Quality & Technical Debt

- **Type Safety:** Extremely clean in `src/` — only **1 explicit `any`** (`src/services/tmdb.ts`), **1 `@ts-ignore`/`@ts-expect-error`**, and **2 `eslint-disable`** comments across 343 files.
- **ESLint Blind Spots (`eslint.config.js`):**
  - `@typescript-eslint/no-unused-vars` is turned `"off"` (line 23), masking dead imports and variables across `src/`.
  - `files: ["**/*.{ts,tsx}"]` skips `api/**/*.js` and `scripts/**/*.mjs`.
- **Console Usage:** 43 `console.log`/`warn`/`error` calls remain in `src/` and `api/` despite `src/lib/logger.ts` and `api/_lib/logger.js` existing.
- **Stubs & Dead Files:** `src/components/MediaPreviewModal.tsx` is a 7-line stub with `// MediaPreviewModal removed — kept as a small stub for incremental cleanup.`; `src/utils/helpers.ts` is a 6-line dead wrapper around `lodash/debounce` and `lodash/uniqBy`.

---

## 5. Performance & Scalability

- **Measured Bundle & Web Vitals:**
  - `npm run build` + `check:bundle`: `1123.1 KiB` initial preload graph (`index` `321.4 KiB`, `vendor-ui` `257.7 KiB`, `vendor-supabase` `209.8 KiB`, `vendor-react` `205.6 KiB`, `vendor-i18n` `60.3 KiB`, `vendor-icons` `33.1 KiB`, `vendor-query` `28.8 KiB`).
  - Preview LCP improved from `3676 ms` to `2448 ms` after deferring Zod validation.
- **Remaining Performance Opportunities:**
  - `src/pages/Profile.tsx` (3,668 lines) still statically imports `validateDisplayName` from `@/lib/validation` (pulling `vendor-validation` `84.02 kB` into the Profile route bundle) and `framer-motion` (`vendor-motion` `125.32 kB`).
  - `App.tsx` lazy-loads `Footer`, `MobileBottomNav`, and `AppRoutes`, which keeps initial shell light; however, `vendor-ui` (`257.7 KiB`) could shrink if unused Radix/DOMPurify split boundaries are tightened.
- **Scalability Limits:**
  - Upstash Redis REST rate limiting scales across serverless instances; in-memory fallback only protects single-instance bursts.
  - `api/jobs/check-followed-updates.js` processes followed shows in paginated batches with cursor persistence (`notification_followed_title_batch`), avoiding Vercel Hobby function timeouts.
  - `pg_trgm` GIN index (`idx_profiles_public_display_name_trgm`) now backs `list_public_profiles()` search.

---

## 6. Dependencies & Configuration

- **Lockfile:** `package-lock.json` is synchronized with `package.json` (`npm ci` exits `0`, 474 packages, `0` prod vulnerabilities via `npm audit --omit=dev`).
- **Unused Runtime Dependencies (High Confidence):**
  - `@sentry/node` (`^10.78.0`) — 0 imports anywhere.
  - `@sentry/react` (`^10.78.0`) — only imported in dead `src/lib/sentry.ts`.
  - `html-to-image` (`^1.11.12`) — 0 imports anywhere.
  - `lodash` (`^4.18.1`) + `@types/lodash` — only imported in dead `src/utils/helpers.ts`.
  - `picomatch` (`^4.0.7`) and `scheduler` (`^0.28.0`) — 0 direct imports anywhere.
- **Unused UI-Primitive Dependencies (if unused `src/components/ui/*` files are removed):**
  - `input-otp`, `react-resizable-panels`, and unused `@radix-ui/react-{aspect-ratio,collapsible,context-menu,hover-card,menubar,navigation-menu,radio-group,toggle-group}`.
- **DevDependency Redundancy:** `playwright` (`^1.58.2`) alongside `@playwright/test` (`^1.64.1`).
- **Preview Env Gap (Vercel):** `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `OPENAI_API_BASE`, and `OMDB_API_KEY` are scoped to `production` only, so PR preview deployments cannot run API routes.

---

## 7. Testing & Quality Assurance

- **Strengths:** 20 security API tests (`test:security`), 5 privacy tests (`test:privacy`), 7 professionalization tests (`test:professionalization`), 160 unit tests (`test:unit`), strict 6-locale i18n parity (`i18n:verify`), Chromium smoke + analytics privacy + Mobile Safari + Playwright visual regression in CI (`Release Quality Gate`).
- **Gaps:**
  - **4 unwired test files in `tests/`** (`edge-meta-shell.test.mjs`, `site-name-structured-data.test.mjs`, `suggested-people-watched.test.mjs`, `validation.test.mjs`) are not executed by any `package.json` script or CI step.
  - **Zero React component/hook runtime rendering tests** in `test:unit` — many `tests/*.test.mjs` files assert via regex/source-inspection (`fs.readFileSync`) rather than exercising live DOM/hook state transitions.
  - **No API TypeScript check in CI** (`tsconfig.json` excludes `api/`).

---

## 8. Documentation & Project Organization

- **Canonical Docs (Keep & Maintain):** `README.md`, `CHANGELOG.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `docs/AI_RULES.md`, `docs/PROJECT_CONTEXT.md`, `docs/ARCHITECTURE.md`, `docs/DEFINITION_OF_DONE.md`, `docs/metadata-providers.md`, `docs/security-exceptions.md`, `docs/design-context.md`.
- **Documentation Sprawl:** `docs/` contains **132 files** (~120 dated 2026-08-* audit/remediation logs), plus **8 untracked audit `.md` files** in the repository root and `i18n-coverage-report.md` (auto-generated by `npm run i18n:report`). Archiving historical reports under `docs/archive/` (or removing local scratch reports) will make canonical docs immediately discoverable.
