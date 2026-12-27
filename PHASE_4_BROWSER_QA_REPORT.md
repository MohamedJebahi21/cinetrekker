# Phase 4: Complete Browser, E2E & Product Quality Audit

**Target:** CineTrekker (`main` branch, commit `0a0e561` + restored Phase 2 fixes)  
**Environment:** Local Vite dev server (`http://localhost:8080/`) + Production preview (`http://127.0.0.1:4173/`)  
**Browser:** Microsoft Edge (Chromium via Playwright `1.64.1`)  
**Date:** 2026-11-25

---

## 1. Executive Summary & Overall Product Quality Assessment

CineTrekker demonstrates **strong foundational engineering and visual design** for a modern dark-mode media tracking SaaS:
- **Zero uncaught runtime errors (`pageerror: 0`)** and **zero React ErrorBoundary crashes** across all 43 tested routes.
- **Zero horizontal page overflow (`scrollWidth <= innerWidth`)** across all 6 tested viewports (`375×812` through `1920×1080`).
- **Strong baseline accessibility**: First `Tab` focuses a working `Skip to main content` link (`#main`), every page renders a `<main>` landmark and single `<h1>`, `0` unlabeled buttons or inputs were detected on the home view, and dialogs close cleanly on `Escape`.
- **Tonight's Pick** 3-step decision engine, **Search → Details → Guest Watchlist persistence**, and **Invalid login error handling** all function end-to-end.

However, **four real functional/localization defects** and several **visual/performance polish gaps** prevent it from feeling 100% commercial-grade today:
1. **Broken TMDB attribution logo on every route (`net::ERR_BLOCKED_BY_ORB`)** in the global footer.
2. **3 broken hardcoded poster images** inside the **Welcome / Quick Start** onboarding modal (`The Last of Us`, `Spirited Away`, `True Detective`).
3. **Untranslated English UI strings** in Arabic (`ar` / `dir="rtl"`) mode for both the **Quick Start** modal and **Tonight's Pick** card.
4. **`1204.9 KiB` initial JS preload graph** (`LCP 3676 ms` on production preview), driven primarily by eager inclusion of `vendor-supabase` (`209.8 KiB`), `vendor-validation` / Zod (`82.1 KiB`), and `index` (`321.2 KiB`).

---

## 2. Routes Tested (43 / 43)

All 43 routes defined in `src/AppRoutes.tsx` were visited at `1440×900` in headless Edge:

| Route Group | Routes Tested | Render Status | Redirect / Notes |
|---|---|---|---|
| **Core & Discovery** | `/`, `/search`, `/trending`, `/discover`, `/movies`, `/tv`, `/genres`, `/decades`, `/awards`, `/upcoming`, `/calendar`, `/movie-tracker`, `/people` | Rendered (`h1=1`, `main=1`) | Footer TMDB SVG fails (`ERR_BLOCKED_BY_ORB`) |
| **Detail Pages** | `/movie/inception-27205` (via Search) | Rendered (`h1=1`, `main=1`) | Poster, backdrop, actions render; minor metadata duplication |
| **Auth** | `/auth`, `/login`, `/signup` | Rendered (`h1=1`, `main=1`) | Form validation & invalid-credential alert verified |
| **Protected Routes (Guest)** | `/profile`, `/settings`, `/notifications`, `/following`, `/stats`, `/enhanced-stats`, `/statistics`, `/achievements`, `/quests`, `/year-in-review`, `/watch-history`, `/print-watchlist` | Redirected to `/login` | Cleanly guarded with contextual sign-in banner |
| **Guest Library** | `/watchlist`, `/watched`, `/collections`, `/recommendations` | Rendered (`h1=1`, `main=1`) | LocalStorage persistence verified for `/watchlist` |
| **Info, Legal & Status** | `/about`, `/privacy`, `/terms`, `/cookies`, `/accessibility`, `/status`, `/trust`, `/partnerships`, `/measurement`, `/feedback` | Rendered (`h1=1`, `main=1`) | `/feedback` logs `ERR_ABORTED` on `/api/feedback` in Vite dev server (no serverless proxy for `/api/feedback`) |
| **404 Fallback** | `/non-existent-route-404` | Rendered (`h1=1`, `main=1`) | Graceful NotFound page |

---

