# CineTrekker — Proposed Information Architecture

**Audit date:** 2026-11-26  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Status:** PROPOSED DESIGN ONLY — IMPLEMENTATION NOT AUTHORIZED

> [!NOTE]
> This document defines the target navigation information architecture for CineTrekker after all recommendations from `NAVIGATION_RECOMMENDATIONS.md` are implemented. It is a design specification, not an implementation guide. The implementation details (component names, Tailwind classes, Radix primitives, route definitions) must be validated against the latest source before coding begins.

---

## 1. Design Principles

1. **Layered disclosure** — The top bar handles the most common tasks. The burger overlay handles secondary and account tasks. The footer handles utility and legal links. Users should not need to open multiple surfaces for a single goal.
2. **Role clarity** — Each navigation surface has a distinct role. The top bar = primary actions. The avatar dropdown = account management. The burger overlay = full feature catalog. The footer = utility and legal.
3. **Guest-first discoverability** — Guest users should be able to discover and explore the product through the navigation without signing in. The current 2-link guest menu fails this principle.
4. **Brand consistency** — Dark background, red accent for active states and primary CTAs, Lucide icons throughout, `font-semibold` labels.
5. **Mobile parity** — Every authenticated feature reachable on desktop must be reachable within 2 taps on mobile.

---

## 2. Proposed Top Bar (Desktop)

```
[🎬 CineTrekker]  [Current Page Label]   Discover  Watchlist  Watched   [🔍 Search]   [🔔 Bell*]  [👤 Avatar*]  [⚙ Prefs]  [☰ Menu]
                                                                                                    [Sign In btn†]
```

*Auth only  
†Guest only — labeled button, not bare icon

**Changes from current:**
- Guest user icon (`User` icon only) → labeled `Sign In` button
- `UserProfileDropdown` enriched (see Section 3)
- Preferences dropdown: Language + Theme only (Settings link moves to the enriched avatar dropdown; also retained in Mobile Sheet quick controls)
- Existing `NotificationBell.tsx` "View all" links to `/notifications` (mobile line 232, desktop line 292) are preserved unchanged

---

## 3. Proposed Avatar Dropdown (Authenticated, Desktop)

```
┌─────────────────────────────────┐
│  [Avatar]  Username             │  → /profile (click header)
│           @handle               │
├─────────────────────────────────┤
│  👤  My Profile                 │  → /profile
│  📊  Stats                      │  → /stats
│  🏆  Achievements               │  → /achievements
│  📅  Year in Review             │  → /year-in-review
├─────────────────────────────────┤
│  ⚙️  Settings                   │  → /settings
│  🔔  Notifications              │  → /notifications
├─────────────────────────────────┤
│  Sign Out                       │  Auth action
└─────────────────────────────────┘
```

**Changes from current:**
- Adds: My Profile, Stats, Achievements, Year in Review, Settings, Notifications links
- Retains: existing header click → `/profile` and Sign Out

---

## 4. Proposed Desktop Burger Overlay (Authenticated — 3 Columns)

> [!NOTE]
> **Responsive & Density Consideration (C2):** `UnifiedNav.tsx` line 514 currently uses `md:grid-cols-2` inside `max-w-[56rem]`. Switching directly to 3 columns at `md` (768px) yields ~211px per column. Use `sm:grid-cols-2 lg:grid-cols-3` (or `md:grid-cols-2 lg:grid-cols-3`) so tablets at 768px render a comfortable 2-column grid and `1024px+` desktops render 3 balanced columns (4, 5, and 4 items respectively). Visual spacing must be verified in a live browser before shipping.

```
┌────────────────────────────────────────────────────────────────────────────┐
│  [X Close]                                                                  │
├──────────────────┬──────────────────────┬──────────────────────────────────┤
│  📚 My Library   │  📈 Track & Grow     │  🌍 Explore & Community          │
├──────────────────┼──────────────────────┼──────────────────────────────────┤
│  Watchlist       │  Stats               │  Recommendations                 │
│  Watched         │  Achievements  [NEW] │  People                          │
│  Collections     │  Year in Review[NEW] │  Trending               [NEW]    │
│  Calendar        │  Monthly Quests      │  Awards                 [NEW]    │
│                  │  Tracked Shows [REN] │                                  │
└──────────────────┴──────────────────────┴──────────────────────────────────┘
```

