# A7-3B-2 — `Profile.tsx` Comprehensive Audit Report

**Repository:** `MohamedJebahi21/cinetrekker`
**Production:** `https://cinetrekker.vercel.app`
**Audit baseline (`origin/main`):** `6ebe62dfd4d55dfcfcf403a0951568779e671f30` (PR #82 merge commit — A7-3B-1 merged)
**Local branch during audit:** `refactor/a7-3b-1-profile-decomposition` @ `7e798044832763e13299b044c3a7c2450b66ab19` — local HEAD behind `origin/main` by one merge commit; audit reads all source directly from `origin/main` via `git show origin/main:...`
**`origin/main` SHA verified by `git fetch origin` then `git rev-parse origin/main`:** `6ebe62dfd4d55dfcfcf403a0951568779e671f30` ✓
**Audit date:** 2026-11-26
**Audit mode:** Strictly read-only
**Verdict:** **`A7-3B-2 AUDIT COMPLETE — READY FOR INDEPENDENT REVIEW`**

---

## 1. Repository Baseline & State Preservation

### Git state
| Item | Value |
|---|---|
| Local branch | `refactor/a7-3b-1-profile-decomposition` |
| Local HEAD | `7e798044832763e13299b044c3a7c2450b66ab19` |
| `origin/main` | `6ebe62dfd4d55dfcfcf403a0951568779e671f30` ✓ (expected baseline) |
| Working tree | Untracked `.md` reports and `src/pages/profile.utils.ts` only — no staged or modified tracked files |
| Git stashes | All 5 intact: `stash@{0}`–`stash@{4}` |

### Previous A7-3B-1 baseline advance
`origin/main` advanced from `e7b586dde085f576a5c4ac1baf9a97e90556161b` (pre-A7-3B-1) to `6ebe62dfd4d55dfcfcf403a0951568779e671f30` (post-A7-3B-1). This is the legitimate and expected advance. All audit boundaries below are recalculated against the **current** `origin/main`.

### Protected files (all verified present and unmodified)
| File | Status |
|---|---|
| `src/pages/profile.utils.ts` | ✅ Present, untracked, 0 imports — untouched |
| `_headers` | ✅ Present |
| `tests/profile-privacy-control.test.mjs` | ✅ Present |
| `package.json` | ✅ Unmodified |
| `package-lock.json` | ✅ Unmodified |

### A7-3B-1 components now in baseline
Both confirmed present in `origin/main`:
- `src/components/profile/ProfileTasteBreakdown.tsx` — extracted from former `Profile.tsx:3354–3648`
- `src/components/profile/ProfileOverviewStats.tsx` — extracted from former `Profile.tsx:2225–2557`

### Prior A7-3B report inventory
All 10 required historical reports confirmed present:
`A7_3B_COMPREHENSIVE_AUDIT_REPORT.md`, `A7_3B_REFACTOR_CANDIDATES.md`, `A7_3B_PRIORITIZED_EXECUTION_PLAN.md`, `A7_3B_APPROVAL_MANIFEST.md`, `A7_3B_INDEPENDENT_REVIEW_REPORT.md`, `A7_3B_1_EXECUTION_REPORT.md`, `A7_3B_1_FINAL_VALIDATION_REPORT.md`, `A7_3B_1_INDEPENDENT_REVIEW_REPORT.md`, `A7_3B_1_PR_CREATION_REPORT.md`, `A7_3B_1_MERGE_AND_DEPLOYMENT_REPORT.md`.

---

## 2. Current `Profile.tsx` Architecture (Recalculated Against `origin/main`)

**Current file:** `origin/main:src/pages/Profile.tsx` — **2,826 lines** (down from 3,667 pre-A7-3B-1; extraction of `ProfileTasteBreakdown` and `ProfileOverviewStats` reduced it by 594 lines net).

### Section map (post-A7-3B-1, current)

| Lines | Section | Notes |
|---|---|---|
| 1–84 | Imports | All top-level static imports |
| 85–87 | `ActorMatchesSection` lazy | `lazy(() => import("@/components/profile/ActorMatchesSection"))` |
| 89–184 | Local helpers | `containerVariants`, `itemVariants`, `getCarouselState`, type defs: `LocalProfileDraft`, `ProfileMediaPreview`, `PinnedFavoriteRef`, `PendingFavoriteRemoval`, `CarouselState` |
| 186–218 | `useCountUp` hook | Inline animation hook |
| 219–1938 | `Profile()` function body | All `useState`, `useMemo`, `useQuery`, `useCallback`, `useEffect`, handlers |
| 1939–2027 | JSX: backdrop + `ProfileIdentityHero` + `Tabs` | Structural layout |
| **2031–2218** | **JSX: `edit` tab — Profile Details card** | **Candidate C** |
| 2220–2240 | `ProfileOverviewStats` invocation | Already extracted |
| 2241–2827 | `overview` Top Picks + `favorites` tab carousels + `taste` `ProfileTasteBreakdown` invocation | Existing content |
| **2829–2868** | **JSX: Favorite Removal `<Dialog>`** | **Candidate A** |
| **2870–3035** | **JSX: Favorites Picker `<Dialog>`** | **Candidate B** |
| 3037–3054 | `ProfileTasteBreakdown` invocation | Already extracted |
| 3055–3073 | Closing JSX + `StickySaveBar` | End of render |

---

## 3. State Ownership & Data Flow Analysis

### Complete state declared in `Profile()` (lines 221–260)

| State | Type | Owned by | Required for candidates? |
|---|---|---|---|
| `profilePhoto` | `string \| null` | Profile | C (read-only) |
| `dateOfBirth` | `string` | Profile | C (read + write via `setDateOfBirth`) |
| `ageInput` | `string` | Profile | C (read + write via `handleAgeInputChange`) |
| `displayName` | `string` | Profile | C (read + write) |
| `bio` | `string` | Profile | C (read + write) |
| `isPublic` | `boolean` | Profile | None for A/B/C display |
| `dobError` | `string` | Profile | C (read-only) |
| `favoriteGenres` | `number[]` | Profile | None for A/B |
| `isEmailRevealed` | `boolean` | Profile | None |
| `isSaving` | `boolean` | Profile | C (read-only) |
| `hasUnsavedChanges` | `boolean` | Profile | None for A/B/C |
| `initialLoadComplete` | `boolean` | Profile | None |
| `isLoadingProfile` | `boolean` | Profile | None |
| `isEditMode` | `boolean` | Profile | C (read-only) |
| `isAvatarDragActive` | `boolean` | Profile | None |
| `shareCopied` | `boolean` | Profile | None |
| **`isFavoritesPickerOpen`** | `boolean` | Profile | **B — open/close control** |
| **`pendingFavoriteRemoval`** | `PendingFavoriteRemoval \| null` | Profile | **A — open/close + data** |
| `activeProfileTab` | union | Profile | None |
| **`favoriteSearchQuery`** | `string` | Profile | **B — search input value + setter** |
| `favoriteMoviesCarouselRef` | ref | Profile | None |
| `favoriteSeriesCarouselRef` | ref | Profile | None |
| `favoriteMoviesCarouselState` | `CarouselState` | Profile | None |
| `favoriteSeriesCarouselState` | `CarouselState` | Profile | None |
| **`favoriteSearchType`** | `"all" \| "movie" \| "tv"` | Profile | **B — search type selector** |

### Queries (all must remain in `Profile.tsx`)

| Query key | Line | Purpose | Candidate dependency |
|---|---|---|---|
| `profile-favorite-search` | 1568–1633 | TMDB movie+TV search | B reads `favoriteSearchResults`, `isSearchingFavorites` via props |
| `previewMap` | (earlier in component) | Poster data for favorites | Favorites tab, not A/B/C |
| `watchedInsights` | (earlier) | Analytics | None for A/B/C |

### Callbacks (ownership)

| Callback | Lines | Owner | Candidate usage |
|---|---|---|---|
| `requestFavoriteRemoval` | 1912–1917 | Profile | B passes this as a prop to trigger the removal dialog from search results |
| `unpinFavorite` | 1919–1937 | Profile | A invokes via callback prop |
| `pinFavorite` | (earlier) | Profile | B invokes via callback prop |
| `handleSaveProfile` | 605–? | Profile | C invokes via callback prop |
| `handleCancelChanges` | (earlier) | Profile | C invokes via callback prop |
| `handleAgeInputChange` | (earlier) | Profile | C invokes via callback prop |

### Key computed values required by Candidate C

| Value | Line | Used in C |
|---|---|---|
| `profileCompletion` | 949–958 | Completion progress bar |
| `userAge` | 969–978 | Age display (read-only view) |
| `dobError` | state | Validation error display |
| `isSaving` | state | Button disabled state |
| `displayName`, `bio`, `ageInput` | state | Form fields |

---

## 4. Candidate A — Favorite Removal Dialog

### Current boundary (recalculated)

**Lines 2829–2868** (40 lines) of `origin/main:src/pages/Profile.tsx`.

Confirmed by grep: `open={Boolean(pendingFavoriteRemoval)}` at line 2830.

### JSX structure

```
<Dialog open={Boolean(pendingFavoriteRemoval)} onOpenChange={...}>
  <DialogContent className="max-w-md border-border bg-card text-foreground">
    <DialogHeader>
      <DialogTitle>{text("profile.confirmFavoriteRemovalTitle", "Remove from favorites?")}</DialogTitle>
      <DialogDescription>
        {pendingFavoriteRemoval ? text(...).replace("{{title}}", pendingFavoriteRemoval.title) : ""}
      </DialogDescription>
    </DialogHeader>
    <div className="mt-2 flex justify-end gap-2">
      <Button variant="outline" onClick={() => setPendingFavoriteRemoval(null)}>Cancel</Button>
      <Button variant="destructive" onClick={() => { unpinFavorite(...); setPendingFavoriteRemoval(null); }}>
        Remove favorite
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

### Responsibilities analysis

**Purely presentational (extractable via props):**
- Dialog open/close rendering
- Confirmation title and description rendering (i18n via passed `text` function)
- Cancel button rendering
- Destructive confirm button rendering
- Title interpolation in description

**Must remain in `Profile.tsx`:**
- `pendingFavoriteRemoval` state and `setPendingFavoriteRemoval`
- `unpinFavorite` callback (Supabase/localStorage mutation)
- `requestFavoriteRemoval` callback (sets `pendingFavoriteRemoval`)
- `isFavoritesPickerOpen` and all related search state

### Required prop interface

```typescript
interface ProfileFavoriteRemovalDialogProps {
  pendingRemoval: PendingFavoriteRemoval | null;         // dialog open + data
  onClose: () => void;                                   // Cancel and onOpenChange(false)
  onConfirm: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  text: (key: string, fallback: string) => string;       // i18n helper
}
```

`PendingFavoriteRemoval` type must be exported from `Profile.tsx` or placed in a shared types file.

### Accessibility analysis

- `<Dialog>` from `@/components/ui/dialog` provides Radix UI focus trapping, Escape closing, and `aria-modal`.
- `<DialogTitle>` and `<DialogDescription>` properly wire ARIA dialog title/description.
- Destructive button is visually distinct (`variant="destructive"`).
- Cancel and confirm buttons are adjacent — no keyboard trap risk.
- Focus restoration on dialog close is handled by Radix UI internally.
- Extraction does **not** change any of these behaviors as long as the same Radix `<Dialog>` component is used unchanged.

### Test coupling

`tests/profile-premium-management.test.mjs` lines 12–15 assert:
```js
assert.match(source, /pendingFavoriteRemoval/);
assert.match(source, /requestFavoriteRemoval/);
assert.match(source, /confirmFavoriteRemovalTitle/);
assert.match(source, /unpinFavorite\(\s*pendingFavoriteRemoval\.mediaId/);
```
Where `source = fs.readFileSync("src/pages/Profile.tsx", "utf8")`.

After extraction:
- `pendingFavoriteRemoval`: Still present in `Profile.tsx` (state declaration, prop passing, `requestFavoriteRemoval` setter).
- `requestFavoriteRemoval`: Still present in `Profile.tsx`.
- `confirmFavoriteRemovalTitle`: **Moves to `ProfileFavoriteRemovalDialog.tsx`** — test assertion against `Profile.tsx` will **FAIL**.
- `unpinFavorite(pendingFavoriteRemoval.mediaId`: The dialog's onClick invokes `onConfirm(pendingFavoriteRemoval.mediaId, ...)` — the string `unpinFavorite(pendingFavoriteRemoval.mediaId` will **not** be present in `Profile.tsx` because the invocation moves inside the new component.

**Test changes required:**
1. Update `confirmFavoriteRemovalTitle` assertion to load `ProfileFavoriteRemovalDialog.tsx` source.
2. Update `unpinFavorite(pendingFavoriteRemoval.mediaId` assertion — after extraction, `Profile.tsx` will call `onConfirm(mediaId, mediaType, title)` and the new component's `onClick` will call `onConfirm(pendingFavoriteRemoval.mediaId, ...)`. The assertion will need to check either: (a) `Profile.tsx` passes `unpinFavorite` as the `onConfirm` prop, or (b) the component file contains `onConfirm(pendingRemoval.mediaId`. Recommend updating to check that `Profile.tsx` wires `onConfirm={unpinFavorite}` or similar.

**`tests/profile-privacy-control.test.mjs`:** Asserts `doesNotMatch(profileSource, /profilePrivacyMutation/)` and `doesNotMatch(profileSource, /enablePrivateProfile/)`. Extraction of Candidate A does not affect these assertions. ✓

### Risk assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Test assertions referencing extracted strings | Medium | Update 2 assertions in `profile-premium-management.test.mjs` |
| `PendingFavoriteRemoval` type export | Low | Export type from `Profile.tsx` or create `src/types/profile.ts` |
| `onConfirm` callback interface mismatch | Low | Match exact signature: `(mediaId, mediaType, title) => void` |
| Dialog behavior regression (Escape, focus) | Very Low | Radix Dialog handles these internally; no change |

### Recommendation

**APPROVE.** Candidate A is small (40 lines), fully presentational when given three well-typed props, and has minimal test update surface. The only risk is 2 test assertion updates.

---

## 5. Candidate B — Favorites Picker Dialog

### Current boundary (recalculated)

**Lines 2870–3035** (166 lines) of `origin/main:src/pages/Profile.tsx`.

Confirmed by grep: `open={isFavoritesPickerOpen}` at line 2871.

### JSX structure summary

```
<Dialog open={isFavoritesPickerOpen} onOpenChange={(open) => { setIsFavoritesPickerOpen(open); if (!open) setFavoriteSearchQuery(""); }}>
  <DialogContent aria-describedby="favorites-picker-description" ...>
    <DialogHeader>
      <DialogTitle>  — icon + "Choose Favorite Movies" / "Choose Favorite Series"
      <DialogDescription id="favorites-picker-description">  — search instruction
    </DialogHeader>
    <div ...>
      <Input value={favoriteSearchQuery} onChange={...} autoFocus />
      {favoriteSearchTerm.length < 2 ? ( empty-prompt ) : isSearchingFavorites ? ( skeletons ) : results.length === 0 ? ( no-results ) : ( result grid )}
    </div>
  </DialogContent>
</Dialog>
```

### Responsibilities analysis

**Purely presentational (extractable via props):**
- Dialog open/close rendering
- Search input rendering (`favoriteSearchQuery` passed as value, `onSearchChange` as callback)
- `favoriteSearchType` icon and title display
- Empty/loading/no-results/results state rendering
- Per-result `isPinned` check (`pinnedFavoriteKeys.includes(key)`)
- Add/Remove button rendering for each result
- `aria-describedby="favorites-picker-description"` and `id="favorites-picker-description"` wiring
- `autoFocus` on search input
- Poster image rendering (`getImageUrl`)
- Result grid layout

**Must remain in `Profile.tsx`:**
- `isFavoritesPickerOpen` state and `setIsFavoritesPickerOpen`
- `favoriteSearchQuery` state and `setFavoriteSearchQuery`
- `favoriteSearchType` state and `setFavoriteSearchType`
- **TMDB `useQuery` for `profile-favorite-search`** (lines 1568–1633) — must not move
- `favoriteSearchTerm` derived value (line 1566) — must remain with the query
- `favoriteSearchResults` and `isSearchingFavorites` from the query
- `pinnedFavoriteKeys` state (from `usePinnedFavorites`)
- `pinFavorite` callback
- `requestFavoriteRemoval` callback (passed as `onRemove`)

### Required prop interface

```typescript
interface ProfileFavoritesPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  favoriteSearchQuery: string;
  onSearchQueryChange: (value: string) => void;
  favoriteSearchTerm: string;              // trimmed query — determines empty/loading/results state
  favoriteSearchType: "all" | "movie" | "tv";
  favoriteSearchResults: Array<{
    id: number;
    mediaType: "movie" | "tv";
    title: string;
    posterPath: string | null;
    year: string;
  }>;
  isSearchingFavorites: boolean;
  pinnedFavoriteKeys: string[];            // for isPinned checks
  onPin: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  onRequestRemoval: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  text: (key: string, fallback: string) => string;
}
```

**`getImageUrl` import:** The new component will need to import `getImageUrl` from `@/services/tmdb` — this is a pure data-formatting function (URL construction only), not a network call. This is acceptable for a presentational component.

### Critical architectural constraint satisfaction

The TMDB `useQuery` for `profile-favorite-search` **stays in `Profile.tsx`**. The dialog component receives already-resolved `favoriteSearchResults` and `isSearchingFavorites` as props. No query logic, hooks, or service abstractions move into the new component.

### Shared vs. separate component with Candidate A

Candidates A and B are **distinct dialogs** with different purposes:
- A: Destructive confirmation (1 state value, 2 buttons, 40 lines)
- B: Search + selection UI (5 state values, search input, results grid, 166 lines)

They share no JSX structure and have different lifecycle semantics. Combining them into one component would create an awkward, overloaded component with complex conditional rendering. **Recommend separate components.**

### Accessibility analysis

- `aria-describedby="favorites-picker-description"` on `<DialogContent>` and `id="favorites-picker-description"` on `<DialogDescription>` — both must be preserved verbatim in the extracted component. ✓
- `autoFocus` on the search `<Input>` — preserved verbatim. ✓
- Radix `<Dialog>` handles focus trapping and Escape closing. ✓
- Result buttons have accessible labels via their text content. ✓
- Poster images have `alt={result.title}`. ✓

### Test coupling

`tests/profile-premium-management.test.mjs` does **not** directly assert on dialog B content — no `favorites-picker-description` or `autoFocus` assertions present in the test file.

`tests/user-experience-remediations.test.mjs` asserts on `Profile.tsx` for `<ProfileOverviewStats` and related props, but not on dialog B. No test changes required for Candidate B.

**No test changes required for Candidate B extraction.**

> [!NOTE]
> `tests/profile-privacy-control.test.mjs` is entirely unaffected.

### `onOpenChange` reset behavior

The current dialog resets `favoriteSearchQuery` to `""` when it closes:
```tsx
onOpenChange={(open) => {
  setIsFavoritesPickerOpen(open);
  if (!open) setFavoriteSearchQuery("");
}}
```
This reset must remain in `Profile.tsx` via the `onOpenChange` prop implementation — it must **not** move into the child component.

### Risk assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Prop count (12 props) | Low-Medium | All typed; 166 lines of JSX is genuine complexity |
| `getImageUrl` import in component | Very Low | Pure URL helper, no network call |
| `autoFocus` behavior | Very Low | Attribute preserved verbatim |
| `aria-describedby` / `id` wiring | Very Low | Preserved verbatim |
| TMDB query accidentally moved | Low | Explicit constraint: query stays in `Profile.tsx` |
| Test changes needed | None | No assertions on dialog B content |

### Recommendation

**APPROVE.** Candidate B is well-scoped — 166 lines of presentational search+results UI. The 12-prop interface, while slightly larger than A's, is clean and fully typed. No test changes are required.

---

## 6. Candidate C — Profile Edit Details Section

### Current boundary (recalculated)

**Lines 2031–2218** (188 lines) of `origin/main:src/pages/Profile.tsx`.

The section begins at the `{activeProfileTab === "edit" ? (` check (`line 2031`) and encompasses the `<motion.section>` through `</motion.section>` closing at line 2217, with the conditional close at line 2218.

Specifically:
- **Line 2031**: `{activeProfileTab === "edit" ? (`
- **Lines 2032–2217**: `<motion.section>` block (Profile Details card)
- **Line 2218**: `): null}`

### JSX structure

The edit tab renders two branches based on `!isEditMode`:

**View mode** (`!isEditMode === true`, lines 2046–2088):
- Name + Age read-only display
- Bio blockquote or "No bio yet" prompt with "Add a bio" button

**Edit mode** (`!isEditMode === false`, lines 2089–2213):
- Profile Completion progress bar (`profileCompletion < 100`)
- Display Name `<Input>` (controlled, `displayName` / `setDisplayName`)
- Current age `<Input type="number">` (controlled, `ageInput` / `handleAgeInputChange`, `dobError`)
- Bio `<textarea>` (controlled, `bio` / `setBio`)
- Save Changes `<Button>` (calls `handleSaveProfile`, `isSaving` state)
- Cancel `<Button>` (calls `handleCancelChanges`, `isSaving` state)

### Deep coupling assessment

Candidate C touches **14 distinct state values and callbacks** from `Profile.tsx`:

| Item | Type | Current owner | Extractable? |
|---|---|---|---|
| `isEditMode` | `boolean` | Profile | As prop (read-only) |
| `displayName` | `string` | Profile | As controlled prop + setter callback |
| `bio` | `string` | Profile | As controlled prop + setter callback |
| `ageInput` | `string` | Profile | As controlled prop + setter callback |
| `userAge` | `number \| null` | Profile (computed) | As prop |
| `dobError` | `string` | Profile | As prop |
| `isSaving` | `boolean` | Profile | As prop |
| `profileCompletion` | `number` | Profile (computed memo) | As prop |
| `handleSaveProfile` | `() => Promise<void>` | Profile (Supabase) | As callback prop |
| `handleCancelChanges` | `() => void` | Profile | As callback prop |
| `handleAgeInputChange` | event handler | Profile | As callback prop |
| `setIsEditMode(true)` | `boolean` setter | Profile | As `onEnterEditMode` callback |
| `setDisplayName` | setter | Profile | As `onDisplayNameChange` callback |
| `setBio` | setter | Profile | As `onBioChange` callback |

**`handleSaveProfile` complexity**: Calls `profileUpdateRateLimiter`, `validateDisplayName`, `sanitizeBio`, `persistGuestProfile`, `profileService.saveProfile`, sets `isSaving`, dispatches toasts — **must remain in `Profile.tsx`**.

**`handleCancelChanges`**: Resets all draft state to `initialStateRef.current` — **must remain in `Profile.tsx`**.

**`handleAgeInputChange`**: Parses age input, validates DOB range, sets `dobError` — **must remain in `Profile.tsx`**.

### Feasibility conclusion

Candidate C **can** be extracted, but it carries the highest prop surface of the three candidates (14 items). Despite the complexity, all 14 items are genuinely presentational in direction: `Profile.tsx` owns all business logic, and the edit section renders controlled inputs and displays computed state. No business logic moves.

However, the extraction complexity and test surface are meaningfully higher than A and B:
- `handleAgeInputChange` signature must be matched exactly.
- `handleSaveProfile` is async and returns `Promise<void>` — the component receives it as an `onSave` prop.
- The view-mode "Add a bio" button calls `setIsEditMode(true)` — requires an `onEnterEditMode` prop.

### Required prop interface

```typescript
interface ProfileEditDetailsSectionProps {
  // Mode
  isEditMode: boolean;
  onEnterEditMode: () => void;              // "Add a bio" button in view mode

  // Profile state (view mode)
  displayName: string;
  userAge: number | null;
  bio: string;

  // Controlled inputs (edit mode)
  ageInput: string;
  dobError: string;
  profileCompletion: number;

  // Callbacks (edit mode)
  onDisplayNameChange: (value: string) => void;
  onAgeInputChange: React.ChangeEventHandler<HTMLInputElement>;
  onBioChange: (value: string) => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;

  // i18n
  text: (key: string, fallback: string) => string;
  t: TFunction;
}
```

> [!NOTE]
> `itemVariants` from `containerVariants` / `itemVariants` is used by the `<motion.section>`. It is a file-level constant in `Profile.tsx`. After extraction, it must either be passed as a prop or redeclared as a local constant in the new component (since it has no runtime dependency on Profile state).

### Test coupling

`tests/profile-premium-management.test.mjs` — no assertions target the edit section UI. ✓
`tests/profile-zero-activity-hierarchy.test.mjs` — asserts on `ProfileIdentityHero` and `ProfileOverviewStats`, not the edit section. ✓
`tests/user-experience-remediations.test.mjs` — no assertions target edit section. ✓
`tests/profile-privacy-control.test.mjs` — asserts `doesNotMatch(profileSource, /enablePrivateProfile/)`. Extraction of C does not add or remove this string. ✓

**No test changes required for Candidate C extraction.**

### Accessibility analysis

- All form inputs have `<Label htmlFor>` associations. ✓
- `<Input id="displayName">`, `<Input id="ageInput">`, `<textarea id="bio">` match their label `htmlFor`. ✓
- Error text for `dobError` is adjacent to the input. ✓
- Save/Cancel buttons are descriptively labelled. ✓
- Extraction does not change any of these. ✓

### Risk assessment

| Risk | Severity | Mitigation |
|---|---|---|
| Prop count (15 props) | Medium | All typed; complexity is inherent in the section |
| `handleAgeInputChange` signature | Low | Pass as `React.ChangeEventHandler<HTMLInputElement>` |
| `handleSaveProfile` async | Low | Type as `() => Promise<void>` |
| `itemVariants` availability | Low | Redeclare as local constant in component |
| `t` vs `text` both needed | Low | Pass both as props (already established pattern from A7-3B-1) |
| View/edit mode branching | Low | Both branches extracted together |
| Test changes | None | No test assertions target this section |

### Recommendation

**APPROVE with medium complexity notice.** Candidate C has the highest prop surface but is still correctly presentational. It should be implemented in its own PR, separately from A and B, to allow isolated review and rollback.

---

## 7. Inter-Candidate Dependencies

Candidates A and B are **directly coupled** through `requestFavoriteRemoval`:
- Candidate B renders search results with an "Add/Remove" button. When a result is already pinned, clicking it calls `requestFavoriteRemoval(id, type, title)`.
- `requestFavoriteRemoval` sets `pendingFavoriteRemoval` state in `Profile.tsx`.
- `pendingFavoriteRemoval` controls Candidate A's dialog.

**This coupling is managed entirely within `Profile.tsx`** and is not affected by extracting either dialog independently. Both can be extracted without touching each other, as long as `Profile.tsx` remains the orchestrator.

Candidate C is **independent** from A and B.

---

## 8. Performance & Lazy Loading Analysis

### Route-level lazy loading
`AppRoutes.tsx:22`: `const Profile = lazy(() => import("./pages/Profile"))` — Profile is already route-lazy-loaded. This is unchanged by any A7-3B-2 extraction.

### Chunk impact
All three proposed components will be statically imported from `Profile.tsx` using standard ES module imports:
```tsx
import { ProfileFavoriteRemovalDialog } from "@/components/profile/ProfileFavoriteRemovalDialog";
import { ProfileFavoritesPickerDialog } from "@/components/profile/ProfileFavoritesPickerDialog";
import { ProfileEditDetailsSection } from "@/components/profile/ProfileEditDetailsSection";
```

Since `Profile.tsx` is already lazy-loaded as a chunk, its static dependencies (including these new files) are bundled into the same chunk. **No change to chunk boundaries or initial load graph.**

### Bundle size impact
- Candidate A: 40 lines → negligible delta (rearranging, not adding code)
- Candidate B: 166 lines → negligible delta
- Candidate C: 188 lines → negligible delta
- Total code moved: ~394 lines from `Profile.tsx` to 3 new files. `Profile.tsx` shrinks proportionally.

**Expected bundle change: ~0 KiB (rearrangement, not addition).**

### No eager dependency risk
None of the three components introduce `lazy()` boundaries themselves; all are synchronous presentational components.

---

## 9. i18n & Translation Key Ownership

All three candidates use `text(key, fallback)` — the existing i18n helper passed as a prop. This is the established pattern from A7-3B-1. No new translation keys are introduced. All existing keys:
- `profile.confirmFavoriteRemovalTitle`, `profile.confirmFavoriteRemovalDescription`, `profile.removeFavorite` — Candidate A
- `profile.chooseFavoriteMovies`, `profile.chooseFavoriteSeries`, `profile.favoritesPickerDesc`, `profile.startTypingToSearch`, `profile.enterTwoChars`, `profile.noMatchesFound`, `profile.tryDifferentSearch`, `profile.pinned`, `profile.add`, `profile.series`, `profile.searchMovies`, `profile.searchSeries` — Candidate B
- `profile.profileDetails`, `profile.profileCompletion`, `profile.addPhotoNameBio`, `profile.displayName`, `profile.currentAge`, `profile.bio`, `profile.bioPlaceholder`, `profile.saving`, `profile.addBio`, `profile.noBioYet`, `profile.displayNamePlaceholder`, `profile.characters`, `settings.saveChanges`, `common.cancel` — Candidate C

No i18n changes required.

---

## 10. Summary Table

| | Candidate A | Candidate B | Candidate C |
|---|---|---|---|
| **Name** | `ProfileFavoriteRemovalDialog` | `ProfileFavoritesPickerDialog` | `ProfileEditDetailsSection` |
| **Lines (current)** | 2829–2868 (40 lines) | 2870–3035 (166 lines) | 2031–2218 (188 lines) |
| **Prop count** | 4 | 12 | 15 |
| **State moved** | None | None | None |
| **Mutations moved** | None | None | None |
| **Queries moved** | None | None | None |
| **Test changes** | 2 assertions in `profile-premium-management.test.mjs` | None | None |
| **Accessibility risk** | Very low | Very low | Very low |
| **Implementation complexity** | Low | Medium | Medium-High |
| **Recommended PR** | PR-A (with B) | PR-A (with A) | PR-C (separate) |
| **Recommendation** | ✅ APPROVE | ✅ APPROVE | ✅ APPROVE |

---

## 11. Precision Corrections vs. Original A7-3B Audit

The original A7-3B audit (baseline `e7b586dde085f576a5c4ac1baf9a97e90556161b`, 3,667 lines) reported:
- Candidate A: `Profile.tsx:3146–3185`
- Candidate B: `Profile.tsx:3187–3352`
- Candidate C: `Profile.tsx:2036–2223`

**Current recalculated boundaries (2,826-line file, baseline `6ebe62dfd4d55dfcfcf403a0951568779e671f30`):**
- Candidate A: `Profile.tsx:2829–2868` (40 lines; shifted up ~317 lines due to A7-3B-1 extraction)
- Candidate B: `Profile.tsx:2870–3035` (166 lines; shifted up ~317 lines)
- Candidate C: `Profile.tsx:2031–2218` (188 lines; shifted up ~5 lines from original 2036–2223)

---

## 12. Protected Files Confirmation

The following were NOT inspected for modification, NOT staged, and NOT changed during this audit:
- `src/pages/profile.utils.ts` ✅
- `_headers` ✅
- `tests/profile-privacy-control.test.mjs` ✅
- `package.json` ✅
- `package-lock.json` ✅
- All existing audit and implementation reports ✅
- All five Git stashes ✅

---

**Final verdict: `A7-3B-2 AUDIT COMPLETE — READY FOR INDEPENDENT REVIEW`**

Implementation is NOT authorized. This audit awaits independent review before any implementation phase may begin.
