# CineTrekker design and layout audit

## Scope and evidence

Reviewed the live desktop site at https://cinetrekker.pages.dev/ on 25 December 2026 and inspected the route catalog, shared styles, navigation and page components. Live visual samples included Home, Discover, Search, Watchlist, title details, Calendar, Genres, Recommendations and Settings, plus the expanded desktop menu. The browser had an existing signed-in session. Library content reflects that session.

Other routes below are based on source inspection and route structure. Authenticated flows, every data variation, light and OLED themes, screen readers, and live phone/tablet layouts were not exhaustively verified. The existing Chromium responsive tests passed 35 tests covering narrow-screen overflow, the menu and search filter drawer, and Discover spotlight controls. These tests use local builds and do not establish visual quality or live mobile behavior.

## Direction

Retain the dark, red-accented identity and poster artwork. The working design direction is cinematic and editorial, with a quieter, denser interface for tracking tasks. This is a proposed direction pending owner preference. Preserve light and OLED themes, Arabic RTL, reduced motion and guest workflows.

The strongest existing features are the recognizable red accent, cinematic title art, useful watch actions, accessible navigation labels and distinct poster-led discovery. Preserve these while reducing repeated containers and giving each route a clearer first action.

## Preliminary design assessment

These qualitative scores are review judgments on a 0–4 scale. They do not certify accessibility or represent measured production performance.

| Dimension | Score | Basis |
| --- | --- | --- |
| Accessibility | 2 | Semantic controls and focus styling exist. Contrast, target sizes and assistive-technology behavior still need full verification. |
| Performance | 3 | Routes and images have deferred loading. Large initial artwork and visible loading transitions merit measurement. |
| Responsive layout | 3 | Existing narrow-screen tests passed. Visual overlap and translated labels need additional checks. |
| Theming | 3 | Shared tokens and three themes exist. Individual surface overrides warrant a visual review. |
| Visual consistency | 2 | Repeated panels, metric tiles and uppercase labels flatten the hierarchy across route families. |

The provisional total is 13/20. The main aesthetic weakness is repetition of the same boxed treatment across discovery, tracking and informational pages. Use artwork for discovery, compact rows for tracking and readable text layouts for policies.

## Prioritized findings

P1 denotes a substantial usability improvement, P2 a useful refinement and P3 optional polish. No blocking P0 issue was established in this review. Recommendations describe proposed changes, with code-only observations identified where appropriate.

