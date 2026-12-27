# CineTrekker — Navigation Final Implementation Plan

**Plan date:** 2026-11-26  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Status:** DEFINITIVE EXECUTION REFERENCE — IMPLEMENTATION NOT AUTHORIZED  
**Authority:** Reconciled from `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md` (C1–C6) and `NAVIGATION_RECOMMENDATIONS.md` (R01–R17).

> [!IMPORTANT]
> **Authorization Gate:** No source-code, test, i18n, or configuration edits are authorized until explicit implementation approval is granted. All phases below are designed as small, independently reviewable batches with zero backend, database, Supabase, RLS, Edge Function, or environment-variable changes.

---

## 1. Reconciled R01–R17 Scope Summary

| Classification | Count | Recommendation IDs |
|----------------|-------|-------------------|
| **Approved** | 11 | R03, R05, R06, R07, R08, R09, R10, R12, R14, R15, R17 |
| **Revised** | 5 | R01, R04, R11, R13, R16 |
| **Verification only** | 1 | R02 |
| **Deferred / Rejected** | 0 | — |
| **Total** | **17** | R01–R17 |

---

## 2. Phase Overview & Dependency Graph

```
Phase 1: [R02] Live browser verification only (no code change)
Phase 2: [R08] Guest Sign-In label | [R13] Rename Following → Tracked Shows (parallel/independent)
Phase 3: [R01] Enrich UserProfileDropdown
   └─► Phase 6: [R12] Remove Profile from auth burger (depends on R01)
Phase 4: [R03 + R04 + R05 + R06 + R10a + R16 + R17(verify)] Auth burger & mobile sheet restructure
Phase 5: [R07 + R09 + R10b] Guest burger expansion (2 columns + CTA col-span-2)
Phase 7: [R11 + R14 + R15 + R10c] Footer Explore, Discover & Accessibility expansion
```

Note on ordering adjustments from the preliminary sequence:
- **R15** (Footer Accessibility link) is grouped with **Phase 7** (Footer expansion) rather than Phase 2 so all `Footer.tsx` changes land in one cohesive, independently reviewable PR.
- **R17** (Mobile Sheet Settings alignment) is explicitly verified inside **Phase 4**, because removing `/settings` from `authenticatedBurgerGroups` (R03) automatically removes it from `mobileNavigationGroups` (`UnifiedNav.tsx` L269–271) while preserving the dedicated Quick Controls `/settings` link (`UnifiedNav.tsx` L775–787).

---

## 3. Detailed Phased Execution Plan

### Phase 1 — Notification Link Browser Verification

- **Objective:** Visually confirm in a live browser that the existing `/notifications` "View all" links in `NotificationBell.tsx` (mobile L232, desktop L292) are prominent, legible, and accessible.
- **Included Recommendation IDs:** `R02`
- **Exact Likely Source Files:** None (read-only verification of `src/components/NotificationBell.tsx`)
- **Dependencies:** None (unblocked once live browser session is available without HTTP 429)
- **Expected User-Facing Behavior:** No change. Both desktop popover and mobile top sheet already link to `/notifications`.
- **Required Unit/Integration Tests:** None (existing behavior).
- **Desktop Visual Regression:** Inspect NotificationBell popover (`1280px` & `768px`) to confirm "View all" button contrast, spacing, and alignment in dark, light, and OLED themes.
- **Mobile Visual Regression:** Inspect NotificationBell top sheet (`375px` & `390px`) to confirm "View all" button does not wrap or collide with the close button.
- **Accessibility Checks:** Verify keyboard Tab reaches "View all" link, focus ring is visible, and screen reader announces link label.
- **Guest & Authenticated Validation:** Bell renders for authenticated users in `UnifiedNav.tsx` (L335, L480); confirm `/notifications` route remains accessible directly if needed.
- **Acceptance Criteria:** Live browser confirms "View all" is clearly visible and interactive on desktop and mobile; if deficient, open a targeted styling follow-up (do not add a duplicate link).
- **Rollback Considerations:** N/A (no code changes).

