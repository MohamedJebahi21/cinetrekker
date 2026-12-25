# CineTrekker full audit

**Assessment date** 25 December 2026
**Local baseline** `5d2ee30`
**Deployment** [CineTrekker](https://cinetrekker.pages.dev/)

## 1. Executive summary

CineTrekker has a substantial product surface and a functioning catalog interface. The main release risks sit at the boundaries between the browser, the Cloudflare deployment and persistent data. The deployed health endpoint returns HTML, title pages return a noindex fallback without structured data, and the sitemap currently contains no title URLs. Feedback submission is disabled. These are observable production problems even though the local application builds and most automated checks pass.

The highest data-integrity concern is the guest import. It upserts watched rows over existing account rows, including nullable notes and ratings, then clears the entire guest list after the asynchronous write. This is a code-confirmed risk, with no destructive account test performed. Security review also found raw request paths and IP addresses in security events, an instance-local rate-limit fallback and dependency advisories requiring exposure review.

**Release recommendation** Prioritize data integrity, deployed metadata and operational visibility before treating the current deployment as production-ready. No application changes were made for this audit.

## 2. Project and technology overview

The tracked repository contains 789 files at the baseline, including 307 under `src`, 25 under `api`, 47 under `supabase`, 104 under `tests`, 21 under `scripts`, 19 under `public` and one under `functions`. Counts include non-code assets and documents. The working tree was clean before the report was created.

The client uses React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind, Radix, i18next and Supabase. `src/App.tsx` composes theme, authentication, content policy and list providers. `src/AppRoutes.tsx` lazy-loads pages with route-specific loading shells. `src/services/tmdb.ts` provides a bounded client cache and in-flight deduplication. Catalog traffic goes through `/api/tmdb-proxy` in production. OMDb and TVmaze enrichment is implemented in `api/enrichment.ts` and `api/_lib/metadata/`.

Supabase holds account data, including `user_watchlist`, `user_watched`, `followed_shows`, `watched_episodes`, `collections` and `collection_items`. Guest lists use local storage. SQL migrations define ownership policies and restricted public profile RPCs. Server handlers use the service role where needed and explicitly scope queries to the authenticated user.

There are two deployment models. `vercel.json` supplies rewrites and headers for Vercel. The live Pages domain is supported by `functions/[[path]].js`, `worker.js` and `wrangler.jsonc`. The Worker adapts Web requests to Node-style handlers and handles selected routes explicitly. This adapter is a separate production boundary that needs its own integration tests. The Vercel function limit remains a constraint for any proposed work.

## 3. Website structure and route inventory

Routes below come from `src/AppRoutes.tsx`. **Rendered** means a deployed page heading or main content was observed in the browser. **Protected** describes the local guard. The linked browser had existing library and profile state, so these observations do not establish anonymous access. Route rendering alone does not establish successful writes.

| Routes | Purpose and live evidence |
| --- | --- |
| `/` | Rendered spotlight, Tonight’s Pick, continue watching, check-in, discovery and library rails. |
| `/discover`, `/trending` | Discovery tabs and category links rendered at `/discover`. Trending rendered movie and TV headings. |
| `/search` | Rendered search and filter controls. Genre disclosure and Comedy selection were exercised. |
| `/genres`, `/decades`, `/awards` | Rendered category, era and ceremony controls. Individual result accuracy was not exhaustively checked. |
| `/movie/:slug`, `/tv/:slug`, `/person/:slug` | Movie, TV and person pages rendered in the browser. TV season controls and episode list were inspected. Person biography and credits counts appeared. |
| `/watchlist`, `/watched` | Library pages rendered. Library write behavior was traced in source without changing the existing account. |
| `/collections`, `/collections/:collectionId` | Collection list rendered with New collection. Detail route exists in code. No collection was created. |
| `/following`, `/recommendations`, `/stats`, `/quests`, `/achievements`, `/year-in-review`, `/print-watchlist` | Protected in code. Tracking, recommendations, quests, achievements, recap and print surfaces were inspected. Stats initially showed a loading message. No account export or print was initiated. |
| `/calendar` | Rendered Week, Month, Agenda and search/filter controls. Release counts and time-zone label were visible. |
| `/notifications`, `/people`, `/user/:userId` | Inbox and people directory rendered. Public user detail requires a valid ID and privacy permission. No follow or archive mutation was performed. |
| `/profile`, `/settings` | Protected in code. Profile and settings tabs rendered in the existing browser session. No account settings were changed. |
| `/auth`, `/login`, `/signup`, `/auth/callback` | Login and registration forms rendered with email, password visibility and Google controls. No credentials were submitted. OAuth callback requires a valid flow. |
| `/movie-tracker`, `/about`, `/feedback`, `/status` | Public landing and About content rendered. Feedback was disabled. Status depends on a broken live endpoint. |
| `/privacy`, `/terms`, `/cookies`, `/accessibility`, `/trust`, `/partnerships`, `/measurement` | Public informational and preference pages rendered. Accessibility settings include font size and motion controls. |
| `/upcoming`, `/movies`, `/tv`, `/enhanced-stats`, `/statistics`, `/watch-history` | Client redirects to calendar, filtered search, stats or watched. Edge redirect coverage differs by host. |
| `*` | Client `TitleStatus` displays a not-found screen and handles a legacy numeric path. The live unknown URL returned HTTP 200 with the generic shell. |

The footer links to support and legal pages. The main navigation exposes Discover, Watchlist and Watched, with additional destinations in the menu. A mobile bottom bar exposes Home, Discover, Search, Watchlist and Profile. Detail deep links can carry `?season=N`.

## 4. Live website exploration

The linked browser was used at its normal desktop size and with temporary 390×844 and 820×1080 viewport overrides. The override was reset afterward. Direct navigation covered discovery, search, library, calendar, collections, following, stats, recommendations, quests, people, profile, settings, landing, support, legal, accessibility, genre, decade, award, achievement, recap, print, authentication, notification and detail routes. The browser was returned to the homepage. Individual route readiness was checked against visible headings where available. A heading can appear before asynchronous content has settled.

| Interaction or observation | Result |
| --- | --- |
| Desktop menu | Opened and exposed tracking and account groups. |
| Discovery Today/Week | Week became selected on mobile. The spotlight still displayed the Today’s spotlight badge after selection. Whether the underlying title set differed was not established. |
| Search filters | Show Filters expanded. Selecting Comedy produced an active filter and filtered results. The automation’s checkbox action reported a timeout after the UI had already updated. |
| Actor search | Entering an actor name in the search page produced movie-title matches, including a title containing that name, with no person result. The global dropdown has a separate people search. |
| Tonight’s Pick | Advanced through vibe, time/format and era to a recommendation with details, watchlist and watched actions. Result and retry controls were present. No library action was committed. |
| TV detail | Lost displayed episode rows, season selection, progress and where-to-watch information. A dropdown click was attempted, but the open menu state was not reliably verified. |
| Mobile Discover | At 390 px the slide buttons occupied the same rectangle as Explore All. The screenshot showed dots over that link. The click test did not establish a successful navigation. |
| Tablet Discover | At 820 px the category controls wrapped across rows and the header compressed its search area. The hero and content remained visible. |
| Feedback | The page displayed a temporary-unavailability message and disabled submission. `GET /api/feedback` returned JSON with `available=false`. |
| Status | The settled page displayed “We could not reach the status service.” Independent HTTP verification showed `/api/health` returning HTML, so the JSON check cannot succeed. |
| Direct HTTP | `/api/tmdb-proxy` with a valid catalog endpoint returned JSON 200. Title HTML, sitemap and unknown-route responses are detailed in the SEO section. |

No account creation, password reset, authenticated write, email delivery, push delivery or real-provider failure was induced. Existing browser data was left unchanged. The audit did not run a full screen reader session or collect field Core Web Vitals.

## 5. UI and UX audit

The dark theme uses red for active states and white for primary calls to action. Desktop Discover shows a wide backdrop, title, rating and two actions. The menu groups destinations by tracking and exploration, but some secondary features require opening the menu or finding links from profile. The dense home screen combines a large spotlight with several personal rails and a decision tool. A new user can have difficulty distinguishing discovery from account management.

Search exposes type, genre, runtime, streaming, year, language, country and sorting. Filter chips provide removal controls. On the mobile/tablet review, the genre picker overlaid the result grid, which is expected for a popover but obscures results until dismissed. The Discover hero puts five 44 px pagination targets at an absolute bottom position, colliding with the stacked mobile actions. The visible dots are much smaller than their hit areas, making the collision particularly confusing.

Movie and TV details provide library, follow, share and trailer actions. TV adds episode and season controls. The detail page concentrates many decisions in one long view. The status dialog save path closes immediately, making it important to surface persistence errors clearly. Account-only areas are guarded in the router, while the guest watchlist and watched pages remain available. The user should understand which actions stay local and which require an account.

The live year recap displayed a positive watched count alongside `0h` and no favorite genre. Missing runtime or genre enrichment can produce an apparently authoritative zero. Explain unavailable data and distinguish it from a genuine zero. The printable watchlist source hardcodes the Vercel domain, which can send readers away from the current deployment.

## 6. Code quality and architecture audit

The route table is explicit and code splitting is pervasive. The application separates API helpers, hooks, contexts and services, and the migration history includes privacy and notification hardening. `ProtectedRoute` provides an auth-loading state and a return path. `ErrorBoundary`, `public/boot-watchdog.js` and `src/lib/chunkErrorRecovery.ts` implement recovery mechanisms that should be preserved.

Complexity is concentrated in large files. `src/pages/Profile.tsx` is about 1,954 lines, `Details.tsx` about 1,291, `Search.tsx` about 1,023, `Calendar.tsx` about 1,011 and `src/components/home/TonightsPick.tsx` about 921. `UnifiedNav.tsx` contains desktop navigation, mobile sheets and preferences. These files combine view composition, queries, mutations and state transitions. Changes to one interaction can affect unrelated behavior. Extract along existing feature boundaries when making changes, with tests around the extracted contract.

Guest and authenticated list providers implement different behavior behind one interface. The guest update callback is empty, and the authenticated fallback exposes no-op operations while loading. The auth provider initializes asynchronously, with a four-second timeout. If sign-out fails, the UI clears its state in `finally`, while successful removal of the persisted Supabase session is not established. Test failure and reload behavior.

The two hosting adapters duplicate security and routing rules across `worker.js`, `_headers`, `vercel.json` and Vite middleware. Their behavior has drifted in practice. Tests should run against the actual adapter as well as individual handlers. Tests that inspect source text can protect conventions while leaving runtime integration unverified.

## 7. Functionality and reliability audit

**Library and sync.** Guest writes use `useGuestMediaLists.ts` and dispatch a local update event. Account writes use optimistic TanStack mutations and Supabase queries. The merge in `AuthenticatedUserListsProvider.tsx` maps missing ratings and notes to null, upserts on the account’s media key and clears guest storage on success. Existing account values can be replaced. A guest change made after the snapshot and before completion can also be cleared without being uploaded. Use conflict-aware merging and remove only acknowledged items.

**Search.** `Search.tsx` switches between discover queries and text search. Discover passes runtime and streaming constraints to TMDB. Text search filters the fetched pages by type, genre, year, language and country, but its result branch does not apply runtime or streaming constraints. The UI can therefore indicate active filters without enforcing them. Filtering a partially fetched page can also show no results while later pages contain matches. Search page copy mentions actors, yet `searchCatalogTitles` calls movie and TV endpoints only. The global dropdown separately searches people and members.

**Details and tracking.** Detail pages expose season navigation and episode progress. `useFollowedShows.ts` performs optimistic updates and invalidates derived continue-watching queries. The episode progress migrations include server-side cursor support. The guest status update callback in `UserListsContext.tsx` does nothing, while `Details.tsx` calls it when a watched item is edited. Whether every guest UI exposes that edit path needs a focused browser test.

**Calendar and notifications.** Calendar offers week, month and agenda views with time-zone information. Notification polling is set to one minute in `useNotifications.ts`, and `FollowNotificationMonitor.tsx` has a ten-minute interval. The server job has a secret check, bounded batches and retention logic. Delivery and cron execution require deployment-level verification. The notification API scopes reads and mark-read operations to the authenticated user.

**Authentication and social.** Login and signup forms rendered. `AuthContext.tsx` supports password and OAuth flows, and `ProtectedRoute.tsx` handles loading and redirects. `src/services/social.ts` uses public RPC projections. Actual email confirmation, cross-device sync, account deletion and privacy enforcement against the deployed database were not tested. Account and privacy changes should be verified with disposable test accounts.

**Metadata.** Enrichment routes use TMDB, OMDb and TVmaze. Hooks are designed to degrade when enrichment is unavailable. The main catalog proxy has an endpoint allowlist and eight-second upstream timeout. The edge metadata and sitemap fetch helpers use a different authentication strategy from that proxy. The proxy supports bearer tokens, while the other helpers always send an `api_key` query parameter. This is a plausible cause of the live failure and needs deployment confirmation.

## 8. Performance audit

An isolated production Vite build completed successfully. The initial JavaScript preload graph was 1,078,539 bytes uncompressed across 18 assets, or approximately 1,053 KiB. The main entry was 393,179 bytes, React vendor 249,620 bytes and Supabase vendor 214,819 bytes. The repository budget check passed against the existing build. A passing budget leaves substantial first-load work on slower devices.

The largest deferred vendor chunk was charts at approximately 407 kB uncompressed and 107 kB gzip in the build output. Detail, home and search chunks were approximately 94, 95 and 60 kB uncompressed. Locale chunks were split by language. The home hero and Discover spotlight use eager, high-priority images, while poster sizing and cache reuse reduce some transfer costs. The social preview image is about 1.2 MB and should be optimized for sharing services.

The client TMDB cache stores up to 300 entries and deduplicates in-flight requests. TanStack Query defaults to five-minute freshness, 15-minute garbage collection and up to three retries for non-auth errors. The search page can issue paired movie and TV requests for each selected language. Parallel filters and calendar enrichment can multiply requests. `WebVitalsReporter.tsx` reports coarse consent-gated metrics for home and search only. No reliable field LCP, INP or CLS values were available to score.

## 9. Security audit

The server validates bearer tokens with Supabase and checks ownership for follow and notification operations. SQL migrations include owner-only policies and restricted profile RPCs. The latest migration hardens function search paths and account deletion permissions. These are repository observations. The deployed database policy state and applied migration history were not independently inspected.

The live homepage returned HSTS, CSP, MIME sniffing protection, a referrer policy, permissions restrictions and cross-origin policies. CSP permits inline styles and broad HTTPS images. The Cloudflare static header file and Worker headers differ. Trusted Types helpers sanitize HTML and restrict script URLs, although `createScript` in the named policy accepts its input unchanged. No exploitable DOM injection was established. React text rendering and sanitization are present. External provider links generally use `noopener noreferrer`; the share popup uses `window.open` without explicit isolation.

`api/_lib/requestSecurity.js` supports a distributed Redis limiter and falls back to an in-memory map. Distributed failure silently changes enforcement to per-instance. IP selection prefers the first forwarded value. The trustworthiness of that value depends on the hosting proxy. The Worker parses JSON before dispatching to security checks, without an application-level body limit. These require deployment-aware abuse testing.

`api/_lib/securityMonitor.js` includes the raw request URL and IP in log and optional webhook payloads. Search terms or identifiers in query strings can therefore reach logs and alert destinations. The operational monitor strips query strings, which provides a useful existing pattern. Review retention, access and redaction. No secret values are included in this report.

`npm audit --omit=dev` reported one high advisory in `parse5` through `isomorphic-dompurify → jsdom`. Full audit reported two high packages and three moderate packages. The other high package is `axios` through development dependency `wait-on`. Advisory presence does not establish exploitability in the deployed browser or Worker. Review the actual server import paths and upgrade compatible dependencies. Advisory links are listed in the issue register.

## 10. SEO audit

The browser updates document titles after JavaScript loads. Direct HTTP responses tell a different story. `/movie/avengers-doomsday-1003596`, `/tv/lost-4607` and `/person/j-j-abrams-15344` each returned HTTP 200 with title `CineTrekker`, `noindex,nofollow`, no description and no JSON-LD. This matches the fallback in `api/edge-meta.js`. `/movie-tracker` returned its own title, description, canonical and one JSON-LD block. `/about` returned the homepage shell and homepage canonical before JavaScript.

`/sitemap.xml` returned XML with 18 locations and no movie URLs. A request for its dynamic chunk returned 404. `api/_lib/tmdbSitemap.js` uses only query-string API-key authentication and swallows upstream failures into empty results. It also fetches a small set of first-page feeds despite a 10,000 default limit. Establish the actual failure cause and add direct deployment checks for title metadata and sitemap coverage.

`robots.txt` is present and points to the sitemap. Unknown paths return HTTP 200 with the shell, creating soft-404 risk. The client canonical builder includes `location.search` by default, so filter and tracking variants can generate many canonical URLs. Define canonical policy for indexable search and pagination, and test both raw HTML and rendered DOM. The title pages’ JSON-LD builders and Open Graph fields exist locally, but the live fallback prevents their delivery for the sampled pages.

## 11. Accessibility audit

The app has a skip link, a `main` landmark, labeled navigation, accessible button names, Radix dialogs and focus styling. The search filter dialog exposed named checkboxes. The Tonight’s Pick dialog exposed named steps and actions. `src/index.css` and accessibility preferences support reduced motion and font scaling. These are useful foundations for WCAG 2.2 AA.

The rendered mobile Discover page had overlapping interactive targets. Search’s rendered DOM contained links wrapping buttons in media cards. `MediaCard.tsx` places action buttons inside a surrounding React Router `Link`, which creates nested interactive elements and can produce confusing keyboard and assistive technology behavior. Separate the card link and action controls.

The Discover spotlight contains hardcoded English labels and an unlocalized title paragraph. Its active tab changes while the badge remained Today’s spotlight in the observed Week view. The locale key audit checks key parity and cannot detect all literal strings. Browser smoke tests for French and Arabic failed because the banner assertion targeted a label hidden at desktop widths. This does not prove the language switch failed. Test visible translated controls and RTL layout directly.

No complete WCAG conformance claim is warranted. Focus trapping and return, screen reader announcements, contrast ratios over variable backdrops, zoom at 400%, 320 px reflow and touch target spacing need dedicated testing. Keyboard focus behavior in the existing navigation smoke tests passed. Automated accessible names alone do not establish usability.

## 12. Responsive design audit

At desktop width the navigation, search and account controls fit in one bar. The hero uses a wide image and left-aligned text. At 820 px the header is compressed and category pills wrap. At 390 px the mobile bottom navigation is present, the hero actions stack, and the slide targets overlap Explore All. Bounding rectangles placed the link at approximately x=41–191 and y=619–663, while the first two slide buttons occupied x=90–134 and x=140–184 at y=623–667. Coordinates are viewport-relative after scrolling to the control.

The overlapping control is a concrete interaction risk. Put pagination in normal flow on narrow screens and verify at 320, 390, 768, 820 and 1024 px, including long translated labels. The test covered browser viewport emulation, not physical devices, safe-area hardware or every route at every breakpoint. Tablet and mobile layouts on the remaining routes require a broader visual pass.

## 13. Live versus local comparison

| Capability | Local implementation | Deployed evidence |
| --- | --- | --- |
| Health | `api/health.js` returns JSON and probes database readiness. | `/api/health` returned HTTP 200 HTML, 9,743 characters. `worker.js` has no health route in `resolveRoute`. |
| Title metadata | `api/edge-meta.js` builds title-specific metadata and JSON-LD. | Movie, TV and person samples returned the noindex fallback. The specific upstream failure was not observed. |
| Sitemap | Static routes plus TMDB-derived title routes. | 18 static locations, zero movie locations. Dynamic chunk returned 404. |
| Feedback | Availability requires bot protection and mail configuration. | JSON reported unavailable and the form was disabled. The missing configuration or provider cause was not established. |
| Catalog | Proxy restricts supported endpoints. | A valid trending endpoint returned JSON 200. This does not verify all endpoints or account APIs. |
| Header policy | Vercel, static Pages and Worker each define headers. | Homepage headers matched the stricter Pages policy. The static `_headers` policy omits the Turnstile script origin present in Worker headers. |
| Unknown pages | Client renders a not-found screen. | `/not-a-real-page` returned HTTP 200 with homepage HTML. |

## 14. Detailed issue register

Severity reflects impact, with verification status stated for each item. Priority P1 means address before the next public release, P2 means the next quality cycle, and P3 means planned improvement. Complexity estimates assume existing infrastructure and include tests.

### CT-01 — Guest import can overwrite account history

**High · Data integrity · Code-confirmed risk · P1 · Medium complexity**

`src/contexts/AuthenticatedUserListsProvider.tsx` lines 120–181 reads guest rows, upserts `user_watched` with null for missing rating and note, and clears the full local list after success. Existing account values can be lost on conflict, and concurrent local additions can be cleared. Preserve existing non-null account fields, define conflict rules, and remove only successfully imported snapshots. Test conflicts, partial failure and concurrent writes with disposable accounts.

### CT-02 — Title pages are served as noindex fallbacks

**High · SEO · Live-confirmed · P1 · Medium complexity**

`api/edge-meta.js` lines 141–150 and 745–770, plus `worker.js` route adapter. Three direct title requests returned generic title, no description, no JSON-LD and `noindex,nofollow`. Search engines and social crawlers may omit title pages or show generic previews. Trace the deployed upstream response, align TMDB authentication with the working proxy, and test raw HTML for movie, TV and person pages. Add timeout and alerting without exposing credentials.

### CT-03 — Sitemap omits catalog pages

**High · SEO · Live-confirmed · P1 · Medium complexity**

`api/_lib/tmdbSitemap.js` lines 33–38 and 54–70 catch failed fetches as empty results. `/sitemap.xml` contained 18 static locations and no title URLs. Dynamic chunk request returned 404. Discovery of title pages is impaired. Align upstream authentication, retain a last-known-good sitemap and alert on unexpected loss of dynamic routes. Verify chunk links against production.

### CT-04 — Health route is missing from the Pages adapter

**High · Reliability · Live-confirmed · P1 · Low complexity**

`worker.js` lines 124–190 omit `/api/health`; `src/pages/ServiceStatus.tsx` line 36 expects JSON. The live endpoint returned the SPA shell with HTTP 200. Users cannot rely on service status and monitors may misread success. Register the existing handler, return JSON 404 for unknown API routes, and add a Worker-level health test.

### CT-05 — Feedback is unavailable in production

**Medium · Functionality · Live-confirmed · P1 · Low to medium complexity**

`src/pages/Feedback.tsx` checks `/api/feedback`; `api/feedback.js` requires bot protection and mail configuration. The deployed response reported `available=false` and the submit button was disabled. Users must use the email fallback. Check public site key, matching server secret and mail service configuration in the actual hosting environment. Test delivery to a controlled inbox and retain the fallback.

### CT-06 — Security events include raw IP and URL

**High · Privacy · Code-confirmed exposure path · P1 · Medium complexity**

`api/_lib/securityMonitor.js` lines 25–35 copies request URL and IP into the payload, then logs it and may forward it to a webhook. Query values and IPs can enter external monitoring. Deployment retention and webhook configuration are unknown. Strip query strings, minimize or pseudonymize IP handling, restrict retention and test redaction on all alert paths.

### CT-07 — High advisory in production dependency tree

**High · Security · Dependency audit confirmed · P1 · Medium complexity**

`package-lock.json`, `isomorphic-dompurify → jsdom → parse5@8.0.0`. `npm audit --omit=dev` reported [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84), a parser denial-of-service advisory. No reachable untrusted server-side parsing path was demonstrated. Check the deployed import graph and upgrade to a compatible fixed version, then test sanitization and the Worker bundle.

### CT-08 — Text search does not apply all active filters

**Medium · Functionality · Code-confirmed · P2 · Medium complexity**

`src/pages/Search.tsx` lines 490–530 apply type, genre, year, language and country in text mode. Runtime and streaming appear in the filter UI and discover query but are absent from the text result branch. Results can violate selected criteria. Enrich or otherwise reliably filter text results, disclose unsupported combinations and test pagination with sparse matches.

### CT-09 — Search page does not return people

**Medium · UX · Code-confirmed · P2 · Medium complexity**

`src/pages/Search.tsx` uses `searchCatalogTitles`; `src/services/tmdb.ts` lines 448–459 query movies and TV only. The search field advertises actors. The global `SearchDropdown.tsx` has a separate people search, so submitting an actor query can lead to a different result surface. Provide a People mode or explicitly route person results and clarify the field label.

### CT-10 — Mobile spotlight pagination overlaps the CTA

**Medium · Accessibility and responsive UX · Live-confirmed layout · P2 · Low complexity**

`src/pages/Discover.tsx` lines 158–175 absolutely positions pagination inside the content area. At 390 px the slide button bounds intersected Explore All, and the screenshot showed dots over the link. Move pagination into a separate flow row on narrow widths. Test hit testing with long titles and translations.

### CT-11 — Cards nest buttons inside links

**Medium · Accessibility · Live DOM and code-confirmed · P2 · Medium complexity**

`src/components/MediaCard.tsx` lines 317–571 wrap actions in a link. The mobile Discover DOM contained 81 `a button` matches across the page. Nested controls complicate focus order and accessible names. Make the primary link and action buttons siblings, retaining pointer and keyboard behavior. Test with keyboard and screen readers.

### CT-12 — Guest watched edits have an empty handler

**Medium · Functionality · Code-confirmed gap · P2 · Low to medium complexity**

`src/contexts/UserListsContext.tsx` lines 169–171 implements `updateWatchedItem` as a no-op. `src/pages/Details.tsx` lines 616–618 calls it for an existing watched item. Guest edits reaching this path cannot persist. Implement a validated local update and test reload and subsequent account import. The full guest interaction was not reproduced live.

### CT-13 — Worker parses bodies before security checks

**Medium · Security · Potential abuse risk · P2 · Medium complexity**

`worker.js` lines 86–104 and 198 parse request bodies before the handler enforces rate limits. Large JSON can consume memory before rejection. Platform limits may mitigate this. Enforce content-length and streaming byte limits at the adapter, reject unsupported content types, and test oversized bodies without contacting upstream services.

### CT-14 — Rate limits degrade silently across instances

**Medium · Security · Code-confirmed design risk · P2 · Medium complexity**

`api/_lib/requestSecurity.js` lines 165–222 falls back from Redis to a process map. Cold starts and multiple instances can multiply the allowed request volume. `getClientIP` trusts the first forwarded value, subject to edge header handling. Monitor fallback, use trusted edge identity and enforce a distributed limit for expensive operations. Verify proxy behavior in staging.

### CT-15 — Unknown URLs and API paths can return HTML 200

**Medium · SEO and reliability · Live-confirmed · P2 · Low to medium complexity**

`worker.js` falls through to `env.ASSETS.fetch` for unmatched paths. A nonexistent page and `/api/health` returned HTTP 200 HTML. Clients expecting JSON fail during parsing and crawlers receive soft 404s. Return JSON 404 for unknown APIs and a real 404 response for invalid page routes while retaining SPA deep-link support.

### CT-16 — Locale smoke tests fail at desktop width

**Medium · Quality and accessibility · Test-confirmed · P2 · Low complexity**

`tests/locale-switching.spec.ts` lines 23 and 33 assert visible banner labels after switching language. Both failed because the banner label is hidden at desktop widths. `UnifiedNav.tsx` lines 295–300 hides its context label at large breakpoints. Assert a visible translated control and the document language/direction. Also verify actual translated content at mobile widths.

### CT-17 — Discover contains hardcoded English and a stale spotlight label

**Medium · Localization and UX · Live and code-confirmed · P2 · Low complexity**

`src/pages/Discover.tsx` lines 115–160 contain literal English labels including Today’s spotlight and Explore All. The Week tab became selected while the badge still read Today’s spotlight. Translate strings and derive the badge from the selected view. Test all six locales and long labels.

### CT-18 — Initial JavaScript remains substantial

**Medium · Performance · Build-confirmed · P3 · Medium complexity**

The isolated build produced a 1,078,539-byte initial JS graph. `vite.config.ts` splits vendor modules but the entry still includes 393,179 bytes and preloads Supabase. Slow networks and CPUs must process this work before interaction. Profile the entry and auth initialization, defer nonessential code and set a compressed-transfer budget alongside the existing raw budget. Measure LCP and INP before and after.

### CT-19 — Dependency advisories also affect development tooling

**Medium · Security and maintenance · Audit-confirmed · P3 · Low to medium complexity**

Full `npm audit` reported high `axios` via `wait-on` and moderate `@tailwindcss/typography`, `postcss-selector-parser` and `semver`. Relevant advisories include [Axios cleanup](https://github.com/advisories/GHSA-6746-99mh-37fc), [Axios URL handling](https://github.com/advisories/GHSA-26pv-57r2-4g6r), [selector parser](https://github.com/advisories/GHSA-67xj-gfww-g738) and [semver](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). Assess CI reachability, update compatible packages and avoid blindly accepting a suggested major downgrade.

### CT-20 — Recap can display unavailable data as zero

**Low · UX · Live observation · P3 · Low complexity**

The year recap rendered a positive watched total with zero hours and an empty favorite genre. `src/pages/YearInReview.tsx` derives the recap from viewing data. Missing enrichment may explain the values, but the precise data cause was not verified. Label incomplete metrics as unavailable and show coverage when runtimes or genres are missing.

### CT-21 — Canonicals inherit query strings by default

**Low · SEO · Code-confirmed · P3 · Low complexity**

`src/components/SEO.tsx` constructs a default canonical from pathname and search. Filter and tracking parameters can create distinct URLs for equivalent content. Define a route-specific canonical allowlist, retaining meaningful pagination where appropriate. Test URL variants in raw and rendered metadata.

### CT-22 — CAPTCHA options disagree with script allowlists

**Low · Integration · Potential configuration failure · P3 · Low complexity**

`src/pages/Feedback.tsx` supports reCAPTCHA, but `src/lib/trustedTypes.ts` excludes the Google origin and the live CSP does not allow its script. If reCAPTCHA is selected, widget loading can fail. Prefer the configured Turnstile path or explicitly align the trusted URL and CSP policies for the chosen provider. Verify in a staging browser with Trusted Types enabled.

### CT-23 — Share popup lacks explicit isolation

**Low · Security · Code observation · P3 · Low complexity**

`src/components/ShareButton.tsx` line 85 opens third-party share URLs with `window.open` and no `noopener` feature. Browser behavior varies. Add `noopener,noreferrer` where compatible and verify sharing still works. No exploit was demonstrated.

### CT-24 — Deployment policies and integration tests diverge

**Medium · Architecture · Code and live comparison · P2 · Medium complexity**

`worker.js`, `_headers`, `vercel.json` and `vite.config.ts` maintain separate routing and header policies. The missing health mapping and differing CSP origins demonstrate drift. Centralize shared contracts where feasible and add adapter-level tests for routes, methods, cache headers, body limits and security policies. Keep the Vercel function cap intact.

### CT-25 — Quick Start commits a rating when a selection is toggled

**Medium · Data integrity · Code-confirmed · P2 · Low to medium complexity**

`src/components/OnboardingQuickStart.tsx` lines 91–105 calls `addToWatched` with a rating of 9 when selecting a title. Deselecting only removes the ID from the component’s selection set. The recorded watch and rating are not reversed. This can create unwanted history and distort recommendations. Stage selections until completion, explain the rating convention and undo only changes made by the flow. Test select, deselect, dismiss and failure cases. No live write was made.

### CT-26 — Annual statistics use a partial and potentially inflated runtime sample

**Medium · Data accuracy · Code-confirmed · P2 · Medium complexity**

`src/pages/YearInReview.tsx` lines 118–166 fetches at most 40 movie and 40 TV details, then presents the sum as total time. TV runtime uses the episode count across all seasons, regardless of recorded episodes or viewing dates. Totals can undercount large libraries or overcount partial series. Calculate from dated viewing records, disclose missing coverage and use bounded concurrency for enrichment. Test partial series and more than 40 titles per type.

### CT-27 — Account history remains in local storage after sign-out

**Medium · Privacy · Code-confirmed persistence · P2 · Low to medium complexity**

`src/hooks/useWatchedQueries.ts` lines 35–55 and `src/hooks/useWatchlistQueries.ts` lines 28–54 cache account data in local storage. Watched rows include notes and ratings. `src/contexts/AuthContext.tsx` lines 251–273 removes a profile key on sign-out, and no removal of these cache prefixes was found. Another person with access to the browser profile can inspect residual data. Define an explicit offline retention policy, clear account caches on sign-out and deletion, and test account switching. Preserve guest data separately.

### CT-28 — Storage failures can be reported as successful guest saves

**Medium · Reliability · Code-confirmed risk · P2 · Low complexity**

`src/hooks/useGuestMediaLists.ts` catches local-storage write errors and returns the proposed list. `src/contexts/UserListsContext.tsx` then shows a success toast. A blocked or full storage quota can leave the title unsaved. Return a write result or propagate the error, preserve the previous state and show a recovery message. Test unavailable and quota-exceeded storage.

### CT-29 — Printable library identifies the other deployment

**Low · UX · Code-confirmed · P3 · Low complexity**

`src/pages/PrintWatchlist.tsx` lines 37 and 130 hardcodes the Vercel host in the canonical and printed footer. The audited site is hosted on Pages. Use the shared site URL configuration and verify print output on the intended host.

## 15. Professional scoring breakdown

Scores are judgment calls on a 0–10 scale, based on the sampled live behavior and code review. They are not measured compliance or performance ratings.

| Area | Score | Reason |
| --- | --- | --- |
| UI and visual design | 7 | Consistent cinematic theme and recognizable controls, with crowded rails and mobile overlap. |
| UX and usability | 6 | Broad navigation and useful flows, with filter ambiguity and incomplete feedback. |
| Functionality and reliability | 5 | Catalog and decision flow render, but health, feedback, merge safety and text filters need work. |
| Code quality | 6 | Typed, tested modules coexist with large components and divergent state paths. |
| Architecture and maintainability | 6 | Clear boundaries and lazy routes, with duplicated host policy and adapter drift. |
| Performance | 6 | Code splitting and caching are in place, with a sizable initial graph and no verified field metrics. |
| Security | 5 | Ownership checks and RLS design are present, with logging, rate-limit and dependency risks. |
| SEO | 3 | Sampled live title pages are noindex fallbacks and the sitemap omits catalog URLs. |
| Accessibility | 6 | Landmarks, labels and focus support exist, with nested controls and overlapping targets. Full AA verification remains open. |
| Responsive design | 6 | Desktop and tablet layouts adapt, while mobile hero controls collide. Coverage is limited to sampled layouts. |
| Overall production readiness | 5 | Core browsing works, but data safety and deployment integration require resolution before a confident release. |

## 16. Prioritized improvement roadmap

### Phase 1 — Critical fixes

| Work | Expected benefit | Complexity |
| --- | --- | --- |
| Protect guest import conflicts and concurrent changes, CT-01 | Prevent loss of personal history. | Medium |
| Repair title metadata and dynamic sitemap, CT-02 and CT-03 | Restore crawlable title pages and social previews. | Medium |
| Wire health and verify feedback configuration, CT-04 and CT-05 | Give users and operators accurate service status and working support. | Low to medium |
| Redact security logs and review the production advisory, CT-06 and CT-07 | Reduce sensitive data exposure and dependency risk. | Medium |

### Phase 2 — High-priority improvements

| Work | Expected benefit | Complexity |
| --- | --- | --- |
| Fix search filter semantics and people search, CT-08 and CT-09 | Make search results match user intent. | Medium |
| Persist guest edits, CT-12 | Make local-first tracking reliable. | Low to medium |
| Correct Quick Start writes and storage error feedback, CT-25 and CT-28 | Prevent unwanted records and false save confirmations. | Low to medium |
| Clear private account caches on sign-out, CT-27 | Reduce exposure on shared devices. | Low to medium |
| Bound request bodies and validate edge rate limits, CT-13 and CT-14 | Improve availability under abuse and scale. | Medium |
| Return proper API and page errors and test adapters, CT-15 and CT-24 | Prevent misleading success responses and deployment drift. | Medium |
| Repair locale smoke assertions and add visible-content tests, CT-16 | Restore useful regression coverage. | Low |

### Phase 3 — Design and UX polish

| Work | Expected benefit | Complexity |
| --- | --- | --- |
| Separate mobile hero pagination and card actions, CT-10 and CT-11 | Improve touch, keyboard and screen reader use. | Low to medium |
| Localize Discover and correct the spotlight badge, CT-17 | Consistent language and selected-view feedback. | Low |
| Explain missing recap data, CT-20 | Avoid misleading statistics. | Low |
| Correct annual runtime calculations, CT-26 | Make viewing totals reflect recorded activity. | Medium |
| Align printable branding links, CT-29 | Keep printed links on the intended site. | Low |

### Phase 4 — Technical improvements

| Work | Expected benefit | Complexity |
| --- | --- | --- |
| Profile and reduce initial JS, CT-18 | Faster startup on constrained devices. | Medium |
| Split large pages by feature and add behavioral tests | Reduce change risk in Details, Profile, Search and Calendar. | Medium to high |
| Update tooling dependencies and align CAPTCHA and popup policies, CT-19, CT-22 and CT-23 | Reduce maintenance and integration risks. | Low to medium |
| Define canonical URL policy, CT-21 | Reduce duplicate indexing signals. | Low |

### Phase 5 — Advanced enhancements

| Work | Expected benefit | Complexity |
| --- | --- | --- |
| Add privacy-preserving runtime coverage and route-level performance monitoring | Identify regressions with evidence across devices. | Medium |
| Offer explicit merge previews for conflicting guest and account records | Give users control over conflicting ratings and notes. | Medium |
| Add automated visual checks for long translations and responsive overlays | Catch layout regressions before deployment. | Medium |
| Explore region-aware availability and clearer recommendation explanations | Make discovery decisions more useful. Validate provider coverage and licensing first. | High |

## 17. Final professional assessment

The app has a working discovery foundation and a broad tracking interface. The immediate release decision should depend on safe data merging and verified production integration. The local build and unit checks do not cover the observed Pages failures.

### Verification record

| Check | Result |
| --- | --- |
| `npm run test:security` | Pass, 24 tests |
| `npm run test:privacy` | Pass, 5 tests |
| `npm run test:professionalization` | Pass, 7 tests |
| `npm run test:unit` | Pass, 169 tests |
| `npm run lint` | Pass |
| `npm run type-check` | Pass |
| `npm run i18n:verify` | Pass, key parity checks |
| Vite production build | Pass with output redirected to a temporary directory |
| `npm run check:bundle` | Pass against existing `dist` output |
| `npm run test:smoke` | 13 passed, 2 locale visibility tests failed, using Chromium and existing `dist` |
| `npm audit --omit=dev` | One high advisory package |
| `npm audit` | Two high and three moderate advisory packages |

The shell ran Node 26.15.1 and npm 11.21.3. The repository pins Node 22, so repeat the gates under Node 22 before release. Tests ran with temporary output locations where applicable. The existing `dist` entry hash matched the isolated build entry hash. No dependency installation or application/configuration change was made.

### Coverage and limits

The source review covered route registration, providers, list synchronization, search, detail flows, authentication, notification and social boundaries, metadata handlers, deployment configuration, security helpers, migrations, styling and the test inventory. It did not include line-by-line manual review of every generated type, translation, historical audit document or image. The live review covered the route catalog and representative interactions. It did not verify every possible title, account state, browser or responsive breakpoint. Person-page content, protected guest redirects, full OAuth, real email, push, cron execution and production database policies require authorized staging access for end-to-end verification. No secrets were printed or reproduced in this report.
