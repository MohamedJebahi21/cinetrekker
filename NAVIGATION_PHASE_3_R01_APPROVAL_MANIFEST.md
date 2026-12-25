# NAVIGATION_PHASE_3_R01_APPROVAL_MANIFEST

**Project:** CineTrekker  
**Phase:** Navigation Phase 3 — R01  
**Baseline:** `origin/main` @ `06cba3564060d798adba5c9f68c51b610b98e6e3`  
**Status:** AWAITING USER AUTHORIZATION

---

## 1. Approved Scope Boundary

| Item | Included | Notes |
|---|---|---|
| `R01` — Enrich `UserProfileDropdown` | ✅ YES | Add 6 destinations + separators between header and Sign Out |
| `R03`, `R04`, `R05`, `R06`, `R10`, `R16`, `R17` | ❌ NO | Deferred to Phase 4 |
| `R07`, `R09` | ❌ NO | Deferred to Phase 5 |
| `R12` (Remove `/profile` from burger) | ❌ NO | Deferred to Phase 6 (strictly after R01 is verified live) |
| `R11`, `R14`, `R15` (Footer) | ❌ NO | Deferred to Phase 7 |

---

## 2. Approved File & Symbol Scope

- **Editable Source:** `src/components/UserProfileDropdown.tsx` ONLY.
- **Editable Tests:** `tests/navigation-routes.test.mjs` (and/or `tests/shared-navigation-preferences.test.mjs`).
- **Locked / Do Not Modify:**
  - `src/components/UnifiedNav.tsx`
  - `src/navigation/routes.ts`
  - `src/AppRoutes.tsx`
  - `src/locales/*.json` (reuse existing keys: `nav.profile`, `nav.stats`, `nav.achievements`, `nav.yearInReview`, `nav.settings`, `notifications.title`, `nav.signOut`, `nav.userMenu`)
  - `src/pages/profile.utils.ts`
  - `_headers`
  - All database migrations, RLS policies, Edge Functions, and `api/` serverless functions.

---

## 3. Acceptance Criteria Checklist

- [ ] `UserProfileDropdown` renders 6 navigation links: `/profile`, `/stats`, `/achievements`, `/year-in-review`, `/settings`, `/notifications`.
- [ ] Items are separated into logical groups via `DropdownMenuSeparator` (Header | Profile & Insights | Account & Alerts | Sign Out).
- [ ] All items use `<DropdownMenuItem asChild>` + `<Link>` and close the dropdown on selection.
- [ ] Active route sets `aria-current="page"`.
- [ ] Keyboard navigation (`ArrowDown`/`ArrowUp`, `Enter`/`Space`, `Escape` focus return) works cleanly.
- [ ] Guest users never see `UserProfileDropdown`.
- [ ] All 7+ verification commands pass (`test:security`, `test:privacy`, `test:professionalization`, `test:unit`, `lint`, `type-check`, `i18n:verify`, `build`).
