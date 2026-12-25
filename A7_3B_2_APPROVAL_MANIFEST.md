# A7-3B-2 — Approval Manifest

**Audit baseline:** `origin/main` @ `6ebe62dfd4d55dfcfcf403a0951568779e671f30`
**Audit date:** 2026-11-26
**Status:** AUDITED — IMPLEMENTATION NOT AUTHORIZED — AWAITING INDEPENDENT REVIEW

---

> [!IMPORTANT]
> This manifest does NOT authorize implementation. Each phase below requires a separate, explicit written authorization from the user AFTER the independent review approves that phase.

---

## Phase A7-3B-2a — Favorite Dialog Extractions

### Authorization status

```
AUTHORIZED FOR LOCAL IMPLEMENTATION & VALIDATION ONLY (A7-3B-2a) — Pushing, PR creation, merging, and deploying are NOT authorized
```

### Permitted new files

| File | Description |
|---|---|
| `src/components/profile/ProfileFavoriteRemovalDialog.tsx` | Extracted JSX from Profile.tsx:2829–2868 |
| `src/components/profile/ProfileFavoritesPickerDialog.tsx` | Extracted JSX from Profile.tsx:2870–3035 |

### Exact source boundaries (verified against `origin/main` @ `6ebe62dfd4d55dfcfcf403a0951568779e671f30`)

| Candidate | Source file | Line range | Landmark |
|---|---|---|---|
| A — Removal Dialog | `src/pages/Profile.tsx` | **2829–2868** | `open={Boolean(pendingFavoriteRemoval)}` at L2830 |
| B — Picker Dialog | `src/pages/Profile.tsx` | **2870–3035** | `open={isFavoritesPickerOpen}` at L2871 |

> [!CAUTION]
> These boundaries are calculated against the 2,826-line `origin/main` baseline. If `origin/main` advances before implementation, recalculate boundaries from the new baseline.

### Permitted modified files (A7-3B-2a)

| File | Permitted changes |
|---|---|
| `src/pages/Profile.tsx` | Add imports for 2 new components; replace lines 2829–2868 and 2870–3035 with component invocations; add `export` to `PendingFavoriteRemoval` type; remove imports that become exclusively owned by new components |
| `tests/profile-premium-management.test.mjs` | Exactly 2 assertion updates (see below) |

### Exact test changes permitted (A7-3B-2a)

**File:** `tests/profile-premium-management.test.mjs`

**Change 1 — Redirect `confirmFavoriteRemovalTitle` assertion:**
```javascript
// BEFORE (asserts against Profile.tsx):
assert.match(source, /confirmFavoriteRemovalTitle/);

// AFTER (asserts against ProfileFavoriteRemovalDialog.tsx):
const removalDialogSource = fs.readFileSync(
  path.join(process.cwd(), "src/components/profile/ProfileFavoriteRemovalDialog.tsx"),
  "utf8",
);
assert.match(removalDialogSource, /confirmFavoriteRemovalTitle/);
```

**Change 2 — Redirect `unpinFavorite` callback assertion:**
```javascript
// BEFORE:
assert.match(source, /unpinFavorite\(\s*pendingFavoriteRemoval\.mediaId/);

// AFTER (verifies Profile.tsx wires the mutation correctly):
assert.match(source, /onConfirm=\{unpinFavorite\}/);
```

**No other test changes are permitted in A7-3B-2a.**

### Retained assertions (must not be changed or removed)

```javascript
assert.match(source, /pendingFavoriteRemoval/);    // State declared in Profile.tsx
assert.match(source, /requestFavoriteRemoval/);    // Callback declared in Profile.tsx
```

### Permitted commits (A7-3B-2a)

Maximum 2 commits on branch `refactor/a7-3b-2a-favorite-dialogs`:

1. `refactor(profile): extract favorite removal dialog presentation`
2. `refactor(profile): extract favorites picker dialog presentation`

(Type export and test change may be included in either commit logically.)

### Validation commands (A7-3B-2a)

Must all pass before push:
```powershell
npm run lint
npm run type-check
npm run test:security
npm run test:privacy
npm run test:professionalization
npm run test:unit
npm run i18n:verify
npm run build
npm run check:bundle
```
Run `npm run test:smoke` in isolation after build.

---

## Phase A7-3B-2b — Edit Section Extraction

### Authorization status

```
NOT AUTHORIZED — Awaiting A7-3B-2a merge + production verification + independent review + explicit user authorization
```

