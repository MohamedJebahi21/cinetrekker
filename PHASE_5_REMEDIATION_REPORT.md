# Phase 5: Browser QA Remediation & Performance Optimization Report

**Branch:** `main` (`0a0e561` + Phase 2 & Phase 5 remediations)  
**Environment:** Local Vite dev (`http://localhost:8080/`) + Production preview (`http://127.0.0.1:4173/`)  
**Date:** 2026-11-25

---

## 1. Defects Resolved & Root Causes

### `DEF-01` — Global Footer TMDB Attribution Logo (`ERR_BLOCKED_BY_ORB`)
- **Root Cause:** `src/components/Footer.tsx` hotlinked `https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-...svg`, which Chromium/Edge blocked with `net::ERR_BLOCKED_BY_ORB` across all 43 routes.
- **Fix:** Stored the official TMDB `blue_short` attribution SVG locally at `public/tmdb-logo.svg` (2,065 bytes) and updated `Footer.tsx` to reference `/tmdb-logo.svg` while preserving alt text and proportions.
- **Verification:** `footerImgs[1]` now reports `src: "http://localhost:8080/tmdb-logo.svg"`, `complete: true`, `naturalWidth: 300`, with **0 broken images across all 43 routes**.

### `DEF-02` — Broken Quick Start Posters (`Welcome to CineTrekker`)
- **Root Cause:** `src/components/OnboardingQuickStart.tsx` used 3 stale hardcoded TMDB poster paths (`The Last of Us`, `Spirited Away`, `True Detective`) and had no `onError` fallback.
- **Fix:**
  - Updated the 3 poster paths to verified live TMDB paths (`/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg`, `/jUo8cNmU400WtZiJss45HNXlQ2e.jpg`, `/cuV2O5ZyDLHSOWzg3nLVljp1ubw.jpg`).
  - Switched image URL construction to `getImageUrl(title.poster, "w342")` from `@/services/tmdb`.
  - Added `failedPosters` state with `onError` handler rendering a styled `<Film>` / `<Tv>` placeholder tile instead of a broken-image icon.
- **Verification:** Playwright `quickStartBroken` check confirmed `12 / 12` posters loaded (`broken: []`) and visually verified in `home_ar_rtl.png`.

### `DEF-03` — Untranslated Quick Start & Tonight's Pick Strings in Arabic (`ar` / RTL)
- **Root Cause:**
  1. 30 `t(...)` keys used in `OnboardingQuickStart.tsx` and `TonightsPick.tsx` were missing from `src/locales/*.json`, causing `i18next` to fall back to English defaults.
  2. `VIBE_OPTIONS`, `FORMAT_OPTIONS`, and `ERA_OPTIONS` in `TonightsPick.tsx` contained hardcoded English `label`, `description`, and `hint` strings.
  3. Both components used `text-left` and unflipped directional icons (`ArrowRight`, `ChevronLeft`, `ChevronRight`) in RTL.
- **Fix:**
  - Localized `VIBE_OPTIONS`, `FORMAT_OPTIONS`, and `ERA_OPTIONS` via `t(...)` keys (`home.vibes.*`, `home.formats.*`, `home.eras.*`).
  - Added all 54 missing translation entries across all 6 locale files (`en.json`, `ar.json`, `fr.json`, `es.json`, `de.json`, `tr.json`).
  - Updated `text-left` → `text-start`, `right-1.5` → `end-1.5`, and added `rtl:rotate-180` on directional arrow/chevron icons.
- **Verification:** `npm run i18n:verify` and `tests/locale-copy-regression.test.mjs` passed across all 6 locales; Arabic RTL layout visually verified in `home_ar_rtl.png`.

### `IMP-04` — Initial JS Bundle & LCP Optimization
- **Root Cause:** `src/main.tsx` eagerly imported `{ z } from "zod"` solely to call `z.config({ jitless: true })`, and `UserListsContext.tsx`, `AuthenticatedUserListsProvider.tsx`, `useSearch.ts`, `useWatchedQueries.ts`, and `useFollowedShows.ts` statically imported `@/lib/validation`, forcing the `82.1 KiB` `vendor-validation` chunk into the critical initial preload graph. (`validation.ts` and `credentialValidation.ts` already call `z.config({ jitless: true })` on module load.)
- **Fix:** Removed the eager `zod` import from `src/main.tsx` and converted all 5 startup hooks/contexts to dynamically `await import("@/lib/validation")` inside their async handlers/queries.
- **Note on Hero LCP & Supabase:** `HeroSection.tsx` already uses `loading="eager"` and `fetchPriority="high"` on the hero backdrop `<img>`. `vendor-supabase` (`209.8 KiB`) remains in the preload graph via `AuthContext` to preserve synchronous session restoration and auth callbacks without regressing auth state.

