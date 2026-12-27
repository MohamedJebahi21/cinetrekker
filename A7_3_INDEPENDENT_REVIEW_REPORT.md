# A7-3 — Independent Architectural Review Report

**Repository:** `MohamedJebahi21/cinetrekker`  
**Authoritative Baseline (`origin/main`):** `5b3cc307f82f2899f200883351fcb1512333532b`  
**Local Branch:** `cleanup/a7-2-api-quality` @ `54896159efa0f3d38b3f6c35acfe7065db8665d5` (`git diff --stat HEAD origin/main` = empty; clean working tree)  
**Review Date:** 2026-11-26  
**Review Mode:** Strictly Read-Only  
**Verdict:** **`APPROVED WITH REQUIRED MANIFEST CORRECTIONS`**

---

## 1. Baseline & Preservation Verification

- `origin/main` verified at `5b3cc307f82f2899f200883351fcb1512333532b`.
- `src/pages/profile.utils.ts` (`True`, untracked), `_headers` (`True`, untouched), all untracked `.md` reports, and all 5 Git stashes (`stash@{0}`–`stash@{4}`) remain intact.
- Implementation of A7-3A **must** branch directly from `origin/main` (`5b3cc307f82f2899f200883351fcb1512333532b`), not from the stale local `cleanup/a7-2-api-quality` branch.

---

## 2. Independent Review of A7-3A (`src/pages/Details.tsx`)

Direct inspection of `src/pages/Details.tsx` (1,759 lines) and `src/components/details/` (8 existing files) confirms that **A7-3A before A7-3B is the right order**, with **three manifest corrections**:

1. **`DetailsHero.tsx` (`src/pages/Details.tsx:721-925`, corrected from `721-950`):**
   - Lines `927-949` are the Sticky Nav, which must stay in `Details.tsx`.
   - Lines `721-925` cleanly encapsulate the parallax backdrop, poster + `ScoreRing`, title/meta/genres/facts, Multi-API Enriched Ratings, TVMaze broadcast schedule & countdown, and Hero trailer CTA.
   - Props are clean and read-only (`title`, `tagline`, `backdropUrl`, `posterUrl`, `rating`, `genres`, `facts`, `enrichedRatings`, `tvSchedule`, `featuredTrailerKey`, `onPlayVideo`, etc.) with zero circular dependencies.
2. **`DetailsEpisodesDialog.tsx` (`src/pages/Details.tsx:1002-1068`):**
   - Clean, self-contained `<Dialog>` + `<Accordion>` for TV seasons and episode checkboxes + `AsyncSectionMessage` retry states.
   - Keeps `episodesDialogOpen`, `selectedSeason`, `seasonDetails`, `isEpisodeWatched`, `handleEpisodeToggle`, and retry callbacks passed cleanly as props.
3. **`DetailsSidebar.tsx` (`src/pages/Details.tsx:1392-1553`, corrected from `1392-1540`):**
   - Lines `1392-1553` include Cast preview (`L1394-L1421`), Watch options (`L1422-L1452`), Facts + External links (`L1454-L1526`), and TV personal stats (`L1528-L1552`).
4. **Do NOT extract `useDetailsMediaData.ts` in A7-3A:**
   - Moving TMDB/TVMaze/OMDb `useQuery` calls, `useEffect` enrichment sync, and watchlist/watched/episode mutations into a giant hook in the same PR adds unnecessary state-coupling risk. Keep data fetching and mutations in `Details.tsx` for A7-3A.

---

## 3. Independent Review of A7-3B (`src/pages/Profile.tsx` — Deferred to Separate Authorization)

Direct inspection of `src/pages/Profile.tsx` (3,667 lines) and `src/components/profile/` (`ActorMatchesSection.tsx`, `ProfileIdentityHero.tsx`, `ProfilePageSkeletons.tsx`) confirms `ProfileTasteBreakdown.tsx` (`L3377-L3667`) and `ProfileStatsCards.tsx` (`L2347-L2460+`) are viable future boundaries, but `Profile.tsx` has heavier state coupling (privacy toggle `isPublic`, avatar drag/upload, profile completion, recent-activity preview resolution, zero-activity states) and sits next to untracked `src/pages/profile.utils.ts` (which must never be modified or imported). Keeping A7-3B gated on a **separate** authorization after A7-3A is strongly recommended.

---

## 4. Test Strategy & Coupling Audit

Direct inspection of the 3 `Details.tsx` source-reading tests shows:
- **`tests/mobile-audit-remediations.test.mjs:57`:** Asserts `className="details-hero relative overflow-hidden md:min-h-[clamp(420px,68vh,740px)]"` on `Details.tsx`. Extracting `DetailsHero.tsx` **requires** updating this test to read `src/components/details/DetailsHero.tsx` for that class assertion (while lines 55–56 and 58–60 remain on `Details.tsx`).
- **`tests/professionalization-regression.test.mjs:76-80` & `tests/user-experience-remediations.test.mjs:20-23`:** Assert `details.guestTrackingHint`, `handleAddToWatchlist`, `handleMarkAsWatched`, and `#comments` scroll — all remain in `Details.tsx`, so these two test files need **no changes**.
- **Gaps Noted:** Static regex tests do not verify interactive DOM behavior; therefore `npm run test:smoke` and `npm run test:e2e:visual:chromium` (or Playwright desktop checks) must be run alongside `npm run test:unit`.

---

## 5. Performance & Bundle Analysis

- `src/AppRoutes.tsx:6-47` already lazy-loads all 42 routes, and `src/components/details/DeferredBlock.tsx:4-52` already defers below-the-fold sections in `Details.tsx` via `IntersectionObserver`.
- **Expected Impact of A7-3A:** Primarily **maintainability and readability** (splitting ~450+ lines of hero, dialog, and sidebar JSX out of `Details.tsx`). Bundle size (`Details-*.js` = `85.82 kB` / `22.79 kB` gzip) and initial render work will remain approximately flat (`~0 KiB` delta) unless `DetailsEpisodesDialog` is later lazy-loaded; actual `vite build` + `check:bundle` metrics must be measured post-implementation.

---

## 6. Corrected Implementation Manifest for A7-3A (Only)

- **Branch:** New branch (e.g. `refactor/a7-3a-details-decomposition`) off `origin/main` (`5b3cc307f82f2899f200883351fcb1512333532b`).
- **Permitted Files to Create:**
  - `src/components/details/DetailsHero.tsx` (`Details.tsx:721-925`)
  - `src/components/details/DetailsEpisodesDialog.tsx` (`Details.tsx:1002-1068`)
  - `src/components/details/DetailsSidebar.tsx` (`Details.tsx:1392-1553`)
- **Permitted Files to Modify:**
  - `src/pages/Details.tsx`
  - `tests/mobile-audit-remediations.test.mjs` (update `L57` to check `DetailsHero.tsx` for the `.details-hero` class)
- **Required Validation:** `npm run test:ci`, `npm run test:unit`, `npm run build`, `npm run check:bundle`, `npm run test:smoke`.
- **Explicit Exclusions:** `A7-3B` (`Profile.tsx`), `useDetailsMediaData.ts`, `src/pages/profile.utils.ts`, `_headers`, `new_episodes_cache` RLS, `supabase/*`, `package.json`, `package-lock.json`, all untracked `.md` reports, and all 5 Git stashes.

---

## 7. Final Verdict

**`APPROVED WITH REQUIRED MANIFEST CORRECTIONS`** *(for A7-3A only; A7-3B requires separate authorization).*
