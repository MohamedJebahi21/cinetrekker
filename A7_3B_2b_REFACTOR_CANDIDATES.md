# A7-3B-2b — Refactor Candidate Specification

**Audit baseline:** `origin/main` @ `2042e48c2476811ce096809cce2e69f1595f3714`
**Source file:** `src/pages/Profile.tsx` (`2,886` lines)
**Audit date:** 2026-11-26

---

## Candidate C — `ProfileEditDetailsSection`

### Exact source boundary
- **File:** `src/pages/Profile.tsx`
- **Lines:** `2025–2212` (`188` lines)
- **Start landmark (`2025`):** `{activeProfileTab === "edit" ? (`
- **Section container (`2026–2029`):** `<motion.section variants={itemVariants} id="profile-details" className="mb-2">`
- **End landmark (`2212`):** `) : null}`

### Destination
`src/components/profile/ProfileEditDetailsSection.tsx`

### Responsibilities extracted
- Section header (`Profile Details` + `<User />` icon)
- View-mode summary (`!isEditMode`): Display Name tile, Age tile (`userAge !== null`), Bio `<blockquote>` or dashed empty-bio prompt with `"Add a bio"` button (`onEnterEditMode`)
- Edit-mode form (`isEditMode`): Profile Completion `<Progress>` card (`profileCompletion < 100`), Display Name `<Input>` + char counter, Current Age `<Input>` + `dobError`, Bio `<textarea>` + char counter, Save Changes & Cancel `<Button>` controls

### Responsibilities retained in `Profile.tsx`
- Active tab conditional (`activeProfileTab === "edit"`)
- `initialStateRef`, `hasChanges()`, `hasUnsavedChanges`, and `<StickySaveBar>`
- `handleSaveProfile` (`profileUpdateRateLimiter`, `validateDisplayName`, `sanitizeBio`, `persistGuestProfile`, `profileService.saveProfile`, toasts)
- `handleCancelChanges`, `handleAgeInputChange`
- `profileCompletion` and `userAge` `useMemo` computations
- `displayName`, `ageInput`, `dobError`, `bio`, `isEditMode`, `isSaving` state

---

## Complete Typed Prop Interface (17 props)

| Prop | Type | Category | Required | Purpose |
|---|---|---|---|---|
| `itemVariants` | `Variants` | Presentation | Yes | Framer Motion variants for `<motion.section>` |
| `isEditMode` | `boolean` | State | Yes | Switches between read-only view and edit form |
| `onEnterEditMode` | `() => void` | Callback | Yes | Sets `isEditMode(true)` from `"Add a bio"` button |
| `displayName` | `string` | State | Yes | Display name value (view + controlled input) |
| `userAge` | `number \| null` | Derived | Yes | Computed age shown in view mode |
| `bio` | `string` | State | Yes | Biography text (view + controlled textarea) |
| `ageInput` | `string` | State | Yes | Controlled age input string |
| `dobError` | `string` | State | Yes | Validation error message for age input |
| `profileCompletion` | `number` | Derived | Yes | Completion percentage (`0–100`) |
| `isSaving` | `boolean` | State | Yes | Disables Save/Cancel and shows spinner |
| `onDisplayNameChange` | `(value: string) => void` | Callback | Yes | Updates `displayName` in `Profile.tsx` |
| `onAgeInputChange` | `ChangeEventHandler<HTMLInputElement>` | Callback | Yes | Invokes `handleAgeInputChange` in `Profile.tsx` |
| `onBioChange` | `(value: string) => void` | Callback | Yes | Updates `bio` in `Profile.tsx` |
| `onSave` | `() => Promise<void>` | Callback | Yes | Invokes `handleSaveProfile` in `Profile.tsx` |
| `onCancel` | `() => void` | Callback | Yes | Invokes `handleCancelChanges` in `Profile.tsx` |
| `text` | `(key: string, fallback: string) => string` | i18n helper | Yes | Humanized UI translation helper |
| `t` | `TFunction` | i18n helper | Yes | Direct `i18next` translator (`agePlaceholder`, `saveChanges`, `cancel`) |

```typescript
import type { ChangeEventHandler } from "react";
import type { Variants } from "framer-motion";
import type { TFunction } from "i18next";

export interface ProfileEditDetailsSectionProps {
  itemVariants: Variants;
  isEditMode: boolean;
  onEnterEditMode: () => void;
  displayName: string;
  userAge: number | null;
  bio: string;
  ageInput: string;
  dobError: string;
  profileCompletion: number;
  isSaving: boolean;
  onDisplayNameChange: (value: string) => void;
  onAgeInputChange: ChangeEventHandler<HTMLInputElement>;
  onBioChange: (value: string) => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
  text: (key: string, fallback: string) => string;
  t: TFunction;
}
```
