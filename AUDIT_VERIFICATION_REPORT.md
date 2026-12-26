# CineTrekker — Audit Verification Report

**Date:** 2026-11-25  
**Scope:** Strictly read-only second-pass verification of `CODEBASE_AUDIT_REPORT.md`, `FILE_CLEANUP_MANIFEST.md`, `ARCHITECTURE_IMPROVEMENT_PLAN.md`, and `REFACTORING_ROADMAP.md`.

---

## 1. Repository Baseline Verification

| Check | Verified Result |
|---|---|
| **Branch & Exact HEAD** | `main` @ `1f5a66a00c2180e33eee3b7b35ea8ee39ec61113` (`chore(supabase): pin function search_path and restrict trigger/service RPC execute`) |
| **Working Tree Cleanliness** | **No modified tracked files.** 15 untracked files only: 12 `.md` audit/remediation reports (8 earlier + 4 from this audit) + 3 pre-existing untracked files (`src/pages/profile.utils.ts`, `tests/validation.test.mjs`, `tsconfig.api.json`). |
| **Audit Reports Tracked?** | **No.** All 4 audit deliverables (`CODEBASE_AUDIT_REPORT.md`, `FILE_CLEANUP_MANIFEST.md`, `ARCHITECTURE_IMPROVEMENT_PLAN.md`, `REFACTORING_ROADMAP.md`) and the 4 new verification deliverables are untracked (`??`). |
| **Matches Latest Production Release?** | **Yes.** `gh api` confirms Vercel status on `1f5a66a` is `success` (`Deployment has completed`). |
| **Changes After Audit Generated?** | **None** to tracked source, config, or migrations; only the 4 new verification `.md` files are being added. |
| **Stashes** | All 5 stashes (`stash@{0}`–`stash@{4}`) remain intact. |

---

## 2. Corrections & Refinements to First-Pass Audit Claims

1. **Database Migration Count & History:**
   - Verified local `supabase/migrations/*.sql` count is **36 files** (confirmed via `(Get-ChildItem supabase\migrations\*.sql).Count`).
   - Verified remote `supabase_migrations.schema_migrations` (`list_migrations`) currently has **13 entries** (11 pre-existing + `20261125222204` `add_profile_search_trgm_index` + `20261125222529` `harden_functions_search_path_and_exec`).
   - **Important timestamp discrepancy:** `20261125120000_add_profile_search_trgm_index.sql` and `20261125233000_harden_functions_and_rls.sql` are **already applied in production** via Supabase MCP `apply_migration`, which assigned execution-time version numbers (`20261125222204` and `20261125222529`) instead of the local filename prefixes (`20261125120000` and `20261125233000`). See `DATABASE_MIGRATION_RECONCILIATION.md`.
2. **RLS Tables With Duplicate / Unwrapped Policies:**
   - `public.notifications` is **already clean** (4 `PERMISSIVE` `authenticated` policies using `(( SELECT auth.uid() AS uid) = user_id)`).
   - **4 tables** (`comment_likes`, `comments`, `profiles`, `user_preferences`) still have duplicate permissive policies / unwrapped `auth.uid()`, plus `new_episodes_cache` has a broad `Cache is viewable by all users` (`SELECT` `true` for `authenticated`) policy alongside `Users can read own episode cache` (`auth.uid() = user_id`) that requires investigation before touching.
3. **Transitive vs Direct `package.json` Dependencies (`npm ls` Verified):**
   - `lodash@4.18.1` (used by `recharts`, `wait-on`), `picomatch@4.0.7` (used by `vite`), `scheduler@0.28.0` (used by `react-dom`), and `@radix-ui/react-collapsible@1.2.1` (used by `@radix-ui/react-accordion`) are **transitive dependencies** of active packages — likely pinned in `package.json` for security/deduplication. They should **not** be removed blindly without checking security-audit reasons (or moving to `overrides` if intended as pins).
   - `html-to-image@1.11.13`, `@sentry/node@10.78.0`, `@sentry/react@10.78.0`, `input-otp@1.5.0`, `react-resizable-panels@2.1.9`, and 7 unused `@radix-ui/*` packages have **zero** direct or transitive dependents.
