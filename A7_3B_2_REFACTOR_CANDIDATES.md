# A7-3B-2 — Refactor Candidates

**Audit baseline:** `origin/main` @ `6ebe62dfd4d55dfcfcf403a0951568779e671f30`
**Source file:** `src/pages/Profile.tsx` (2,826 lines on `origin/main`)
**Audit date:** 2026-11-26
**Mode:** Read-only audit

---

## Candidate A — `ProfileFavoriteRemovalDialog`

### Source boundary (recalculated against current `origin/main`)

**File:** `src/pages/Profile.tsx`
**Lines:** `2829–2868` (40 lines)
**Landmark:** `open={Boolean(pendingFavoriteRemoval)}` at line 2830

### Destination

`src/components/profile/ProfileFavoriteRemovalDialog.tsx`

### Extracted responsibilities

- Render `<Dialog>` with `open={Boolean(pendingRemoval)}` and `onOpenChange` handler
- Render `<DialogHeader>` with confirmation title and description including title interpolation
- Render Cancel button (calls `onClose`)
- Render destructive Remove button (calls `onConfirm(pendingRemoval.mediaId, pendingRemoval.mediaType, pendingRemoval.title)` then `onClose`)
- i18n strings: `profile.confirmFavoriteRemovalTitle`, `profile.confirmFavoriteRemovalDescription`, `profile.removeFavorite`, `common.cancel`

### Responsibilities retained in `Profile.tsx`

- `pendingFavoriteRemoval` state and `setPendingFavoriteRemoval` setter
- `requestFavoriteRemoval` callback (sets `pendingFavoriteRemoval`)
- `unpinFavorite` callback (Supabase + localStorage mutation)
- Wiring `onConfirm={unpinFavorite}` and `onClose={() => setPendingFavoriteRemoval(null)}`

### Typed prop interface

```typescript
// File: src/components/profile/ProfileFavoriteRemovalDialog.tsx

type PendingFavoriteRemoval = {
  mediaId: number;
  mediaType: "movie" | "tv";
  title: string;
};

interface ProfileFavoriteRemovalDialogProps {
  /** Controls dialog open state and provides the title for description interpolation. */
  pendingRemoval: PendingFavoriteRemoval | null;
  /** Called when the user cancels or dismisses the dialog. */
  onClose: () => void;
  /** Called when the user confirms removal. Profile.tsx wires this to unpinFavorite(). */
  onConfirm: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  /** i18n text helper passed from Profile.tsx. */
  text: (key: string, fallback: string) => string;
}
```

### Required imports in new component

```typescript
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
```

### Usage in `Profile.tsx` after extraction

```tsx
import { ProfileFavoriteRemovalDialog } from "@/components/profile/ProfileFavoriteRemovalDialog";

// In JSX (replaces lines 2829–2868):
<ProfileFavoriteRemovalDialog
  pendingRemoval={pendingFavoriteRemoval}
  onClose={() => setPendingFavoriteRemoval(null)}
  onConfirm={unpinFavorite}
  text={text}
/>
```

### Tests requiring update

**`tests/profile-premium-management.test.mjs`** — 2 assertions must be updated:

| Current assertion | Current source | Action |
|---|---|---|
| `assert.match(source, /confirmFavoriteRemovalTitle/)` | `Profile.tsx` | Move assertion to `ProfileFavoriteRemovalDialog.tsx` source |
| `assert.match(source, /unpinFavorite\(\s*pendingFavoriteRemoval\.mediaId/)` | `Profile.tsx` | Replace with assertion that `Profile.tsx` passes `onConfirm={unpinFavorite}` and new component contains `onConfirm\(pendingRemoval\.mediaId` |

The other two assertions in this test block remain unchanged:
- `assert.match(source, /pendingFavoriteRemoval/)` — still present in `Profile.tsx` ✓
- `assert.match(source, /requestFavoriteRemoval/)` — still present in `Profile.tsx` ✓

### Type export requirement

`PendingFavoriteRemoval` must be exported from `Profile.tsx`:
```typescript
export type PendingFavoriteRemoval = PinnedFavoriteRef & { title: string; };
```
Or moved to a shared types location. The simplest approach is to export it from `Profile.tsx` using the existing definition.

---

## Candidate B — `ProfileFavoritesPickerDialog`

