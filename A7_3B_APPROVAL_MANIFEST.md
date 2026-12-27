# A7-3B — Approval Manifest (Corrected Per Independent Review)

**Baseline (`origin/main`):** `e7b586dde085f576a5c4ac1baf9a97e90556161b`  
**Status:** `A7-3B-1` Authorized for Local Implementation; `A7-3B-2` Separately Authorized

---

## 1. Approved `A7-3B-1` Scope

### New Files to Create (2)
1. **`src/components/profile/ProfileTasteBreakdown.tsx`** (`src/pages/Profile.tsx:3354–3648`)
   - Presentational Taste & Stats methodology card + Left Column (`Favorite Genres`, `Decade Distribution`) + Right Column (`Ratings Distribution`, `Most Watched Directors`, `Most Watched Cast`).
   - Preserves interactive `Favorite Genres` buttons via narrowly scoped `onToggleGenre: (genreId: number) => void` callback (`toggleGenre` and `optimisticGenresMutation` remain in `Profile.tsx`).
   - Preserves lazy `<ActorMatchesSection />` (`Profile.tsx:2721–2768`) in `Profile.tsx`.
2. **`src/components/profile/ProfileOverviewStats.tsx`** (`src/pages/Profile.tsx:2225–2557`, narrowed from `2225–2720`)
   - Includes Overview header, lazy `<HomeStatsSnapshot />`, Milestones & Insights 4-card hub, KPI stat cards, Weekly Recap (`#profile-weekly-recap`), and zero-activity starter prompt.
   - **Explicitly Kept in `Profile.tsx`:** `profile-top-picks` (`L2559–L2605`), `recentlyWatched` (`L2607–L2720`), `previewMap`, `watchedInsights`, `isLoadingPreviews`, and `isProfileInactive` computation.

### Existing Source File to Modify (1)
- `src/pages/Profile.tsx`

### Existing Tests to Co-Update (3)
1. `tests/profile-premium-management.test.mjs`: Update `L18–L23` (`tasteMethodTitle`, `tasteMethodCopy`, `to="/watched"`, `reviewHistory`) to inspect `src/components/profile/ProfileTasteBreakdown.tsx`; keep `L11–L16` (`pendingFavoriteRemoval`, `requestFavoriteRemoval`, etc.) on `Profile.tsx`.
2. `tests/profile-zero-activity-hierarchy.test.mjs`: Update `L20–L25` (`to="/discover"`, `discoverTitles`, `id="profile-weekly-recap"`, `profile-overview-grid`) to inspect `src/components/profile/ProfileOverviewStats.tsx`; keep `isProfileInactive` and `isInactive={isProfileInactive}` assertions on `Profile.tsx`.
3. `tests/user-experience-remediations.test.mjs`: Update `L38–L43` (`HomeStatsSnapshot` import/render) to inspect `src/components/profile/ProfileOverviewStats.tsx` where markup moves; **preserve `L119–L133` (`recentlyWatched`) on `Profile.tsx`**.

---

## 2. Separately Authorized `A7-3B-2` Scope (NOT Authorized in `A7-3B-1`)
- `src/components/profile/ProfileFavoriteRemovalDialog.tsx` (`Profile.tsx:3146–3185`)
- `src/components/profile/ProfileFavoritesPickerDialog.tsx` (`Profile.tsx:3187–3352`)
- `src/components/profile/ProfileEditDetailsSection.tsx` (`Profile.tsx:2036–2223`)

---

## 3. Protected Files & Explicit Exclusions
- `src/pages/profile.utils.ts` (never modify, import, move, rename, or stage)
- `_headers`
- `package.json`, `package-lock.json`
- `tests/profile-privacy-control.test.mjs`
- All untracked `.md` audit/review/execution reports (except updating this manifest and writing `A7-3B-1` execution/validation reports)
- All 5 Git stashes (`stash@{0}`–`stash@{4}`)
- No Supabase migrations, schema, RLS (`new_episodes_cache` remains separate), Edge Functions, or Vercel/Supabase env changes.
- No `Search.tsx`, `Settings.tsx`, or `Calendar.tsx` changes.