## 3. User Journeys Completed (Honest Scope)

| Journey | Status | What Was Actually Verified |
|---|---|---|
| **Guest Home & Tonight's Pick** | **Passed** | Clicked `Decide What to Watch` → selected `High-Octane` → `Next` → Step 2 → `Next` → Step 3 → `Get My Pick` → rendered tailored recommendation (`The Mongoose`) with trailer/watchlist/watched/roll-another actions; `Escape` closes modal. |
| **Search → Details → Watchlist Persistence** | **Passed** | Navigated to `/search?q=Inception` → clicked `Inception` (`/movie/inception-27205`) → clicked `Add to Watchlist` → navigated to `/watchlist` → reloaded page → `Inception` persisted via `localStorage`. |
| **Discover Catalog** | **Passed** | Loaded `/discover` with `121` media cards across horizontal rails and filter/category links. |
| **Authentication (Invalid Credentials)** | **Passed** | Submitted `invalid-test-user@example.com` on `/auth` → received inline/toast alert `"Invalid email or password. Please try again."`. |
| **Protected Route Guards** | **Passed** | Visiting `/profile`, `/stats`, `/settings`, `/notifications`, `/following`, `/achievements`, `/quests`, `/year-in-review` as guest cleanly redirected to `/login`. |
| **i18n / RTL Switching (`ar`)** | **Partial Fail** | `html[lang="ar"]` and `dir="rtl"` applied with `0` horizontal overflow, but Quick Start modal and Tonight's Pick card remained in English. |
| **Authenticated Account Flows** | **Not Executed** | Live registration, email verification, Google OAuth, follow/unfollow mutations, profile editing, and Supabase-synced list mutations were **not** executed (no test account credentials / live OAuth session in automated audit). |

---

## 4. Responsive Audit Results

Tested across all 6 target viewports (`375×812`, `390×844`, `768×1024`, `1024×768`, `1440×900`, `1920×1080`) on `/`, `/discover`, `/search`, `/watchlist`, `/auth`, `/profile`, `/calendar`, `/stats`, `/settings`, `/about`:

- **Page-level horizontal overflow (`scrollWidth > innerWidth`):** **0 instances** across all 60 viewport×route combinations.
- **Horizontal scroll carousels:** Media card rails on `/` and `/discover` use intentional horizontal scroll containers (`overflow-x-auto`), so off-screen cards extend right inside their scroll track without causing document overflow.

---

## 5. Accessibility Findings (WCAG 2.2 AA Check)

- **Landmarks & Headings:** Every tested route has `1` `<main>` landmark and `1` `<h1>`.
- **Keyboard Focus & Skip Link:** Pressing `Tab` on `/` immediately focuses `<a href="#main">Skip to main content</a>`.
- **Accessible Names:** `0` buttons without accessible names and `0` inputs without labels/aria-labels on `/`.
- **Dialog Keyboard Handling:** Tonight's Pick modal supports `Escape` dismissal.
- **Reduced Motion:** `prefers-reduced-motion: reduce` media query is respected in browser emulation.
- **Defect Note:** Broken `<img>` elements (TMDB footer SVG + 3 Quick Start posters) expose raw alt text / broken image icons to assistive tech and sighted users.

---

## 6. Performance & Preload Graph Analysis

### Production Preview (`vite preview`, `dist/`, `1440×900`)
- **TTFB:** `8 ms`
- **FCP:** `1828 ms`
- **LCP:** `3676 ms` *(above the 2500 ms "Good" Core Web Vitals threshold)*
- **CLS:** `0.0078` *(well within `< 0.1` Good threshold)*
- **DOMContentLoaded:** `1647 ms` | **Load:** `1874 ms`
- **Typography:** `DM Sans` (`100–1000`) and `Space Grotesk` (`300–700`) loaded cleanly via `document.fonts`.

### Why the Initial JS Preload Graph is `1204.9 KiB`
Inspecting `dist/index.html` and `npm run build` output:
1. `index-BHboYuvW.js`: `321.2 KiB` (entry app shell)
2. `vendor-ui-BCc5OtdM.js`: `257.7 KiB` (Radix UI + DOMPurify)
3. `vendor-supabase-abkAp3tq.js`: `209.8 KiB` (eagerly preloaded at boot via `AuthContext`)
4. `vendor-react-D3DD4J0Q.js`: `205.6 KiB`
5. `vendor-validation-DiHBSUCE.js`: `82.1 KiB` (Zod eagerly preloaded at startup)
6. `vendor-i18n-rimZf7IF.js`: `60.3 KiB`
7. `vendor-icons-DK0fiRzl.js`: `33.1 KiB`
8. `vendor-query-B16M0cfM.js`: `28.8 KiB`