**[NEW]** = New addition  
**[REN]** = Renamed from current label

**Removed from current burger:**
- Profile (→ avatar dropdown)
- Settings (→ avatar dropdown and Preferences)

---

## 5. Proposed Desktop Burger Overlay (Guest — 2 Columns)

> [!NOTE]
> **Responsive & Density Consideration:** `UnifiedNav.tsx` line 514 currently uses `max-w-md mx-auto` for guests. Expanding to `md:grid-cols-2` balances 5 items (`Explore`) and 4 items (`Browse`), while the guest account CTA card (`!user &&`, lines 556–574) must receive `md:col-span-2` (or sit outside the 2-column grid) so it spans cleanly beneath both columns.

```
┌──────────────────────────────────────────────────────────┐
│  [X Close]                                               │
├───────────────────────────┬──────────────────────────────┤
│  🌍 Explore               │  📺 Browse                   │
├───────────────────────────┼──────────────────────────────┤
│  Discover                 │  Genres                      │
│  Trending          [NEW]  │  Decades                     │
│  Awards            [NEW]  │  Search                      │
│  Calendar                 │  Movie Tracker               │
│  People            [NEW]  │                              │
├───────────────────────────┴──────────────────────────────┤
│  ✨  Create a free account                               │
│  Already have one? Sign In                               │
└──────────────────────────────────────────────────────────┘
```

---

## 6. Proposed Mobile Bottom Nav (5 Items — Unchanged)

```
[ 🏠 Home ]  [ 🧭 Discover ]  [ 🔍 Search ]  [ 🔖 Watchlist ]  [ 👤 Profile / Sign In ]
```

No change to structure. The fifth item remains dynamic (Profile for auth, Sign In for guest).

> [!TIP]
> Consider adding `/watched` as a swipeable sixth tab or replacing with a "Library" tab that hosts both Watchlist and Watched in future iterations. This is a **P3** consideration and not in scope for the current recommendations sprint.

---

## 7. Proposed Mobile Sheet Drawer (Authenticated)

```
┌──────────────────────────────────┐
│  [Avatar] Username       [X]    │
│  Level 12 · 423 films           │
├──────────────────────────────────┤
│  📚 My Library                  │
│    Watchlist                    │
│    Watched                      │
│    Collections                  │
│    Calendar                     │
├──────────────────────────────────┤
│  📈 Track & Grow                │
│    Stats                        │
│    Achievements          [NEW]  │
│    Year in Review        [NEW]  │
│    Monthly Quests               │
│    Tracked Shows         [REN]  │
├──────────────────────────────────┤
│  🌍 Explore & Community         │
│    Recommendations              │
│    People                       │
│    Trending              [NEW]  │
│    Awards                [NEW]  │
├──────────────────────────────────┤
│  [🌙 Theme]  [⚙️ Settings]  [Sign Out] │
└──────────────────────────────────┘
```

---

## 8. Proposed Mobile Sheet Drawer (Guest)

```
┌──────────────────────────────────┐
│  [X]                            │
│  Explore CineTrekker            │
├──────────────────────────────────┤
│  🌍 Explore                     │
│    Discover                     │
│    Trending              [NEW]  │
│    Awards                [NEW]  │
│    Calendar                     │
│    People                [NEW]  │
├──────────────────────────────────┤
│  📺 Browse                      │
│    Genres                [NEW]  │
│    Decades               [NEW]  │
│    Search                       │
├──────────────────────────────────┤
│  [🌙 Theme]                     │
│  [Sign In button]               │
│  [Create free account]          │
└──────────────────────────────────┘
```

---

## 9. Proposed Footer