---

### Phase 2 — Isolated Quick Wins (Guest Top-Bar CTA & "Following" Label)

- **Objective:** Make the guest Sign In trigger visually explicit in the desktop top bar, and eliminate semantic confusion around "Following" (which tracks TV shows, not users).
- **Included Recommendation IDs:** `R08`, `R13` (can be split into two micro-PRs if preferred)
- **Exact Likely Source Files:**
  - `R08`: `src/components/UnifiedNav.tsx` (L343–350)
  - `R13`: `src/navigation/routes.ts` (L47), `public/locales/**/*.json` (key `nav.following`)
- **Dependencies:** None
- **Expected User-Facing Behavior:**
  - `R08`: Guest users see a labeled `[User icon] Sign In` button in the top bar instead of an icon-only button.
  - `R13`: Authenticated users see "Tracked Shows" (localized) instead of "Following" in the burger menu, mobile sheet, and top-bar page context label.
- **Required Unit/Integration Tests:**
  - `npm run i18n:verify` (mandatory for `R13` locale edits)
  - `npm run type-check`, `npm run lint`, `npm run test:unit`
  - Unit test verifying guest top bar renders visible `"Sign In"` text and `nav.following` resolves to `"Tracked Shows"`.
- **Desktop Visual Regression:** Check `768px` (`md`), `1024px` (`lg`), and `1280px` top bar to verify the wider `"Sign In"` button does not crowd `SearchDropdown`, `Preferences`, or wrap to two lines.
- **Mobile Visual Regression:** Verify `MobileBottomNav` (`375px`) still shows `"Sign In"` for guests and mobile sheet renders `"Tracked Shows"` cleanly without truncation.
- **Accessibility Checks:** Ensure `<Link to="/login">` retains accessible name and `min-h-10`/`min-w-11` hit area; confirm no duplicate text/aria-label announcement.
- **Guest & Authenticated Validation:** Guest sees labeled `Sign In` button; Auth still sees `NotificationBell` + `UserProfileDropdown` and updated `Tracked Shows` label.
- **Acceptance Criteria:** `i18n:verify` passes across all locales; guest top bar shows `"Sign In"` without layout break at `768px+`; `/following` displays `"Tracked Shows"` across nav surfaces.
- **Rollback Considerations:** Revert `UnifiedNav.tsx` L343–350 (for `R08`) or `routes.ts` L47 + locale keys (for `R13`) independently. Zero state/data impact.

---

### Phase 3 — Avatar Dropdown Enrichment

- **Objective:** Transform `UserProfileDropdown` from a minimal header + Sign Out menu into a full account-navigation hub.
- **Included Recommendation IDs:** `R01`
- **Exact Likely Source Files:**
  - `src/components/UserProfileDropdown.tsx` (L129–207)
- **Dependencies:** None (must land and be verified **before** Phase 6 / `R12`)
- **Expected User-Facing Behavior:** Clicking the user avatar opens a dropdown with:
  1. Identity header → `/profile`
  2. `My Profile` → `/profile`, `Stats` → `/stats`, `Achievements` → `/achievements`, `Year in Review` → `/year-in-review`
  3. Divider + `Settings` → `/settings`, `Notifications` → `/notifications`
  4. Divider + `Sign Out`
- **Required Unit/Integration Tests:**
  - Component test rendering `UserProfileDropdown` with mocked auth, clicking trigger, and asserting all 6 navigation destinations + Sign Out close the menu and navigate accurately.
  - `npm run type-check`, `npm run lint`, `npm run test:unit`
