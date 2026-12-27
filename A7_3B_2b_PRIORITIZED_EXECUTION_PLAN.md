# A7-3B-2b — Prioritized Execution Plan

**Audit baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`
**Audit date:** 2026-11-26
**Status:** Read-only audit — implementation NOT authorized

---

## 1. PR Strategy

Implement Candidate C as **one isolated PR (`A7-3B-2b`)** on branch `refactor/a7-3b-2b-edit-details` targeting `main`.

---

## 2. Pre-Implementation Gates

1. Independent review report (`A7_3B_2b_INDEPENDENT_REVIEW_REPORT.md`) must approve the audit.
2. Explicit written user authorization for A7-3B-2b implementation.
3. Verify `origin/main` is at `2042e48c2476811ce096809cce2e69f1595f3714`.
4. Confirm clean tracked working tree, all 5 Git stashes intact, and protected files untouched.

---

## 3. Implementation Sequence

1. **Branch:** `git checkout origin/main -b refactor/a7-3b-2b-edit-details`
2. **Create component:** `src/components/profile/ProfileEditDetailsSection.tsx` from `Profile.tsx:2026–2211` using the 17-prop `ProfileEditDetailsSectionProps` interface.
3. **Update `Profile.tsx`:**
   - Import `ProfileEditDetailsSection` from `@/components/profile/ProfileEditDetailsSection`.
   - Replace lines `2026–2211` inside `{activeProfileTab === "edit" ? (...) : null}` with `<ProfileEditDetailsSection ... />`.
   - Remove exclusively used imports (`CalendarDays`, `Input`, `Label`, `Progress`).
4. **Tests:** No test file updates required (0 assertions target Candidate C).
5. **Commit:** Single commit `refactor(profile): extract edit details section presentation`.
6. **Validate:** Run full validation suite (`lint`, `type-check`, `test:security`, `test:privacy`, `test:professionalization`, `test:unit`, `i18n:verify`, `build`, `check:bundle`, and isolated `test:smoke`).
7. **Reports:** Produce `A7_3B_2b_EXECUTION_REPORT.md` and `A7_3B_2b_FINAL_VALIDATION_REPORT.md`, then stop for independent implementation review before push/PR.

---

## 4. Rollback Strategy

If any regression appears post-merge: `git revert <merge-commit>` on `main` restores inline JSX in `Profile.tsx` cleanly with zero database, API, or configuration impact.
