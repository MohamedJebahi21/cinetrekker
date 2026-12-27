# A7-3B — Independent Audit Review & Approval Assessment

**Repository:** `MohamedJebahi21/cinetrekker`  
**Authoritative Baseline (`origin/main`):** `e7b586dde085f576a5c4ac1baf9a97e90556161b` (PR #81 merge commit)  
**Local Branch / `HEAD`:** `refactor/a7-3a-details-decomposition` @ `a47d12de31428c5a1469931f67bc7bc4b5132b72`  
**Review Date:** 2026-11-26  
**Review Mode:** Strictly Read-Only  
**Verdict:** **`APPROVED WITH REQUIRED MANIFEST CORRECTIONS`**

---

## 1. Repository & Baseline Verification

- **Verified Safe:** `origin/main` is at `e7b586dde085f576a5c4ac1baf9a97e90556161b`.
- **Branch / History Note:** The local branch `refactor/a7-3a-details-decomposition` (`a47d12de31428c5a1469931f67bc7bc4b5132b72`) has an identical file tree to `origin/main`, but its commit history differs (it lacks the merge commit `e7b586d`). Any A7-3B implementation **must** branch directly from `origin/main` (`e7b586dde085f576a5c4ac1baf9a97e90556161b`).
- **Preservation Verified:** `src/pages/profile.utils.ts` (`True`, untracked, 0 imports repo-wide), `_headers` (`True`), all existing `.md` reports, and all 5 Git stashes (`stash@{0}`–`stash@{4}`) remain intact.

---

## 2. Candidate-by-Candidate Independent Assessment

### Candidate A — `ProfileTasteBreakdown.tsx` (`Profile.tsx:3354–3648`)
- **Verified Safe Behavior:** Contiguous `shouldShowProfileSection("taste")` block (`L3354–L3648`), cleanly separated from lazy `<ActorMatchesSection />` (`L2721–L2768`).
- **Confirmed Issue (Audit Classification Correction):** Not purely display-only—`L3380–L3449` renders interactive `Favorite Genres` buttons calling `toggleGenre(genre.id)` (`optimisticGenresMutation` in `Profile.tsx`). Pass `onToggleGenre: (genreId: number) => void` while keeping `optimisticGenresMutation` in `Profile.tsx`.
- **Test Impact:** `tests/profile-premium-management.test.mjs:18–23` (`tasteMethodTitle`, `tasteMethodCopy`, `to="/watched"`, `reviewHistory`) must be co-updated to inspect `ProfileTasteBreakdown.tsx`.

### Candidate B — `ProfileOverviewSection.tsx` (`Profile.tsx:2225–2720`)
- **Confirmed Issue (Missing Test Coupling & Over-Broad Boundary):**
  1. `Profile.tsx:2607–2720` (`recentlyWatched`) is directly asserted by `tests/user-experience-remediations.test.mjs:119–133` (`const mediaTitle = preview?.title || insight?.title;`, `if (isLoadingMedia) {`), which the original audit missed!
  2. Combining `stats-overview` (`L2225–L2557`), `profile-top-picks` (`L2559–L2605`), and `recentlyWatched` (`L2607–L2720`) into one component creates an unnecessary 15+ prop bag (`previewMap`, `watchedInsights`, `isLoadingPreviews`, `topPicks`, `recentlyWatched`, `watched`, `watchlist`, `isProfileInactive`, `recentViewingSummary`, etc.).
- **Required Manifest Correction:** Narrow Candidate B in **A7-3B-1** to **`ProfileOverviewStats.tsx`** (`Profile.tsx:2225–2557` only — `HomeStatsSnapshot`, Milestones & Insights hub, KPI stat cards, Weekly Recap, and zero-activity starter prompt), leaving `profile-top-picks` (`L2559–L2605`) and `recentlyWatched` (`L2607–L2720`) in `Profile.tsx`! That keeps `previewMap`/`watchedInsights`/`isLoadingPreviews` and `tests/user-experience-remediations.test.mjs:119–133` completely intact in `Profile.tsx`.

### Candidate C — `ProfileFavoritesDialogs.tsx` (`Profile.tsx:3146–3352`)
- **Non-Blocking Recommendation:** Split into two focused dialog components — `ProfileFavoriteRemovalDialog.tsx` (`L3146–L3185`) and `ProfileFavoritesPickerDialog.tsx` (`L3187–L3352`) — because they share zero props. Note that `L3242` depends on `favoriteSearchTerm` (in addition to `favoriteSearchQuery`).
- **Verified Safe Behavior:** Radix `<Dialog>` focus trapping, Escape handling, `aria-describedby="favorites-picker-description"`, and `autoFocus` (`L3238`) are preserved when controlled via props, with TMDB search `useQuery` and `usePinnedFavorites` remaining in `Profile.tsx`.
- **Test Impact:** `tests/profile-premium-management.test.mjs:11–16` must be co-updated for `confirmFavoriteRemovalTitle` and `unpinFavorite(pendingFavoriteRemoval.mediaId` if moved.

### Candidate D — `ProfileEditDetailsSection.tsx` (`Profile.tsx:2036–2223`)
- **Verified Safe Behavior:** Contiguous `activeProfileTab === "edit"` block (`L2036–L2223`). Keeping `initialStateRef`, `hasUnsavedChanges`, `handleSaveProfile`, `handleCancelChanges`, `dobError`, and `profileService.saveProfile` in `Profile.tsx` preserves dirty-state tracking and rate limiting.

---

## 3. Test Audit & Missing Coverage

- `tests/profile-privacy-control.test.mjs` (`L22–L23`): Must remain untouched (`profilePrivacyMutation` / `enablePrivateProfile` absent from `Profile.tsx`).
- `tests/profile-zero-activity-hierarchy.test.mjs`: `isProfileInactive` stays in `Profile.tsx`; `to="/discover"`, `discoverTitles`, `id="profile-weekly-recap"`, and `profile-overview-grid` assertions must be co-updated to inspect `ProfileOverviewStats.tsx` without weakening assertions.
- `tests/user-experience-remediations.test.mjs`:
  - `L38–L43` (`HomeStatsSnapshot` in `Profile.tsx`) must be co-updated if `<HomeStatsSnapshot` moves into `ProfileOverviewStats.tsx`.
  - `L119–L133` (`recentlyWatched`) remains untouched in `Profile.tsx` if Candidate B is narrowed to `L2225–L2557`.
- **Recommended Behavioral Coverage:** Add/verify Playwright smoke or unit coverage for tab switching (`overview` ↔ `taste` ↔ `edit`) and Favorites Picker open/Escape close if feasible in implementation.

---

## 4. Security, Preservation & Implementation Order

- **Security & DB:** Zero changes to Supabase schema, RLS (`new_episodes_cache` remains separate), migrations, Edge Functions, or env vars.
- **Recommended Sequence:**
  1. **A7-3B-1 (Ready for Separate Implementation Authorization after applying manifest corrections):**
     - `ProfileTasteBreakdown.tsx` (`L3354–L3648`, with `onToggleGenre` callback)
     - `ProfileOverviewStats.tsx` (`L2225–L2557`, narrowed from `L2225–L2720`)
     - Co-update `tests/profile-premium-management.test.mjs` (`L18–L23`), `tests/profile-zero-activity-hierarchy.test.mjs` (`L20–L25`), and `tests/user-experience-remediations.test.mjs` (`L38–L43`).
  2. **A7-3B-2 (Remains Separately Authorized After A7-3B-1):**
     - `ProfileFavoriteRemovalDialog.tsx` (`L3146–L3185`) + `ProfileFavoritesPickerDialog.tsx` (`L3187–L3352`)
     - `ProfileEditDetailsSection.tsx` (`L2036–L2223`)

---

## 5. Final Verdict

**`APPROVED WITH REQUIRED MANIFEST CORRECTIONS`** *(A7-3B-1 may proceed under separate implementation authorization with the narrowed `ProfileOverviewStats.tsx` boundary and updated test list; A7-3B-2 remains separately authorized.)*