- **Desktop Visual Regression:** Verify dropdown width (`w-56` or `w-60`), item spacing, Framer Motion `itemVariants` stagger, and viewport collision near right edge at `768px` and `1280px`.
- **Mobile Visual Regression:** Not rendered on `<768px` (`hidden md:flex` in `UnifiedNav.tsx` L331); verify `768px` tablet breakpoint.
- **Accessibility Checks:** Verify Radix `DropdownMenuItem` keyboard arrow navigation (`ArrowDown`/`ArrowUp`), `Enter`/`Space` activation, `Escape` closing, and focus return to avatar trigger.
- **Guest & Authenticated Validation:** Component only renders when `user` is truthy (`UnifiedNav.tsx` L332); verify guest users never see this dropdown.
- **Acceptance Criteria:** All 6 destinations + Sign Out work via mouse and keyboard; dropdown closes on navigation; no visual clipping.
- **Rollback Considerations:** Single-file revert of `src/components/UserProfileDropdown.tsx`.

---

### Phase 4 — Authenticated Burger Menu & Mobile Sheet Restructure

- **Objective:** Replace the mixed `Tracking & Library` / `Explore & Account` 2-column layout with 3 coherent semantic groups (`My Library`, `Track & Grow`, `Explore & Community`), surface buried auth routes (`/achievements`, `/year-in-review`, `/trending`, `/watched`), and remove Settings duplication (`R03`, auto-resolving `R17`).
- **Included Recommendation IDs:** `R03`, `R04`, `R05`, `R06`, `R10a` (auth burger portion of `R10`), `R16`, `R17` (verification)
- **Exact Likely Source Files:**
  - `src/navigation/routes.ts` (`NavigationGroupId`, `authenticatedBurgerGroups`, `allRouteDefinitions` for `/watched`, `/achievements`, `/year-in-review`, `/trending`, `/awards`)
  - `src/components/UnifiedNav.tsx` (L514 grid class: `md:grid-cols-2` → `sm:grid-cols-2 lg:grid-cols-3` for auth)
  - `public/locales/**/*.json` (if new group title keys such as `My Library`, `Track & Grow` are added)
- **Dependencies:** Coordinates `R03` + `R04` + `R05` + `R06` + `R10` + `R16` in one atomic batch.
- **Expected User-Facing Behavior:**
  - Auth desktop burger opens 3 columns at `lg+` (`2` columns at `md` tablet):
    - **My Library:** `Watchlist`, `Watched` (`R16`), `Collections`, `Calendar`
    - **Track & Grow:** `Stats`, `Achievements` (`R05`), `Year in Review` (`R06`), `Monthly Quests`, `Tracked Shows`
    - **Explore & Community:** `Recommendations`, `People`, `Trending` (`R10`), `Awards`
  - `Settings` is removed from `authenticatedBurgerGroups` (`R03`) and therefore from the mobile sheet group (`R17`), while remaining in desktop Preferences and Mobile Sheet Quick Controls.
- **Required Unit/Integration Tests:**
  - Unit test asserting `authenticatedBurgerGroups` contains 3 groups, zero `/settings` link, and includes `/watched`, `/achievements`, `/year-in-review`, `/trending`.
  - **R17 explicit verification test:** Integration test rendering the authenticated Mobile Sheet (`UnifiedNav.tsx`) and asserting `/settings` appears **exactly once** inside the sheet (in Quick Controls at L775–787, and zero times inside `mobileNavigationGroups`).
  - `npm run i18n:verify`, `npm run type-check`, `npm run lint`, `npm run test:unit`
- **Desktop Visual Regression:** Critical check at `768px` (2-col fallback), `1024px` (3-col), and `1440px` to verify card heights, `max-w-[56rem]` width fit, and no horizontal overflow.
- **Mobile Visual Regression:** Check `375px` Mobile Sheet scroll height with 13 group items + Progress Card + Quick Controls; confirm `MobileBottomNav` remains untouched (5 items).
- **Accessibility Checks:** Verify Tab cycling (`UnifiedNav.tsx` L197–222) covers all 13 links in DOM order; `Escape` closes overlay and returns focus to burger trigger; `aria-current="page"` highlights active item.
- **Guest & Authenticated Validation:** Confirm `guestBurgerGroups` is unaffected by this phase and no `ProtectedRoute` pages leak to guests.
- **Acceptance Criteria:** 3 semantic groups render cleanly at `lg+` and `2-col` at `md`; Settings appears once in Mobile Sheet (Quick Controls only); `/watched` reachable in 2 taps on mobile.
- **Rollback Considerations:** Revert `routes.ts` + `UnifiedNav.tsx` L514 + any new group i18n keys.

