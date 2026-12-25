# CineTrekker — Architecture Improvement Plan

**Date:** 2026-11-25  
**Principle:** Preserve the existing React 19 + TypeScript + Vite + Tailwind + Supabase + Vercel Hobby stack and all working user-facing behavior while eliminating God components, tightening API/DB boundaries, and improving maintainability.

---

## 1. Recommended Target Directory Structure

```text
cinetrekker/
├── api/                          # Vercel Serverless Functions (<= 11/12 Hobby slots)
│   ├── _lib/                     # Shared auth, security, env, logging, metadata providers
│   │   └── metadata/
│   ├── jobs/                     # Vercel Cron handlers (check-followed-updates.js)
│   ├── follow.ts                 # Consolidated POST/DELETE /api/follow + GET /api/user/followed
│   ├── enrichment.ts             # Consolidated OMDb + TVmaze routes
│   ├── notifications.js          # Consolidated unread-count + mark-read
│   └── ...                       # health.js, tmdb-proxy.js, edge-meta.js, sitemap.js, recommend.js, feedback.js, client-errors.js
├── docs/
│   ├── *.md                      # 7 canonical guides (AI_RULES, PROJECT_CONTEXT, ARCHITECTURE, DEFINITION_OF_DONE, metadata-providers, security-exceptions, design-context)
│   └── archive/                  # Historical 2026-08 / 2026-11 audit & remediation reports
├── public/                       # Static assets, boot-watchdog.js, tmdb-logo.svg, sw.js
├── scripts/                      # Active CI, i18n, bundle-budget, readiness, and Lighthouse scripts
├── src/
│   ├── components/
│   │   ├── ui/                   # Only actively used Radix/Tailwind primitives
│   │   ├── details/              # Active Details subcomponents (hero, cast, seasons, trailer, actions)
│   │   ├── home/                 # Home rails & TonightsPick modal/trigger
│   │   ├── profile/              # Profile editor, pinned favorites, carousel, stats, social tabs
│   │   ├── search/               # Search header, filter bar, results grid
│   │   ├── settings/             # Account, preferences, import/export, privacy sections
│   │   └── ...                   # Shared MediaCard, UnifiedNav, Footer, ErrorBoundary, SEO
│   ├── contexts/                 # AuthContext, ThemeContext, ContentPolicyContext, UserListsContext (+ AuthenticatedUserListsProvider)
│   ├── hooks/                    # Domain & query hooks (only active hooks)
│   ├── integrations/supabase/    # Typed Supabase client & generated DB types
│   ├── lib/                      # validation, sanitize, trustedTypes, chunkErrorRecovery, logger, storage
│   ├── locales/                  # en, ar, fr, es, de, tr JSON bundles
│   ├── pages/                    # Thin route orchestrators (< 300–450 lines each)
│   ├── services/                 # tmdb.ts, social.ts, profile.ts
│   └── types/                    # Shared domain types & ambient .d.ts
├── supabase/
│   └── migrations/               # Canonical SQL migrations (synced with remote history)
└── tests/                        # Unit, security, privacy, readiness, and Playwright E2E specs
```

---

## 2. Frontend Architecture Improvements

### 2.1 Decompose Monolithic Pages into Thin Route Orchestrators
Instead of splitting files arbitrarily by line count, separate **route orchestration** from **domain sections** and **query/mutation hooks**:
- **`src/pages/Profile.tsx` (3,668 → ~300 lines):** Extract into `src/components/profile/`:
  - `ProfileEditorDialog.tsx` (display name, bio, avatar upload, dynamic `@/lib/validation` import)
  - `ProfilePinnedFavorites.tsx` (pinned titles + reorder/remove)
  - `ProfileLibraryTabs.tsx` (watchlist/watched/collections preview carousels)
  - `ProfileSocialOverview.tsx` (followers/following/activity summary)
  - `useProfilePageData.ts` (profile query, update mutation, rate-limit handling)