> [!NOTE]
> **Footer Grouping & Auth Guard Correction (C3 + Collections Guard):** `Collections` (`src/pages/Collections.tsx` L385) is wrapped in `<ProtectedRoute>` (Auth-only) and belongs exclusively in the Auth Burger (`My Library`), **not** in the public Footer where clicking it as a guest would redirect to `/login`. Additionally, `Footer.tsx` currently uses `md:grid-cols-5` (brand `col-span-2` + 3 link columns). Adding a 4th link column (`md:grid-cols-6`) requires browser verification at `768px`; adding discovery links within the existing `Explore` column is the lower-risk option if 4 link columns crowd `md` viewports.

```
Explore                      Discover                  Support               Legal
─────────────────────────    ──────────────────────    ──────────────────    ───────────
Home                         Discover         [NEW]    Buy Me a Coffee       Privacy
Watchlist                    Trending         [NEW]    About                 Terms
Watched                      Genres           [NEW]    Feedback              Cookies
Search                       Decades          [NEW]    Service Status
Movie Tracker                Awards           [NEW]    Trust Center
                                                       Partnerships
                                                       Accessibility  [NEW]
```

**Changes from current:**
- Retain `Home`, `Watchlist`, `Watched`, `Search`, `Movie Tracker` in `Explore` (do not add Auth-only `Collections` to public Footer)
- Add `Discover` links (`Discover`, `Trending`, `Genres`, `Decades`, `Awards`) — either as a dedicated `Discover` column (if `md:grid-cols-6` passes `768px` check) or grouped in `Explore`
- Add `Accessibility` to `Support` column

---

## 10. Notification Popover (Existing Behavior Preserved — C6)

> [!NOTE]
> `NotificationBell.tsx` already renders a "View all" `<Link to="/notifications">` in both the mobile Sheet header (line 232) and desktop Popover header (line 292). No code changes are proposed; only live browser visual-prominence verification is pending (R02).

```
┌─────────────────────────────────────┐
│  🔔 Notifications   [View all >]    │  → /notifications  [EXISTING — Verify]
│─────────────────────────────────────│
│  [notification item]                │
│  [notification item]                │
└─────────────────────────────────────┘
```

---

## 11. Route Discoverability Map (Proposed State)

| Route | Proposed Primary Entry | Proposed Secondary Entry | Proposed Discoverability |
|-------|----------------------|-------------------------|--------------------------|
| `/` | Top bar logo | Mobile bottom | **Easy** |
| `/discover` | Top bar inline | Mobile bottom, Guest burger | **Easy** |
| `/search` | Top bar search bar | Mobile bottom | **Easy** |
| `/watchlist` | Top bar inline | Mobile bottom, Auth burger | **Easy** |
| `/watched` | Top bar inline | Footer, Auth burger | **Easy** |
| `/profile` | Avatar dropdown | Mobile bottom (auth) | **Easy** |
| `/settings` | Avatar dropdown | Preferences dropdown | **Easy** |
| `/notifications` | Bell → "View all" | Avatar dropdown | **Easy** |
| `/calendar` | Auth burger | Guest burger | **Moderate** |
| `/collections` | Auth burger (My Library) | Direct URL (Auth-only via `Collections.tsx` L385) | **Moderate** (Auth) |
| `/collections/:collectionId` | `/collections` page | Direct URL (Auth-only via `Collections.tsx` L385) | **Difficult** (Auth, sub-path) |
| `/stats` | Avatar dropdown | Auth burger | **Moderate** |
| `/recommendations` | Auth burger | — | **Moderate** |
| `/quests` | Auth burger | — | **Moderate** |
| `/people` | Auth burger | Guest burger | **Moderate** |
| `/following` / Tracked Shows | Auth burger | — | **Moderate** |
| `/achievements` | Avatar dropdown | Auth burger | **Easy** (Auth) |
| `/year-in-review` | Avatar dropdown | Auth burger | **Easy** (Auth) |
| `/trending` | Auth burger | Guest burger, Footer | **Moderate** |
| `/genres` | Guest burger | Footer | **Moderate** |
| `/decades` | Guest burger | Footer | **Moderate** |
| `/awards` | Auth/Guest burger | Footer | **Moderate** |
| `/movie-tracker` | Footer | — | **Moderate** |
| `/about` | Footer | — | **Moderate** |
| `/feedback` | Footer | — | **Moderate** |
| `/status` | Footer | — | **Moderate** |
| `/trust` | Footer | — | **Moderate** |
| `/partnerships` | Footer | — | **Moderate** |
| `/accessibility` | Footer | — | **Moderate** |
| `/privacy` | Footer | — | **Moderate** |
| `/terms` | Footer | — | **Moderate** |
| `/cookies` | Footer | — | **Moderate** |
| `/movie/:slug` | Search, Trending, Watchlist cards | — | **Moderate** (contextual) |
| `/tv/:slug` | Search, Trending, Watchlist cards | — | **Moderate** (contextual) |
| `/person/:slug` | People page, Movie/TV detail | — | **Moderate** (contextual) |
| `/user/:userId` | Contextual links (`People.tsx`, user lists) | — | **Hidden** (no primary/footer nav entry) |
| `/print-watchlist` | Watchlist page CTA | — | **Difficult** (by design) |
| `/measurement` | Trust Center page (`TrustCenter.tsx` L138) | — | **Difficult** (utility page) |

