# CineTrekker — Navigation Route Inventory

**Audit date:** 2026-11-26  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Source files inspected:** `src/AppRoutes.tsx`, `src/navigation/routes.ts`, `src/components/UnifiedNav.tsx`, `src/components/MobileBottomNav.tsx`, `src/components/Footer.tsx`, `src/components/UserProfileDropdown.tsx`, `src/components/NotificationBell.tsx`, `src/pages/TrustCenter.tsx`  
**Audit method:** Static source analysis (live browser session was unavailable due to quota exhaustion).  
**Reconciliation:** Corrections C1–C6 applied per `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md`. See addendum in that file.

---

## Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Present in this navigation surface |
| ➡️ | Redirect — no standalone page |
| — | Not present |
| Auth | Authenticated users only |
| Guest | Unauthenticated users only |
| Both | All users |

**Discoverability rating:**

| Rating | Criteria |
|--------|---------|
| **Easy** | Reachable from top bar or mobile bottom nav — always visible |
| **Moderate** | Reachable from burger/sheet menu, Preferences dropdown, or footer — requires 1–2 deliberate actions |
| **Difficult** | Reachable only from a contextual link inside a specific secondary page |
| **Hidden** | No navigation entry anywhere; must know the URL |

---

## Part 1 — Primary Page Routes (38 routes: 33 top-level + 5 parameterized)

| # | Route | Page Title | Access | Top Bar | Burger Menu (Auth) | Burger Menu (Guest) | Mobile Bottom | Footer | Other Entry Points | Discoverability |
|---|-------|------------|--------|---------|-------------------|--------------------|-----------|----|-------------------|-----------------|
| 1 | `/` | Home / Index | Both | Brand logo | — | — | ✅ Home | ✅ Explore → Home | Direct URL, logo | **Easy** |
| 2 | `/discover` | Discover | Both | ✅ Inline link | — | ✅ Discover | ✅ Discover | — | — | **Easy** |
| 3 | `/search` | Search | Both | ✅ Search bar | — | — | ✅ Search | ✅ Explore → Search | Contextual results | **Easy** |
| 4 | `/watchlist` | My Watchlist | Both | ✅ Inline link | — | — | ✅ Watchlist | ✅ Explore → Watchlist | — | **Easy** |
| 5 | `/watched` | Watch History | Both | ✅ Inline link | — | — | — | ✅ Explore → Watched | — | **Easy** |
| 6 | `/profile` | My Profile | Auth | ✅ Avatar header click | ✅ Profile | — | ✅ Profile (mobile) | — | — | **Easy** (Auth) |
| 7 | `/settings` | Settings | Auth | ✅ Preferences dropdown | ✅ Settings | — | — | — | Mobile sheet quick link | **Easy** (Auth) |
| 8 | `/notifications` | Notifications | Both | Bell icon (opens popover) | — | — | — | — | NotificationBell → "View all" link (mobile L232, desktop L292) ⚠️*C6* | **Moderate** |
| 9 | `/calendar` | Release Calendar | Both | — | ✅ Calendar | ✅ Calendar | — | — | — | **Moderate** |
| 10 | `/collections` | My Collections | **Auth** (component-level `<ProtectedRoute>` in `Collections.tsx` L385) | — | ✅ Collections | — | — | — | Direct URL; contextual links from collection creation flows | **Moderate** (Auth) |
| 11 | `/following` | Following | Auth | — | ✅ Following | — | — | — | — | **Moderate** (Auth) |
| 12 | `/stats` | My Stats | Auth | — | ✅ Stats | — | — | — | — | **Moderate** (Auth) |
| 13 | `/recommendations` | Recommendations | Auth | — | ✅ Recommendations | — | — | — | — | **Moderate** (Auth) |
| 14 | `/quests` | Monthly Quests | Auth | — | ✅ Monthly Quests | — | — | — | — | **Moderate** (Auth) |
| 15 | `/people` | People / Actors | Both | — | ✅ People (Auth only) | — | — | — | — | **Moderate** (Auth); **Hidden** (Guest) |
| 16 | `/trending` | Trending | Both | — | — | — | — | — | Discover page, Search page, About page, Index page | **Difficult** |
| 17 | `/genres` | Browse by Genre | Both | — | — | — | — | — | Discover page only | **Difficult** |
| 18 | `/decades` | Browse by Decade | Both | — | — | — | — | — | Discover page only | **Difficult** |
| 19 | `/awards` | Awards | Both | — | — | — | — | — | Discover page only | **Difficult** |
| 20 | `/achievements` | Achievements | Auth | — | — | — | — | — | Profile page → ProfileOverviewStats | **Difficult** (Auth) |
| 21 | `/year-in-review` | Year in Review | Auth | — | — | — | — | — | Profile page → ProfileOverviewStats | **Difficult** (Auth) |
| 22 | `/movie-tracker` | Movie Tracker (marketing) | Both | — | — | — | — | ✅ Explore → Movie Tracker | — | **Moderate** |
| 23 | `/movie/:slug` | Movie Detail | Both | — | — | — | — | — | Search, Watchlist cards, Trending, Recommendations | **Difficult** (contextual) |
| 24 | `/tv/:slug` | TV Show Detail | Both | — | — | — | — | — | Search, Watchlist cards, Trending, Recommendations | **Difficult** (contextual) |
| 25 | `/person/:slug` | Person Detail | Both | — | — | — | — | — | Movie/TV detail pages, People page | **Difficult** (contextual) |
| 26 | `/user/:userId` | Public User Profile | Both | — | — | — | — | — | Contextual (social links only) | **Hidden** |
| 27 | `/print-watchlist` | Print Watchlist | Auth | — | — | — | — | — | Watchlist page link | **Difficult** (Auth) |
| 28 | `/about` | About | Both | — | — | — | — | ✅ Support → About | — | **Moderate** |
| 29 | `/feedback` | Feedback | Both | — | — | — | — | ✅ Support → Feedback | — | **Moderate** |
| 30 | `/status` | Service Status | Both | — | — | — | — | ✅ Support → Service Status | — | **Moderate** |
| 31 | `/trust` | Trust Center | Both | — | — | — | — | ✅ Support → Trust Center | — | **Moderate** |
| 32 | `/partnerships` | Partnerships | Both | — | — | — | — | ✅ Support → Partnerships | — | **Moderate** |
| 33 | `/accessibility` | Accessibility | Both | — | — | — | — | — | Trust Center page link | **Difficult** |
| 34 | `/privacy` | Privacy Policy | Both | — | — | — | — | ✅ Legal → Privacy | — | **Moderate** |
| 35 | `/terms` | Terms of Service | Both | — | — | — | — | ✅ Legal → Terms | — | **Moderate** |
| 36 | `/cookies` | Cookie Policy | Both | — | — | — | — | ✅ Legal → Cookies | — | **Moderate** |
| 37 | `/measurement` | Measurement | Both | — | — | — | — | — | Trust Center page → `<Link to="/measurement">` (TrustCenter.tsx L138) ⚠️*C4* | **Difficult** |
| 38 | `/collections/:collectionId` | Collection Detail | **Auth** (component-level `<ProtectedRoute>` in `Collections.tsx` L385) | — | — | — | — | — | `/collections` page → individual collection card/link | **Difficult** (Auth, sub-path) |