- **`src/pages/Details.tsx` (1,760 → ~350 lines):** Extract `DetailsHero.tsx`, `DetailsCastSection.tsx`, `DetailsSeasonsSection.tsx`, `DetailsTrailerDialog.tsx`, and `useDetailsData.ts`.
- **`src/pages/Search.tsx` (1,625 → ~350 lines):** Extract `SearchFilterPanel.tsx`, `SearchResultsGrid.tsx`, and `useSearchFilters.ts`.
- **`src/pages/Settings.tsx` (1,566 → ~300 lines):** Extract `AccountSettingsSection.tsx`, `PrivacySettingsSection.tsx`, `LibraryImportExportSection.tsx`, and `NotificationPreferencesSection.tsx`.
- **`src/pages/Calendar.tsx` (1,525 → ~350 lines):** Extract `CalendarGrid.tsx`, `CalendarReleaseList.tsx`, and `useCalendarReleases.ts`.

### 2.2 State Management & Validation Boundaries
- Keep React Query for server state and `UserListsContext` for optimistic guest/authenticated list synchronization.
- Enforce **dynamic `@/lib/validation` imports** in `Profile.tsx` and `Settings.tsx` so `zod` (`vendor-validation` 84 kB) never loads until a form mutation runs.
- Standardize client logging through `src/lib/logger.ts` instead of raw `console.*` calls.

---

## 3. Backend & API Architecture Improvements (`api/`)

### 3.1 Stay Safely Below the 12-Function Vercel Hobby Cap
- **Consolidate `api/user/followed.js` (`GET`) into `api/follow.ts`:**
  - Add `GET` handling in `api/follow.ts` (fetching `movie_followers` for `auth.userId`).
  - Add `{ "source": "/api/user/followed", "destination": "/api/follow" }` in `vercel.json` `rewrites`.
  - **Result:** Drops serverless function count from **12/12 → 11/12** with zero breaking changes to frontend callers.

### 3.2 Shared Auth & Security Guard Middleware
- Extract the repeated 3-step guard (`enforceRequestSecurity` → `authenticateRequest` → `enforceAuthenticatedRequestSecurity` + optional `user_id` ownership check) into `requireAuthenticatedUser(req, res, scope, { expectedUserId })` in `api/_lib/requestSecurity.js`.
- Gradually standardize `api/` modules on TypeScript with `tsconfig.api.json` included in `npm run type-check` and `eslint.config.js` covering `api/**/*.{js,ts}`.

---

## 4. Database & Auth Architecture Improvements (Supabase)

- **RLS Policy Hygiene:** Deduplicate overlapping permissive policies on `public.comments`, `public.comment_likes`, `public.user_preferences`, `public.profiles`, and `public.new_episodes_cache`, wrapping `auth.uid()` in `(select auth.uid())` to resolve `auth_rls_initplan` and `multiple_permissive_policies` warnings.
- **Auth Hardening:** Enable **Leaked Password Protection** in Supabase Auth settings.
- **Migration History Alignment:** Reconcile `supabase_migrations.schema_migrations` (`npx supabase migration repair`) so local `supabase/migrations/` and remote tracking stay synchronized.
- **Legacy Edge Function Cleanup:** Confirm whether `/functions/v1/tmdb-proxy` dev fallback in `vite.config.ts` is still needed; if Vercel `api/tmdb-proxy.js` handles all environments, archive/remove `supabase/functions/`.

---

## 5. Configuration, Testing & Documentation Strategy

- **ESLint:** Enable `@typescript-eslint/no-unused-vars` (`"warn"` or `"error"` with `argsIgnorePattern: "^_"`) and extend lint coverage to `api/**/*.js` and `scripts/**/*.mjs`.
- **Vercel Env Parity:** Mirror server-side keys (`SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `OMDB_API_KEY`) to `Preview` so PR preview deployments are testable end-to-end.
- **Testing:** Wire the 4 unwired `.test.mjs` files into `npm run test:unit` (or remove if obsolete), and add React Testing Library / Playwright component coverage for `Profile` editing, `Details` watchlist/watched mutations, and `Auth` flows.
- **Documentation:** Keep only the 7 canonical guides in `docs/` root and move historical 2026-08 / 2026-11 audit reports into `docs/archive/`.