| ID | Priority | Location and evidence | Proposed arrangement or replacement |
| --- | --- | --- | --- |
| D01 | P1 | Home, `src/pages/Index.tsx`, `src/components/ContinueWatching.tsx`. Live desktop showed a long stack of Tonight's Pick, Continue Watching, check-in and discovery; the continue rail exposes many full episode cards. | Put a compact Resume section immediately after the hero for returning users. Show a small initial set and a View all link to Watched. Move check-in below discovery or make it a compact secondary row. Keep Tonight's Pick accessible near Resume. Verify the first actionable item appears without a long scroll. |
| D02 | P1 | Home and Discover, `src/components/HeroSection.tsx`, `src/pages/Discover.tsx:332`. Both live pages lead with large spotlight artwork for the same featured title. | Make Home a personalized workspace with a compact featured strip. Let Discover own the full editorial spotlight and browse controls. Test new and returning users separately so guests still see a compelling entry point. |
| D03 | P1 | Desktop menu, `src/components/UnifiedNav.tsx`, `src/navigation/routes.ts`. The open menu replaces the viewport with two narrow groups and large unused margins. | Replace the full-screen takeover with an anchored, keyboard-accessible navigation panel. Promote Calendar and Collections to clear groups and separate account settings from recommendations. Keep Escape, focus return and an overflow path at narrower widths. |
| D04 | P1 | Watchlist, `src/pages/Watchlist.tsx:402–650`. The live page places the stale-queue prompt, progress panel and filters above the posters. Pick tonight and Pick For Me compete. | Keep one Pick tonight action in the page header. Replace the progress panel with a slim summary line and make the stale-queue prompt dismissible inline. Place filter controls directly above the grid. Verify a populated library shows posters near the first fold. |
| D05 | P1 | Title details, `src/pages/Details.tsx:740–837`. Live hero leads with Watch Trailer, while library actions sit in a separate panel below. | Put Save and Watched beside the title as the primary actions. Keep Trailer secondary and group Follow, Pin and Share in a compact secondary row. Preserve explicit state labels and prevent duplicated action sets. |
| D06 | P1 | Media cards, `src/components/MediaCard.tsx:318–559`. Desktop quick actions appear on hover or focus, while mobile renders separate overlays. | Use a consistent poster, title and metadata structure. Keep one visible save control and an overflow menu for secondary actions on touch and keyboard. Ensure focus reveals actions and controls never obscure titles or intercept the detail link. |
| D07 | P1 | Search, `src/pages/Search.tsx:802–857`. The live search introduction occupies a large panel above a separate filter bar and results. | Replace the introduction card with a compact heading and full-width query field. Put filter chips and sort in a toolbar above results, with advanced filters in the existing drawer. Keep results visible earlier and preserve query state. |
| D08 | P2 | Calendar, `src/pages/Calendar.tsx:539–674`. Live view displays four metric tiles and a large spotlight before the timeline. | Replace the metric tiles with one summary line. Move the date navigation and Week, Month, Agenda controls next to the timeline. Keep the spotlight optional and smaller. Verify chronological order remains clear when a week has many releases. |
| D09 | P2 | Discover, `src/pages/Discover.tsx:338–489`. Live spotlight has a vertical poster selector and separate pagination, followed by category and provider controls. | Use one labeled thumbnail selector with clear active state and keyboard controls. Put browse categories in a compact wrapping row and move providers into a labeled expandable filter. Keep the spotlight synopsis to a readable width. |
| D10 | P2 | Shared hero controls, `src/components/HeroSection.tsx`, `src/pages/Discover.tsx`. Live detail buttons use play icons even when opening a page. | Use an information or arrow icon for Details and reserve play for video. Provide visible labels for save and watched states. Check all hero variants for consistent meanings. |
| D11 | P2 | Genres, Decades and Awards, `src/pages/GenreBrowser.tsx:294–360`, `src/pages/DecadeExplorer.tsx:211–263`, `src/pages/AwardWinners.tsx:420–451`. Source uses prominent header panels and additional boxed selectors. | Use a shared compact browse header. Replace genre tiles with searchable chips or a simple list, decades with a horizontal timeline, and awards with a year and award selector. Preserve active selection and deep links. |
| D12 | P2 | Recommendations, `src/pages/Recommendations.tsx:751–795`. Live hero has section and title counts before the recommendations. | Lead with the recommendation reason and first relevant titles. Replace decorative count tiles with a short text summary. Keep filters visible and place sharing in the secondary actions. |
| D13 | P2 | Watched, `src/pages/Watched.tsx:168–420`, and Tracked Shows, `src/pages/Following.tsx:324–345`. Source includes several summary and filter blocks. | Use a compact date-grouped history for Watched and progress-first rows for Tracked Shows. Keep editing and episode actions explicit. Check both empty and large-library states before changing grid density. |
| D14 | P2 | TV details, `src/pages/Details.tsx:837–1114`. Season and episode controls share a long detail page. | Give Episodes a clear section anchor, retain the season select, and use compact episode rows with date, runtime and watched state aligned. Keep bulk actions separate from individual episode controls. |
| D15 | P2 | Person, `src/pages/Person.tsx:179–485`. Source separates notable works, photos and filmography into grids. | Give biography a readable measure, place known-for titles first, and offer a filterable chronological filmography list. Keep photos in a secondary gallery. Avoid repeating titles without distinguishing their roles. |
| D16 | P2 | Settings, `src/pages/Settings.tsx:594–750`. Live desktop uses a sidebar and a long stack of sections. | Keep the sidebar on desktop and make it track the active section. On narrow screens use a section selector with anchored headings. Show save status near changed controls and separate destructive data actions. |
| D17 | P2 | Collections, `src/pages/Collections.tsx:204–258,322–348`. Source uses collection cards and a detail sidebar. | Use a consistent cover collage and item count for each collection. On detail pages prioritize the lineup, with edit and share controls near the heading. Stack metadata below the lineup on phones. |
| D18 | P2 | Stats and Year in Review, `src/pages/EnhancedStats.tsx:316–441,666–726`, `src/pages/YearInReview.tsx:281–421`. Source uses multiple metric panels. | Lead with two or three meaningful insights and a clearly labeled time range. Group supporting charts by question, show units and unknown values, and provide text summaries. Keep the recap visually distinct and shareable. |
| D19 | P2 | Profile, People and public profiles, `src/pages/Profile.tsx:1829`, `src/pages/People.tsx:172–210`, `src/pages/UserProfile.tsx`. | Standardize a compact identity header and privacy-aware actions. Use consistent avatar crops and clear empty states. Keep public profile fields and follow actions within existing privacy rules. |
| D20 | P2 | Notifications, `src/pages/Notifications.tsx:133–232`. Source includes summary tiles above the list. | Replace summary tiles with unread count and a filter in the list toolbar. Group notifications by date, align thumbnails and keep mark-read actions accessible. |
| D21 | P2 | Quests and Achievements, `src/pages/Quests.tsx`, `src/pages/Achievements.tsx`. | Group active quests before completed rewards. Use a clear progress bar and deadline per quest, with achievements in a compact gallery. Avoid presenting decorative points as the primary task. |
| D22 | P2 | Shared surfaces, `src/index.css:1444–1470`, `src/pages/Privacy.tsx:40–136`, `src/pages/About.tsx:67–211`. Repeated panels give headings, controls and content similar weight. | Reserve panels for interactive groups. Use open sections and dividers for prose, with a 65–75 character reading measure. Standardize heading sizes and spacing across pages. Preserve theme tokens and contrast. |
| D23 | P2 | Auth and feedback, `src/pages/Auth.tsx:204`, `src/pages/Feedback.tsx:242–249`. | Keep forms in a narrow column with persistent labels, inline errors and one primary submit action. Keep sign-in and sign-up navigation explicit. For unavailable feedback, show the reason and an honest retry or alternative when available. |
| D24 | P2 | Mobile navigation, `src/components/MobileBottomNav.tsx`, `src/navigation/routes.ts`. Source exposes Home, Discover, Search, Watchlist and Profile, while Watched is elsewhere. | Test whether Watched deserves a bottom destination for frequent trackers. Consider a Library destination combining Watchlist and Watched if navigation tests support it. Keep all current routes reachable and reserve safe-area space. |
| D25 | P2 | Responsive controls, `src/components/UnifiedNav.tsx`, `src/pages/Calendar.tsx:817`, `src/pages/Watchlist.tsx:402–650`. | Verify tablet widths and long translated labels. Use agenda rows for narrow calendar views, wrapping toolbars and 44px touch areas. Check sticky headers and bottom navigation against focused controls and dialogs. Existing overflow tests alone do not verify overlap. |
| D26 | P2 | Typography and color, `src/index.css:79–107,739–792,1444–1470`. Live screenshots show small uppercase labels and subdued red text on dark surfaces. | Reduce decorative uppercase labels, raise small text readability and reserve red for primary actions and selected states. Measure text and focus contrast in all themes. Pair status colors with text or icons. |
| D27 | P2 | Loading and empty states, `src/AppRoutes.tsx:44–164`, `src/components/EmptyStates.tsx`, `src/components/AsyncSectionMessage.tsx`. Live navigation showed large skeletons while pages loaded. | Match skeleton dimensions to final content and avoid replacing the entire shell during brief loads. Use one clear next action for empty lists and retry on errors. Test slow and failed requests before changing loading behavior. |
| D28 | P3 | Footer, `src/components/Footer.tsx`. Live footer has multiple utility links and a long attribution block. | Keep attribution and legal links, but tighten the brand block and group support links. On phones use clearly labeled sections with adequate targets. Verify attribution remains visible. |
| D29 | P3 | Informational routes, `src/pages/ServiceStatus.tsx`, `src/pages/TrustCenter.tsx`, `src/pages/Partnerships.tsx`, `src/pages/Measurement.tsx`, `src/pages/Terms.tsx`, `src/pages/Cookies.tsx`. | Use a shared readable document layout with a local contents list for long pages. Give service health a clear status and last-checked time, and keep policy links easy to scan. |
| D30 | P3 | Product landing and browse, `src/pages/MovieTracker.tsx`, `src/pages/Trending.tsx`, `src/pages/TitleStatus.tsx`. | Keep the landing page's first action visible, reuse the compact browse header for Trending, and give missing titles a clear search and home link. Validate these states with real navigation. |

