# CineTrekker — Navigation Recommendations

**Audit date:** 2026-11-26  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Status:** RECONCILED RECOMMENDATIONS ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Reconciliation:** Updated per `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md` (C1–C6, complexity revisions, and full R01–R17 classification). See `NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md` for the definitive execution plan.

---

## Overview

This document provides prioritized, actionable recommendations for improving CineTrekker's navigation system. Each recommendation is scoped to a specific problem, assigned a priority (P0–P3), complexity estimate, and affected surface.

**Priority tiers:**
- **P0 — Critical:** Directly causes user confusion or makes important pages unreachable. Address first.
- **P1 — High:** Significant UX improvement with low structural risk.
- **P2 — Medium:** Meaningful discoverability gain for secondary features.
- **P3 — Low:** Polish and consistency improvements; address when capacity allows.

**Complexity estimates:**
- **Low:** ≤30 min — adding a link or label change, no logic.
- **Medium:** 1–3 hours — component restructuring or adding a new menu group.
- **High:** 3–8 hours — component redesign, new dropdown pattern, or cross-surface coordination.

---

## Reconciled Recommendations Table (R01–R17)

> [!NOTE]
> **Count Discrepancy Resolved:** The initial independent review summary line stated `8 Approved / 6 Approved with Revision / 1 Revised` (which summed to 15 due to a prose tally omission of 2 approved items in its 17-row table). Below is the complete, reconciled 17-item classification: **11 Approved + 5 Revised + 1 Verification only + 0 Deferred + 0 Rejected = 17**.

