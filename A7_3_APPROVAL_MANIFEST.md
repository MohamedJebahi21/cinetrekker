# A7-3 — Approval Manifest (Proposed Scope Only)

**Baseline (`origin/main`):** `5b3cc307f82f2899f200883351fcb1512333532b`  
**Status:** Proposed — Awaiting Independent Review & Explicit Implementation Authorization

---

## 1. Proposed Files to Modify / Create (Per-PR)

### PR 1 (`A7-3A` — `Details.tsx` Decomposition)
- **Modify:** `src/pages/Details.tsx`
- **Create (under `src/components/details/`):** `DetailsHero.tsx`, `DetailsSidebar.tsx`, `DetailsEpisodesDialog.tsx`
- **Modify only if moved tokens break regex assertions:** `tests/mobile-audit-remediations.test.mjs`, `tests/professionalization-regression.test.mjs`, `tests/user-experience-remediations.test.mjs`

### PR 2 (`A7-3B` — `Profile.tsx` Decomposition)
- **Modify:** `src/pages/Profile.tsx`
- **Create (under `src/components/profile/`):** `ProfileTasteBreakdown.tsx`, `ProfileStatsCards.tsx`, `ProfileFavoritesPickerDialog.tsx`
- **Modify only if moved tokens break regex assertions:** `tests/profile-premium-management.test.mjs`, `tests/profile-privacy-control.test.mjs`, `tests/profile-zero-activity-hierarchy.test.mjs`, `tests/user-experience-remediations.test.mjs`

## 2. Proposed Deletions & Dependency Changes
- **Files to Delete:** None (`0`).
- **Dependencies to Add/Remove/Upgrade:** None (`0`); `package.json` and `package-lock.json` remain untouched.

## 3. Explicit Exclusions
- **Security / Database Track (Strictly Separate):** `new_episodes_cache` RLS `SELECT USING (true)` (`"Cache is viewable by all users"`), `comment_likes`/`comments`/`user_preferences`/`profiles` RLS consolidation, `supabase/migrations/*`, `supabase/functions/*`, and Supabase Auth dashboard settings.
- **Protected Local Files & Stashes:** `src/pages/profile.utils.ts`, `_headers`, all untracked `.md` reports, and all 5 Git stashes (`stash@{0}`–`stash@{4}`).
- **Deferred Work:** `Search.tsx`, `Settings.tsx`, `Calendar.tsx`, Batch 4 (`_headers`), Vercel env parity, and `A8` doc archival.

## 4. Risks & Required Approvals
- **Primary Risk:** Source-reading unit tests (`fs.readFileSync`/`readFile`) failing when JSX/markup moves from `Details.tsx` or `Profile.tsx` to `src/components/{details,profile}/*`; mitigated by updating those tests in the same PR and verifying with `npm run test:unit` + `npm run test:smoke`.
- **Required Approvals:** Independent review of this A7-3 audit, followed by explicit user authorization for `A7-3A` (and separately `A7-3B`).