4. **Source-Inspection Unit Tests Coupling to Monolithic Pages:**
   - `rg` across `tests/` found **12 unit test files** that read `Profile.tsx`, `Details.tsx`, `Search.tsx`, `Settings.tsx`, or `Calendar.tsx` directly via `fs.readFileSync` and assert regexes on those files (`calendar-preview-scroll`, `profile-privacy-control`, `professionalization-regression`, `profile-premium-management`, `shared-navigation-preferences`, `private-member-discovery`, `search-workflow-hierarchy`, `profile-zero-activity-hierarchy`, `phase5-browser-remediations`, `calendar-release-deduplication`, `mobile-audit-remediations`, `user-experience-remediations`).
   - **Risk:** Decomposing those pages without updating those 12 source-reading tests will cause false-positive test failures. Every extraction step in `REVISED_REFACTORING_ROADMAP.md` now accounts for this.

---

## 3. API Consolidation Verification (`api/user/followed.js` → `api/follow.ts`)

| Dimension | `api/user/followed.js` (Current) | `api/follow.ts` (Current) | Post-Consolidation Parity |
|---|---|---|---|
| **HTTP Methods** | `GET` only (`405` otherwise) | `POST`, `DELETE` (`405` otherwise) | `GET`, `POST`, `DELETE` (`405` otherwise) |
| **Query / Body** | `req.query.user_id` (UUID required) | JSON body `{ user_id, movie_id }` | `GET` reads `req.query.user_id`; `POST`/`DELETE` read JSON body |
| **Response JSON** | `200 { ok: true, count, data }` | `200`/`201 { ok: true, ... }` | Identical `200 { ok: true, count, data }` for `GET` |
| **Auth & Ownership** | `authenticateRequest` + `auth.userId !== userId` → `403` | `authenticateRequest` + `auth.userId !== validation.userId` → `403` | Identical |
| **Rate-Limit Scope** | `"user-followed"` | `"follow"` / `"unfollow"` | Preserve `"user-followed"` scope when `req.method === "GET"` |
| **Errors & Status Codes** | `400` missing/invalid `user_id`, `401`, `403`, `405`, `500` | `400`, `401`, `403`, `405`, `500` | Identical |
| **CORS / Security** | `enforceRequestSecurity` + `enforceAuthenticatedRequestSecurity` | Same | Identical |
| **Vercel Rewrite** | Direct file route `/api/user/followed` | Direct `/api/follow` + rewrite `/api/unfollow` → `/api/follow` | Add `{ "source": "/api/user/followed", "destination": "/api/follow" }` in `vercel.json` (Vercel rewrites preserve query strings `?user_id=...` automatically). |

**Verdict:** Consolidation preserves 100% of the public API contract and reduces Vercel Hobby serverless functions from **12/12 to 11/12**. Note: `src/` currently has 0 callers of `/api/user/followed`, so this preserves external/API backwards compatibility while freeing a function slot.

---

## 4. Frontend Refactoring Verification

- **`Profile.tsx` (3,668 lines, 16 state/query/mutation hooks):**
  - *Responsibilities:* Profile header/bio/avatar editing (`validateDisplayName`, `sanitizeBio`), pinned favorites carousel, watchlist/watched/collections preview carousels, stats snapshot, actor matches, social followers/following.
  - *Keep Local:* Modal open/close flags, active carousel index, transient form draft state.
  - *Extract:* `useProfileEditor` hook (with dynamic `await import("@/lib/validation")`), `ProfileEditDialog`, `ProfileLibraryCarouselSection`, `ProfilePinnedFavoritesSection`.
- **`Details.tsx` (1,760 lines, 15 hooks):**
  - *Responsibilities:* Hero + backdrop + trailer modal, quick facts + streaming availability, watchlist/watched/follow mutations, season/episode tracker, cast/crew + recommendations rails, comments section.
  - *Extract:* `DetailsTrailerDialog`, `DetailsSeasonsSection`, `useDetailsEngagement` hook.
- **`Search.tsx` (1,625 lines, 5 hooks):**
  - *Responsibilities:* Query/filter URL sync, filter drawer/toolbar, TMDB multi/discover fetching, pagination, empty/error states.
  - *Extract:* `SearchFilterToolbar`, `useSearchQueryState`.
- **`Settings.tsx` (1,566 lines) & `Calendar.tsx` (1,525 lines):**
  - *Extract:* `SettingsImportExportSection`, `SettingsAccountSection`; `CalendarPeriodControls`, `CalendarDayList` (preserving `calendarSummary.nextRelease` scoping).
