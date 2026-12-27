# CineTrekker — Final Navigation Plan Consistency Review

**Review date:** 2026-11-26  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Local branch at review time:** `refactor/a7-3b-2b-edit-details` (untouched)  
**Documents audited:**
- `NAVIGATION_ROUTE_INVENTORY.md`
- `NAVIGATION_AUDIT_REPORT.md`
- `NAVIGATION_RECOMMENDATIONS.md`
- `NAVIGATION_PROPOSED_INFORMATION_ARCHITECTURE.md`
- `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md`
- `NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md`

---

## 1. Executive Verdict

**`APPROVED FOR PHASE 1 AUTHORIZATION`**

Direct source inspection of `src/AppRoutes.tsx`, `src/navigation/routes.ts`, `src/components/UnifiedNav.tsx`, `src/components/MobileBottomNav.tsx`, `src/components/UserProfileDropdown.tsx`, `src/components/NotificationBell.tsx`, `src/components/Footer.tsx`, `src/pages/TrustCenter.tsx`, and page-level guards (`src/pages/Collections.tsx`, `src/pages/Notifications.tsx`) resolved two remaining baseline discrepancies during this audit:
1. **Exact `<Route>` count (`49`, not `38`):** `src/AppRoutes.tsx` contains **49** `<Route>` elements (**48** named paths + **1** `*` wildcard) partitioned into five mutually exclusive categories.
2. **`/collections` & `/collections/:collectionId` access (`Auth`, not `Both`):** `src/pages/Collections.tsx` (lines 383–389) wraps both `<CollectionsIndex />` and `<CollectionDetail />` in `<ProtectedRoute>`, even though `AppRoutes.tsx` (lines 331–345) omits `<ProtectedRoute>`. All affected documents have been updated so Auth-only `Collections` is **not** placed in the public Footer.

With those corrections applied, all six navigation documents are internally consistent and source-verified. Phase 1 (`R02` live browser verification — zero code changes) is ready for separate user authorization.

---

## 2. Verified Route Accounting (`src/AppRoutes.tsx`)

### 2.1 Mutually Exclusive Category Summary

| Category | Count | Mutually Exclusive Definition |
|---|---:|---|
| 1. Top-level application page routes | **33** | Named non-auth, non-redirect, non-parameterized page routes |
| 2. Parameterized / detail / sub-path routes | **5** | `/movie/:slug`, `/tv/:slug`, `/person/:slug`, `/user/:userId`, `/collections/:collectionId` |
| 3. Authentication & OAuth callback routes | **4** | `/auth`, `/login`, `/signup`, `/auth/callback` |
| 4. Redirect-only `<Navigate>` routes | **6** | `/upcoming`, `/movies`, `/tv`, `/enhanced-stats`, `/statistics`, `/watch-history` |
| 5. Wildcard / fallback route | **1** | `*` (`TitleStatus`) |
| **Total `<Route>` elements** | **49** | **48 unique named paths + 1 `*` wildcard** (`33 + 5 = 38` Part 1 routes) |

### 2.2 Complete Source-Verified Route Table

