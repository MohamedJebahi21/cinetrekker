# CineTrekker — Complete Product, Engineering and Scalability Audit

Date 2026-12-26
Scope Local source tree and connected http://localhost:8080/ tab. Read-only application audit. Only this report is written.

## 1. Executive summary

CineTrekker is a feature-rich movie and TV tracker with a credible late-beta foundation. Discovery, episode progress, watchlists, social features and privacy controls are represented in the interface and source. The local signed-in session rendered a populated home and library. The interface also exposed a direct watched action on shared cards.

The strongest foundations are lazy routes, typed client data, reusable UI primitives, Supabase RLS migrations, a constrained application proxy, consent-gated analytics, and a substantial automated suite. The largest risks are deployment parity, operational readiness, unbounded server caches and library reads, and the size of the initial JavaScript graph. The local status and feedback services were unavailable. This does not establish that production is unavailable.

Verdict Conditional readiness for a monitored small launch after verifying deployed configuration and access controls. No load test or live database policy inspection was performed. No claim of a supported concurrency ceiling is justified.

## 2. Website exploration

### Method and limits

The connected browser was used on the local site at its existing desktop viewport. Direct navigation was followed by visible headings where possible. The session appeared signed in. Navigation and read-only dialogs were exercised. No account data, preferences, ratings, episodes or credentials were changed. No real signup, payment, feedback submission, OAuth completion or cross-device sync was attempted. The browser did not provide a verified small-screen or Arabic rendering pass. Responsive source and existing tests were reviewed instead. A route heading is evidence of rendering, not proof of every interaction.

### Route inventory and observations

| Routes | Observed result and limits |
|---|---|
| / | Weekly Spotlight, Continue Watching with 12 ready to resume, Tonight's Pick, daily check-in, discovery tabs, Watchlist and community sections rendered. Individual mutation buttons were not pressed. |
| /discover | Discover heading and Today, Week, For You and New tabs appeared. Initial loading placeholders were visible. Full tab results were not verified. |
| /search | Search and populated title cards rendered. Show Filters expanded genre, streaming, language, country and sorting controls. Search accuracy, every filter combination and latency were not benchmarked. |
| /movies, /tv | Redirected to type-filtered search. |
| /trending | Trending Movies and Trending TV Series headings rendered. |
| /movie/:slug | Avengers: Doomsday rendered with watchlist, watched, trailer, follow, pin and share actions. External trailer playback and writes were not tested. |
| /tv/:slug | Lost with season query rendered six seasons and 118 episodes. All Episodes opened a dialog; expanding Season 5 showed episode names, dates, runtimes and checkboxes. Close dismissed it. No progress was changed. |
| /person/:slug | J.J. Abrams biography, notable works and filmography rendered. |
| /watchlist, /watched | My Watchlist and Watched headings rendered with initial loading status. Home also displayed saved titles. Full list completeness and editing were not verified. |
| /collections, /following | Collections showed Watchlist, Watched and Favorites plus New collection. Tracked Shows heading rendered. Creation and follow mutations were not tested. |
| /calendar | Release Calendar rendered with Week, Month, Agenda, previous/next and Today controls. No event mutation was performed. |
| /recommendations, /quests, /stats, /achievements, /year-in-review | Recommendations controls appeared with loading cards. Achievements and 2026 Year in Review rendered. Stats and its aliases reached /stats but a stable heading was not verified. Quests reached the route without a verified heading. |
| /people, /user/:userId | People route reached; a stable heading was not captured. Public profile links were present on home, but profile visibility and follow mutations were not independently verified. |
| /profile, /settings | Hamma profile showed Overview, Favorites, Taste & Stats and Edit Profile. Settings showed Account, Notifications, Accessibility, Privacy, Content Safety and Data. Editing and persistence were not tested. |
| /auth, /login, /signup, /auth/callback | Auth and login showed Welcome back; signup showed Create your watch home. Direct callback navigation returned home. No credentials entered. |
| /notifications | Notifications and All, Unread, Read controls rendered. Counts were initially loading. |
| /movie-tracker, /genres, /decades, /awards | Tracker route reached; stable heading not captured. Browse by Genre, Explore by Decade and Award Winners & Nominees rendered. |
| /print-watchlist, /accessibility | My Watchlist print heading and Accessibility Settings with font and motion controls rendered. No print or preference changes made. |
| /about, /privacy, /terms, /cookies | Corresponding headings and policy sections rendered. Legal accuracy requires owner review. |
| /status, /feedback | Status displayed “We could not reach the status service” and Check again. Feedback showed “Feedback temporarily unavailable” disabled. These were local observations. |
| /trust, /partnerships, /measurement | Trust and partnership headings rendered. Measurement route reached without a stable heading in the check. |
| /upcoming, /watch-history, /statistics, /enhanced-stats | Redirects reached calendar, watched or stats. Stats content remained unverified. |
| Unknown path | Page not found rendered for /unknown-audit-route. |

