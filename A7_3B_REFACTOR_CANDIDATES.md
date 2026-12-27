# A7-3B — Refactor Candidates & Boundary Analysis

**Baseline (`origin/main`):** `e7b586dde085f576a5c4ac1baf9a97e90556161b`

---

## Batch A — Low-Risk Presentational Extractions

### 1. `src/components/profile/ProfileTasteBreakdown.tsx`
- **Source Range:** `src/pages/Profile.tsx:3354–3648` (~295 lines)
- **Responsibility:** Taste & Stats methodology card + Left Column (Top Genres, Favorite Decades) + Right Column (Rating Distribution, Most Watched Directors, Most Watched Cast).
- **Type:** Pure presentational component.
- **Props:** `topGenres`, `topDecades`, `ratingDistribution`, `topDirectors`, `topCast`, `text`, `t` (plus `itemVariants` or inline motion props).
- **State / Data / Side Effects:** None.
- **Affected Tests:** `tests/profile-premium-management.test.mjs:18–23` (update to check `ProfileTasteBreakdown.tsx` for `tasteMethodTitle`, `tasteMethodCopy`, `to="/watched"`, `reviewHistory`).
- **Risk:** **Low**.

### 2. `src/components/profile/ProfileOverviewSection.tsx`
- **Source Range:** `src/pages/Profile.tsx:2225–2720` (~495 lines)
- **Responsibility:** Overview tab UI (`stats-overview`, `HomeStatsSnapshot`, Milestones & Insights 4-card hub, KPI stat cards, Weekly Recap, Top Picks, Recently Watched, and zero-activity starter prompt).
- **Type:** Pure presentational component (keeping `isProfileInactive`, `previewMap`, and derived stats in `Profile.tsx`).
- **Affected Tests:**
  - `tests/profile-zero-activity-hierarchy.test.mjs:20–25` (`to="/discover"`, `id="profile-weekly-recap"`, `profile-overview-grid` move to `ProfileOverviewSection.tsx`; `isProfileInactive` stays in `Profile.tsx`).
  - `tests/user-experience-remediations.test.mjs:38–43` (`<HomeStatsSnapshot` render moves to `ProfileOverviewSection.tsx`, or keep `HomeStatsSnapshot` import assertion updated).
- **Risk:** **Low–Medium** (due to 2 source-reading tests).

---

## Batch B — Medium-Risk Interactive Components

### 3. `src/components/profile/ProfileFavoritesDialogs.tsx`
- **Source Range:** `src/pages/Profile.tsx:3146–3352` (~207 lines)
- **Responsibility:** Confirm Favorite Removal `<Dialog>` (`L3146–L3185`) and TMDB Favorites Picker `<Dialog>` (`L3187–L3352`).
- **Props:** `pendingFavoriteRemoval`, `onCloseRemoval`, `onConfirmRemoval`, `isFavoritesPickerOpen`, `onFavoritesPickerOpenChange`, `favoriteSearchType`, `favoriteSearchQuery`, `onFavoriteSearchQueryChange`, `searchResults`, `isSearchingFavorites`, `isFavoritePinned`, `onRequestFavoriteRemoval`, `onPinFavorite`, `text`.
- **Accessibility:** Preserves Radix `<Dialog>` focus trap, Escape handling, `aria-describedby="favorites-picker-description"`, and `autoFocus` on search `<Input>`.
- **Affected Tests:** `tests/profile-premium-management.test.mjs:11–16` (update to check `ProfileFavoritesDialogs.tsx` for `confirmFavoriteRemovalTitle` and `unpinFavorite(pendingFavoriteRemoval.mediaId` while `pendingFavoriteRemoval` / `requestFavoriteRemoval` remain in `Profile.tsx`).
- **Risk:** **Medium**.

### 4. `src/components/profile/ProfileEditDetailsSection.tsx`
- **Source Range:** `src/pages/Profile.tsx:2036–2223` (~188 lines)
- **Responsibility:** `Profile Details` card in `edit` tab (view/edit bio, display name, age input with `dobError`, profile completion progress bar, Save/Cancel buttons).
- **Affected Tests:** None of the 4 source-reading tests target `L2036–L2223` directly.
- **Risk:** **Medium** (form inputs + validation error display).

---

## Batch C — Explicitly Rejected Extractions

1. **Profile Data / Supabase Hooks (`L411–L609`, `L1074`, `L1129`, `L1574`, `L350`):** Rejected due to tight coupling with `initialStateRef`, `hasUnsavedChanges`, `profileUpdateRateLimiter`, and `optimisticGenresMutation`.
2. **Avatar Upload Handlers (`L719–L819`):** Already passed cleanly into `ProfileIdentityHero`; moving them adds indirection with no benefit.
3. **`profile.utils.ts` Consolidation:** Rejected because `src/pages/profile.utils.ts` is an explicitly protected untracked user file.