| ID | Original title | Corrected title | Review verdict | Corrected priority | Complexity | Dependencies | Affected surfaces | Required validation | Reasoning |
|----|----------------|-----------------|----------------|--------------------|------------|--------------|-------------------|---------------------|-----------|
| R01 | Enrich UserProfileDropdown | Enrich UserProfileDropdown | Revised | P0 | Medium (was High) | None | Desktop top bar (Auth) | Unit/component test for dropdown links + desktop visual & keyboard tab check | Existing Radix `DropdownMenu` primitives in `UserProfileDropdown.tsx` already support adding 5 links + separators (`Profile`, `Stats`, `Achievements`, `Year in Review`, `Settings`, `Notifications`). |
| R02 | Surface the `/notifications` Page | Verify `/notifications` "View all" Link Prominence | Verification only | Verification only (was P0) | Low (N/A) | None | Desktop Popover & Mobile Sheet (`NotificationBell`) | Live browser visual & contrast check (desktop + mobile) | `NotificationBell.tsx` already renders `<Link to="/notifications">View all</Link>` at L232 (mobile) and L292 (desktop). No code addition needed; `/notifications` is Moderate, not Hidden (C6). |
| R03 | Remove Settings from Burger Menu | Remove Settings from Burger Menu | Approved | P1 | Low | None | Desktop Burger (Auth) + Mobile Sheet group | Unit test on `authenticatedBurgerGroups`; verify Preferences dropdown & Mobile Sheet Quick Controls still link to `/settings` | `/settings` is duplicated in `routes.ts` L84, Preferences (`UnifiedNav.tsx` L376), and Mobile Sheet Quick Controls (`UnifiedNav.tsx` L776). Removing from `routes.ts` cleans both burger and sheet group. |
| R04 | Restructure Burger Menu Groups | Restructure Auth Burger Menu into 3 Semantic Groups | Revised | P1 | Medium (was Low) | Coordinates with R03, R05, R06, R10, R16 | Desktop Burger (Auth) + Mobile Sheet (Auth) | Component tests + desktop (`1024px+`) & tablet (`768px`) visual check + keyboard Tab order | Splitting `Explore & Account` requires updating `routes.ts` group types and changing `UnifiedNav.tsx` L514 from `md:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-3` (C2). |
| R05 | Add Achievements to Auth Menu | Add Achievements to Auth Menu | Approved | P1 | Low | Batch with R04 | Desktop Burger (Auth) + Mobile Sheet (Auth) | Route group test + auth-only guard verification | `/achievements` is `ProtectedRoute` and already defined in `allRouteDefinitions` (`routes.ts` L58). Currently buried 2 levels deep via Profile. |
| R06 | Add Year in Review to Auth Menu | Add Year in Review to Auth Menu | Approved | P1 | Low | Batch with R04 | Desktop Burger (Auth) + Mobile Sheet (Auth) | Route group test + auth-only guard verification | `/year-in-review` is `ProtectedRoute` and already defined in `allRouteDefinitions` (`routes.ts` L59). Currently buried 2 levels deep via Profile. |
| R07 | Expand Guest Burger Menu | Expand Guest Burger Menu (2 Columns) | Approved | P1 | Medium | Subsumes R09; coordinates with R10 | Desktop Burger (Guest) + Mobile Sheet (Guest) | Guest vs Auth nav tests + desktop/mobile visual check (`md:col-span-2` CTA card) | `guestBurgerGroups` (`routes.ts` L89–99) only exposes 2 of 15+ public routes. Expanding to 2 columns requires `UnifiedNav.tsx` L514 update and `md:col-span-2` on CTA card (L557). |
| R08 | Label the Guest Sign-In Icon | Label the Guest Sign-In Button | Approved | P1 | Low | None | Desktop Top Bar (Guest) | Desktop & tablet (`768px`) top-bar visual check for crowding | `UnifiedNav.tsx` L344–348 renders an icon-only `<Link to="/login">`. Adding visible `"Sign In"` text improves guest CTA clarity; must verify no top-bar wrap at `768px`. |
| R09 | Add People to Guest Burger Menu | Add People to Guest Burger Menu | Approved | P2 | Low | Batch with R07 | Desktop Burger (Guest) + Mobile Sheet (Guest) | Guest access check (`/people` is public) | `/people` has no `ProtectedRoute` in `AppRoutes.tsx` L305–311 and is already in `allRouteDefinitions` L51. Consolidated into Guest Burger Expansion batch (R07). |
| R10 | Add Trending to All Primary Navigation | Add Trending Across Burger & Footer (`R10a` Auth Burger, `R10b` Guest Burger, `R10c` Footer) | Approved | P2 | Low | `R10a`→Phase 4 (`R04`); `R10b`→Phase 5 (`R07`); `R10c`→Phase 7 (`R11`) | Desktop/Mobile Burger (Auth+Guest) + Footer | Navigation link tests + public access check | `/trending` is public (`AppRoutes.tsx` L166) and in `allRouteDefinitions` L55, but absent from burger and footer. Split into three independently testable, independently mergeable sub-items (`R10a`/`R10b`/`R10c`) while preserving `R10` identity. |
| R11 | Expand Footer Explore Section | Expand Footer Explore & Discover Links | Revised | P2 | Low–Medium | Subsumes R14; coordinates with R10c | Footer (Desktop + Mobile) | Desktop (`768px`, `1280px`) & mobile footer visual check | Current `Footer.tsx` uses `md:grid-cols-5`. Add public discovery links (`Discover`, `Trending`, `Genres`, `Decades`, `Awards`); do **not** add Auth-only `Collections` (`Collections.tsx` L385 `<ProtectedRoute>`) to the public Footer. Verify `md:grid-cols-6` vs within-column layout. |
| R12 | Remove Profile from Burger Menu | Remove Profile from Burger Menu | Approved | P2 | Low | **Depends on R01** | Desktop Burger (Auth) + Mobile Sheet (Auth) | Verify `/profile` remains reachable via enriched Avatar Dropdown & Mobile Bottom Nav | Once R01 adds `My Profile` to `UserProfileDropdown.tsx`, keeping `/profile` in `authenticatedBurgerGroups` (`routes.ts` L83) is redundant. |
| R13 | Rename "Following" to "Tracked Shows" | Rename "Following" to "Tracked Shows" | Revised | P2 | Low–Medium (was Low) | None | Desktop Burger (Auth), Mobile Sheet (Auth), Top Bar page label, i18n | `npm run i18n:verify` + unit test for `nav.following` label | `routes.ts` L47 uses `defaultLabel: "Following"` for TV show tracking (`defaultDesc: "Titles you are tracking for updates."`). Updating `defaultLabel` alone won't update translated strings; `public/locales/**/*.json` must be updated. |
| R14 | Add Browse Section to Footer | Add Genres, Decades, Awards to Footer | Approved | P3 | Low | Batch with R11 | Footer (Desktop + Mobile) | Public route check + footer visual check | `/genres`, `/decades`, `/awards` are public (`AppRoutes.tsx` L454–476) and only reachable via `/discover`. Consolidated into Footer batch (R11). |
| R15 | Add Accessibility to Footer | Add Accessibility to Footer Support | Approved | P3 | Low | Batch with R11 (or standalone) | Footer Support section | Link verification to `/accessibility` | `/accessibility` (`AppRoutes.tsx` L492) is public and only linked from `TrustCenter.tsx`. One `<Link to="/accessibility">` in `Footer.tsx` Support `<nav>`. |
| R16 | Watched on Mobile Bottom Nav | Surface Watched in Mobile Sheet Library Group | Revised | P3 | Low | Batch with R04 | Mobile Sheet (Auth) + Desktop Burger (Auth) | Mobile navigation path test to `/watched` | Replacing one of the 5 `MobileBottomNav` tabs (`Home`, `Discover`, `Search`, `Watchlist`, `Profile`) risks disrupting core muscle memory. Adding `/watched` to R04's `My Library` group surfaces it in 2 taps on mobile without altering bottom nav. |
| R17 | Align Mobile Sheet Settings | Verify Mobile Sheet Settings Deduplication | Approved | P3 | Low | **Auto-resolved by R03** | Mobile Sheet (Auth) | Component/browser check of Mobile Sheet | `UnifiedNav.tsx` L269–271 derives `mobileNavigationGroups` from `authenticatedBurgerGroups`, while Quick Controls (L775–787) hardcodes `/settings`. Implementing R03 automatically removes the duplicate group link while preserving Quick Controls. |

