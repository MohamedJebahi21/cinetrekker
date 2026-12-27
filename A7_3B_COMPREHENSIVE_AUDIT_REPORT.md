# A7-3B — `Profile.tsx` Comprehensive Audit Report

**Repository:** `MohamedJebahi21/cinetrekker`  
**Production:** `https://cinetrekker.vercel.app`  
**Authoritative Baseline (`origin/main`):** `e7b586dde085f576a5c4ac1baf9a97e90556161b` (PR #81 merge commit)  
**Local Branch / `HEAD`:** `refactor/a7-3a-details-decomposition` @ `a47d12de31428c5a1469931f67bc7bc4b5132b72` (`git diff --stat HEAD origin/main` = empty; clean working tree)  
**Audit Date:** 2026-11-26  
**Audit Mode:** Strictly Read-Only  
**Verdict:** **`A7-3B AUDIT COMPLETE — READY FOR INDEPENDENT REVIEW`**

---

## 1. Repository Baseline & Preservation

- `origin/main` verified at `e7b586dde085f576a5c4ac1baf9a97e90556161b`.
- `src/pages/profile.utils.ts` (`96` lines, untracked) remains untouched; repository-wide `rg` confirms **0 imports** of `profile.utils` anywhere in `src/` or `tests/`. It contains duplicated helper types/functions (`containerVariants`, `itemVariants`, `LocalProfileDraft`, `ProfileMediaPreview`, `PinnedFavoriteRef`, `PendingFavoriteRemoval`, `CarouselState`, `getCarouselState`) that already exist inline in `Profile.tsx:94–189`. It must remain untouched, unstaged, and un-imported.
- `_headers`, all untracked `.md` reports, and all 5 Git stashes (`stash@{0}`–`stash@{4}`) remain intact.

---

## 2. Current `Profile.tsx` Architecture (`3,667` lines; `Profile-*.js` = `92.94 kB` / `21.96 kB` gzip)

- **Lines `1–219`:** Imports, local animation variants & carousel helpers (`L94–L189`), `useCountUp` hook (`L191–L218`).
- **Lines `220–1974`:** `Profile()` state (`23` `useState` calls, `initialStateRef`, `usePinnedFavorites`), `optimisticGenresMutation` (`L350`), Supabase + localStorage profile loading (`L411–L609`), save/cancel/avatar/DOB/age handlers (`L610–L870`), `previewMap` `useQuery` (`L1074`), `watchedInsights` `useQuery` (`L1129`), TMDB favorites search `useQuery` (`L1574`), `shouldShowProfileSection` (`L1647`), and derived analytics (`cinephileLevel`, `topGenres`, `topDecades`, `topDirectors`, `topCast`, `isProfileInactive`).
- **Lines `1978–2032`:** `ProfileIdentityHero` (already extracted) + `Tabs` (`overview`, `favorites`, `taste`, `edit`).
- **Lines `2036–2223`:** `edit` tab (`Profile Details` card: name, age, bio, completion progress, Save/Cancel).
- **Lines `2225–2720`:** `overview` tab (`HomeStatsSnapshot` lazy, Milestones & Insights hub, KPI stat cards, Weekly Recap, Top Picks, Recently Watched).
- **Lines `2721–2768` & `3354–3648`:** `taste` tab (lazy `ActorMatchesSection` + Taste Methodology card, Genres, Decades, Ratings, Directors & Cast breakdown).
- **Lines `2770–3144`:** `favorites` tab (Movies & Series carousels + Genre Preferences).
- **Lines `3146–3352`:** Confirm Favorite Removal `<Dialog>` (`L3146–L3185`) + Favorites Picker `<Dialog>` (`L3187–L3352`).
- **Lines `3654–3661`:** `StickySaveBar` (already extracted).

---

## 3. State, Data Ownership, Security & Database Boundaries

- **Must Remain in `Profile.tsx`:** All `useQuery`/`useMutation` hooks (`optimisticGenresMutation`, `previewMap`, `watchedInsights`, TMDB search), Supabase storage avatar upload (`L768–L779`), `profileService.saveProfile`, `profileUpdateRateLimiter`, `initialStateRef` dirty-tracking, guest localStorage fallback (`persistGuestProfile`), `isPublic` state, and `isProfileInactive` computation.
- **Database / Security Separation:** `Profile.tsx` does not contain `profilePrivacyMutation` (owned by `Settings.tsx`, verified by `tests/profile-privacy-control.test.mjs:22–23`). `new_episodes_cache` RLS remains a separate security track and is untouched.

---

## 4. Test Coverage & Coupling

- **`tests/profile-premium-management.test.mjs` (`23` lines):** Reads `Profile.tsx`; asserts `pendingFavoriteRemoval`, `requestFavoriteRemoval`, `confirmFavoriteRemovalTitle`, `unpinFavorite(pendingFavoriteRemoval.mediaId` (`L12–L15`) and `tasteMethodTitle`, `tasteMethodCopy`, `to="/watched"`, `reviewHistory` (`L19–L22`).
- **`tests/profile-privacy-control.test.mjs` (`49` lines):** Reads `Profile.tsx`; asserts `doesNotMatch` for `profilePrivacyMutation` and `enablePrivateProfile` (`L22–L23`).
- **`tests/profile-zero-activity-hierarchy.test.mjs` (`33` lines):** Reads `Profile.tsx` and `ProfileIdentityHero.tsx`; asserts `isProfileInactive`, `isInactive={isProfileInactive}`, `!isProfileInactive ? (`, `to="/discover"`, `discoverTitles`, `id="profile-weekly-recap"`, `profile-overview-grid`.
- **`tests/user-experience-remediations.test.mjs` (`L38–L43`, `L98–L165`):** Reads `Profile.tsx`; asserts `HomeStatsSnapshot` import/usage, restrained dark styling, and recent-activity preview resolution.

---

## 5. Performance & Accessibility

- `Profile.tsx` is already route-lazy-loaded via `AppRoutes.tsx:22` and lazy-loads `ActorMatchesSection` (`L87`) and `HomeStatsSnapshot` (`L90`).
- Decomposing presentational sections and dialogs improves maintainability and testability with **`~0 KiB` expected initial bundle impact**.
- Dialog focus trapping, Escape closing, `aria-describedby="favorites-picker-description"`, `autoFocus` on search input (`L3238`), and `aria-label` attributes must be preserved verbatim.
