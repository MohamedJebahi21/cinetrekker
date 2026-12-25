# A7 — Prioritized Execution Plan

**Date:** 2026-11-26

---

## Batch A7-1 — Dead Code & Orphaned UI Cleanup (`11` Files + `2` Deps)
- **Objective:** Remove the 3 dead `api/_lib/` modules (`690` lines), 2 dead `src/` files (`181` lines), 6 orphaned `src/components/ui/*` files (`104` lines), and `@radix-ui/react-{toggle,separator}`.
- **Estimated Lines Affected:** `-975` source lines + `package.json`/`package-lock.json`.
- **Risk / Regression:** Very Low (0 imports repo-wide).
- **Tests:** `npm ci`, `npm ls --depth=0`, `npm run test:ci`, `npm run test:unit`, `npm run build`, `npm audit --omit=dev`.
- **Rollback:** `git revert <sha> && npm ci`.

## Batch A7-2 — API Hygiene & ESLint Unused-Var Cleanup
- **Objective:** Replace duplicate `parseBody` in `api/feedback.js:16` with `{ parseBody }` from `./_lib/http.js`, resolve the 4 benign `no-unused-vars` warnings (`api/edge-meta.js:366,476,696`, `api/recommend.js:75`), and optionally enable `@typescript-eslint/no-unused-vars` (`warn`) in `eslint.config.js`.
- **Risk / Regression:** Very Low.
- **Tests:** `npm run test:ci`, `npm run test:unit`, `tests/edge-meta-shell.test.mjs`.
- **Rollback:** `git revert <sha>`.

## Batch A7-3 — Incremental Page Decomposition (One Page Per PR)
- **Objective:** Decompose `Profile.tsx` (3,667 lines) → `Details.tsx` (1,760) → `Search.tsx` (1,625) → `Settings.tsx` (1,566) → `Calendar.tsx` (1,525) into thin route shells + `src/components/<domain>/*` + domain hooks, updating the 12 `fs.readFileSync` unit tests alongside each extraction.
- **Risk / Regression:** Medium (mitigated by 1-page-per-PR + Playwright smoke + visual regression).
- **Tests:** `npm run test:ci`, `npm run test:unit`, `npm run test:smoke`, `npm run test:e2e:visual:chromium`.
- **Rollback:** `git revert <sha>`.

## Separate Tracks (Outside Code-Only A7)
- **Infra (Dashboard):** Batch 4 (`_headers` removal after target confirmation), Vercel Preview env parity (`B1`), Supabase Leaked Password Protection (`B2`).
- **Database (Separate SQL Auth):** Consolidate `comment_likes`, `comments`, `user_preferences` RLS policies + `(SELECT auth.uid())`, investigate `new_episodes_cache` & `profiles` policies (`C1`), reconcile `schema_migrations` (`C2`).
- **Docs (A8):** Archive ~120 historical `docs/2026-08-*` files and root audit reports into `docs/archive/`.