---

### Phase 5 — Guest Burger Menu Expansion

- **Objective:** Expand guest discovery from 2 links (`Discover`, `Calendar`) to 2 balanced columns covering public features (`Explore` + `Browse`) plus a full-width Account CTA card.
- **Included Recommendation IDs:** `R07`, `R09`, `R10b` (guest burger portion of `R10`)
- **Exact Likely Source Files:**
  - `src/navigation/routes.ts` (`guestBurgerGroups`)
  - `src/components/UnifiedNav.tsx` (L514 guest grid class `max-w-md mx-auto` → `md:grid-cols-2`, and L557 guest CTA card → add `md:col-span-2`)
- **Dependencies:** Verify all routes added to `guestBurgerGroups` (`Discover`, `Trending`, `Awards`, `Calendar`, `People`, `Genres`, `Decades`, `Search`, `Movie Tracker`) have **no** `ProtectedRoute` in `src/AppRoutes.tsx`.
- **Expected User-Facing Behavior:**
  - Guest burger overlay & Mobile Sheet show:
    - **Explore:** `Discover`, `Trending`, `Awards`, `Calendar`, `People`
    - **Browse:** `Genres`, `Decades`, `Search`, `Movie Tracker`
  - Account CTA card spans cleanly below both columns on desktop.
- **Required Unit/Integration Tests:**
  - Unit test verifying every path in `guestBurgerGroups` is a public route (not wrapped in `ProtectedRoute`).
  - `npm run i18n:verify` (if `/movie-tracker` label key is added to `allRouteDefinitions`), `npm run type-check`, `npm run lint`, `npm run test:unit`
- **Desktop Visual Regression:** Inspect guest burger overlay at `768px` and `1280px` to verify 2 columns + `md:col-span-2` CTA card alignment and vertical centering.
- **Mobile Visual Regression:** Inspect guest Mobile Sheet (`375px`) to confirm CTA card + 2 groups + Quick Controls scroll cleanly.
- **Accessibility Checks:** Verify Tab cycling through guest links and CTA buttons (`/signup`, `/login`).
- **Guest & Authenticated Validation:** Test logged-out session clicking every guest burger link to confirm zero unexpected redirects to `/login`.
- **Acceptance Criteria:** All 9 guest links resolve to public pages without auth walls; CTA card spans full grid width on desktop.
- **Rollback Considerations:** Revert `guestBurgerGroups` in `routes.ts` and L514/L557 in `UnifiedNav.tsx`.

---

### Phase 6 — Remove Redundant Profile Entry from Auth Burger

- **Objective:** Eliminate the duplicate `/profile` link in the auth burger menu once `UserProfileDropdown` (Phase 3) provides `My Profile`.
- **Included Recommendation IDs:** `R12`
- **Exact Likely Source Files:**
  - `src/navigation/routes.ts` (remove `/profile` from `authenticatedBurgerGroups`, if not already omitted during Phase 4)
