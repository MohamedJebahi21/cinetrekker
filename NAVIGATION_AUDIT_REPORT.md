# CineTrekker — Navigation Audit Report

**Audit date:** 2026-11-26  
**Auditor:** Independent automated review (Antigravity)  
**Baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`  
**Audit method:** Static source code analysis  
**Status:** AUDIT COMPLETE — RECOMMENDATIONS ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Reconciliation applied:** Corrections C1–C6 from `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md`. See correction notes inline.

> [!IMPORTANT]
> **Screenshot Limitation:** The live browser session was unavailable during this audit due to API quota exhaustion (HTTP 429). All findings in this report are based exclusively on static analysis of the source files listed below. Visual design observations are inferred from class names, Tailwind utility classes, and component structure — not from direct visual inspection. The audit is structurally complete; a live browser session is recommended to validate visual findings before implementation.

---

## 1. Baseline Verification

| Property | Value |
|----------|-------|
| `origin/main` SHA | `2042e48c2476811ce096809cce2e69f1595f3714` |
| Local branch at audit time | `refactor/a7-3b-2b-edit-details` |
| Audit scope | Read-only; no source, test, branch, DB, or env changes |
| AppRoutes.tsx path count | **49** `<Route>` elements (**48** named paths + **1** `*` wildcard: 33 top-level + 5 parameterized + 4 auth/callback + 6 `<Navigate>` redirects + 1 `*`) |
| Distinct navigable destinations (Part 1) | **38** (33 top-level + 5 parameterized detail/sub-path routes) |
| Redirect-only routes | 6 (`/upcoming`, `/movies`, `/tv`, `/enhanced-stats`, `/statistics`, `/watch-history`) |
| Protected files touched | None |
| Git stashes | 5 — all intact |

---

## 2. Source Files Inspected

| File | Purpose |
|------|---------|
| `src/AppRoutes.tsx` | Canonical route registry (49 patterns) |
| `src/navigation/routes.ts` | Menu group definitions, route metadata |
| `src/components/UnifiedNav.tsx` | Desktop top bar + burger overlay + mobile sheet drawer |
| `src/components/MobileBottomNav.tsx` | Mobile persistent bottom navigation |
| `src/components/Footer.tsx` | Desktop footer link sections |
| `src/components/UserProfileDropdown.tsx` | Avatar dropdown menu |
| `src/components/NotificationBell.tsx` | Bell icon and notification popover |
| `src/pages/Profile.tsx` | Profile page — contextual link source for Achievements, Year in Review |
| `src/pages/Watchlist.tsx` | Watchlist page — contextual link source for Print Watchlist |
| `src/pages/Discover.tsx` | Discover page — contextual link source for Trending, Genres, Decades, Awards |

---

## 3. Current Navigation Surface Inventory

### 3.1 Desktop Top Bar

The top bar is always visible on desktop. It is the primary navigation surface for desktop users.

**Elements (left to right):**

| Position | Element | Type | Destination | Access |
|----------|---------|------|-------------|--------|
| Left | Brand logo + "CineTrekker" | Link | `/` | Both |
| Left-center | Current page label | Display only | — | Both |
| Center | Discover | Inline link | `/discover` | Both (lg+) |
| Center | Watchlist | Inline link | `/watchlist` | Both (lg+) |
| Center | Watched | Inline link | `/watched` | Both (lg+) |
| Right | Search bar / icon | Dropdown | Inline results | Both |
| Right | NotificationBell | Icon button | Opens popover (not page) | Auth |
| Right | UserProfileDropdown (avatar) | Dropdown | Opens dropdown | Auth |
| Right | User icon | Icon button | `/login` | Guest |
| Right | Preferences | Dropdown | Language, Theme, Settings link | Both |
| Right | Hamburger icon | Button | Opens overlay menu | Both |

**Observations:**
- The guest experience has a bare user icon button with no label — it is not obvious it leads to login.
- The notification bell opens a popover (desktop) or top sheet (mobile), both of which already include a "View all" link to `/notifications` (`NotificationBell.tsx` lines 232 and 292). Visual prominence of this link was not verified in a live browser due to HTTP 429.
- The Preferences dropdown contains a Settings link that duplicates the burger menu's Settings entry.
- The top bar is well-structured for its primary links; density is appropriate.

### 3.2 Desktop Burger Overlay

Triggered by hamburger icon. Renders as an overlay panel (not a sidebar Sheet). Uses `animate-fade-in` and `animate-slide-up`.

**Authenticated (2 columns, 2 groups):**

| Group | Column | Links |
|-------|--------|-------|
| Tracking & Library | 1 | Calendar, Collections, Following, Stats |
| Explore & Account | 2 | Recommendations, Monthly Quests, People, Profile, Settings |

**Guest (1 column, 1 group):**

| Group | Links |
|-------|-------|
| Explore | Discover, Calendar |
| CTA | "Your account" Register / Sign In prompt |

**Observations:**
- The group name "Explore & Account" is semantically confused — it mixes exploration features (Recommendations, People) with account management (Profile, Settings).
- Settings appears here AND in the Preferences dropdown — a direct duplicate.
- Profile appears here AND in the UserProfileDropdown click target — a direct duplicate.
- Guest users see only 2 links (Discover, Calendar) — very sparse and unhelpful. No access to People, Trending, Awards.
- `/trending` is not in either burger layout despite being a core content page linked from multiple places.

### 3.3 Mobile Bottom Nav

Always visible on mobile. 5 items.

| Item | Icon | Destination | Active State |
|------|------|-------------|-------------|
| Home | House | `/` | ✅ |
| Discover | Compass | `/discover` | ✅ |
| Search | Search | `/search` | ✅ |
| Watchlist | Bookmark | `/watchlist` | ✅ |
| Profile | User / Sign In | `/profile` or `/login` | ✅ |

**Observations:**
- Coverage is good for core tasks. The 5-item layout follows mobile UX best practices.
- `/watched` is missing from mobile bottom — a commonly needed page (also in top bar on desktop). Users who want to review watch history on mobile must go through the Sheet drawer, which doesn't contain it either.

### 3.4 Mobile Sheet Drawer

Opens from hamburger on mobile. Mirrors the desktop burger overlay with additions:

- User progress card (auth) or guest CTA at top
- Same groups as desktop burger
- Quick controls section: Theme toggle, Settings link, Sign Out / Sign In button

**Observations:**
- Same structural issues as desktop burger apply here (Settings duplicate, confused grouping).
- Quick controls are a good UX pattern — theme and settings are reachable without navigating away.

### 3.5 UserProfileDropdown (Desktop, Auth)

Triggered by clicking the avatar in the top bar.

| Element | Type | Destination |
|---------|------|-------------|
| Avatar + username header | Link | `/profile` |
| Sign Out | Action button | Clears session |

**Observations:**
- **This dropdown is critically underutilized.** Industry-standard profile dropdowns (Netflix, Spotify, Letterboxd, Trakt) provide quick access to: profile, settings, stats, achievements, subscriptions, language, sign out.
- CineTrekker's dropdown has only a header link to Profile and a Sign Out button. This is the most significant navigation gap in the entire application.
- Users who click their avatar expecting quick access to Stats, Settings, or Achievements are taken only to the full Profile page.

### 3.6 Footer

Desktop footer — three sections. Mobile visibility depends on CSS; footer is typically visible on most pages.

| Section | Links |
|---------|-------|
| Explore | Home (`/`), Watchlist, Watched, Search, Movie Tracker |
| Support | Buy Me a Coffee (ext.), About, Feedback, Service Status, Trust Center, Partnerships |
| Legal | Privacy, Terms, Cookies |

**Observations:**
- The footer Explore section misses `/trending`, `/discover`, `/genres`, `/decades`, `/awards` — all public content pages.
- `/movie-tracker` in footer Explore is appropriate; it is a marketing/landing page.
- Support and Legal sections are comprehensive.
- The footer is the only navigation surface for `/about`, `/feedback`, `/status`, `/trust`, `/partnerships`, `/privacy`, `/terms`, `/cookies`.

---

## 4. Guest vs. Authenticated Experience

| Feature | Guest | Authenticated |
|---------|-------|---------------|
| Top bar inline links | Discover, Watchlist, Watched | Discover, Watchlist, Watched |
| Top bar right side | User icon → `/login` | Avatar dropdown, Bell |
| Burger menu | 2 links (Discover, Calendar) + CTA | 9 links in 2 groups |
| Mobile bottom | Home, Discover, Search, Watchlist, Sign In | Home, Discover, Search, Watchlist, Profile |
| Footer | Full | Full |
| Preferences | Language, Theme | Language, Theme, Settings link |

**Observations:**
- Guest users are significantly underserved by the burger menu — only 2 links. Public pages like `/trending`, `/people`, `/awards` are inaccessible from the main menu.
- The guest top bar user icon is not labeled ("Sign In" text would improve CTA clarity).
- Authenticated menu depth is appropriate but structurally confused.

---

## 5. Visual & Interaction Audit (Source-Inferred)

### 5.1 Visual Design (from Tailwind classes)

| Property | Implementation | Assessment |
|----------|---------------|------------|
| Color theme | Dark (`bg-gray-900`, `bg-background`) with red accent (`text-red-500`, `bg-red-600`) | ✅ Consistent with CineTrekker brand |
| Typography | Semibold labels, muted secondary text (`text-muted-foreground`) | ✅ Clear hierarchy |
| Active state | Red accent color / underline on current route | ✅ Present |
| Icon consistency | Lucide React icons throughout | ✅ Consistent icon family |
| Overlay animation | `animate-fade-in`, `animate-slide-up` | ✅ Smooth transitions |
| Card groups | Rounded cards with subtle border in burger overlay | ✅ Premium feel |
| Spacing | Consistent padding in nav elements | ✅ Well structured |
| Mobile bottom | Fixed bottom, `z-50`, safe area padding | ✅ Native feel |

### 5.2 Keyboard & Accessibility (from source)

| Behavior | Implementation | Assessment |
|----------|---------------|------------|
| Escape closes desktop overlay | ✅ Via `useEffect` keydown listener | ✅ |
| Escape closes mobile sheet | ✅ Radix Sheet built-in | ✅ |
| Click-outside closes desktop overlay | ✅ Via `useEffect` mousedown listener | ✅ |
| Focus trap in overlays | Radix Dialog/Sheet provides this | ✅ (Sheet); ⚠️ Verify for custom desktop overlay |
| Tab cycling in desktop overlay | Custom overlay — verify manually | ⚠️ Needs live verification |
| `aria-label` on icon buttons | Present on bell, hamburger | ✅ |
| `aria-expanded` on hamburger | Present | ✅ |
| Nav landmark | `<nav>` element wrapping top bar | ✅ |
| Skip-to-content link | Not verified in source | ⚠️ Needs live verification |
| Active link `aria-current` | Confirmed present (`UnifiedNav.tsx` L313, L531; `MobileBottomNav.tsx` L61, L77) | ✅ (AT announcement needs live test) |

---

## 6. Major Findings

### Finding 1 — UserProfileDropdown is critically underutilized (Severity: HIGH)
The avatar dropdown contains only a profile link and sign-out. Users expect quick access to Settings, Stats, Achievements, and account actions from the profile dropdown. This forces users to open the separate burger menu for common account actions.

### Finding 2 — `/notifications` page discoverability verification (Severity: INFORMATIONAL — Corrected per C6)
> **Correction C6:** The original audit erroneously claimed `/notifications` had zero navigation entry. Independent source inspection confirmed `NotificationBell.tsx` already includes a "View all" link to `/notifications` in both the mobile Sheet header (line 232) and the desktop Popover header (line 292). Therefore, `/notifications` is **Moderate** discoverability, not Hidden. Only browser visual prominence verification remains (unverified due to HTTP 429).

### Finding 3 — Settings is duplicated across two surfaces (Severity: MEDIUM)
Settings appears in: (a) the burger overlay → Explore & Account column, (b) the Preferences dropdown → Settings link, (c) the mobile sheet quick controls. The Preferences dropdown and mobile quick controls are appropriate placements. The burger menu entry adds noise without value.

### Finding 4 — Profile is duplicated across two surfaces (Severity: LOW)
Profile appears in: (a) the burger overlay → Explore & Account column, (b) the avatar click target in UserProfileDropdown. This is mild redundancy — once the avatar dropdown is enriched, the burger entry can be removed.

### Finding 5 — Burger menu group "Explore & Account" has poor information architecture (Severity: MEDIUM)
Exploration features (Recommendations, People) and account management features (Profile, Settings) are grouped together with no conceptual relation. Users looking for profile-related actions must scan a mixed list.

### Finding 6 — Guest burger menu exposes only 2 of ~15 public routes (Severity: HIGH)
Guest users see only Discover and Calendar. Public pages `/trending`, `/people`, `/awards`, `/genres`, `/decades`, `/movie-tracker`, `/about` are entirely absent. This severely limits discovery for new users who have not yet signed up.

### Finding 7 — `/trending` has no primary navigation entry (Severity: MEDIUM)
Trending is a core content page linked from multiple secondary locations (Discover page, Search page, About, Index). It never appears in any navigation menu. Users who want trending content must navigate to Discover first and then find the link there.

### Finding 8 — `/achievements` and `/year-in-review` are buried two levels deep (Severity: MEDIUM)
Both pages are only reachable via the Profile page → stats widget. These are valuable, engagement-driving pages that should be surfaced in the burger menu for authenticated users.

### Finding 9 — `/people` is hidden from guest users (Severity: MEDIUM)
The People page (actor/director browsing) is a public page available to all users but only appears in the authenticated burger menu. Guest users cannot discover it.

### Finding 10 — Guest sign-in CTA uses an unlabeled icon (Severity: MEDIUM)
The top bar shows a user icon for guest users. Without a text label ("Sign In"), this is not immediately legible as a call to action, particularly for first-time visitors.

### Finding 11 — `/genres`, `/decades`, `/awards` have no navigation entries (Severity: LOW-MEDIUM)
All three are public content pages reachable only from the Discover page. Consider adding them as secondary links in the footer Explore section or as a "Browse" group in the burger menu.

### Finding 12 — `/following` name is semantically ambiguous (Severity: LOW)
"Following" in the burger menu refers to TV shows the user is tracking for episode updates — not a social follow system. The label could be confused with a social feature. Consider "Tracked Shows" or "TV Tracking" for clarity.

---

## 7. Summary Statistics

| Metric | Value |
|--------|-------|
| Total navigable destinations (Part 1) | 38 (33 top-level + 5 parameterized; plus 4 auth/callback, 6 `<Navigate>` redirects, and 1 `*` = **49** `<Route>` elements) |
| Redirect-only routes | 6 (`/upcoming`, `/movies`, `/tv`, `/enhanced-stats`, `/statistics`, `/watch-history`) |
| Easy discoverability | 8 routes (7 Part 1 + `/login`) |
| Moderate discoverability | 17 routes (includes `/notifications` and `/collections`) |
| Difficult discoverability | 13 routes (includes `/measurement` and `/collections/:collectionId`) |
| Hidden (no primary/footer nav entry) | 1 route (`/user/:userId`; contextual links only from `People.tsx` and user lists) |
| Navigation surfaces | 6 (top bar, burger overlay, mobile bottom, mobile sheet, user dropdown, footer) |
| Duplicate entries found | 2 (Settings, Profile) |
| Guest burger entries | 2 of ~15 public routes |
| Auth burger entries | 9 |
| UserProfileDropdown entries | 1 (Profile header) + Sign Out |

---

*NAVIGATION AUDIT COMPLETE — RECOMMENDATIONS ONLY — IMPLEMENTATION NOT AUTHORIZED.*