### Source boundary (recalculated against current `origin/main`)

**File:** `src/pages/Profile.tsx`
**Lines:** `2870–3035` (166 lines)
**Landmark:** `open={isFavoritesPickerOpen}` at line 2871

### Destination

`src/components/profile/ProfileFavoritesPickerDialog.tsx`

### Extracted responsibilities

- Render `<Dialog>` with `open` and `onOpenChange` props
- Render `<DialogContent aria-describedby="favorites-picker-description">`
- Render `<DialogHeader>` with type-aware icon, title, and `<DialogDescription id="favorites-picker-description">`
- Render search `<Input>` with `autoFocus`, `value`, `onChange`, and type-aware placeholder
- Render four states: prompt (`favoriteSearchTerm.length < 2`), skeleton grid (loading), no-results, results grid
- Per-result: poster `<Image>`, title, media type + year, Pin/Remove button
- `isPinned` check (`pinnedFavoriteKeys.includes(key)`)
- i18n strings: all `profile.chooseFavorite*`, `profile.favoritesPickerDesc`, `profile.startTypingToSearch`, `profile.enterTwoChars`, `profile.noMatchesFound`, `profile.tryDifferentSearch`, `profile.pinned`, `profile.add`, `profile.series`, `profile.searchMovies`, `profile.searchSeries`, `watchHistory.mediaTypeMovie`, `common.movies`, `common.tvShows`

### Responsibilities retained in `Profile.tsx`

- `isFavoritesPickerOpen` state (`setIsFavoritesPickerOpen`)
- `favoriteSearchQuery` state (`setFavoriteSearchQuery`)
- `favoriteSearchType` state (`setFavoriteSearchType`)
- `favoriteSearchTerm` derived value (line 1566: `favoriteSearchQuery.trim()`)
- `useQuery` for `profile-favorite-search` (lines 1568–1633) — **must not move**
- `favoriteSearchResults` and `isSearchingFavorites` from query
- `pinnedFavoriteKeys` state from `usePinnedFavorites`
- `pinFavorite` callback
- `requestFavoriteRemoval` callback (passed as `onRequestRemoval`)
- `onOpenChange` reset: `if (!open) setFavoriteSearchQuery("")` — implemented in `Profile.tsx`'s `onOpenChange` handler before passing `open` down

### Typed prop interface

```typescript
// File: src/components/profile/ProfileFavoritesPickerDialog.tsx

type FavoriteSearchResult = {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  posterPath: string | null;
  year: string;
};

interface ProfileFavoritesPickerDialogProps {
  /** Controls dialog open state. */
  open: boolean;
  /** Called when the dialog requests an open/close state change. Profile.tsx resets search query when open becomes false. */
  onOpenChange: (open: boolean) => void;
  /** Current search input value (controlled). */
  favoriteSearchQuery: string;
  /** Called on search input change. */
  onSearchQueryChange: (value: string) => void;
  /** Trimmed search query — drives empty/loading/results display. */
  favoriteSearchTerm: string;
  /** Search type filter (all / movie / tv). */
  favoriteSearchType: "all" | "movie" | "tv";
  /** Resolved search results from Profile.tsx's useQuery. */
  favoriteSearchResults: FavoriteSearchResult[];
  /** Whether the TMDB query is fetching. */
  isSearchingFavorites: boolean;
  /** Pinned favorite keys for isPinned detection. */
  pinnedFavoriteKeys: string[];
  /** Called when the user pins a new favorite. */
  onPin: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  /** Called when the user wants to remove a pinned favorite (triggers Candidate A dialog). */
  onRequestRemoval: (mediaId: number, mediaType: "movie" | "tv", title: string) => void;
  /** i18n text helper. */
  text: (key: string, fallback: string) => string;
}
```

### Required imports in new component

```typescript
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Image } from "@/components/ui/Image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Film, Sparkles, Search, Check, Plus } from "lucide-react";
import { getImageUrl } from "@/services/tmdb";   // pure URL construction, no network call
```

### Usage in `Profile.tsx` after extraction