### Journeys and remaining coverage

Home → title details and TV episode dialog were verified through direct route navigation and dialog interaction. Search → expand filters was verified. Menu → account destinations and preferences menu were inspected. Browser refresh via direct navigation loaded the visited routes; HTTP response status and production deep-link behavior were not measured. Back/forward history, all filter combinations, trailer playback, form validation, guest-to-account transfer, profile save, settings persistence, language switching, RTL and small-screen layouts remain unverified interactively. These require an isolated test account or guest context and controlled viewport runs. Do not interpret source inspection as a successful end-to-end test.

## 3. UI, UX and brand

The dark shell, red accent, poster cards, consistent navigation and contextual episode controls form a coherent identity. The home combines a hero, rails and decision tools. The detail page has visible metadata, cast and episode controls. The inspected desktop detail screenshot showed a large gap between the hero and the actions panel at the current scroll position; verify whether this persists at the top of the page before changing layout.

The home presents many competing sections. Keep Continue Watching and the primary discovery action prominent, then test whether secondary activity and check-in panels belong below the first screen. Preserve the direct watched and watchlist actions on cards. Provide clearer local-service recovery guidance when status or feedback is unavailable. The expanded search controls use several unnamed comboboxes in the accessibility snapshot. Check explicit label association and keyboard order in the rendered DOM.

Mobile and RTL risk is not established by the desktop check. Verify 320/375/390 px, 768/1024 px and 1440/1920 px, including long translated titles, horizontal rails, dialog focus trapping, focus return, reduced motion and zoom to 200%. Test Arabic direction on menus, filters and episode controls. Automated accessibility checks cannot replace screen-reader testing.

### Competitive patterns

