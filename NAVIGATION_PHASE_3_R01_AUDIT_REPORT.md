# NAVIGATION_PHASE_3_R01_AUDIT_REPORT

**Project:** CineTrekker  
**Phase:** Navigation Phase 3 — R01 (User Profile Dropdown Enrichment)  
**Audit Date:** 2026-11-26  
**Authorization:** Strictly Read-Only Audit Only (No Implementation Authorized)

---

## 1. Verified Git Baseline & Protected State

| Check | Verified Value |
|---|---|
| `origin/main` HEAD | `06cba3564060d798adba5c9f68c51b610b98e6e3` (PR #84 Phase 2 squash merge) |
| Local active branch | `feat/nav-phase-2-quick-wins` @ `3ac9280637cb1cde4e00c09075a474742c1d726e` (pre-merge branch; Phase 2 squash-merged into `origin/main`) |
| Uncommitted workspace files | Documentation updates from Phase 2 post-merge (`.cursorrules`, `CHANGELOG.md`, `CLAUDE.md`, `docs/PROJECT_CONTEXT.md`, `NAVIGATION_PHASE_2_MERGE_AND_DEPLOYMENT_REPORT.md`) |
| Protected `src/pages/profile.utils.ts` | ✅ Present, untracked, untouched |
| Protected `_headers` | ✅ Present, untouched |
| Git stashes (`stash@{0}`–`stash@{4}`) | ✅ All 5 stashes intact |
| Phase 2 & audit reports | ✅ All intact |

> [!NOTE]
> Local `feat/nav-phase-2-quick-wins` was left checked out without switching branches or modifying working-tree files, in strict compliance with the read-only audit boundary. When Phase 3 implementation is later authorized, a fresh branch should be created from `origin/main` (`06cba3564060d798adba5c9f68c51b610b98e6e3`).

---

## 2. Original R01 Recommendation & Acceptance Criteria

From `NAVIGATION_RECOMMENDATIONS.md`, `NAVIGATION_INDEPENDENT_REVIEW_REPORT.md`, `NAVIGATION_PROPOSED_INFORMATION_ARCHITECTURE.md`, and `NAVIGATION_FINAL_IMPLEMENTATION_PLAN.md`:

- **Recommendation ID:** `R01` (Priority: **P0 — Critical**, Revised Complexity: **Medium**, Dependencies: **None**).
- **Problem:** `UserProfileDropdown` is the primary account-scoped UI element in the desktop top bar, yet it only offers an identity header click target (`/profile`) and a `Sign Out` button.
- **Approved Acceptance Criteria:**
  1. Enrich `UserProfileDropdown.tsx` (lines 129–207) with 6 navigation destinations: `Profile` (`/profile`), `Stats` (`/stats`), `Achievements` (`/achievements`), `Year in Review` (`/year-in-review`), `Settings` (`/settings`), and `Notifications` (`/notifications`), organized with `DropdownMenuSeparator` dividers between the identity header, insights/profile group, account/alerts group, and `Sign Out`.
  2. Retain the existing identity header (`/profile`) and `Sign Out` action.
  3. All 6 destinations + `Sign Out` work via mouse and keyboard (`ArrowDown`/`ArrowUp`, `Enter`/`Space`, `Escape` closing and returning focus to trigger) and close the dropdown on navigation.
  4. Render only when `user` is authenticated (`UnifiedNav.tsx` L332); never exposed to guests.
  5. Desktop/tablet only (`>= 768px` via `hidden md:flex` in `UnifiedNav.tsx` L331); no visual clipping near the right viewport edge at `768px` and `1280px`.
  6. Must land and be verified **before** Phase 6 (`R12`, which removes `/profile` from `authenticatedBurgerGroups`).

---

## 3. Current `UserProfileDropdown.tsx` & Parent Hierarchy Audit

### 3.1 Parent Hierarchy (`UnifiedNav.tsx`)
In `src/components/UnifiedNav.tsx`:
- Lines 109–126: `UnifiedNav` fetches `profile` via TanStack Query (`["profile", user?.id]`, `enabled: !!user?.id`) and derives `profileImageUrl` from `profile.avatar_url`, `profile.profile_photo`, or `user.user_metadata`.
- Lines 331–341: Inside `<div className="topbar-actions ml-auto hidden items-center md:flex">`, when `user` is truthy, it renders `<NotificationBell />` and:
  ```tsx
  <UserProfileDropdown
    profilePhoto={profileImageUrl}
    displayName={profile?.display_name ?? undefined}
  />
  ```
- When `user` is falsy (guest), `UserProfileDropdown` is **not rendered**; the labeled `Sign In` button (R08) is rendered instead (lines 343–354).

### 3.2 Current `UserProfileDropdown.tsx` (213 lines)
- **Props:** `profilePhoto?: string | null`, `displayName?: string`, `className?: string`.
- **State & Hooks:** `isOpen` (`React.useState(false)`), `useTranslation()`, `useAuth()` (`user`, `signOut`), `useNavigate()`.
- **Trigger (L83–119):**
  - `<DropdownMenu open={isOpen} onOpenChange={setIsOpen} modal={false}>`
  - Nested `<TooltipProvider><Tooltip><TooltipTrigger asChild><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={t('nav.userMenu', 'User menu')}>`.
  - Renders 32×32 `<Image src={profilePhoto} alt={userName} ... />` or `<UserIcon />` fallback.
- **Content (L121–210):**
  - Wrapped in `<AnimatePresence>` and `<motion.div variants={dropdownVariants}>` when `isOpen` is true.
  - `<DropdownMenuContent align="end" className="w-56 bg-popover border-border/50 shadow-xl p-0 overflow-hidden">`
  - **Identity Header (L140–183):** Clickable `<div>` (`onClick` navigates to `/profile` if `user`, `/signup` otherwise). Not a `DropdownMenuItem`, so keyboard arrow navigation skips it.
  - **Sign Out (L186–206):** `<DropdownMenuItem asChild><button onClick={handleSignOut} ...>` (red text, `LogOut` icon, `t('nav.signOut', 'Sign Out')`).
  - **Separators/Groups:** None currently used, although `DropdownMenuSeparator` and `DropdownMenuGroup` are already exported by `src/components/ui/dropdown-menu.tsx` (L168, L170).
  - **Unused import:** `ChevronDown` is imported on L4 but never used.

---

## 4. Route, Guard, and Duplication Analysis

| Proposed / Audited Path | Component | Route Guard (`AppRoutes.tsx`) | Existing Entry Points | R01 Decision | Rationale |
|---|---|---|---|---|---|
| `/profile` | `Profile` | `<ProtectedRoute>` (L287–294) | Dropdown header (click-only), Auth Burger (`routes.ts` L83, removed in Phase 6 R12), `MobileBottomNav` tab 5 | **INCLUDE** | Makes `/profile` keyboard-accessible inside the dropdown and unblocks Phase 6 (R12). |
| `/stats` | `EnhancedStats` | `<ProtectedRoute>` (L405–412) | Auth Burger (`routes.ts` L72) | **INCLUDE** | Core personal analytics surface expected in account menu. |
| `/achievements` | `Achievements` | `<ProtectedRoute>` (L423–430) | None in top-level nav (buried in Profile; planned for Phase 4 R05) | **INCLUDE** | Surfaces buried account milestone page. |
| `/year-in-review` | `YearInReview` | `<ProtectedRoute>` (L478–485) | None in top-level nav (buried in Profile; planned for Phase 4 R06) | **INCLUDE** | Surfaces buried annual recap page. |
| `/settings` | `Settings` | `<ProtectedRoute>` (L313–320) | Auth Burger (`routes.ts` L84, removed in Phase 4 R03), Preferences dropdown (`UnifiedNav.tsx` L381), Mobile Sheet Quick Controls (`UnifiedNav.tsx` L781) | **INCLUDE** | Standard account menu destination; complements Preferences quick-controls without cluttering the burger menu once R03 lands. |
| `/notifications` | `Notifications` | Public route (`AppRoutes.tsx` L365–370), user-scoped content | `NotificationBell.tsx` "View all" (L232 mobile, L292 desktop) | **INCLUDE** | Gives direct 1-click/keyboard access from account menu alongside the bell popover. |
| `/following` | `Following` | `<ProtectedRoute>` (L355–362) | Auth Burger (`Tracked Shows`) | **EXCLUDE** | Content tracking list, belongs in `Track & Grow` burger group, not account dropdown. |
| `/watchlist` | `Watchlist` | Public/Guest/Auth (L323–328) | Desktop top bar (`UnifiedNav.tsx` L314), `MobileBottomNav` tab 4 | **EXCLUDE** | Primary top-bar destination; would duplicate top bar. |
| `/calendar` | `Calendar` | Public/Guest/Auth (L383–388) | Auth & Guest Burger, `NotificationBell` empty state | **EXCLUDE** | Release schedule feature, belongs in burger menu. |

---

## 5. Proposed Dropdown Information Architecture

```text
┌─────────────────────────────────┐
│  [Avatar]  displayName          │  → /profile (retained header click)
│            userEmail            │
├─────────────────────────────────┤  (DropdownMenuSeparator)
│  👤  Profile                    │  → /profile        (nav.profile)
│  📊  Stats                      │  → /stats          (nav.stats)
│  🏆  Achievements               │  → /achievements   (nav.achievements)
│  📅  Year In Review             │  → /year-in-review (nav.yearInReview)
├─────────────────────────────────┤  (DropdownMenuSeparator)
│  ⚙️  Settings                   │  → /settings       (nav.settings)
│  🔔  Notifications              │  → /notifications  (notifications.title)
├─────────────────────────────────┤  (DropdownMenuSeparator)
│  🚪  Sign Out                   │  handleSignOut()   (nav.signOut)
└─────────────────────────────────┘
```

### Key IA & i18n Finding
All 6 labels + `Sign Out` + `User menu` **already exist in all 6 locale files** (`en`, `fr`, `de`, `es`, `tr`, `ar`):
- `nav.profile`, `nav.stats`, `nav.achievements`, `nav.yearInReview`, `nav.settings`, `nav.signOut`, `nav.userMenu`
- `notifications.title` (`Notifications` / `Notifications` / `Benachrichtigungen` / `Notificaciones` / `Bildirimler` / `إشعارات`)

Reusing `nav.profile` and `notifications.title` avoids adding any new i18n keys and keeps locale JSON files untouched.

---

## 6. Technical Boundaries & State Ownership

- **Exact Source Scope:** `src/components/UserProfileDropdown.tsx` ONLY.
  - `UnifiedNav.tsx`: No changes required (already passes `profilePhoto` and `displayName` when `user` is truthy).
  - `src/navigation/routes.ts`: No changes required (`authenticatedBurgerGroups` cleanup belongs to Phase 4 / R03 and Phase 6 / R12).
  - `src/locales/*.json`: No changes required when reusing existing keys (`nav.profile`, `notifications.title`, etc.).
- **State Ownership:**
  - `UserProfileDropdown` owns only `isOpen` UI state and calls `signOut()` / `navigate()`.
  - Auth state stays in `AuthContext`; profile query stays in `UnifiedNav.tsx`; notification queries stay in `NotificationBell.tsx` / `useNotifications.ts`.
  - No business logic or data fetching is moved into `UserProfileDropdown.tsx`.

---

## 7. Accessibility, Responsive & Regression Risks

1. **Keyboard Navigation & Focus Management:** Each new destination must use `<DropdownMenuItem asChild>` wrapping `<Link to="..." onClick={() => setIsOpen(false)}>` so Radix `DropdownMenu` handles `ArrowDown`/`ArrowUp`, `Home`/`End`, `Enter`/`Space`, and `Escape` focus restoration to the avatar button.
2. **Active Route Indication:** Apply `aria-current={pathname === item.path ? "page" : undefined}` and subtle active styling (e.g., `bg-accent/70 text-primary`) using `useLocation().pathname`.
3. **Touch Target & Width:** Use `min-h-10` (40px) or `min-h-[44px]` per item and `w-56` or `w-60` on `DropdownMenuContent` so translated labels (German/French/Arabic) do not clip or wrap awkwardly.
4. **RTL Support:** Use flexbox `gap-3` and logical padding (`px-3 py-2`) without hardcoded `ml-*`/`mr-*` icon offsets so Arabic (`dir="rtl"`) mirrors cleanly.
5. **Theme Contrast:** Use semantic tokens (`bg-popover`, `text-foreground`, `text-muted-foreground`, `focus:bg-accent`, `border-border/50`) rather than hardcoded light/dark colors so Dark, Light, and OLED themes render with proper contrast.
6. **Framer Motion + Radix Portal:** Keep `DropdownMenuContent` inside the existing `AnimatePresence` pattern, or ensure `DropdownMenuSeparator` and `DropdownMenuGroup` sit directly inside `DropdownMenuContent` so Radix focus management is never interrupted.
