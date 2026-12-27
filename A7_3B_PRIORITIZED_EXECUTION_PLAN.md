# A7-3B — Prioritized Execution Plan

**Baseline (`origin/main`):** `e7b586dde085f576a5c4ac1baf9a97e90556161b`

---

## Recommended Implementation Sequence

### Phase A7-3B-1 (Recommended First PR — Batch A Presentational Extractions)
1. **Commit 1:** Extract `src/components/profile/ProfileTasteBreakdown.tsx` (`Profile.tsx:3354–3648`) + co-update `tests/profile-premium-management.test.mjs` (`L18–L23`).
2. **Commit 2:** Extract `src/components/profile/ProfileOverviewSection.tsx` (`Profile.tsx:2225–2720`) + co-update `tests/profile-zero-activity-hierarchy.test.mjs` (`L20–L25`) and `tests/user-experience-remediations.test.mjs` (`L38–L43`).

### Phase A7-3B-2 (Second PR — Batch B Interactive Components)
1. **Commit 1:** Extract `src/components/profile/ProfileFavoritesDialogs.tsx` (`Profile.tsx:3146–3352`) + co-update `tests/profile-premium-management.test.mjs` (`L11–L16`).
2. **Commit 2:** Extract `src/components/profile/ProfileEditDetailsSection.tsx` (`Profile.tsx:2036–2223`).

---

## Validation & Rollback

- **Required Checks per PR:** `npm run lint`, `npm run type-check`, `npm run test:ci`, `npm run test:unit`, `npm run build`, `npm run check:bundle`, `npm run test:smoke` (plus Linux CI visual regression gate).
- **Rollback:** Each PR is cleanly reversible via `git revert`.
