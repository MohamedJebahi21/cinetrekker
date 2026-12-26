# NAVIGATION_PHASE_3_R01_IMPLEMENTATION_PLAN

**Project:** CineTrekker  
**Phase:** Navigation Phase 3 — R01 (User Profile Dropdown Enrichment)  
**Baseline:** `origin/main` @ `06cba3564060d798adba5c9f68c51b610b98e6e3`  
**Status:** PLAN ONLY — IMPLEMENTATION NOT YET AUTHORIZED

---

## 1. Objective

Enrich `src/components/UserProfileDropdown.tsx` with 6 structured account/profile navigation destinations (`Profile`, `Stats`, `Achievements`, `Year In Review`, `Settings`, `Notifications`) using existing Radix `DropdownMenu` primitives, Lucide icons, and existing i18n keys across all 6 locales.

---

## 2. Exact File Scope

### Application Source (1 file)
- `src/components/UserProfileDropdown.tsx`

### Tests (1–2 files)
- `tests/navigation-routes.test.mjs` (or `tests/shared-navigation-preferences.test.mjs`): Add static/structural assertions verifying all 6 routes, `DropdownMenuSeparator` usage, `aria-current`, and `Sign Out` retention in `UserProfileDropdown.tsx`.
- `tests/navigation-menu.spec.ts` (optional/if auth fixture or mocked auth route is used; otherwise verify via unit/component test + `npm run test:ci`).

### Unchanged Files (Explicitly Out of Scope)
- `src/components/UnifiedNav.tsx`
- `src/navigation/routes.ts`
- `src/AppRoutes.tsx`
- `src/locales/*.json`
- `src/components/MobileBottomNav.tsx`
- `src/components/NotificationBell.tsx`
- `src/components/Footer.tsx`

---

## 3. Step-by-Step Implementation Plan (When Authorized)

1. **Branch from `origin/main`:**
   - Create `feat/nav-phase-3-profile-dropdown` from `origin/main` (`06cba3564060d798adba5c9f68c51b610b98e6e3`) without disturbing stashes or untracked user files.
2. **Update `src/components/UserProfileDropdown.tsx`:**
   - Import `Link` and `useLocation` from `react-router-dom`.
   - Import `DropdownMenuGroup` and `DropdownMenuSeparator` from `@/components/ui/dropdown-menu`.
   - Import Lucide icons: `BarChart2`, `Bell`, `CalendarDays`, `LogOut`, `Settings`, `Trophy`, `User as UserIcon` (remove unused `ChevronDown`).
   - Define two typed item arrays (or data-driven list) so items are rendered uniformly without duplicated JSX:
     - **Group 1 (Profile & Insights):**
       - `/profile` — `t('nav.profile', 'Profile')` — `UserIcon`
       - `/stats` — `t('nav.stats', 'Stats')` — `BarChart2`
       - `/achievements` — `t('nav.achievements', 'Achievements')` — `Trophy`
       - `/year-in-review` — `t('nav.yearInReview', 'Year In Review')` — `CalendarDays`
     - **Group 2 (Account & Alerts):**
       - `/settings` — `t('nav.settings', 'Settings')` — `Settings`
       - `/notifications` — `t('notifications.title', 'Notifications')` — `Bell`
   - Insert `<DropdownMenuSeparator className="my-0 bg-border/50" />` between:
     - Identity Header and Group 1
     - Group 1 and Group 2
     - Group 2 and Sign Out
   - Render each item with `<DropdownMenuItem key={item.path} asChild>` wrapping `<Link to={item.path} onClick={() => setIsOpen(false)} aria-current={isActive ? 'page' : undefined} ...>` with `min-h-10` touch target, `truncate` label, and `aria-hidden="true"` on the icon.
   - Retain existing Identity Header (`/profile`) and `Sign Out` button (`handleSignOut`).
3. **Add Tests:**
   - Add unit assertions in `tests/navigation-routes.test.mjs` verifying `UserProfileDropdown.tsx` exposes `/profile`, `/stats`, `/achievements`, `/year-in-review`, `/settings`, `/notifications`, `DropdownMenuSeparator`, and `handleSignOut`.
4. **Run Verification Gates:**
   - `npm run test:security`
   - `npm run test:privacy`
   - `npm run test:professionalization`
   - `npm run test:unit`
   - `npm run lint`
   - `npm run type-check`
   - `npm run i18n:verify`
   - `npm run build`

---

## 4. Rollback Plan

Single-file revert of `src/components/UserProfileDropdown.tsx` plus the added test assertions. Zero database, API, route, or translation impact.
