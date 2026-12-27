# A7-3B-2 — Prioritized Execution Plan

**Audit baseline:** `origin/main` @ `6ebe62dfd4d55dfcfcf403a0951568779e671f30`
**Audit date:** 2026-11-26
**Mode:** Read-only audit — not an implementation authorization

---

## 1. Recommended PR Separation

A7-3B-2 is split into **two implementation PRs** based on risk, test surface, and independence:

| PR | Scope | Candidates | Branch name |
|---|---|---|---|
| **A7-3B-2a** | Dialog extractions | A + B | `refactor/a7-3b-2a-favorite-dialogs` |
| **A7-3B-2b** | Edit section extraction | C | `refactor/a7-3b-2b-edit-details` |

**Rationale for separation:**
- A and B are both dialogs at the bottom of the JSX tree, touching overlapping test assertions (only 2 test changes, both in one test file), and can be validated together.
- C is structurally independent of A and B, has zero test changes, but carries the highest prop surface and complexity. Separate PR enables narrower independent review.

---

## 2. Implementation Order

```
Phase 1 (A7-3B-2a): A + B dialogs  →  Phase 2 (A7-3B-2b): C edit section
```

**A7-3B-2a first** because:
1. A and B are smaller and lower risk than C.
2. A7-3B-2a confirms the extraction pattern before tackling C.
3. A7-3B-2a's 2 test changes have no C dependency — they can be reviewed independently.
4. If A7-3B-2a reveals an unexpected issue (e.g. Radix Dialog behavior), C can be deferred without blocking.

---

## 3. A7-3B-2a — Dialogs Implementation Plan

### Pre-implementation gate

- [ ] Verify `origin/main` is at `6ebe62dfd4d55dfcfcf403a0951568779e671f30`.
- [ ] Confirm working tree is clean.
- [ ] Confirm all 5 stashes intact.
- [ ] Confirm `src/pages/profile.utils.ts`, `_headers`, `tests/profile-privacy-control.test.mjs` are unmodified.
- [ ] Read the independent review report for A7-3B-2 and confirm approval.

### Branch creation

```powershell
git checkout origin/main -b refactor/a7-3b-2a-favorite-dialogs
```

### Step 1 — Export `PendingFavoriteRemoval` type from `Profile.tsx`

Add `export` keyword to the `PendingFavoriteRemoval` type at `Profile.tsx:128`:
```typescript
export type PendingFavoriteRemoval = PinnedFavoriteRef & { title: string; };
```

No behavioral change. Required for the new component's prop type.

### Step 2 — Create `ProfileFavoriteRemovalDialog.tsx`

**File:** `src/components/profile/ProfileFavoriteRemovalDialog.tsx`

Exact content to extract from `Profile.tsx:2829–2868`, re-expressed as a component receiving typed props. No business logic. No state. No queries. No mutations.

Required imports: `Button`, `Dialog`, `DialogContent`, `DialogDescription`, `DialogHeader`, `DialogTitle`.

Export the component as a named export: `export function ProfileFavoriteRemovalDialog(props: ProfileFavoriteRemovalDialogProps)`.

### Step 3 — Create `ProfileFavoritesPickerDialog.tsx`

**File:** `src/components/profile/ProfileFavoritesPickerDialog.tsx`

Exact content to extract from `Profile.tsx:2870–3035`, re-expressed as a component receiving typed props. No queries, no mutations, no state.

Required imports: `Button`, `Input`, `Image`, `Dialog`, `DialogContent`, `DialogDescription`, `DialogHeader`, `DialogTitle`, `Film`, `Sparkles`, `Search`, `Check`, `Plus`, `getImageUrl`.

Export as named export: `export function ProfileFavoritesPickerDialog(props: ProfileFavoritesPickerDialogProps)`.

### Step 4 — Update `Profile.tsx`