| # | Path | Target / Component | Category | Guard / Access | Discoverability | Entry Points |
|---:|---|---|---|---|---|---|
| 1 | `/` | `Index` | Top-level | Both | Easy | Top bar logo, Mobile Bottom (`Home`), Footer |
| 2 | `/search` | `Search` | Top-level | Both | Easy | Top bar search, Mobile Bottom (`Search`), Footer |
| 3 | `/trending` | `Trending` | Top-level | Both | Difficult | `Discover`, `Search`, `About`, `Index` |
| 4 | `/movie/:slug` | `Details` | Parameterized | Both | Difficult | Contextual title cards |
| 5 | `/tv/:slug` | `Details` | Parameterized | Both | Difficult | Contextual title cards |
| 6 | `/person/:slug` | `Person` | Parameterized | Both | Difficult | `People`, title detail credits |
| 7 | `/privacy` | `Privacy` | Top-level | Both | Moderate | Footer (`Legal`) |
| 8 | `/about` | `About` | Top-level | Both | Moderate | Footer (`Support`) |
| 9 | `/feedback` | `Feedback` | Top-level | Both | Moderate | Footer (`Support`) |
| 10 | `/terms` | `Terms` | Top-level | Both | Moderate | Footer (`Legal`) |
| 11 | `/cookies` | `Cookies` | Top-level | Both | Moderate | Footer (`Legal`) |
| 12 | `/auth` | `Auth` | Auth/Callback | Both (auth UI) | — | Direct / auth flow |
| 13 | `/login` | `Login` | Auth/Callback | Both (auth UI) | Easy (Guest) | Top bar User icon, Mobile Bottom (`Sign In`) |
| 14 | `/signup` | `Signup` | Auth/Callback | Both (auth UI) | Moderate (Guest) | Burger/Sheet Guest CTA |
| 15 | `/auth/callback` | `AuthCallback` | Auth/Callback | Both (OAuth) | — | OAuth callback only |
| 16 | `/discover` | `Discover` | Top-level | Both | Easy | Top bar, Guest Burger, Mobile Bottom |
| 17 | `/movie-tracker` | `MovieTracker` | Top-level | Both | Moderate | Footer (`Explore`) |
| 18 | `/profile` | `Profile` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Easy (Auth) | Avatar header, Auth Burger, Mobile Bottom |
| 19 | `/user/:userId` | `UserProfile` | Parameterized | Both (public profile view) | **Hidden** | Contextual only (`People.tsx` L76/81/118) |
| 20 | `/people` | `People` | Top-level | Both | Moderate (Auth) / Hidden (Guest) | Auth Burger (`Explore & Account`) |
| 21 | `/settings` | `Settings` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Easy (Auth) | Preferences dropdown, Auth Burger, Mobile Sheet Quick Controls |
| 22 | `/watchlist` | `Watchlist` | Top-level | Both (guest banner in page) | Easy | Top bar, Mobile Bottom, Footer |
| 23 | `/collections` | `Collections` (`CollectionsIndex`) | Top-level | **Auth** (`Collections.tsx` L385 `ProtectedRoute`) | Moderate (Auth) | Auth Burger (`Tracking & Library`) |
| 24 | `/collections/:collectionId` | `Collections` (`CollectionDetail`) | Parameterized | **Auth** (`Collections.tsx` L385 `ProtectedRoute`) | Difficult (Auth) | `/collections` list cards |
| 25 | `/watched` | `Watched` | Top-level | Both | Easy | Top bar, Footer |
| 26 | `/following` | `Following` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Moderate (Auth) | Auth Burger (`Tracking & Library`) |
| 27 | `/notifications` | `Notifications` | Top-level | Both (`Notifications.tsx` unguarded) | **Moderate** | `NotificationBell` `"View all"` (L232, L292) |
| 28 | `/recommendations` | `Recommendations` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Moderate (Auth) | Auth Burger (`Explore & Account`) |
| 29 | `/calendar` | `Calendar` | Top-level | Both | Moderate | Auth Burger, Guest Burger |
| 30 | `/upcoming` | `Navigate → /calendar` | Redirect-only | Both | — | Legacy redirect |
| 31 | `/movies` | `Navigate → /search?type=movie&sort=popularity.desc` | Redirect-only | Both | — | Shortcut redirect |
| 32 | `/tv` | `Navigate → /search?type=tv&sort=popularity.desc` | Redirect-only | Both | — | Shortcut redirect |
| 33 | `/stats` | `EnhancedStats` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Moderate (Auth) | Auth Burger (`Tracking & Library`) |
| 34 | `/enhanced-stats` | `Navigate → /stats` | Redirect-only | Auth (target) | — | Legacy redirect |
| 35 | `/statistics` | `Navigate → /stats` | Redirect-only | Auth (target) | — | Legacy redirect |
| 36 | `/achievements` | `Achievements` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Difficult (Auth) | `Profile` stats link |
| 37 | `/quests` | `Quests` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Moderate (Auth) | Auth Burger (`Explore & Account`) |
| 38 | `/print-watchlist` | `PrintWatchlist` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Difficult (Auth) | `Watchlist` page CTA |
| 39 | `/genres` | `GenreBrowser` | Top-level | Both | Difficult | `Discover` page |
| 40 | `/decades` | `DecadeExplorer` | Top-level | Both | Difficult | `Discover` page |
| 41 | `/awards` | `AwardWinners` | Top-level | Both | Difficult | `Discover` page |
| 42 | `/year-in-review` | `YearInReview` | Top-level | **Auth** (`AppRoutes` `ProtectedRoute`) | Difficult (Auth) | `Profile` stats link |
| 43 | `/watch-history` | `Navigate → /watched` | Redirect-only | Both | — | Legacy redirect |
| 44 | `/accessibility` | `AccessibilitySettings` | Top-level | Both | Difficult | `TrustCenter.tsx` L59 |
| 45 | `/status` | `ServiceStatus` | Top-level | Both | Moderate | Footer (`Support`) |
| 46 | `/trust` | `TrustCenter` | Top-level | Both | Moderate | Footer (`Support`) |
| 47 | `/partnerships` | `Partnerships` | Top-level | Both | Moderate | Footer (`Support`) |
| 48 | `/measurement` | `Measurement` | Top-level | Both | **Difficult** | `TrustCenter.tsx` L138 |
| 49 | `*` | `TitleStatus` | Wildcard | Both | — | Fallback handler |