---

## Part 2 — Redirect Routes (no standalone page rendered)

| Route | Redirects To | Notes |
|-------|-------------|-------|
| `/upcoming` | `/calendar` | Legacy alias |
| `/movies` | `/search?type=movie&sort=popularity.desc` | Convenience shortcut |
| `/tv` | `/search?type=tv&sort=popularity.desc` | Convenience shortcut |
| `/enhanced-stats` | `/stats` | Legacy alias |
| `/statistics` | `/stats` | Legacy alias |
| `/watch-history` | `/watched` | Legacy alias |
| `/auth/callback` | — | OAuth callback handler; not user-navigable |
| `/auth` | — | Renders Auth page (not a redirect) |
| `/login` | — | Renders Login page (not a redirect) |
| `/signup` | — | Renders Signup page (not a redirect) |

> [!NOTE]
> `/auth`, `/login`, and `/signup` render standalone pages with their own components. They were listed as redirects in the original audit — this was inaccurate. The 6 true `<Navigate>` redirect-only routes are `/upcoming`, `/movies`, `/tv`, `/enhanced-stats`, `/statistics`, and `/watch-history`.

---

## Part 3 — Navigation Surface Summary

### Desktop Top Bar (always visible)
| Element | Destination | Access |
|---------|-------------|--------|
| Brand logo | `/` | Both |
| Inline: Discover | `/discover` | Both |
| Inline: Watchlist | `/watchlist` | Both |
| Inline: Watched | `/watched` | Both |
| Search bar | Inline dropdown | Both |
| NotificationBell | Popover (not `/notifications` page) | Auth |
| Avatar | Opens UserProfileDropdown | Auth |
| User icon | `/login` | Guest |
| Preferences → Settings | `/settings` | Auth |
| Preferences → Language | Inline action | Both |
| Preferences → Theme | Inline action | Both |
| Hamburger | Opens burger overlay | Both |

