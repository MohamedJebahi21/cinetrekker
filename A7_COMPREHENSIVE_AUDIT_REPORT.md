# A7 — Comprehensive Codebase Audit Report

**Repository:** `MohamedJebahi21/cinetrekker`  
**Production:** `https://cinetrekker.vercel.app`  
**Audit Date:** 2026-11-26  
**Mode:** Strictly Read-Only Audit

---

## 1. Repository Baseline & A6 Regression Verification
- **Remote `main` (`origin/main`):** `dd7b6a2f34edc543f6b1a3164e9c1040ecda70c1` (PR `#78` merged, CI `Release Quality Gate` `SUCCESS`, Vercel Production `SUCCESS`, `/api/health` `200 OK`).
- **Local Working Copy:** Currently checked out on `cleanup/a6-dead-code` @ `5a6f9cef8d65611f18eebaf353dec1ed54da91ad` (`git diff HEAD origin/main` is empty — identical file tree to `origin/main`).
- **Working Tree & Stashes:** `0` modified tracked files; `src/pages/profile.utils.ts`, all 24 untracked `.md` audit/review reports, and all 5 Git stashes (`stash@{0}`–`stash@{4}`) remain intact.
- **A6 Regression Verification (All Passed Post-A6):**
  - `npm run test:ci`: **Passed** (`0` errors; 4 pre-existing `no-unused-vars` warnings in `api/edge-meta.js` and `api/recommend.js`)
  - `npm run test:unit`: **Passed** (`167/167`, `0` skipped)
  - `npm audit --omit=dev`: **Passed** (`0` vulnerabilities)
  - Zero broken imports or missing dependency references from A6 deletions.

---

## 2. Prioritized Findings Summary

| ID | Category | File / Target | Severity | Confidence | Action |
|---|---|---|---|---|---|
| **A7-SEC-01** | Supabase RLS | `public.{comment_likes,comments,user_preferences}` (plus `profiles` / `new_episodes_cache` investigation) | **Medium** | Confirmed | Fix security / Consolidate (separate DB auth) |
| **A7-SEC-02** | Supabase Auth | Supabase Auth Dashboard (`auth_leaked_password_protection`) | **Medium** | Confirmed | Fix security (Dashboard / Pro plan check) |
| **A7-INF-01** | Vercel Preview Env | Vercel Preview targets (`SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, `OPENAI_API_KEY`, `OMDB_API_KEY`) | **Medium** | Confirmed | Fix config (Dashboard) |
| **A7-DC-01** | Dead Backend Code | `api/_lib/rateLimitMiddleware.ts` (257 lines), `api/_lib/metadata/idMatcher.ts` (193), `api/_lib/metadata/normalizer.ts` (240) | **Low** | Confirmed | Remove |
| **A7-DC-02** | Orphaned UI Helpers | `src/components/ui/{navigation-menu-variants.ts,sidebar-constants.ts,sidebar-context.ts,toggle.tsx,toggle-variants.ts,separator.tsx}` (104 lines) + `@radix-ui/react-{toggle,separator}` | **Low** | Confirmed | Remove |
| **A7-DC-03** | Dead Frontend Code | `src/components/PageSkeleton.tsx` (32 lines), `src/hooks/useDailyReleases.ts` (149 lines) | **Low** | Confirmed | Remove |
| **A7-API-01** | API Duplication & Lint | `api/feedback.js:16` (duplicate `parseBody`), `api/edge-meta.js:366,476,696`, `api/recommend.js:75` (4 lint warnings) | **Low** | Confirmed | Refactor |
| **A7-INF-02** | Batch 4 (`_headers`) | `_headers`, `scripts/verify-security-config.mjs:4`, `tests/catalog-caching-and-fonts.test.mjs:30` | **Low** | Strong evidence | Defer until Netlify/Cloudflare non-use confirmed |
| **A7-ARC-01** | Monolithic Pages | `Profile.tsx` (3,667 lines), `Details.tsx` (1,760), `Search.tsx` (1,625), `Settings.tsx` (1,566), `Calendar.tsx` (1,525) | **Medium** | Confirmed | Refactor incrementally (update 12 source-reading tests alongside) |
| **A7-QA-01** | ESLint & API Types | `eslint.config.js:23` (`no-unused-vars: off` for TS), `tsconfig.api.json` (`checkJs` off), 12 regex-coupled unit tests | **Low** | Confirmed | Improve tests / tooling |
| **A7-DOC-01** | Doc Sprawl | ~120 dated `docs/2026-08-*` files + 24 root `.md` reports | **Informational** | Confirmed | Archive |

---

## 3. Domain Evaluations (Concise Evidence)

- **Application Architecture:** Zero static `@/lib/validation` imports remain in `src/` (verified via `a7-discover.cjs`); 43 lazy-loaded routes; zero real circular module dependencies. Main debt is the 5 oversized page components (>1,500 lines each) and 12 `fs.readFileSync` unit tests tightly coupled to those file paths.
- **API & Backend:** 11/12 Vercel Hobby slots used (after Phase 1 A1). Security guards (`requireAuthenticatedUser`, `enforceRequestSecurity`) are consistent across authenticated endpoints, though `api/feedback.js:16` still duplicates `parseBody` from `api/_lib/http.js`, and 3 unused `_lib/` files (`690` lines) remain.
- **Supabase:** `idx_profiles_public_display_name_trgm`, function `search_path` pinning, and `public.notifications` RLS are live and clean. Remaining DB debt (`comment_likes`, `comments`, `user_preferences` duplicate permissive policies; `profiles` `id` vs `user_id` overlap; `new_episodes_cache` broad `SELECT true`; `schema_migrations` drift) requires separate DB authorization.
- **Batch 4 (`_headers`):** Referenced only in `scripts/verify-security-config.mjs:4`, `tests/catalog-caching-and-fonts.test.mjs:30`, and 3 historical docs; Vercel ignores `_headers` in favor of `vercel.json`.
- **Performance:** Bundle preload budget holds at `1123.1 KiB`; A7 dead-code cleanup removes unbundled/tree-shaken files (maintainability gain, `~0 KiB` bundle delta), whereas splitting `Profile.tsx` / `Details.tsx` / `Search.tsx` improves code maintainability and route chunk granularity.
