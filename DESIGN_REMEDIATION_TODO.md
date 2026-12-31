# Design remediation checklist

Source [design audit](docs/design-audit-2026-12-25.md). Checked items indicate the implementation is in place and the automated suites pass. See verification notes below.

- [x] **D01 — Home, `src/pages/Index.tsx`, `src/components/ContinueWatching.tsx`** Put a compact Resume section immediately after the hero for returning users. Show a small initial set and a View all link to Watched. Move check-in below discovery or make it a compact secondary row. Keep Tonight's Pick accessible near Resume. Verify the first actionable item appears without a long scroll.
- [x] **D02 — Home and Discover, `src/components/HeroSection.tsx`, `src/pages/Discover.tsx:332`** Make Home a personalized workspace with a compact featured strip. Let Discover own the full editorial spotlight and browse controls. Test new and returning users separately so guests still see a compelling entry point.
- [x] **D03 — Desktop menu, `src/components/UnifiedNav.tsx`, `src/navigation/routes.ts`** Replace the full-screen takeover with an anchored, keyboard-accessible navigation panel. Promote Calendar and Collections to clear groups and separate account settings from recommendations. Keep Escape, focus return and an overflow path at narrower widths.
- [x] **D04 — Watchlist, `src/pages/Watchlist.tsx:402–650`** Keep one Pick tonight action in the page header. Replace the progress panel with a slim summary line and make the stale-queue prompt dismissible inline. Place filter controls directly above the grid. Verify a populated library shows posters near the first fold.
- [x] **D05 — Title details, `src/pages/Details.tsx:740–837`** Put Save and Watched beside the title as the primary actions. Keep Trailer secondary and group Follow, Pin and Share in a compact secondary row. Preserve explicit state labels and prevent duplicated action sets.
- [x] **D06 — Media cards, `src/components/MediaCard.tsx:318–559`** Use a consistent poster, title and metadata structure. Keep one visible save control and an overflow menu for secondary actions on touch and keyboard. Ensure focus reveals actions and controls never obscure titles or intercept the detail link.
- [x] **D07 — Search, `src/pages/Search.tsx:802–857`** Replace the introduction card with a compact heading and full-width query field. Put filter chips and sort in a toolbar above results, with advanced filters in the existing drawer. Keep results visible earlier and preserve query state.
- [x] **D08 — Calendar, `src/pages/Calendar.tsx:539–674`** Replace the metric tiles with one summary line. Move the date navigation and Week, Month, Agenda controls next to the timeline. Keep the spotlight optional and smaller. Verify chronological order remains clear when a week has many releases.
- [x] **D09 — Discover, `src/pages/Discover.tsx:338–489`** Use one labeled thumbnail selector with clear active state and keyboard controls. Put browse categories in a compact wrapping row and move providers into a labeled expandable filter. Keep the spotlight synopsis to a readable width.
- [x] **D10 — Shared hero controls, `src/components/HeroSection.tsx`, `src/pages/Discover.tsx`** Use an information or arrow icon for Details and reserve play for video. Provide visible labels for save and watched states. Check all hero variants for consistent meanings.
- [x] **D11 — Genres, Decades and Awards, `src/pages/GenreBrowser.tsx:294–360`, `src/pages/DecadeExplorer.tsx:211–263`, `src/pages/AwardWinners.tsx:420–451`** Use a shared compact browse header. Replace genre tiles with searchable chips or a simple list, decades with a horizontal timeline, and awards with a year and award selector. Preserve active selection and deep links.
- [x] **D12 — Recommendations, `src/pages/Recommendations.tsx:751–795`** Lead with the recommendation reason and first relevant titles. Replace decorative count tiles with a short text summary. Keep filters visible and place sharing in the secondary actions.
- [x] **D13 — Watched, `src/pages/Watched.tsx:168–420`, and Tracked Shows, `src/pages/Following.tsx:324–345`** Use a compact date-grouped history for Watched and progress-first rows for Tracked Shows. Keep editing and episode actions explicit. Check both empty and large-library states before changing grid density.
- [x] **D14 — TV details, `src/pages/Details.tsx:837–1114`** Give Episodes a clear section anchor, retain the season select, and use compact episode rows with date, runtime and watched state aligned. Keep bulk actions separate from individual episode controls.
- [x] **D15 — Person, `src/pages/Person.tsx:179–485`** Give biography a readable measure, place known-for titles first, and offer a filterable chronological filmography list. Keep photos in a secondary gallery. Avoid repeating titles without distinguishing their roles.
- [x] **D16 — Settings, `src/pages/Settings.tsx:594–750`** Keep the sidebar on desktop and make it track the active section. On narrow screens use a section selector with anchored headings. Show save status near changed controls and separate destructive data actions.
- [x] **D17 — Collections, `src/pages/Collections.tsx:204–258,322–348`** Use a consistent cover collage and item count for each collection. On detail pages prioritize the lineup, with edit and share controls near the heading. Stack metadata below the lineup on phones.
- [x] **D18 — Stats and Year in Review, `src/pages/EnhancedStats.tsx:316–441,666–726`, `src/pages/YearInReview.tsx:281–421`** Lead with two or three meaningful insights and a clearly labeled time range. Group supporting charts by question, show units and unknown values, and provide text summaries. Keep the recap visually distinct and shareable.
- [x] **D19 — Profile, People and public profiles, `src/pages/Profile.tsx:1829`, `src/pages/People.tsx:172–210`, `src/pages/UserProfile.tsx`.** Standardize a compact identity header and privacy-aware actions. Use consistent avatar crops and clear empty states. Keep public profile fields and follow actions within existing privacy rules.
- [x] **D20 — Notifications, `src/pages/Notifications.tsx:133–232`** Replace summary tiles with unread count and a filter in the list toolbar. Group notifications by date, align thumbnails and keep mark-read actions accessible.
- [x] **D21 — Quests and Achievements, `src/pages/Quests.tsx`, `src/pages/Achievements.tsx`.** Group active quests before completed rewards. Use a clear progress bar and deadline per quest, with achievements in a compact gallery. Avoid presenting decorative points as the primary task.
- [x] **D22 — Shared surfaces, `src/index.css:1444–1470`, `src/pages/Privacy.tsx:40–136`, `src/pages/About.tsx:67–211`** Reserve panels for interactive groups. Use open sections and dividers for prose, with a 65–75 character reading measure. Standardize heading sizes and spacing across pages. Preserve theme tokens and contrast.
- [x] **D23 — Auth and feedback, `src/pages/Auth.tsx:204`, `src/pages/Feedback.tsx:242–249`.** Keep forms in a narrow column with persistent labels, inline errors and one primary submit action. Keep sign-in and sign-up navigation explicit. For unavailable feedback, show the reason and an honest retry or alternative when available.
- [x] **D24 — Mobile navigation, `src/components/MobileBottomNav.tsx`, `src/navigation/routes.ts`** Test whether Watched deserves a bottom destination for frequent trackers. Consider a Library destination combining Watchlist and Watched if navigation tests support it. Keep all current routes reachable and reserve safe-area space.
- [x] **D25 — Responsive controls, `src/components/UnifiedNav.tsx`, `src/pages/Calendar.tsx:817`, `src/pages/Watchlist.tsx:402–650`.** Verify tablet widths and long translated labels. Use agenda rows for narrow calendar views, wrapping toolbars and 44px touch areas. Check sticky headers and bottom navigation against focused controls and dialogs. Existing overflow tests alone do not verify overlap.
- [x] **D26 — Typography and color, `src/index.css:79–107,739–792,1444–1470`** Reduce decorative uppercase labels, raise small text readability and reserve red for primary actions and selected states. Measure text and focus contrast in all themes. Pair status colors with text or icons.
- [x] **D27 — Loading and empty states, `src/AppRoutes.tsx:44–164`, `src/components/EmptyStates.tsx`, `src/components/AsyncSectionMessage.tsx`** Match skeleton dimensions to final content and avoid replacing the entire shell during brief loads. Use one clear next action for empty lists and retry on errors. Test slow and failed requests before changing loading behavior.
- [x] **D28 — Footer, `src/components/Footer.tsx`** Keep attribution and legal links, but tighten the brand block and group support links. On phones use clearly labeled sections with adequate targets. Verify attribution remains visible.
- [x] **D29 — Informational routes, `src/pages/ServiceStatus.tsx`, `src/pages/TrustCenter.tsx`, `src/pages/Partnerships.tsx`, `src/pages/Measurement.tsx`, `src/pages/Terms.tsx`, `src/pages/Cookies.tsx`.** Use a shared readable document layout with a local contents list for long pages. Give service health a clear status and last-checked time, and keep policy links easy to scan.
- [x] **D30 — Product landing and browse, `src/pages/MovieTracker.tsx`, `src/pages/Trending.tsx`, `src/pages/TitleStatus.tsx`.** Keep the landing page's first action visible, reuse the compact browse header for Trending, and give missing titles a clear search and home link. Validate these states with real navigation.