- [Netflix recommendations](https://help.netflix.com/en/node/100639/) use viewing and rating signals. Explain why a suggestion appears and let users dismiss irrelevant picks.
- [Letterboxd help](https://letterboxd.com/faq/) connects diary, ratings and activity. Make dated logging and personal lists easy to find.
- [Trakt product update](https://roadmap.trakt.tv/changelog/rocket-trakt-product-update-november-2026) emphasizes next episodes and season progress. Preserve quick resume and make correction of earlier episodes easy.
- [IMDb watchlist help](https://help.imdb.com/article/imdb/track-movies-tv/faq-for-the-watchlist-feature/G9PA556494DM8YBA) describes ordering and filtering a watchlist. Validate that large CineTrekker libraries remain easy to organize.
- [TMDB finding data](https://developer.themoviedb.org/docs/finding-data) separates text search, discovery filters and ID lookup. Keep these intentions distinct in the UI and measure search fallback cost.

These are documentation-based comparisons, not hands-on competitor usability tests.

## 4. Architecture and maintainability

The client uses React, TypeScript, Vite, React Router, TanStack Query, context providers and localized UI. Routes in `src/AppRoutes.tsx` are lazy loaded. `src/lib/queryClient.ts` supplies shared cache and retry defaults. `src/contexts/UserListsContext.tsx` selects guest and authenticated providers. `src/services/tmdb.ts` supplies client request caching and in-flight deduplication.

Cloudflare Pages routes through `functions/[[path]].js` into `worker.js`, which adapts Node-style API handlers. Vercel configuration and a separate Supabase Edge Function remain in the repository. Verify which deployments are active before retiring anything. A Worker scheduled handler exists, while the Pages deployment also has a GitHub Actions schedule in `.github/workflows/followed-updates.yml`. The latter needs matching CRON_SECRET configuration. A scheduled method alone does not prove a Pages cron trigger runs.

`src/pages/Details.tsx` and `src/pages/Profile.tsx` are approximately 81 KB and 79 KB of source respectively. Their combined presentation and orchestration increase change risk. Extract independently tested sections when changing those features. Avoid a wholesale rewrite.

The query circuit breaker in `src/lib/queryClient.ts` counts authentication errors globally and disables retries after three until a non-auth error resets it. Its comment mentions successful requests, but the reset is in onError. Scope the behavior to authentication and reset on session recovery.

## 5. Backend and database

Supabase tables cover watchlists, watched titles, followed shows, episodes, collections and social activity. Migrations include user-scoped indexes in `20260814150000_add_performance_indexes.sql`, owner-only profile SELECT in `20260820215500_harden_private_profile_select_rls.sql`, and restricted function execution in `20261125233000_harden_functions_and_rls.sql`. Curated public profile RPCs are the intended social boundary. These are repository definitions, not proof of deployed policy state. Verify migration history, grants, RLS and two-account isolation in staging.

Library queries in `src/hooks/useWatchlistQueries.ts` and `src/hooks/useWatchedQueries.ts` select user rows without explicit pagination. A configured PostgREST row cap can truncate large libraries. Confirm the deployed cap and use stable ordered pagination with tests beyond it.

Guest library storage in `src/hooks/useGuestMediaLists.ts` guards parsing and uses strict reads before mutation. The authenticated provider upserts with ignoreDuplicates and removes only acknowledged imported items. Conflicting rows remain local and produce a warning. The sync guard is set before requests finish, so retry after partial failure needs explicit verification. Test interrupted imports, concurrent edits and duplicate conflicts.

`api/tmdb-proxy.js` allowlists endpoints and sets cache headers. Client requests use bounded cache entries and in-flight sharing. Development resolves a separate Supabase function through `src/lib/envValidation.ts`. The separate function has weaker endpoint validation. Provider requests and appended detail payloads can amplify search and detail traffic. Measure actual upstream calls per user action before optimizing.

## 6. Security findings

Severity reflects potential impact and deployment assumptions. No exploit, cross-user access or credential disclosure was attempted.

| ID / severity | Evidence and status | Impact and remediation |
|---|---|---|
| S1 High, conditional | `supabase/functions/tmdb-proxy/index.ts` accepts path-shaped endpoints without the application proxy's explicit allowlist or visible per-caller limiter and fetch timeout. Its blocked response retains payload fields. Live deployment status unknown. | If deployed with the TMDB credential, callers may consume upstream quota outside intended routes. Inventory deployments, then retire if unused or enforce the same allowlist, timeout, limits and filtering. |
| S2 Medium, confirmed design | `api/tmdb-proxy.js` accepts client maturity_level=none. `src/services/tmdb.ts` defaults to no filter absent stored preferences. | Client preferences are not an authorization boundary. If age-restricted access is a product requirement, define server-enforced policy and verify unknown-rating handling. |
| S3 Medium, configuration dependent | `api/_lib/requestSecurity.js` falls back to an isolate-local Map without Redis. Configured Redis outages fail closed only for selected sensitive prefixes. | Limits can differ across instances and restarts. Verify distributed configuration and outage behavior, especially for paid recommendation calls. |
| S4 Medium, confirmed behavior | `worker.js` applies worker-body security before mutating handlers, which apply their own limits. | Additional default bucket and Redis calls can cause unexpected 429s. Separate body/origin validation from endpoint rate accounting. |
| S5 Medium, defense in depth | `api/follow.ts` uses an admin client with application-level identity checks. `api/_lib/supabaseAdmin.js` validates bearer tokens through Supabase. | Service-role operations bypass RLS. Prefer caller-scoped clients where feasible and test ownership checks. No authorization bypass confirmed. |
| S6 Low, confirmed design | `api/enrichment.ts` has four TTL Maps without a size cap. | Distinct IDs can accumulate on warm instances. Bound entries and measure memory and hit rates. |
| S7 Low, conditional | `api/_lib/requestSecurity.js` takes the first forwarded IP header. | Spoofability depends on trusted proxy behavior. Verify edge header rewriting and use the platform's trusted client IP contract. |
| S8 Low, operational | Security headers are defined in worker.js and hosting configuration. | Drift can weaken one deployment. Compare actual response headers and add parity checks. |
| S9 Informational | `src/lib/envValidation.ts` expects hosted Supabase URL and JWT-shaped anon key in production. | Custom domains or newer publishable keys may fail validation. Add explicit supported formats when needed, without accepting service-role keys. |

CSP, Trusted Types, sanitized metadata, origin checks and authenticated API checks provide useful defense in depth. Their deployed headers and all SQL grants were not independently verified. No secret values are included here. Browser maturity settings and CORS alone do not authorize access.

## 7. Performance and scalability

### Measured

`npm run check:bundle` passed against the existing dist directory. The initial static JS graph was 981.3 KiB raw and 313.3 KiB gzip. The entry chunk was 500.1 KiB raw. Budget thresholds in `scripts/check-bundle-budget.mjs` are 1,050,000 raw bytes, 340,000 gzip bytes and 530,000 entry bytes. The existing artifact may predate the current source. No fresh build was made during this audit because it would write other files.

No Lighthouse run, network waterfall, memory profile or concurrency benchmark was performed. The static graph excludes lazy route payloads, images and runtime API responses. The entry imports English translations and core providers, so prioritize measured import attribution before splitting.

### Capacity scenarios

| User scenario | Expected bottlenecks | Current readiness | Recommended improvements |
|---|---|---|---|
| 100 concurrent users | Cache misses, auth refreshes and provider latency if activity clusters. | Plausible for ordinary browsing, unproven. | Run a representative staged test; verify health, cache hits and library writes. |
| 500 concurrent users | Search fan-out, per-instance cache misses and rate limits. | Conditional on provider quotas and distributed protection. | Measure requests per journey, coalesce hot requests and verify Redis behavior. |
| 1,000 concurrent users | TMDB and AI quotas, Postgres query latency and larger libraries. | Unverified; capacity work required. | Add bounded caches, paginate reads, tune queries using staging plans and test burst traffic. |
| 5,000 concurrent users | Upstream quotas, database CPU/IO and notification fan-out, plus regional latency. | No evidence of readiness. | Model traffic and cost, load-test in staging, introduce queues or shared caching only after identifying limits. |

Concurrent users are not requests per second. Test distinct browsing, search, account and notification workloads with realistic think time, cold/warm caches, ramp and soak phases. Track p50/p95/p99, 429/5xx rates, upstream calls, database saturation and cost. Do not load-test production without explicit approval.

## 8. Product opportunities

| Opportunity | What and why | Value | Complexity / priority |
|---|---|---|---|
| Large-library browsing | Paginate and search all saved titles, preserving chronological order. | Prevent invisible older entries and improve retention. | Medium / P1 |
| Calendar export | Offer an opt-in ICS download for tracked releases. | Makes existing schedule data useful outside the app. | Small / P2 |
| Explainable recommendations | Show the signals behind Tonight's Pick and allow dismissing a suggestion. | Builds trust and reduces repeated picks. | Medium / P2 |
| Shareable curated lists | Offer explicit public sharing for selected collections with a preview. | Helps discovery and referrals while preserving privacy. | Medium / P2 |
| Dated watch diary | Support optional viewing dates and rewatches if existing history semantics allow. | More accurate personal stats and recaps. | Large / P3 |
| Saved discovery filters | Save a search configuration for repeated use. | Reduces repeated filtering for engaged users. | Medium / P3 |

## 9. Testing and quality assurance

Executed with Node 22 and existing dependencies, without installing packages.

| Check | Result |
|---|---|
| npm run test:ci | Pass, including lint, type-check, security, privacy, professionalization and i18n verification. Lint has one React refresh warning in src/components/skeletons/index.tsx. |
| npm run test:unit | Pass, 178 of 178. |
| npm run test:readiness | Pass. |
| npm run test:audit | Pass. |
| npm run audit:runtime | Pass under the repository's exception policy, with no unaccepted high or critical production advisories. |
| npm run check:bundle | Pass on existing dist, not a fresh build. |

The release workflow includes production build, Chromium smoke, mobile Safari, analytics privacy and visual regressions. Those browser suites and a fresh build were not run in this read-only audit because they generate artifacts. Existing tests include many source-pattern assertions. Add behavioral tests for failed writes, interrupted guest imports, duplicate records and user switching. Run two-account RLS integration tests on an isolated Supabase instance, including fresh migration replay and direct RPC grants. Add keyboard/screen-reader checks, viewport and RTL screenshots, and staging load tests. Verify production readiness separately from mock-based tests.

## 10. Prioritized roadmap

### P0 — Critical

No confirmed critical vulnerability or data loss was demonstrated. Before public scale, establish whether the legacy Supabase proxy is deployed and accessible. If it permits unrestricted upstream access, treat remediation as urgent.

- Problem Legacy proxy may expose costly upstream calls (`supabase/functions/tmdb-proxy/index.ts`). Solution inventory deployed functions and retire or harden the unused path. Benefit protects quota and credentials. Complexity Small to Medium. Dependencies Supabase deployment access and a replacement dev route if retired.
- Problem Production RLS and migration state are unverified. Solution validate owner-only access and RPC grants with two isolated staging accounts. Benefit prevents private data exposure. Complexity Medium. Dependencies staging Supabase and test identities. Escalate any failed isolation test before launch.

### P1 — High

- Problem Unpaginated library reads (`src/hooks/useWatchlistQueries.ts`, `useWatchedQueries.ts`). Solution stable cursor or range pagination with deterministic ordering. Benefit complete history. Complexity Medium. Dependencies row-cap verification and large fixtures.
- Problem Local status and feedback were unavailable (`src/pages/ServiceStatus.tsx`, `Feedback.tsx`). Solution verify production health, required bindings and feedback configuration with a non-delivery health check. Benefit actionable support. Complexity Small. Dependencies deployment access.
- Problem Instance-local limits and duplicate mutation accounting (`api/_lib/requestSecurity.js`, `worker.js`). Solution verify distributed mode and split body checks from endpoint quotas. Benefit predictable abuse protection and fewer false 429s. Complexity Medium. Dependencies staging traffic tests.
- Problem Followed-update scheduling depends on deployment configuration (`.github/workflows/followed-updates.yml`). Solution verify secret alignment and a successful scheduled run; alert on failures. Benefit reliable release updates. Complexity Small. Dependencies authorized operations access.
- Problem Large initial graph and expensive provider fan-out (`src/services/tmdb.ts`, `api/recommend.js`). Solution measure request counts, latency and chunk attribution, then cap unnecessary expansion. Benefit faster mobile loads and lower cost. Complexity Medium. Dependencies performance traces.

### P2 — Medium

- Problem Unbounded enrichment caches (`api/enrichment.ts`). Solution use size-bounded eviction and expiry. Benefit bounded warm-instance memory. Complexity Small. Dependencies cache tests.
- Problem Global retry breaker (`src/lib/queryClient.ts`). Solution scope authentication failures and reset on session recovery. Benefit fewer unrelated retry failures. Complexity Small. Dependencies auth transition tests.
- Problem Unguarded hidden-recommendation JSON parsing (`src/contexts/UserListsContext.tsx`) and broad mojibake filtering (`src/i18n.ts`). Solution validate stored data and detect specific malformed sequences. Benefit resilient startup and correct translations. Complexity Small. Dependencies corrupted storage and locale fixtures.
- Problem Unnamed search controls and unverified mobile layout (`src/pages/Search.tsx`). Solution verify label associations, keyboard focus and RTL at target widths. Benefit accessible filtering. Complexity Small to Medium. Dependencies browser accessibility checks.
- Problem Large detail and profile modules (`src/pages/Details.tsx`, `Profile.tsx`). Solution extract sections incrementally with behavioral coverage. Benefit safer changes. Complexity Medium. Dependencies stable component contracts.

### P3 — Future

- Problem Limited external workflow integration. Solution trial opt-in calendar export and saved filters. Benefit repeat use. Complexity Small to Medium. Dependencies user research and privacy review.
- Problem Search misses can require multiple provider calls. Solution measure miss rates before considering a dedicated search index. Benefit potential latency and quota savings. Complexity Large. Dependencies proven demand and index maintenance budget.
- Problem Social sharing can disclose private interests. Solution introduce explicit per-list sharing and previews only after privacy tests. Benefit safe discovery and referrals. Complexity Medium. Dependencies visibility model and abuse controls.

## 11. Target architecture, next 1–2 years

Keep one primary Cloudflare Pages deployment with a versioned API adapter, Supabase Auth/Postgres and RLS, and an allowlisted metadata gateway. Retain the modular React app and route-level splitting. Use shared distributed rate limits for expensive actions, bounded caches for enrichment and explicit cache keys for public metadata. Never cache private responses publicly.

Keep scheduled work idempotent with bounded batches, checkpoints and failure alerts. Use existing GitHub Actions scheduling while it meets reliability needs. Move to a managed queue only if observed backlog or execution limits justify it. Add privacy-safe request metrics, error monitoring and a tested restore procedure. Review backup retention and recovery objectives with the database owner. Exercise rollback using a previous known-good deployment and forward-compatible migrations.

Maintain a staging environment with separate credentials, migration replay, synthetic users and a small repeatable load suite. Avoid adding infrastructure until measurements identify a bottleneck.

## 12. Final verdict

1. Production-ready? Conditionally for a small monitored launch after deployment and privacy verification. Public scale is not established.
2. Secure enough? Baseline controls are present. Verify the legacy proxy deployment and real RLS grants before relying on them.
3. 100 concurrent users? Plausible for cached browsing, unproven without a workload test.
4. 1,000 users? Provider quotas, database reads, shared rate limits and uncached fan-out are the main uncertainties.
5. Five priorities are proxy inventory, staging RLS verification, production health and scheduling verification, library pagination, and measured request/bundle optimization.
6. Implement first the deployment and access-control checks, then fix confirmed exposure or data-loss risks.
7. Professional brand growth requires reliable tracking, fast discovery, accessible responsive flows, consistent visual hierarchy and useful personalized decisions. Validate these with real journey tests before adding more features.

## Audit boundaries

No application code, configuration or dependencies were changed by this audit. Pre-existing workspace modifications were left intact. Browser observations apply to the local session only. Production deployment, live database grants, backup restoration, full authenticated mutation journeys, mobile/RTL rendering and capacity remain unverified.