**Before vs. After (Reconciled with C1, C4, C5, C6):**

| Discoverability | Before (Corrected) | After (Proposed) |
|----------------|-------------------|------------------|
| Easy | 8 (7 Part 1 + `/login`) | 11 |
| Moderate | 17 | 24 |
| Difficult | 13 | 3 |
| Hidden | 1 (`/user/:userId`) | 1 (`/user/:userId`) |

---

## 12. Architecture Diagram

```mermaid
flowchart TD
    subgraph TopBar["Desktop Top Bar (always visible)"]
        Logo["🎬 Logo → /"]
        Discover["Discover → /discover"]
        Watchlist["Watchlist → /watchlist"]
        Watched["Watched → /watched"]
        Search["🔍 Search bar"]
        Bell["🔔 Bell → popover + existing /notifications link"]
        Avatar["👤 Avatar → dropdown"]
        Prefs["⚙️ Preferences → Language / Theme"]
        Burger["☰ → Overlay"]
    end

    subgraph AvatarDrop["Avatar Dropdown (Auth)"]
        AD_Profile["My Profile → /profile"]
        AD_Stats["Stats → /stats"]
        AD_Achv["Achievements → /achievements"]
        AD_YIR["Year in Review → /year-in-review"]
        AD_Settings["Settings → /settings"]
        AD_Notifs["Notifications → /notifications"]
        AD_SignOut["Sign Out"]
    end

    subgraph BurgerAuth["Burger Overlay — Auth (3 columns at lg+)"]
        BL["📚 My Library\nWatchlist · Watched\nCollections · Calendar"]
        BT["📈 Track & Grow\nStats · Achievements\nYear in Review · Quests\nTracked Shows"]
        BE["🌍 Explore & Community\nRecommendations · People\nTrending · Awards"]
    end

    subgraph BurgerGuest["Burger Overlay — Guest (2 columns)"]
        BG1["🌍 Explore\nDiscover · Trending\nAwards · Calendar · People"]
        BG2["📺 Browse\nGenres · Decades · Search · Movie Tracker"]
        BGCTA["✨ Create Account CTA"]
    end

    subgraph MobileBottom["Mobile Bottom Nav"]
        MB1["Home"] 
        MB2["Discover"]
        MB3["Search"]
        MB4["Watchlist"]
        MB5["Profile / Sign In"]
    end

    subgraph Footer["Footer"]
        FE["Explore\nHome · Watchlist · Watched\nSearch · Movie Tracker"]
        FD["Discover\nDiscover · Trending · Genres\nDecades · Awards"]
        FS["Support\nAbout · Feedback · Status · Trust · Partnerships · Accessibility"]
        FL["Legal\nPrivacy · Terms · Cookies"]
    end

    Avatar --> AvatarDrop
    Burger --> BurgerAuth
    Burger --> BurgerGuest
```

---

*NAVIGATION AUDIT COMPLETE — RECOMMENDATIONS ONLY — IMPLEMENTATION NOT AUTHORIZED.*
