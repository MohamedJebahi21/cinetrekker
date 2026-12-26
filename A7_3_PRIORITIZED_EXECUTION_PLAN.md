# A7-3 — Prioritized Execution Plan

**Baseline (`origin/main`):** `5b3cc307f82f2899f200883351fcb1512333532b`  
**Strategy:** One page per PR, atomic commits within each PR, co-updating source-reading tests in the same commit as the extraction they affect.

---

## Phase A7-3A — `Details.tsx` Incremental Decomposition (Recommended First)
- **Why First:** `Details.tsx` (1,759 lines) is half the size of `Profile.tsx` (3,667 lines), already has a mature `src/components/details/` directory (8 files), has no untracked-file adjacency hazard like `src/pages/profile.utils.ts`, and is only read by 3 unit test files.
- **Atomic Batches:**
  1. Extract `DetailsHero.tsx` and `DetailsSidebar.tsx` into `src/components/details/`.
  2. Extract `DetailsEpisodesDialog.tsx` into `src/components/details/`.
  3. Update affected source-reading assertions in `tests/mobile-audit-remediations.test.mjs`, `tests/professionalization-regression.test.mjs`, and `tests/user-experience-remediations.test.mjs` (if any asserted tokens moved out of `Details.tsx`).
- **Acceptance Criteria:** Zero change to rendered DOM/accessibility attributes, zero change to TMDB/TVMaze/OMDb data flow, all CI/unit/smoke tests pass.
- **Rollback:** Single-PR `git revert`.

## Phase A7-3B — `Profile.tsx` Incremental Decomposition (Second)
- **Dependency Ordering:** Execute after `A7-3A` merges so patterns and test-update conventions are proven.
- **Atomic Batches:**
  1. Extract `ProfileTasteBreakdown.tsx` (Genres, Decades, Ratings, Directors & Cast) into `src/components/profile/`.
  2. Extract `ProfileStatsCards.tsx` (KPI cards + Persona/Level/Next Reward) into `src/components/profile/`.
  3. Extract `ProfileFavoritesPickerDialog.tsx` / profile edit section into `src/components/profile/`.
  4. Co-update source-reading assertions in `tests/profile-premium-management.test.mjs`, `tests/profile-privacy-control.test.mjs`, `tests/profile-zero-activity-hierarchy.test.mjs`, and `tests/user-experience-remediations.test.mjs`.
- **Constraint:** Never modify or import `src/pages/profile.utils.ts` (untracked local file).
- **Acceptance Criteria:** Zero privacy, zero-activity, or recent-activity regressions; all CI/unit/smoke/visual checks pass.
- **Rollback:** Single-PR `git revert`.

## Validation Commands Required for Each A7-3 PR
- `npm run test:ci`
- `npm run test:unit`
- `npm run build` + `npm run check:bundle`
- `npm run test:smoke`
- `npm run test:e2e:visual:chromium` (recommended for UI decompositions)

## Deferred Beyond A7-3A / A7-3B
- `Search.tsx`, `Settings.tsx`, `Calendar.tsx` decompositions (separate follow-up PRs if still warranted).
- Separate Security Track (`new_episodes_cache` RLS `SELECT USING (true)`).
- Separate Infra/Dashboard Track (Batch 4 `_headers`, Vercel Preview env parity, Supabase Leaked Password Protection).