---

## 3. Corrected Route Inventory Counts (Before State)

- **Part 1 Primary Page Routes:** **38** (`33` top-level + `5` parameterized)
- **Easy:** **8** (`7` Part 1 + `/login`)
- **Moderate:** **17** (includes `/notifications` and `/collections`)
- **Difficult:** **13** (includes `/measurement` and `/collections/:collectionId`)
- **Hidden:** **1** (`/user/:userId` — no primary/footer nav entry; contextual links only from `People.tsx` and user lists)
- **Redirect-only:** **6**
- **Auth/Callback:** **4**
- **Wildcard:** **1**

---

## 4. `R01`–`R17` Classification Verification

All 17 recommendations in `NAVIGATION_RECOMMENDATIONS.md` and `NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md` have exactly one verdict, one priority/status, explicit affected surfaces, dependencies, tests, and acceptance criteria:

| Classification | Count | Recommendation IDs |
|---|---:|---|
| **Approved** | **11** | `R03`, `R05`, `R06`, `R07`, `R08`, `R09`, `R10`, `R12`, `R14`, `R15`, `R17` |
| **Revised** | **5** | `R01` (High→Medium), `R04` (Low→Medium), `R11` (public Footer only; no Auth-only `Collections`), `R13` (Low→Low-Medium + locale files), `R16` (via `R04` library group, not bottom nav) |
| **Verification only** | **1** | `R02` (existing `NotificationBell.tsx` L232 & L292 links) |
| **Deferred / Rejected** | **0** | — |
| **Total** | **17** | `R01`–`R17` |

---

## 5. `R10` Scope & Phase Resolution

`R10` ("Add Trending to All Primary Navigation") spans three distinct surfaces with separate config/components, auth states, and visual regression gates. Rather than leaving `R10` as one oversized cross-cutting task or vague duplicate, it is explicitly split into three independently testable, independently mergeable sub-items while preserving the `R10` identity:

| Sub-Item | Phase | Target File / Location | Expected Behavior | Dependencies | Can Merge Independently? |
|---|---|---|---|---|---|
| **R10a** | Phase 4 | `src/navigation/routes.ts` (`authenticatedBurgerGroups`) | `/trending` appears in `Explore & Community` for Auth desktop burger & mobile sheet | Batched with `R04` restructure | Yes (with Phase 4) |
| **R10b** | Phase 5 | `src/navigation/routes.ts` (`guestBurgerGroups`) | `/trending` appears in `Explore` for Guest desktop burger & mobile sheet | Batched with `R07` guest expansion | Yes (with Phase 5) |
| **R10c** | Phase 7 | `src/components/Footer.tsx` | `<Link to="/trending">` appears in Footer discovery links | Batched with `R11` footer expansion | Yes (independent of burger phases) |

