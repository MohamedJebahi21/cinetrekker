# A7-3 — Refactor Candidates & Architectural Boundaries

**Baseline (`origin/main`):** `5b3cc307f82f2899f200883351fcb1512333532b`

---

## Candidate 1 (Primary): `src/pages/Profile.tsx` (3,667 lines, `92.94 kB` chunk)

- **Current Architecture & Dependencies:**
  - Single default export `Profile()` (`L220-L3667`) mixing:
    1. Profile loading, edit state, avatar upload/drag, bio/privacy/favorites mutations, and `useQuery` preview/insights resolution (`L239-L1574`).
    2. Widescreen cover backdrop, identity header, bio, and profile completion (`L1957-L2346`).
    3. Summary KPI cards (Movies Watched, Ratings, Watch Time, Persona & Level, Next Reward) and activity/library sections (`L2347-L3376`).
    4. Taste DNA / Insights breakdown (Genres & Decades, Ratings & Crew: Directors & Cast) (`L3377-L3667`).
  - Existing domain folder `src/components/profile/` already contains `ActorMatchesSection.tsx`, `ProfileIdentityHero.tsx`, and `ProfilePageSkeletons.tsx`.
  - **Untracked File Constraint:** `src/pages/profile.utils.ts` exists locally as an untracked file and **must remain untouched**.
- **Proposed Refactoring Boundaries (Behavior-Preserving):**
  1. Extract pure data-fetching/mutation hook(s) into `src/hooks/useProfileData.ts` (or `src/components/profile/useProfilePageState.ts`) without touching `src/pages/profile.utils.ts`.
  2. Extract self-contained UI sections into `src/components/profile/`:
     - `ProfileTasteBreakdown.tsx` (Genres, Decades, Ratings, Directors & Cast — `L3377-L3667`).
     - `ProfileStatsCards.tsx` (KPI cards + Persona/Level/Reward — `L2347-L2460+`).
     - `ProfileEditControls.tsx` / `ProfileFavoritesPickerDialog.tsx` (edit mode & favorites picker).
- **Coupled Tests Requiring Co-Update:**
  - `tests/profile-premium-management.test.mjs`
  - `tests/profile-privacy-control.test.mjs`
  - `tests/profile-zero-activity-hierarchy.test.mjs`
  - `tests/user-experience-remediations.test.mjs` (`L39`, `L102`, `L120`, `L160`)
- **Regression Risks & Required Tests:**
  - Privacy toggle (`isPublic`), zero-activity hierarchy, and recent-activity preview resolution.
  - Must pass `npm run test:unit`, `npm run test:smoke`, and `npm run test:e2e:visual:chromium`.
- **Expected Impact:** Clearer separation between profile data/mutations and presentation, safer isolated edits, and potential lazy-loading of heavy secondary tabs/breakdowns.

---

## Candidate 2 (Secondary): `src/pages/Details.tsx` (1,759 lines, `85.82 kB` chunk)

- **Current Architecture & Dependencies:**
  - Single default export `Details()` (`L116-L1759`) containing:
    1. TMDB details (`L239`), season details (`L263`), watch providers (`L272`), similar titles (`L280`), TVMaze/OMDb enrichment effects, and watchlist/watched/episode mutations.
    2. Parallax Hero + Poster + `ScoreRing` + Multi-API Enriched Ratings + TVMaze Broadcast Schedule (`L721-L950`).
    3. Action Bar + All-Episodes `Dialog` (`L1003-L1067`) + `WatchedStatusDialog` (`L1073`).
    4. Overview, Keywords, Season/Episode list (`L1184+`), and Sidebar (Watch options, Facts, External links) (`L1076-L1759`).
  - Existing domain folder `src/components/details/` already has `DeferredBlock.tsx`, `DetailsActions.tsx`, `detailsFormatters.ts`, `MovieRouteError.tsx`, `Reveal.tsx`, `ScoreRing.tsx`, `TitleUnavailable.tsx`, and `VideoCard.tsx`.
- **Proposed Refactoring Boundaries (Behavior-Preserving):**
  1. Extract `DetailsHero.tsx` (`L721-L950` — hero backdrop, poster, enriched ratings, TVMaze countdown, hero CTA).
  2. Extract `DetailsEpisodesDialog.tsx` (`L1003-L1067`) and/or `DetailsSidebar.tsx` (`L1392-L1540` — watch providers, facts, external links).
  3. Extract `useDetailsMediaData.ts` for TMDB/TVMaze/OMDb queries & mutations if helpful without breaking existing action bar bindings.
- **Coupled Tests Requiring Co-Update:**
  - `tests/mobile-audit-remediations.test.mjs` (`L16`)
  - `tests/professionalization-regression.test.mjs` (`L22`)
  - `tests/user-experience-remediations.test.mjs` (`L20`)
- **Regression Risks & Required Tests:**
  - Guest vs authenticated action states, Escape/dialog close handling, TV episode marking, and mobile action hierarchy.
  - Must pass `npm run test:ci`, `npm run test:unit`, `npm run test:smoke`.

---

## Deferred Candidates (Beyond Initial A7-3 Scope)
- `src/pages/Search.tsx` (1,624 lines) — coupled to `tests/search-workflow-hierarchy.test.mjs`.
- `src/pages/Settings.tsx` (1,565 lines) — coupled to `tests/profile-privacy-control.test.mjs`, `tests/shared-navigation-preferences.test.mjs`.
- `src/pages/Calendar.tsx` (1,524 lines) — coupled to 3 calendar unit tests.