- **Dependencies:** **Strict dependency on Phase 3 (`R01`)** being merged/verified.
- **Expected User-Facing Behavior:** `/profile` is accessed via Avatar Dropdown on desktop (`UserProfileDropdown`) and via the 5th tab of `MobileBottomNav` on mobile, rather than inside the burger menu.
- **Required Unit/Integration Tests:** Unit test asserting `/profile` is absent from `authenticatedBurgerGroups` while present in `UserProfileDropdown` and `MobileBottomNav`.
- **Desktop & Mobile Visual Regression:** Verify burger column balance after removing `/profile` (4, 5, 4 items across 3 columns).
- **Accessibility Checks:** Confirm desktop avatar trigger and mobile bottom nav Profile button retain `aria-label` and keyboard access.
- **Guest & Authenticated Validation:** Auth users can still reach `/profile` from every viewport; guests still see `/login` on mobile bottom nav.
- **Acceptance Criteria:** Zero duplicate `/profile` entry in burger menu; `/profile` reachable in 1 click/tap on desktop and mobile.
- **Rollback Considerations:** Restore `/profile` entry in `authenticatedBurgerGroups`.

---

### Phase 7 — Footer Expansion (Explore, Discover & Accessibility)

- **Objective:** Surface public discovery routes (`Discover`, `Trending` via `R10c`, `Genres`, `Decades`, `Awards`) and `/accessibility` in the public footer. Do **not** add `/collections` to the public Footer, as `src/pages/Collections.tsx` L385 wraps it in `<ProtectedRoute>` (Auth-only).
- **Included Recommendation IDs:** `R11`, `R14`, `R15`, `R10c` (footer portion of `R10`)
- **Exact Likely Source Files:**
  - `src/components/Footer.tsx`
- **Dependencies:** None (independent of header/burger phases).
- **Expected User-Facing Behavior:**
  - **Explore:** `Home`, `Watchlist`, `Watched`, `Search`, `Movie Tracker`
  - **Discover** (either 2nd link column if `md:grid-cols-6` passes `768px` check, or grouped cleanly within `Explore`): `Discover`, `Trending`, `Genres`, `Decades`, `Awards`
  - **Support:** Existing links + `Accessibility` → `/accessibility`
  - **Legal:** Unchanged (`Privacy`, `Terms`, `Cookies`)
- **Required Unit/Integration Tests:**
  - Component test asserting all footer `<Link>` destinations match public `AppRoutes.tsx` paths (zero `<ProtectedRoute>` targets) and `Accessibility` links to `/accessibility`.
  - `npm run type-check`, `npm run lint`, `npm run test:unit`
- **Desktop Visual Regression:** Test `768px` (`md`), `1024px`, and `1280px` footer layout. If `md:grid-cols-6` cramps columns at `768px`, use `md:grid-cols-5` with `lg:grid-cols-6` or keep 3 link columns with `Explore` + `Discover` combined.
- **Mobile Visual Regression:** Verify `375px` stacked footer (`grid-cols-1`) maintains `pb-[max(calc(3.5rem+env(safe-area-inset-bottom,0px)),1.5rem)]` clearance above `MobileBottomNav`.
- **Accessibility Checks:** Verify `<nav aria-label=...>` on any new column and `focus-visible:ring-2` on all new `<Link>` elements.
- **Guest & Authenticated Validation:** All added footer links (`/discover`, `/trending`, `/genres`, `/decades`, `/awards`, `/accessibility`) have **no** `<ProtectedRoute>` at route or component level and are safe for guests and authenticated users alike.
- **Acceptance Criteria:** Zero Auth-only links (such as `/collections`) in public Footer; all footer links resolve without 404 or auth redirect; no column overflow at `768px`.
- **Rollback Considerations:** Single-file revert of `src/components/Footer.tsx`.

---

## 4. Verification Checklist Before Closing Implementation Sprint

1. Run repository gates: `npm run test:unit`, `npm run lint`, `npm run type-check`, `npm run i18n:verify` (plus `npm run test:security` and `npm run test:privacy` per `AGENTS.md`).
2. Complete all live-browser checks listed in `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md` Section 10 (including Phase 1 `R02` NotificationBell verification, `768px` 3-column/2-column burger checks, and `768px` footer check).
3. Update `docs/PROJECT_CONTEXT.md` and `CHANGELOG.md` when implementation is actually authorized and completed.

---

*NAVIGATION DOCUMENTATION RECONCILED — IMPLEMENTATION NOT AUTHORIZED.*