*(Note: `vendor-charts` at `406.94 kB` and `vendor-motion` at `125.32 kB` are already properly excluded from the initial preload graph.)*

---

## 7. Defect Log

### A. Functional Defects

#### `DEF-01` — Global Footer TMDB Logo Fails to Load (`ERR_BLOCKED_BY_ORB`)
- **Severity:** High
- **Route:** All routes (global `<footer>`)
- **Steps to Reproduce:** Open any route (e.g., `/`) in Chromium/Edge and inspect Network / Console.
- **Expected Behavior:** The TMDB attribution logo loads cleanly (`naturalWidth > 0`) with zero network errors.
- **Actual Behavior:** `https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-...svg` fails with `net::ERR_BLOCKED_BY_ORB` (`naturalWidth: 0`).
- **Evidence:** Observed on all 43 routes in Playwright network/DOM audit (`footerImgs[1].naturalWidth === 0`).
- **Likely Root Cause:** Hotlinking the SVG directly from `www.themoviedb.org` triggers Chromium Opaque Response Blocking (ORB) / cross-origin resource policy restrictions.
- **Recommended Correction:** Bundle the official TMDB attribution SVG locally in `public/` (e.g., `/tmdb-logo.svg`) or inline SVG component, eliminating the external cross-origin request.

#### `DEF-02` — Three Broken Poster Images in "Welcome to CineTrekker" Quick Start Modal
- **Severity:** High
- **Route:** `/` (first-run / empty `localStorage` state)
- **Steps to Reproduce:** Clear `localStorage`, load `/`, and inspect the 12 poster cards in the `Welcome to CineTrekker` modal.
- **Expected Behavior:** All 12 calibration titles display valid poster artwork.
- **Actual Behavior:** 3 titles show broken image icons (`naturalWidth: 0`):
  - `The Last of Us` (`https://image.tmdb.org/t/p/w300/uKvVjK1q1NVx4G2Z378L1Rkm164.jpg`)
  - `Spirited Away` (`https://image.tmdb.org/t/p/w300/39wmItIWsg5sZMyRUHLkWBcuVqa.jpg`)
  - `True Detective` (`https://image.tmdb.org/t/p/w300/cuV2O52338nmyi2UQ5nYuP5oW5x.jpg`)
- **Evidence:** Screenshot `home_ar_rtl.png` and `quickStartBroken` DOM check (`3 / 12` broken).
- **Likely Root Cause:** Hardcoded TMDB poster paths in the Quick Start calibration list are stale/invalid or removed by TMDB.
- **Recommended Correction:** Fetch live poster paths via TMDB IDs or update the hardcoded poster paths and add an `onError` fallback image handler.

#### `DEF-03` — Untranslated English Strings in Arabic (`ar`) Mode (Quick Start & Tonight's Pick)
- **Severity:** Medium
- **Route:** `/` with `i18nextLng=ar`
- **Steps to Reproduce:** Set language to Arabic (`ar`), reload `/`.
- **Expected Behavior:** All UI copy in Quick Start and Tonight's Pick is localized in Arabic.
- **Actual Behavior:** Quick Start modal (`"Welcome to CineTrekker"`, `"Done"`, `"I'll explore first"`, `"selected 0"`) and Tonight's Pick (`"30-SECOND DECISION TOOL"`, `"Tonight's Pick"`, `"Decide What to Watch"`, `"3 guided steps • Tailored to your time"`) remain in English; `"30-SECOND DECISION TOOL"` also renders with reversed numeral order (`SECOND DECISION TOOL-30`) inside RTL.
- **Evidence:** Screenshot `home_ar_rtl.png`.
- **Likely Root Cause:** Missing `t(...)` translation keys or missing Arabic translations in `src/i18n/locales/ar.json` for newer components.
- **Recommended Correction:** Wrap all remaining strings in `t(...)`, add translations across all locale files (`ar`, `de`, `es`, `fr`, `tr`), and run `npm run i18n:verify`.