Replace lines 2829–3035 with:
```tsx
import { ProfileFavoriteRemovalDialog } from "@/components/profile/ProfileFavoriteRemovalDialog";
import { ProfileFavoritesPickerDialog } from "@/components/profile/ProfileFavoritesPickerDialog";

// At dialog sites (former 2829–2868):
<ProfileFavoriteRemovalDialog
  pendingRemoval={pendingFavoriteRemoval}
  onClose={() => setPendingFavoriteRemoval(null)}
  onConfirm={unpinFavorite}
  text={text}
/>

// At dialog sites (former 2870–3035):
<ProfileFavoritesPickerDialog
  open={isFavoritesPickerOpen}
  onOpenChange={(open) => {
    setIsFavoritesPickerOpen(open);
    if (!open) setFavoriteSearchQuery("");
  }}
  favoriteSearchQuery={favoriteSearchQuery}
  onSearchQueryChange={(value) => setFavoriteSearchQuery(value)}
  favoriteSearchTerm={favoriteSearchTerm}
  favoriteSearchType={favoriteSearchType}
  favoriteSearchResults={favoriteSearchResults}
  isSearchingFavorites={isSearchingFavorites}
  pinnedFavoriteKeys={pinnedFavoriteKeys}
  onPin={pinFavorite}
  onRequestRemoval={requestFavoriteRemoval}
  text={text}
/>
```

Remove any imports from `Profile.tsx` that become exclusively owned by the new components (verify with `tsc --noUnusedLocals`).

### Step 5 — Update `tests/profile-premium-management.test.mjs`

Two assertions must be updated:

**Before:**
```javascript
const source = fs.readFileSync(path.join(process.cwd(), "src/pages/Profile.tsx"), "utf8");

assert.match(source, /confirmFavoriteRemovalTitle/);
assert.match(source, /unpinFavorite\(\s*pendingFavoriteRemoval\.mediaId/);
```

**After:**
```javascript
const source = fs.readFileSync(path.join(process.cwd(), "src/pages/Profile.tsx"), "utf8");
const removalDialogSource = fs.readFileSync(
  path.join(process.cwd(), "src/components/profile/ProfileFavoriteRemovalDialog.tsx"),
  "utf8",
);

assert.match(removalDialogSource, /confirmFavoriteRemovalTitle/);
assert.match(source, /onConfirm=\{unpinFavorite\}/);   // Profile.tsx wires the callback
```

The two retained assertions (`pendingFavoriteRemoval`, `requestFavoriteRemoval`) remain unchanged.

> [!IMPORTANT]
> Do not weaken or remove the behavioral assertions. The goal is to redirect them to the correct source file, not to drop them. The `onConfirm={unpinFavorite}` assertion verifies that `Profile.tsx` still correctly wires the mutation.

### Step 6 — Validation (A7-3B-2a)

Run in this order:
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
Run `npm run test:smoke` in isolation after build completes.

All tests must pass. No regressions. Document exact outputs in the execution report.

### Step 7 — Commit (A7-3B-2a)

Two commits, in order:

1. `refactor(profile): extract favorite removal dialog presentation`
   - New file: `src/components/profile/ProfileFavoriteRemovalDialog.tsx`
   - Modified: `src/pages/Profile.tsx` (import added, 40 JSX lines replaced)

2. `refactor(profile): extract favorites picker dialog presentation`
   - New file: `src/components/profile/ProfileFavoritesPickerDialog.tsx`
   - Modified: `src/pages/Profile.tsx` (import added, 166 JSX lines replaced)
   - Modified: `tests/profile-premium-management.test.mjs` (2 assertions redirected)

> [!NOTE]
> If the type export for `PendingFavoriteRemoval` fits cleanly into commit 1, include it there.

---

## 4. A7-3B-2b — Edit Section Implementation Plan

**Prerequisite:** A7-3B-2a merged and production-verified.

### Pre-implementation gate

- [ ] Verify `origin/main` has advanced to the A7-3B-2a merge commit.
- [ ] Confirm working tree is clean.
- [ ] Confirm all 5 stashes intact.
- [ ] Confirm protected files unmodified.
- [ ] Read independent review report for A7-3B-2b and confirm approval.

### Branch creation

```powershell
git checkout origin/main -b refactor/a7-3b-2b-edit-details
```

### Step 1 — Create `ProfileEditDetailsSection.tsx`

**File:** `src/components/profile/ProfileEditDetailsSection.tsx`

Extract `Profile.tsx:2031–2218` (the full `{activeProfileTab === "edit" ? (...)  : null}` block minus the outer conditional wrapper — the new component renders the `<motion.section>` to `</motion.section>` block; the `{activeProfileTab === "edit" ? ... : null}` conditional stays in `Profile.tsx`).

The component receives `itemVariants` as a prop (consistent with A7-3B-1 pattern).

Required imports: `motion` from `framer-motion`, `User`, `CalendarDays` from `lucide-react`, `Card`, `CardContent`, `Button`, `Input`, `Label`, `Progress`, `cn`.

Export as named export: `export function ProfileEditDetailsSection(props: ProfileEditDetailsSectionProps)`.