```tsx
import { ProfileFavoritesPickerDialog } from "@/components/profile/ProfileFavoritesPickerDialog";

// In JSX (replaces lines 2870–3035):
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

### Tests requiring update

**None.** No test assertions in the test suite target dialog B content, `isFavoritesPickerOpen`, `favorites-picker-description`, or `autoFocus`.

---

## Candidate C — `ProfileEditDetailsSection`

### Source boundary (recalculated against current `origin/main`)

**File:** `src/pages/Profile.tsx`
**Lines:** `2031–2218` (188 lines)
**Landmarks:**
- Start: `{activeProfileTab === "edit" ? (` at line 2031
- Conditional wrapper: `<motion.section ... id="profile-details">` at line 2032
- End: `): null}` at line 2218

### Destination

`src/components/profile/ProfileEditDetailsSection.tsx`

### Extracted responsibilities

**View mode** (when `!isEditMode`):
- Display Name and Age read-only tiles
- Bio blockquote or "No bio yet" prompt with "Add a bio" button

**Edit mode** (when `isEditMode`):
- Profile Completion progress bar (when `profileCompletion < 100`)
- Display Name `<Input>` (controlled)
- Current Age `<Input type="number">` (controlled, with validation error)
- Bio `<textarea>` (controlled, character count)
- Save Changes `<Button>` (async, shows spinner during `isSaving`)
- Cancel `<Button>`

The `<motion.section>` wrapper and `<Card>` layout are included in the extracted section.

### Responsibilities retained in `Profile.tsx`

- `initialStateRef` and dirty-state tracking
- `hasChanges()` computation
- `handleSaveProfile` (rate limiting, validation, Supabase write, localStorage fallback)
- `handleCancelChanges` (resets all state to initialStateRef snapshot)
- `handleAgeInputChange` (parses input, validates DOB range, sets `dobError`)
- `profileCompletion` `useMemo`
- `userAge` `useMemo`
- `parsedDob` `useMemo`
- `setDisplayName`, `setBio`, `setIsEditMode` setters
- `profileUpdateRateLimiter`
- `profileService.saveProfile`
- `persistGuestProfile`
- Supabase profile persistence
- Guest localStorage fallback

### Typed prop interface

```typescript
// File: src/components/profile/ProfileEditDetailsSection.tsx
import type { Variants } from "framer-motion";
import type { TFunction } from "i18next";

interface ProfileEditDetailsSectionProps {
  // Motion
  itemVariants: Variants;

  // Mode control
  isEditMode: boolean;
  /** Called when user clicks "Add a bio" in view mode. Sets isEditMode(true) in Profile.tsx. */
  onEnterEditMode: () => void;

  // View-mode display values
  displayName: string;
  userAge: number | null;
  bio: string;

  // Edit-mode controlled values
  ageInput: string;
  dobError: string;
  profileCompletion: number;
  isSaving: boolean;

  // Edit-mode callbacks
  onDisplayNameChange: (value: string) => void;
  onAgeInputChange: React.ChangeEventHandler<HTMLInputElement>;
  onBioChange: (value: string) => void;
  /** Async save handler. Must remain in Profile.tsx (rate limit, validation, Supabase). */
  onSave: () => Promise<void>;
  onCancel: () => void;

  // i18n
  text: (key: string, fallback: string) => string;
  t: TFunction;
}
```

### `itemVariants` handling

`itemVariants` is a file-level constant in `Profile.tsx` (lines 97–103). Two options:
1. **Pass as prop** (consistent with existing A7-3B-1 pattern — `ProfileTasteBreakdown` and `ProfileOverviewStats` receive `itemVariants` as a prop). ✅ Recommended.
2. Redeclare as a local constant in `ProfileEditDetailsSection.tsx`.

The existing pattern (props) is recommended for consistency.

### Required imports in new component

```typescript
import { motion } from "framer-motion";
import { User, CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
```

### Usage in `Profile.tsx` after extraction

```tsx
import { ProfileEditDetailsSection } from "@/components/profile/ProfileEditDetailsSection";

// In JSX (replaces lines 2031–2218):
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

### Tests requiring update

**None.** No test file asserts on the edit section content.

---

## Shared vs. Separate: Final Recommendation

| Comparison | Decision |
|---|---|
| A + B share JSX structure | No — completely different dialog types |
| A + B share state | Only indirectly via `requestFavoriteRemoval` → `pendingFavoriteRemoval`; orchestration stays in Profile.tsx |
| A + B in same PR | Yes — small combined risk; both approved |
| C in separate PR | Yes — higher complexity, independent review beneficial |