## Verification notes

- Implementation covers D01–D30 across the shared navigation, discovery, tracking, profile, informational and account surfaces.
- Run `npm run test:ci`, `npm run test:unit`, `npm run build`, then `npm run test:smoke`. The browser suite serves the built preview from `dist`.
- Browser coverage includes mobile Library navigation, calendar view selection, policy anchors, tablet menu focus and bounds, RTL navigation, and a delayed failed spotlight request followed by retry.
- Theme tests measure semantic text and focus contrast for light, dark and OLED themes.
- Authenticated production data, large real-world libraries and assistive technology sessions still require a manual review with an authorized account. No production deployment was performed in this change.

## Live design audit, 31 December 2026

From a guest audit of https://cinetrekker.pages.dev (desktop, 390×844, Light and Dark). Findings are as reported and have not yet been reproduced in the code. D01–D30 above are unchanged.

### High priority

- [ ] **D31 — Cookie banner, `src/components/CookieConsent.tsx:43`** Compact or reposition it. It covers Sign In and Continue with Google on desktop `/login`, and the whole spotlight title, rating, synopsis and actions on mobile Home.
- [ ] **D32 — Mobile menu** With the menu open, the fixed header stays visible above it, showing two logos and two stacked close buttons.
- [ ] **D33 — Light mode Home hero** The bottom fade washes out Mark as Watched and the description. Use dark text or a solid surface, and a stronger scrim.
- [ ] **D34 — Header search dropdown** Brighten the low-contrast "See All results" link.