### Step 2 — Update `Profile.tsx`

Replace lines 2031–2218 with:
```tsx
import { ProfileEditDetailsSection } from "@/components/profile/ProfileEditDetailsSection";

{activeProfileTab === "edit" ? (
  <ProfileEditDetailsSection
    itemVariants={itemVariants}
    isEditMode={isEditMode}
    onEnterEditMode={() => setIsEditMode(true)}
    displayName={displayName}
    userAge={userAge}
    bio={bio}
    ageInput={ageInput}
    dobError={dobError}
    profileCompletion={profileCompletion}
    isSaving={isSaving}
    onDisplayNameChange={(value) => setDisplayName(value)}
    onAgeInputChange={handleAgeInputChange}
    onBioChange={(value) => setBio(value)}
    onSave={handleSaveProfile}
    onCancel={handleCancelChanges}
    text={text}
    t={t}
  />
) : null}
```

Remove imports exclusively used by the extracted section (verify with `tsc --noUnusedLocals`).

### Step 3 — Validation (A7-3B-2b)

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

All tests must pass. No test changes are required for A7-3B-2b.

### Step 4 — Commit (A7-3B-2b)

One commit:

`refactor(profile): extract edit details section presentation`
- New file: `src/components/profile/ProfileEditDetailsSection.tsx`
- Modified: `src/pages/Profile.tsx` (import added, ~188 JSX lines replaced)

---

## 5. Per-PR Required Reports

### A7-3B-2a
- `A7_3B_2a_EXECUTION_REPORT.md`
- `A7_3B_2a_FINAL_VALIDATION_REPORT.md`

### A7-3B-2b
- `A7_3B_2b_EXECUTION_REPORT.md`
- `A7_3B_2b_FINAL_VALIDATION_REPORT.md`

---

## 6. Validation Requirements (All Phases)

| Check | Command | Expected result |
|---|---|---|
| Lint | `npm run lint` | 0 errors, 0 warnings |
| Type check | `npm run type-check` | 0 errors (run with `--noUnusedLocals`) |
| Security tests | `npm run test:security` | Pass |
| Privacy tests | `npm run test:privacy` | Pass (profile-privacy-control MUST pass) |
| Professionalization | `npm run test:professionalization` | Pass |
| Unit tests | `npm run test:unit` | 167/167 (or current count) pass |
| i18n | `npm run i18n:verify` | Pass |
| Build | `npm run build` | Success, no chunk regressions |
| Bundle check | `npm run check:bundle` | Pass |
| Smoke tests | `npm run test:smoke` (isolated) | 14/14 pass |

---

## 7. Rollback Strategy

### A7-3B-2a rollback
The extracted components introduce no behavioral change. If a regression is discovered post-merge:
1. `git revert <merge-commit>` on `main`
2. Redeploy via standard Vercel pipeline
3. The `Profile.tsx` reverts to containing the full dialog JSX inline

### A7-3B-2b rollback
Same approach. `Profile.tsx` reverts to containing the edit section inline. No data schema or API changes are involved.

---

## 8. Explicit Approval Gates

Each phase requires:

1. **Independent review report** approving the phase before implementation begins
2. **Explicit written authorization** from the user for each phase
3. **Post-implementation independent review** before push
4. **Pre-merge CI pass** (GitHub Actions quality gate)
5. **Vercel Preview pass** before merge authorization
6. **Post-merge CI pass** and **Vercel production health check** after merge

**A7-3B-2b cannot begin** until A7-3B-2a is merged and production-verified.

---

## 9. Protected Files (All Phases)

The following files must NEVER be modified during A7-3B-2:

| File | Protection |
|---|---|
| `src/pages/profile.utils.ts` | Never modify, never stage, never import |
| `_headers` | Never modify |
| `tests/profile-privacy-control.test.mjs` | Never modify |
| `package.json` | Never modify |
| `package-lock.json` | Never modify |
| All existing `A7_3B_*.md` reports | Never modify |
| All 5 Git stashes | Never drop or apply |

---

## 10. Scope Exclusions

A7-3B-2 explicitly excludes:

- Supabase schema, RLS policies, migrations, Edge Functions
- Environment variables
- `Settings.tsx` (privacy controls — owned by Settings)
- `src/pages/profile.utils.ts`
- `tests/profile-privacy-control.test.mjs`
- Any refactoring beyond the three listed candidates
- Moving query logic, mutation logic, or business rules into new components
- Creating new hooks, contexts, or service abstractions
- Dependency installation or updates