**Prerequisite:** A7-3B-2a fully merged and production-verified before A7-3B-2b begins.

### Permitted new files

| File | Description |
|---|---|
| `src/components/profile/ProfileEditDetailsSection.tsx` | Extracted JSX from Profile.tsx:2031–2218 |

### Exact source boundary (A7-3B-2b)

| Candidate | Source file | Line range | Landmarks |
|---|---|---|---|
| C — Edit Details | `src/pages/Profile.tsx` | **2031–2218** | Start: `{activeProfileTab === "edit" ? (` at L2031; `<motion.section ... id="profile-details">` at L2032; End: `): null}` at L2218 |

> [!CAUTION]
> After A7-3B-2a is merged, `Profile.tsx` line count changes. Recalculate boundaries against the new `origin/main` before A7-3B-2b implementation.

### Permitted modified files (A7-3B-2b)

| File | Permitted changes |
|---|---|
| `src/pages/Profile.tsx` | Add import for `ProfileEditDetailsSection`; replace the conditional block at lines ~2031–2218 with component invocation; remove imports exclusively owned by new component. Use the full 17-prop typed interface from `A7_3B_2_REFACTOR_CANDIDATES.md` (not the "15 props" shorthand in the Comprehensive Audit Report summary table). |

### Exact test changes permitted (A7-3B-2b)

**None.** No test assertions target the edit section. No test files may be modified in A7-3B-2b.

### Permitted commits (A7-3B-2b)

Maximum 1 commit on branch `refactor/a7-3b-2b-edit-details`:

1. `refactor(profile): extract edit details section presentation`

### Validation commands (A7-3B-2b)

Must all pass before push:
```powershell
npm run lint
npm run type-check
npm run test:security
npm run test:privacy
npm run test:professionalization
npm run test:unit
npm run i18n:verify
npm run build
npm run check:bundle
```
Run `npm run test:smoke` in isolation after build.

---

## Protected Files (Both Phases)

The following files must NEVER be modified, staged, committed, or touched in any way during A7-3B-2:

| File | Reason |
|---|---|
| `src/pages/profile.utils.ts` | Untracked on disk only (absent from `origin/main`), 0 imports — permanently excluded; do not stage, do not import, do not modify the disk copy |
| `_headers` | Server header configuration |
| `tests/profile-privacy-control.test.mjs` | Privacy security gate — read-only |
| `package.json` | No dependency changes permitted |
| `package-lock.json` | No dependency changes permitted |
| `A7_3B_*.md` (all existing) | Completed audit and implementation history |
| `A7_3B_1_*.md` (all) | Completed implementation history |
| All prior phase reports | Immutable record |

---

## Explicitly Excluded Work

The following are explicitly NOT part of A7-3B-2:

- Supabase schema changes, RLS policies, migrations
- Edge Function modifications
- Environment variable changes
- `Settings.tsx` changes
- Moving `useQuery`, `useMutation`, or any business logic into the new components
- Creating new hooks, contexts, or service abstractions
- Installing or updating npm packages
- Modifying `AppRoutes.tsx`
- Extracting any other Profile sections beyond A, B, and C
- Modifying `src/pages/profile.utils.ts`
- Modifying `tests/profile-privacy-control.test.mjs`
- Modifying `src/pages/Settings.tsx`
- Modifying `src/pages/Index.tsx`

---

## Required Independent Review Gates

| Phase | Required review document | Verdict required before proceeding |
|---|---|---|
| A7-3B-2a implementation | `A7_3B_2a_INDEPENDENT_REVIEW_REPORT.md` | APPROVED |
| A7-3B-2a push & PR | Reaffirmed in review report | APPROVED FOR PUSH AND PR CREATION |
| A7-3B-2a merge | Pre-merge check by user | All CI and Vercel Preview ✅ |
| A7-3B-2b implementation | `A7_3B_2b_INDEPENDENT_REVIEW_REPORT.md` | APPROVED (after 2a merged) |
| A7-3B-2b push & PR | Reaffirmed in review report | APPROVED FOR PUSH AND PR CREATION |
| A7-3B-2b merge | Pre-merge check by user | All CI and Vercel Preview ✅ |

---

## Full Audit Status

```
A7-3B-2 AUDITED — IMPLEMENTATION NOT AUTHORIZED — AWAITING INDEPENDENT REVIEW
```

The audit was conducted in strictly read-only mode. No source files, tests, configuration, or Git history were modified during this audit.