### Popups and dialogs

- [ ] **D35 — Search dropdown label** Change "Tv" to "TV".
- [ ] **D36 — Log viewing dialog** Style the raw date input and its tight red focus ring. Add Cancel beside Save in a balanced footer.
- [ ] **D37 — TV season selector** Use one subtitle format (the selected season shows `0/16`, others show an episode count).
- [ ] **D38 — TV detail sticky tabs** Stop the tab bar clipping the Follow Updates, Pin and Share row on scroll.
- [ ] **D39 — Trailer modal** Label the Share icon and reduce the side margins in the player frame.
- [ ] **D40 — Preferences popover** Fix the single word "page." wrapping alone in the subtitle.
- [ ] **D41 — Desktop guest menu** It is sparse: Calendar and Search only, with Search duplicating the top bar. Decide whether to add Discover, Trending, Genres, Decades, Awards and People.

### Pages

- [ ] **D42 — Home** Remove the large empty gap around the guest sign-up banner on desktop and mobile.
- [ ] **D43 — Discover** Keep "Award Winners" from wrapping alone onto a second row.
- [ ] **D44 — TV detail** Show the network badge (AMC) once, not in both the metadata and schedule rows.
- [ ] **D45 — Login** Give the Remember Me checkbox an accessible name. The cookie banner blocking the form is covered by D31.
- [ ] **D46 — Genres** Fix the extra left padding and faint icon in the category search, and shorten the empty prompt box below Show All 19 Genres.
- [ ] **D47 — People** Label the comment/list count icon and make card contents consistent (9 FAVORITES appears on only one card).
- [ ] **D48 — Accessibility** Give the unnamed toggle switch an accessible name.
- [ ] **D49 — Notifications** Do not tell signed-out guests "You are all caught up."
- [ ] **D50 — Feedback** The production form is disabled (`available: false`). Restore it or offer another route.
- [ ] **D51 — 404 page** Replace "Status unavailable." under Page not found.

### Still to audit (needs a signed-in test account)

- [ ] **D52 — Protected pages** `/profile`, `/settings`, `/stats`, `/recommendations`, `/following`, `/achievements`, `/quests`, `/year-in-review`, `/collections`, `/print-watchlist`.
- [ ] **D53 — Protected popups** `ProfileFavoritesPickerDialog`, `ProfileFavoriteRemovalDialog`, `ShareCollectionDialog`, `LibraryImporterDialog`, `AgeVerificationDialog`, `NotificationBell` popover, `TVWatchStatusModal`, `WatchedStatusDialog`, `CalendarDayDialog`, `CommandPalette`.

## D31–D51 code changes, 31 December 2026 (not yet built, tested or checked in a browser)

- Code changed, needs verification: D31, D32, D33, D34, D35, D36, D37, D40, D42, D43, D44, D45, D46, D47, D49, D51.
- Partly done: D39 (player margins reduced; no Share button found in `TrailerModal.tsx`, likely YouTube’s own), D50 (email fallback made readable; the form still needs server configuration).
- Not started: D38 (reproduce in a browser first), D41 (product decision), D48 (which toggle is unnamed?).
- D52–D53 need a signed-in test account.