### Desktop Burger Overlay — Authenticated (9 links, 2 groups)
| Group | Links |
|-------|-------|
| Tracking & Library | Calendar, Collections, Following, Stats |
| Explore & Account | Recommendations, Monthly Quests, People, Profile, Settings |

### Desktop Burger Overlay — Guest (2 links, 1 group)
| Group | Links |
|-------|-------|
| Explore | Discover, Calendar |

### Mobile Bottom Nav (5 items — always visible)
| Item | Destination | Access |
|------|-------------|--------|
| Home | `/` | Both |
| Discover | `/discover` | Both |
| Search | `/search` | Both |
| Watchlist | `/watchlist` | Both |
| Profile | `/profile` | Auth |
| Sign In | `/login` | Guest |

### Mobile Sheet Drawer
Mirrors burger overlay + quick controls (Theme switcher, Settings link, Sign Out / Sign In)

### UserProfileDropdown (desktop, auth only)
| Element | Destination |
|---------|-------------|
| Avatar header click | `/profile` |
| Sign Out | Auth action |

### Footer (desktop, all users)
| Section | Links |
|---------|-------|
| Explore | Home, Watchlist, Watched, Search, Movie Tracker |
| Support | Buy Me a Coffee (ext.), About, Feedback, Service Status, Trust Center, Partnerships |
| Legal | Privacy, Terms, Cookies |

---

## Part 4 — Discoverability Summary

> [!NOTE]
> **Corrections applied (C4, C5, C6 & Collections guard):** `/notifications` reclassified Hidden → Moderate (existing "View all" link in NotificationBell); `/measurement` reclassified Hidden → Difficult (`TrustCenter.tsx` L138 link); `/collections` and `/collections/:collectionId` confirmed **Auth** via component-level `<ProtectedRoute>` in `src/pages/Collections.tsx` L385.

| Rating | Count | Routes |
|--------|-------|--------|
| **Easy** | 8 (7 Part 1 + `/login`) | `/`, `/discover`, `/search`, `/watchlist`, `/watched`, `/profile` (auth), `/settings` (auth), `/login` (guest) |
| **Moderate** | 17 | `/notifications`, `/calendar`, `/collections`, `/following`, `/stats`, `/recommendations`, `/quests`, `/people` (auth), `/movie-tracker`, `/about`, `/feedback`, `/status`, `/trust`, `/partnerships`, `/privacy`, `/terms`, `/cookies` |
| **Difficult** | 13 | `/trending`, `/genres`, `/decades`, `/awards`, `/achievements`, `/year-in-review`, `/movie/:slug`, `/tv/:slug`, `/person/:slug`, `/print-watchlist`, `/accessibility`, `/measurement`, `/collections/:collectionId` |
| **Hidden** | 1 | `/user/:userId` (no primary/footer nav entry; contextual links only from `People.tsx` and user lists) |

---

## Part 5 — Duplication & Overlap Analysis

| Navigation Surface A | Navigation Surface B | Overlap | Assessment |
|---------------------|---------------------|---------|------------|
| Burger menu → Settings | Preferences dropdown → Settings | Full duplicate | ⚠️ Redundant |
| Burger menu → Profile | Avatar dropdown → Profile | Full duplicate | ⚠️ Partial redundant |
| Top bar: Discover | Mobile bottom: Discover | Expected | ✅ Intentional cross-surface |
| Top bar: Watchlist | Mobile bottom: Watchlist | Expected | ✅ Intentional cross-surface |
| Top bar: Watched | Footer: Watched | Expected | ✅ Intentional cross-surface |
| Top bar: Home (logo) | Footer: Home | Expected | ✅ Intentional cross-surface |
| Top bar: Search | Mobile bottom: Search | Expected | ✅ Intentional cross-surface |
| Burger: Discover (guest) | Top bar: Discover (always) | Partial duplicate for guest | ⚠️ Low priority concern |

---

*This inventory was produced from static source analysis only. Live browser behavior was not verified due to quota exhaustion during session.*