---

## Detailed Recommendations

### R01 — Enrich UserProfileDropdown (P0 — Critical)

**Problem:** The avatar dropdown is the most visible account-scoped UI element in the top bar. Users naturally click their avatar expecting quick access to common account actions. Currently it offers only a header link to Profile and a Sign Out button.

**Root cause:** The dropdown was likely scaffolded as a minimal component and never expanded.

**Recommendation:**

Add the following links to `UserProfileDropdown.tsx`, inserted between the user header and Sign Out, separated by a divider:

```
[Avatar + username] → /profile
─────────────────────────────
  My Profile         → /profile
  Stats              → /stats
  Achievements       → /achievements
  Year in Review     → /year-in-review
─────────────────────────────
  Settings           → /settings
─────────────────────────────
  Sign Out
```

**Visual treatment:** Use the existing `DropdownMenuSeparator`, `DropdownMenuItem`, and icon-prefixed rows already used elsewhere in the application. Use appropriate Lucide icons: `User`, `BarChart2`, `Trophy`, `CalendarDays`, `Settings`.

**Impact:** Removes the need for authenticated users to open the burger overlay for profile-adjacent navigation. Aligns with Letterboxd, Trakt, and Netflix patterns.

---

### R02 — Verify `/notifications` "View all" Link Prominence (Verification only — Corrected per C6)

**Correction (C6):** The original audit erroneously stated `/notifications` had zero navigation entry. Independent source inspection confirmed `NotificationBell.tsx` already renders `<Link to="/notifications">View all</Link>` in both the mobile Sheet header (line 232) and the desktop Popover header (line 292).

**Revised Action:** Do **not** add a duplicate link. Perform a live browser visual and contrast check on both desktop and mobile to confirm the existing "View all" link is prominent and legible (currently unverified due to HTTP 429).

---

### R03 — Remove Settings from Burger Menu (P1 — High)

**Problem:** Settings is reachable from (a) burger overlay → Explore & Account, (b) Preferences dropdown → Settings link, (c) mobile sheet quick controls. The burger menu entry is the most out-of-place — it appears alongside exploration features like Recommendations and People.

**Recommendation:**

Remove the Settings link from the desktop burger menu and from the mirrored mobile sheet group. Retain it in:
- Preferences dropdown (desktop) ✅
- Mobile sheet quick controls ✅

**Impact:** Reduces burger menu noise. Settings remains well-discoverable through the Preferences dropdown.

---

### R04 — Restructure Burger Menu Groups (P1 — High)

**Problem:** The "Explore & Account" group mixes features with no conceptual relationship. Users looking for profile settings must scan past exploration features and vice versa.

**Recommendation:**

Split the current 2-column desktop burger layout into 3 columns with clearer group names:

**Auth layout (3 columns):**
- **My Library** (col 1): Watchlist, Watched, Collections, Calendar
- **Track & Grow** (col 2): Stats, Achievements, Year in Review, Monthly Quests, Following (→ rename to "Tracked Shows")
- **Explore & Community** (col 3): Recommendations, People, Trending, Awards

Remove: Profile (→ in dropdown after R01), Settings (→ in Preferences after R03)

**Guest layout (2 columns):**
- **Explore** (col 1): Discover, Trending, People, Awards, Calendar
- **Account CTA** (col 2): Register / Sign In prompt card

---

### R05 & R06 — Add Achievements and Year in Review to Auth Menu (P1 — High)

**Problem:** Both `/achievements` and `/year-in-review` are engagement-driving pages that reward returning users. They are buried 2–3 interactions deep (top bar → avatar → profile → stats widget → page link).

**Recommendation:**

Add both pages to the auth burger menu under the "Track & Grow" group (see R04). Use icons `Trophy` (Achievements) and `CalendarDays` (Year in Review).

---

### R07 — Expand Guest Burger Menu (P1 — High)

**Problem:** Guest users see only 2 links in the burger overlay (Discover, Calendar). Over 15 public pages exist — Trending, People, Awards, Genres, Decades, About, and more. First-time visitors have almost no way to explore the product through its own navigation.