---

## 6. `R17` Auto-Resolution Verification

Direct inspection of `src/components/UnifiedNav.tsx` and `src/navigation/routes.ts` confirms:
1. `UnifiedNav.tsx` L269–271 defines `mobileNavigationGroups = useMemo(() => (user ? authenticatedBurgerGroups : guestBurgerGroups), [user])`.
2. `UnifiedNav.tsx` L670 renders `mobileNavigationGroups` inside the Mobile Sheet, while L775–787 renders a **separate hardcoded** `<Link to="/settings">` in Quick Controls.
3. `src/navigation/routes.ts` L84 currently includes `/settings` inside `authenticatedBurgerGroups`, causing `/settings` to appear **twice** in the authenticated Mobile Sheet.
4. No other mobile surface duplicates `/settings` (`Preferences` dropdown and `UserProfileDropdown` are desktop-only inside `hidden md:flex` at `UnifiedNav.tsx` L331).

**Conclusion:** Removing `/settings` from `authenticatedBurgerGroups` (`R03` in Phase 4) **fully auto-resolves `R17`**. Phase 4 retains `R17` as an explicit integration test asserting `/settings` renders **exactly once** inside the authenticated Mobile Sheet (in Quick Controls only).

---

## 7. Seven-Phase Dependency Review

The seven-phase plan in `NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md` is sound and dependency-safe:
- **Phase 1 (`R02`):** Strictly read-only browser verification of existing `NotificationBell.tsx` links.
- **Phase 2 (`R08`, `R13`):** Independent quick wins (labeled guest `Sign In` button; `Following` → `Tracked Shows` + `public/locales/**/*.json`).
- **Phase 3 (`R01`):** Enrich `UserProfileDropdown.tsx` (independent; prerequisite for Phase 6).
- **Phase 4 (`R03`, `R04`, `R05`, `R06`, `R10a`, `R16`, `R17` verify):** Atomic auth burger + mobile sheet restructure (`sm:grid-cols-2 lg:grid-cols-3`, 3 semantic groups, `Settings` deduplication verified).
- **Phase 5 (`R07`, `R09`, `R10b`):** Independent guest burger 2-column expansion + `md:col-span-2` CTA card.
- **Phase 6 (`R12`):** Remove `/profile` from `authenticatedBurgerGroups` (strictly dependent on Phase 3 / `R01`).
- **Phase 7 (`R11`, `R14`, `R15`, `R10c`):** Independent `Footer.tsx` expansion with public routes only (Auth-only `/collections` excluded).

---

## 8. Remaining Uncertainties (Live Browser Required)

1. `NotificationBell` `"View all"` visual prominence and contrast in Dark, Light, and OLED themes (`R02` — Phase 1).
2. Top-bar horizontal fit at `768px` (`md`) with labeled guest `"Sign In"` button (`R08`).
3. Auth 3-column (`1024px+`) / 2-column (`768px`) and Guest 2-column + `md:col-span-2` CTA burger layouts (`R04`, `R07`).
4. Footer `md:grid-cols-6` vs within-column layout fit at `768px` (`R11`).
5. Screen-reader announcement of `#desktop-menu-overlay` (`role="dialog"`, `aria-modal="true"`) and `aria-current="page"`.

---

## 9. Explicit Implementation Authorization Recommendation

**`APPROVED FOR PHASE 1 AUTHORIZATION`** — Phase 1 (`R02` live browser verification) may be authorized immediately as a read-only check. Phases 2–7 remain **not authorized** until explicitly approved by the user.

*FINAL NAVIGATION CONSISTENCY REVIEW COMPLETE — NO IMPLEMENTATION AUTHORIZED.*