#### `DEF-04` — `/api/feedback` Fetch Fails in Local Vite Dev Environment
- **Severity:** Low (Dev-only)
- **Route:** `/feedback`
- **Steps to Reproduce:** Navigate to `/feedback` on `http://localhost:8080/`.
- **Expected Behavior:** Availability check handles missing local serverless endpoint gracefully or Vite dev proxy mocks/forwards `/api/feedback`.
- **Actual Behavior:** `GET http://localhost:8080/api/feedback` fails with `net::ERR_ABORTED`.
- **Likely Root Cause:** `vite.config.ts` only provides local dev middleware for `/api/tmdb-proxy` and `/functions/v1/tmdb-proxy`, not `/api/feedback`.
- **Recommended Correction:** Document or add a lightweight dev middleware/proxy fallback in `vite.config.ts` for `/api/feedback` availability checks.

---

### B. Visual, Data & Performance Improvements

#### `IMP-01` — Duplicate Metadata & Action Buttons on Movie Details Hero
- **Severity:** Low (Visual / UX Polish)
- **Route:** `/movie/:slug` (e.g., `/movie/inception-27205`)
- **Observation:** `148 min` appears twice in close proximity (metadata line + pill), `8.4/10` appears twice (poster ring + pill), and `Watch Trailer` appears both as a primary white hero button and again inside the `YOUR NEXT MOVE` bar directly below.
- **Recommended Correction:** Deduplicate the runtime/rating pills and consolidate `Watch Trailer` to one clear primary placement.

#### `IMP-02` — Redundant "Decide Tonight" CTA Placement on Home Above the Fold
- **Severity:** Low (Visual / UX Polish)
- **Route:** `/`
- **Observation:** Both the Hero (`Decide Tonight`) and the card immediately below (`Tonight's Pick` → `Decide What to Watch`) promote the same modal within the initial `1440×900` viewport.
- **Recommended Correction:** Keep either the Hero button or the dedicated card above the fold, or visually differentiate them so the first viewport feels cleaner.

#### `IMP-03` — Calendar "Next Release" Summary Card Shows Out-of-Week Date (`Jul 29` in `Nov 23–29`)
- **Severity:** Low (Data Consistency)
- **Route:** `/calendar`
- **Observation:** While viewing `Nov 23 — Nov 29, 2026`, the 4th KPI card displays `NEXT RELEASE: Jul 29` (in the past relative to the selected week).
- **Recommended Correction:** Filter `NEXT RELEASE` to `>= today` or `>= startOfSelectedWeek`.

#### `IMP-04` — Reduce Initial JS Preload Graph (`1204.9 KiB`) & Improve LCP (`3676 ms`)
- **Severity:** Medium (Performance)
- **Route:** `/` (Initial Load)
- **Observation:** `vendor-validation` (`82.1 KiB` Zod) and `vendor-supabase` (`209.8 KiB`) are eagerly preloaded on first paint, contributing to `1204.9 KiB` preload and `3676 ms` LCP.
- **Recommended Correction:**
  1. Lazy-load Zod validation schemas only when forms/mutations are invoked (keeping startup `envValidation` lightweight without Zod).
  2. Defer non-critical Supabase client initialization until after first paint or when a session token exists in storage.
  3. Add `fetchpriority="high"` on the hero LCP image.

---

## 8. Prioritized Improvement Plan

1. **P0 (Quick Win — Broken Assets):** Fix `DEF-01` (bundle TMDB logo locally in `public/`) and `DEF-02` (fix the 3 broken Quick Start poster URLs + add `onError` fallback).
2. **P1 (Localization):** Fix `DEF-03` (localize Quick Start & Tonight's Pick strings across all locales).
3. **P2 (Performance):** Address `IMP-04` (defer Zod/`vendor-validation` from entry bundle and optimize hero LCP image priority to bring LCP below `2500 ms`).
4. **P3 (UI/UX Polish):** Clean up `IMP-01` (Details metadata/button duplication), `IMP-02` (Home Tonight's Pick CTA redundancy), and `IMP-03` (Calendar Next Release date filter).

---

*End of Phase 4 Report. Per instructions, no source code was modified during this audit. Ready to implement approved fixes on your go-ahead.*