### Lower-Priority UI Polish (`IMP-01`, `IMP-03`)
- **`IMP-01` (`src/pages/Details.tsx`):** Removed the duplicate runtime item from the hero meta row (preserving the `Runtime` pill in `quickFacts` directly below) and localized `"Watch Trailer"` via `t("details.watchTrailer", "Watch Trailer")`.
- **`IMP-03` (`src/pages/Calendar.tsx`):** Scoped `calendarSummary.nextRelease` to the active `targetDays` period and upcoming dates (`>= todayKey`) with safe fallback, preventing stale out-of-week dates (e.g., `Jul 29` while viewing `Nov 23–29`).

---

## 2. Performance & Bundle Comparison (`vite build` + `vite preview`)

| Metric | Phase 4 (Before) | Phase 5 (After) | Change |
|---|---:|---:|---:|
| **Initial JS Preload Graph (`check:bundle`)** | `1204.9 KiB` | `1123.1 KiB` | **`-81.8 KiB`** (`vendor-validation` removed from startup) |
| **FCP (`vite preview`, `1440×900`)** | `1828 ms` | `500 ms` | **`-1328 ms`** |
| **LCP (`vite preview`, `1440×900`)** | `3676 ms` | `2448 ms` | **`-1228 ms`** *(now `< 2500 ms` Good threshold)* |
| **CLS (`vite preview`, `1440×900`)** | `0.0078` | `0.0078` | Unchanged (`< 0.1`) |
| **DOMContentLoaded (`vite preview`)** | `1647 ms` | `345 ms` | **`-1302 ms`** |

---

## 3. Files Modified / Added

- `public/tmdb-logo.svg` *(added)*
- `src/components/Footer.tsx`
- `src/components/OnboardingQuickStart.tsx`
- `src/components/home/TonightsPick.tsx`
- `src/locales/{en,ar,fr,es,de,tr}.json`
- `src/main.tsx`
- `src/contexts/UserListsContext.tsx`
- `src/contexts/AuthenticatedUserListsProvider.tsx`
- `src/hooks/useSearch.ts`
- `src/hooks/useWatchedQueries.ts`
- `src/hooks/useFollowedShows.ts`
- `src/pages/Details.tsx`
- `src/pages/Calendar.tsx`
- `tests/phase5-browser-remediations.test.mjs` *(added)*
- `tests/user-experience-remediations.test.mjs`
- `package.json`

---

## 4. Verification Results

- `npm run test:ci`: **Passed** (`eslint .`, `tsc --noEmit`, `test:security` 20/20, `test:privacy` 5/5, `test:professionalization` 7/7, `i18n:verify`)
- `npm run test:unit`: **160/160 passed** (0 failed, 0 skipped — includes new `tests/phase5-browser-remediations.test.mjs`)
- `npm run build` + `check:bundle`: **Passed** (`1123.1 KiB` total preload graph)
- `npm audit --omit=dev`: **0 vulnerabilities**
- **Playwright Browser & Responsive Re-audit:**
  - **43 / 43 routes** rendered with `0` `pageerror`s, `0` broken images, and `0` console errors. *(Only dev-only `/feedback` → `/api/feedback` `ERR_ABORTED` remains on Vite dev server because `vite.config.ts` does not proxy `/api/feedback`.)*
  - **6 / 6 responsive viewports** (`375×812` to `1920×1080`) passed with `0` horizontal page overflow.
  - **Arabic (`ar` / `dir="rtl"`)**: Quick Start and Tonight's Pick fully localized with `0` overflow.

---

## 5. Remaining Items

- **Dev-only `/api/feedback` (`DEF-04`):** Vite dev server lacks middleware for `/api/feedback` (works on Vercel serverless runtime).
- **Supabase Preload (`vendor-supabase`, `209.8 KiB`):** Kept in initial preload to preserve synchronous auth/session handling; deferring it for unauthenticated guests remains a future optimization option if needed.