## Route coverage

| Route family | Review coverage |
| --- | --- |
| Home, Discover, Search | Live visual samples and source review |
| Movie, TV, Person | Live movie detail and source review of all three templates |
| Watchlist, Watched, Calendar | Live Watchlist and Calendar; source review of Watched |
| Recommendations, Settings | Live visual samples and source review |
| Collections, Tracked Shows, Notifications | Route and component review |
| Genres, Decades, Awards, Trending | Live Genres and source review of other browse templates |
| Profile, People, public user profiles | Route and component review; privacy and account states need dedicated testing |
| Stats, Year in Review, Achievements, Quests | Route and component review; populated and empty account states need testing |
| Auth, login, signup, callback, accessibility, print | Route inventory and relevant shared components; dedicated visual checks remain |
| About, Feedback, Privacy, Terms, Cookies, Status, Trust, Partnerships, Measurement, Movie Tracker | Route and component review |

## Suggested delivery order

1. Address D01–D07 as the first usability pass. Validate guest and signed-in workflows before changing navigation.
2. Address D08–D21 in route families, reusing the current UI primitives and design tokens.
3. Address D22–D30 as shared styling and accessibility work. Avoid removing features or weakening privacy controls.

For each change, review 320px, 390px, 768px, 1024px and 1280px+ layouts, keyboard focus, light/dark/OLED themes, Arabic RTL and long translations. Check loading, empty, error and populated states. Run the relevant Playwright tests and repository quality gates. Visual review and assistive-technology checks remain necessary.