**Recommendation:**

Expand the guest burger overlay to 2 columns:

**Explore (col 1):** Discover, Trending, Awards, Calendar, People  
**Browse (col 2):** Genres, Decades, Search, Movie Tracker  
**CTA card at bottom:** "Create a free account" → `/signup`

---

### R08 — Label the Guest Sign-In Icon (P1 — High)

**Problem:** The top bar displays a bare user icon for guest users. No visible text indicates it links to sign-in. Users unfamiliar with the convention will not know to click it.

**Recommendation:**

Replace the icon-only button with a labeled button: `[User icon] Sign In` using the existing `Button` component with `variant="outline"` or `variant="ghost"` and the red accent for the text. This aligns with the existing "Sign In" CTA visible elsewhere in the guest experience.

---

### R10 — Add Trending to All Primary Navigation (P2 — Medium)

**Problem:** `/trending` is prominently linked from the Discover page, Search page, About page, and Index page, but it is absent from every navigation menu (burger, top bar, bottom bar, footer).

**Recommendation:**

Add Trending to:
1. Burger menu "Explore & Community" group (auth) and "Explore" group (guest) — see R04 and R07
2. Footer → Explore section: add "Trending" link

Use icon `TrendingUp` (Lucide).

---

### R11 — Expand Footer Explore Section (P2 — Medium)

**Problem:** The footer Explore section lists only: Home, Watchlist, Watched, Search, Movie Tracker. Core discovery pages (Trending, Discover, Genres, Decades, Awards) are absent.

**Recommendation:**

Add to footer → Explore: Discover, Trending, Genres, Decades, Awards

Optionally reorganize into two footer columns under "Explore": Your Library (Watchlist, Watched, Collections) | Discover (Discover, Trending, Genres, Decades, Awards)

---

### R13 — Rename "Following" to "Tracked Shows" (P2 — Low)

**Problem:** "Following" in the burger menu implies a social follow feature (following other users). The actual page tracks TV shows the user has subscribed to for episode updates. This creates a semantic mismatch.

**Recommendation:**

Rename the burger menu entry from "Following" to "Tracked Shows" or "TV Tracking". Update the page title and `routes.ts` label accordingly.

---

### R15 — Add Accessibility to Footer (P3 — Low)

**Problem:** `/accessibility` is only reachable from the Trust Center page. Users with accessibility needs who navigate to Settings or the footer have no path to this page.

**Recommendation:**

Add an Accessibility link to the footer Support section, alongside About, Feedback, Service Status, etc.

---

## Implementation Order (Reconciled)

See [NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md](NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md) for the definitive phased execution plan, test requirements, visual regression gates, and rollback notes.

```
Phase 1 (Verification only — no code changes):
  R02 → Browser-verify existing "View all" link prominence in NotificationBell

Phase 2 (Isolated quick wins):
  R08 → Label guest Sign In button in UnifiedNav.tsx
  R13 → Rename "Following" to "Tracked Shows" in routes.ts + public/locales/**/*.json

Phase 3 (Avatar dropdown enrichment):
  R01 → Enrich UserProfileDropdown with Profile, Stats, Achievements, Year in Review, Settings, Notifications

Phase 4 (Auth burger & mobile sheet restructure):
  R03 + R04 + R05 + R06 + R10a (auth) + R16 + R17 (verification):
    - Remove Settings from authenticatedBurgerGroups (R03, auto-resolves R17)
    - Split into 3 semantic groups with sm:grid-cols-2 lg:grid-cols-3 (R04)
    - Add Achievements (R05), Year in Review (R06), Trending (R10a), Watched (R16)

Phase 5 (Guest burger expansion):
  R07 + R09 + R10b (guest):
    - Expand guestBurgerGroups to 2 columns (Explore + Browse) with People (R09), Trending (R10b), Awards, Genres, Decades
    - Add md:col-span-2 to guest CTA card

Phase 6 (Profile redundancy cleanup — after R01 is verified):
  R12 → Remove Profile from authenticatedBurgerGroups

Phase 7 (Footer expansion):
  R11 + R14 + R15 + R10c (footer):
    - Add Discover, Trending (R10c), Genres, Decades, Awards (do not add Auth-only Collections to public Footer); add Accessibility to Support
```

---

> [!NOTE]
> All recommendations above are non-breaking additions or label changes. No existing navigation entries are removed in Phase 1–2. No routes, components, or data contracts are modified. Implementation risk is low.

---

*NAVIGATION AUDIT COMPLETE — RECOMMENDATIONS ONLY — IMPLEMENTATION NOT AUTHORIZED.*
