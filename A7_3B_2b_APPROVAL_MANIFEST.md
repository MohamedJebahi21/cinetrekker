# A7-3B-2b — Approval Manifest

**Audit baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`
**Audit date:** 2026-11-26
**Status:** **`A7-3B-2b AUDITED — IMPLEMENTATION NOT AUTHORIZED — AWAITING INDEPENDENT REVIEW`**

---

## 1. Authorized Destination & Source Boundary

| Item | Specification |
|---|---|
| **Branch (when authorized)** | `refactor/a7-3b-2b-edit-details` (from `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`) |
| **New file** | `src/components/profile/ProfileEditDetailsSection.tsx` |
| **Exact source boundary** | `src/pages/Profile.tsx:2025–2212` (`{activeProfileTab === "edit" ? (` at L2025 through `) : null}` at L2212; `<motion.section id="profile-details">` at L2026–2211) |
| **Permitted modified files** | `src/pages/Profile.tsx` only (add import, invoke `ProfileEditDetailsSection`, remove exclusively used `CalendarDays`, `Input`, `Label`, `Progress` imports) |
| **Permitted test changes** | **None** (0 test files may be modified) |
| **Permitted commits** | Maximum 1 commit: `refactor(profile): extract edit details section presentation` |

---

## 2. Protected Files & Excluded Work

### Protected files (must NEVER be modified, staged, or imported)
- `src/pages/profile.utils.ts` (untracked on disk only, absent from `origin/main`)
- `_headers`
- `tests/profile-privacy-control.test.mjs`
- `package.json`, `package-lock.json`
- All existing A7 reports and all 5 Git stashes (`stash@{0}`–`stash@{4}`)

### Excluded responsibilities (must remain in `Profile.tsx`)
- `initialStateRef`, `hasChanges()`, `hasUnsavedChanges`, `<StickySaveBar>`
- `profileUpdateRateLimiter`, `validateDisplayName`, `sanitizeBio`
- `profileService.saveProfile`, `persistGuestProfile`, Supabase/localStorage persistence
- `handleSaveProfile`, `handleCancelChanges`, `handleAgeInputChange`
- `profileCompletion`, `userAge`, and all profile state

### Excluded work
- No new hooks, contexts, stores, or service abstractions; no `AppRoutes.tsx`, `Settings.tsx`, DB, RLS, Edge Function, or env changes; no A8 work.

---

## 3. Required Validation & Review Gates

**Validation commands:** `npm run lint`, `npm run type-check`, `npm run test:security`, `npm run test:privacy`, `npm run test:professionalization`, `npm run test:unit`, `npm run i18n:verify`, `npm run build`, `npm run check:bundle`, and isolated `npm run test:smoke`.

**Required gates:**
1. Pre-implementation independent audit review (`A7_3B_2b_INDEPENDENT_REVIEW_REPORT.md`)
2. Explicit user authorization for local implementation
3. Post-implementation independent review before push/PR
4. Explicit user authorization for push/PR, and separate authorization for merge
