# CineTrekker — Full Technical & SaaS Engineering Audit

**Audit Date:** 2026-11-25  
**Repository:** `cinetrekker` (`v1.0.0`, branch `fix/tighten-first-run-ia`)  
**Runtime Baseline:** Node.js `v22.x` pinned in `.nvmrc` / `package.json` (audit shell ran Node `v26.13.1`), React `19.3.1`, TypeScript `5.9.3`, Vite `8.3.5`, Supabase (Postgres 15 + GoTrue + RLS), Vercel Serverless (`12` functions).

---

## A. Executive Summary

### Overall Engineering Assessment
CineTrekker is an ambitious, feature-rich movie and TV tracking web application with strong security intent in several areas (Row Level Security hardening on `profiles`, `SECURITY DEFINER` RPCs with explicit `search_path = public`, server-side TMDB proxying, privacy-preserving telemetry, and 4-tier post-deploy chunk error recovery). However, **the codebase is currently engineered as an iteratively patched solo/prototype application rather than a production-grade, scalable SaaS system.**

Beneath a polished feature surface, the audit uncovered **active build-breaking TypeScript errors**, **broken production cron execution**, **unauthenticated AI cost-burn exposure**, **non-distributed in-memory rate limiting**, **severe frontend God components (up to 3,535 lines per page)**, **documentation-to-code drift**, and **static-regex "unit" tests masking gaps in behavioral coverage**.

### Current Maturity Level
**Late Prototype / Early Beta (Pre-Production SaaS).**  
It is functional for small-scale or personal use, but it does **not** meet commercial SaaS engineering standards for reliability, horizontal scalability, maintainability, or cost protection.

### Production Readiness
**Not Approved for Commercial SaaS Launch** without resolving the Critical and High findings below.

### Most Significant Strengths
1. **Privacy & RLS Discipline on User Profiles:** `supabase/migrations/20260820215500_harden_private_profile_select_rls.sql` and `20260814190000_add_public_social_profile_rpc.sql` properly restrict direct `SELECT` on `public.profiles` to `auth.uid() = user_id` and expose public social views exclusively via curated `SECURITY DEFINER` RPCs with `SET search_path = public`.
2. **Deployment & Chunk-Load Resilience:** The 4-tier recovery architecture (`public/boot-watchdog.js`, `public/sw.js`, `src/lib/chunkErrorRecovery.ts`, `src/components/ErrorBoundary.tsx`) directly solves real-world SPA stale-chunk failures after Vercel deployments.
3. **Zero-PII Operational Telemetry & Consent Gating:** `api/client-errors.js` strictly allowlists coarse tokens and `tests/analytics-consent-gate.test.mjs` enforces opt-in + Do Not Track before analytics load.
4. **Atomic TV Episode Progress RPC:** `mark_tv_episode_watched` (`supabase/migrations/20260729140000_tv_episode_progress_rpc.sql`) updates `watched_episodes`, `followed_shows`, and `user_watched` in a single database transaction.
5. **Clean Production Dependency Audit:** `npm audit --omit=dev` reported `0` known vulnerabilities.

### Most Significant Weaknesses
1. **Broken CI Type-Check (`tsc --noEmit` fails):** `src/lib/validation.ts:148` accesses `result.error.errors[0]`, which does not exist in installed `zod@^4.6.7` (`ZodError.issues` replaced `.errors`), causing `npm run type-check` and `npm run test:ci` to fail immediately and also causing a runtime `TypeError` when `validateReview` fails.
2. **Broken Production Cron Job (`api/jobs/check-followed-updates.js` + `vercel.json`):** `vercel.json` configures a Vercel Cron on `/api/jobs/check-followed-updates`, which Vercel invokes via `GET` with `Authorization: Bearer <CRON_SECRET>`. The handler rejects anything other than `POST` (`405 Method Not Allowed`) and checks `x-cron-secret`. Additionally, its deadline-reached cursor calculation indexes `parsedTitles` by `notificationsCreated` instead of the loop index `i`, risking infinite loops or skipped titles.
3. **Unauthenticated OpenAI Endpoint (`/api/recommend`):** Any anonymous client can call `POST /api/recommend` and trigger paid OpenAI API completions without authentication, protected only by an in-memory per-instance rate limit.
4. **Non-Distributed Rate Limiting Despite Docs:** `api/_lib/requestSecurity.js` uses an in-memory `Map()` (`requestStore`), which resets on cold starts and is not shared across Vercel Serverless instances—contrary to `docs/PROJECT_CONTEXT.md` and `docs/ARCHITECTURE.md` which claim Upstash Redis sliding-window rate limiting.
5. **Extreme Frontend Monoliths & Dead Code:** `src/pages/Profile.tsx` (3,535 lines), `Details.tsx` (1,751 lines), `Search.tsx` (1,624 lines), `Settings.tsx` (1,565 lines), and `Calendar.tsx` (1,512 lines) mix data fetching, business logic, and UI. Meanwhile, `eslint.config.js` ignores all `.js`/`.mjs` files and disables `@typescript-eslint/no-unused-vars`, and `tsconfig.json` excludes `api/`.

---

## B. Technical Scorecard

| Category | Score | Justification & Criteria |
|---|---|---|
| **Architecture** | **5 / 10** | Clean high-level split (`src/`, `api/`, `supabase/`), but constrained by Vercel Hobby's 12-function cap, duplicated TMDB proxy logic (`api/tmdb-proxy.js` vs `supabase/functions/tmdb-proxy/index.ts`), and monolithic frontend pages with no domain/feature module boundaries. |
| **Code Quality** | **4 / 10** | Type-check currently fails (`zod` v4 `.errors` vs `.issues`). `eslint.config.js` skips `.js` files and disables unused-var checks. Dead code (`api/_lib/rateLimitMiddleware.ts`, `src/lib/sentry.ts`, unused imports in `api/recommend.js`) and 1,500–3,500-line React page files. |
| **Maintainability** | **4 / 10** | God components (`Profile.tsx` at 3,535 LOC) make safe changes slow and error-prone. Significant documentation drift (Sentry, Upstash Redis, React/Vite versions in `PROJECT_CONTEXT.md` vs actual code). |
| **Performance** | **6 / 10** | Good route-level `React.lazy` splitting, manual vendor chunking, TMDB in-flight deduplication, and `s-maxage` caching on `/api/tmdb-proxy`. Hurt by dual client caches (TanStack Query + `tmdbResponseCache` Map), per-request GoTrue `getUser()` network calls on every authed API request, and unindexed `LIKE '%...%'` + correlated subqueries in `list_public_profiles`. |
| **Security** | **5 / 10** | Strong RLS & `SECURITY DEFINER` RPCs, IDOR checks on `follow`/`user/followed`/`notifications`, and strict CSP headers. Undermined by unauthenticated `/api/recommend` (OpenAI spend abuse), in-memory-only rate limiting on serverless, pass-through `default` Trusted Types policy (`(v) => v`), and `Sec-Fetch-Site: same-origin` header trust for non-browser callers. |
| **Database Design** | **7 / 10** | Well-normalized user tables, proper unique constraints, targeted partial indexes (`idx_notifications_active_user_created`), and atomic TV episode RPCs. Weaknesses: `followed_title_state_user` duplicates identical TMDB state per-user instead of per-title, `list_public_profiles` uses leading-wildcard `LIKE` + correlated counts, and `collections` still carries a legacy `items (JSONB)` column alongside `collection_items`. |
| **Backend Quality** | **5 / 10** | Consistent request IDs and security wrappers on most endpoints, but `api/` is excluded from `tsconfig.json` and `eslint`, `/api/jobs/check-followed-updates` has a Vercel Cron HTTP method mismatch (`POST` vs `GET`) and cursor bug, `/api/health` doesn't probe real dependencies, and `/api/recommend` lacks an OpenAI fetch timeout. |
| **Frontend Quality** | **6 / 10** | Strong accessibility attention (ARIA live regions, `RouteSpinner` skeletons, RTL support, `prefers-reduced-motion`, 6-language i18n parity). Hurt by unguarded `JSON.parse` on `localStorage` in `AuthenticatedUserListsProvider.tsx`, oversized page components, and mixed state sources. |
| **Testing** | **5 / 10** | 126 unit tests, 17 security tests, 5 privacy tests, 7 professionalization tests, and 4 readiness tests pass. However, a large portion of "unit" and "privacy" tests are static regex/substring checks on source files rather than behavioral/DOM/DB integration tests, and `test:ci` currently fails at `type-check`. |
| **Reliability** | **5 / 10** | Excellent client boot/chunk-error recovery (`boot-watchdog.js`, `chunkErrorRecovery.ts`). Severely undermined by broken daily notification cron, superficial `/api/health` check, uninitialized Sentry (`src/lib/sentry.ts` is dead code), and missing timeout on OpenAI `fetch`. |
| **Scalability** | **4 / 10** | In-memory rate limiting and in-memory enrichment caches do not scale horizontally across serverless instances. Notification worker stores/queries per-user TMDB state (`followed_title_state_user`) and loads all followers for a title into memory. Public profile search does full-table `LIKE '%...%'` scans. |
| **Production Readiness** | **4 / 10** | Fails `npm run type-check`, daily cron cannot run on Vercel Cron as configured, AI endpoint is open to unauthenticated abuse, and error monitoring (Sentry) is not wired up. |

---

## C. Detailed Findings

### CRIT-01: TypeScript Build & CI Gate Failure + Runtime Crash in `validateReview`
- **Severity:** Critical
- **Category:** Code Quality / Correctness
- **File:** `src/lib/validation.ts` (`validateReview`, line 148)
- **Technical Explanation:** `package.json` specifies `"zod": "^4.6.7"`. In Zod v4, `ZodError.errors` was removed in favor of `ZodError.issues`. Line 148 executes `throw new Error(result.error.errors[0].message);`.
- **Why Problematic:** `npm run type-check` (`tsc --noEmit`) fails immediately with `TS2339: Property 'errors' does not exist on type 'ZodError<...>'`. This short-circuits `npm run test:ci` before security, privacy, and i18n checks even execute. At runtime, any invalid review input throws `TypeError: Cannot read properties of undefined (reading '0')` instead of the validation message.
- **Real-World Impact:** CI/CD pipelines fail on `main`, and users submitting invalid reviews experience an unhandled `TypeError`.
- **Recommended Solution:** Replace `result.error.errors[0].message` with `result.error.issues[0]?.message ?? result.error.message`.
- **Example:**
  ```ts
  if (!result.success) {
    const firstIssue = result.error.issues[0]?.message ?? result.error.message;
    logger.warn("Review validation failed", firstIssue);
    throw new Error(firstIssue);
  }
  ```
- **Estimated Effort:** 15 minutes.

---

### CRIT-02: Vercel Cron Job Incompatible with Handler Method & Auth Header + Cursor Bug
- **Severity:** Critical
- **Category:** Backend Quality / Reliability
- **File:** `vercel.json` (lines 4–9) and `api/jobs/check-followed-updates.js` (lines 16–26, 275, 369–371)
- **Technical Explanation:**
  1. `vercel.json` schedules `/api/jobs/check-followed-updates` via Vercel Crons (`0 3 * * *`). Vercel Cron Jobs always send `GET` requests with `Authorization: Bearer <CRON_SECRET>`. However, `api/jobs/check-followed-updates.js:275` rejects any non-`POST` request with `405 Method Not Allowed`, and `isAuthorizedCronCall` (lines 16–26) only checks `x-cron-secret`.
  2. When `deadlineReached` is true (line 369–370), `nextCursor` is computed as:
     ```js
     parsedTitles[Math.max(0, notificationsCreated > 0 ? notificationsCreated - 1 : 0)]?.movieKey || movieIds[0]
     ```
     `notificationsCreated` is the total count of notifications inserted across all followers, **not** the loop index `i`.
- **Why Problematic:** Scheduled episode/release notifications silently fail with `405` on every Vercel Cron invocation. Even if triggered via `POST`, hitting the 8s deadline on a popular title with many followers causes `notificationsCreated` to exceed `parsedTitles.length`, falling back to `movieIds[0]` and creating an infinite loop on the same batch (or skipping titles if `notificationsCreated < i`).
- **Real-World Impact:** Users who follow movies/shows never receive automated release/episode notifications unless an external runner is manually configured; deadline recovery can stall the worker indefinitely.
- **Recommended Solution:** Accept `GET` (for Vercel Cron) and `POST` (for manual/external triggers), verify `Authorization: Bearer <CRON_SECRET>` using constant-time comparison (`crypto.timingSafeEqual`) in addition to `x-cron-secret` if needed, and track `lastProcessedIndex` (`i`) for `nextCursor`.
- **Example:**
  ```js
  let lastProcessedIndex = -1;
  for (let i = 0; i < parsedTitles.length; i++) {
    if (Date.now() - workerStartedAt > FUNCTION_DEADLINE_MS) {
      deadlineReached = true;
      break;
    }
    // ... process title ...
    lastProcessedIndex = i;
  }
  const nextCursor = deadlineReached
    ? parsedTitles[Math.max(0, lastProcessedIndex)]?.movieKey ?? state.cursor_movie_id
    : (movieIds.length >= batchSize ? movieIds[movieIds.length - 1] : null);
  ```
- **Estimated Effort:** 2 hours.

---

### CRIT-03: Unauthenticated Access to Paid OpenAI Endpoint (`/api/recommend`)
- **Severity:** Critical
- **Category:** Security / Financial Abuse
- **File:** `api/recommend.js` (lines 72–132)
- **Technical Explanation:** `POST /api/recommend` calls `enforceRequestSecurity(req, res, "recommend")` (IP-based in-memory rate limit + Origin check) but does **not** call `authenticateRequest(req)` or require CAPTCHA/bot verification. It then forwards the user's `prompt` directly to OpenAI (`gpt-4o-mini` or `OPENAI_MODEL`) using the server's `OPENAI_API_KEY`. Furthermore, the OpenAI `fetch` call (line 113) has no `AbortController` timeout.
- **Why Problematic:** Anyone on the internet (including bots spoofing `Origin: https://cinetrekker.vercel.app` or `Sec-Fetch-Site: same-origin` via `curl` and rotating IPs or hitting different Vercel instances) can exhaust the OpenAI API quota/billing. Without a timeout, a hung OpenAI response can also hold the serverless function until Vercel kills it.
- **Real-World Impact:** Unbounded financial liability (OpenAI bill), service outage for legitimate users, and prompt-injection abuse.
- **Recommended Solution:** Require `authenticateRequest(req)` + `enforceAuthenticatedRequestSecurity` (per-user daily/hourly quota stored in Redis/DB) or Turnstile verification for guests, add an `AbortController` timeout (e.g., 10s), and use `response_format: { type: "json_object" }` for reliable JSON output.
- **Estimated Effort:** 3 hours.

---

### HIGH-01: Non-Distributed In-Memory Rate Limiting in Serverless Environment
- **Severity:** High
- **Category:** Security / Scalability
- **File:** `api/_lib/requestSecurity.js` (lines 38–153)
- **Technical Explanation:** `requestStore` is a module-level `new Map()` in Node.js memory. Despite `docs/PROJECT_CONTEXT.md` and `docs/ARCHITECTURE.md` documenting Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), no Upstash client or REST fetch exists in `api/_lib/requestSecurity.js`.
- **Why Problematic:** Vercel Serverless Functions scale horizontally across isolated microVMs and recycle on cold starts. Each instance has its own empty `Map()`. Attackers or concurrent bursts easily bypass all IP and user rate limits.
- **Real-World Impact:** Rate limits on `/api/feedback` (3/10m), `/api/tmdb-proxy` (240/m), `/api/follow` (12/m), and `/api/recommend` (15/m) are ineffective under real concurrent or distributed traffic.
- **Recommended Solution:** Implement an Upstash Redis REST sliding-window rate limiter in `api/_lib/requestSecurity.js` when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured, with the in-memory `Map` as a local-dev fallback only.
- **Estimated Effort:** 4 hours.

---

### HIGH-02: Pass-Through Trusted Types `default` Policy Neutralizes DOM XSS Protection
- **Severity:** High
- **Category:** Security
- **File:** `src/lib/trustedTypes.ts` (lines 22–44) and `vercel.json` (line 133)
- **Technical Explanation:** `vercel.json` sets `require-trusted-types-for 'script'; trusted-types cinetrekker default dompurify`. However, `src/lib/trustedTypes.ts` registers both `cinetrekker` and `default` policies as raw identity functions: `createHTML: (v) => v`, `createScript: (v) => v`, `createScriptURL: (v) => v`.
- **Why Problematic:** Any accidental or third-party assignment to `innerHTML`, `outerHTML`, or `script.src` automatically invokes the `default` policy, which returns the unsanitized input verbatim—completely defeating Trusted Types enforcement.
- **Real-World Impact:** False sense of DOM XSS immunity; any future `innerHTML` or third-party script injection bug is unmitigated by Trusted Types.
- **Recommended Solution:** Route `createHTML` in `default` through `DOMPurify.sanitize(v)` (with `RETURN_TRUSTED_TYPE: false`), restrict `createScriptURL` to an explicit origin allowlist (`self.location.origin`, `challenges.cloudflare.com`, `cloud.umami.is`, `va.vercel-scripts.com`), and reject `createScript` unless explicitly needed.
- **Estimated Effort:** 2 hours.

---

### HIGH-03: Backend (`api/`) Excluded from Type-Checking and ESLint
- **Severity:** High
- **Category:** Code Quality / Maintainability
- **File:** `tsconfig.json` (lines 33–37), `eslint.config.js` (lines 11, 23)
- **Technical Explanation:**
  - `tsconfig.json` explicitly excludes `"api"` (`"exclude": ["node_modules", "supabase/functions", "api"]`), and `tsconfig.app.json` only includes `["src"]`. Thus, `api/enrichment.ts`, `api/follow.ts`, and `api/_lib/metadata/*.ts` are **never type-checked** by `npm run type-check`!
  - `eslint.config.js` only targets `files: ["**/*.{ts,tsx}"]`, leaving all `api/**/*.js`, `api/_lib/*.js`, and `scripts/*.mjs` completely unlinted, and disables `@typescript-eslint/no-unused-vars`.
- **Why Problematic:** Type errors, dead imports (e.g., unused `fs` and `path` in `api/recommend.js:8-9`), and unsafe patterns in backend serverless functions go undetected by CI.
- **Real-World Impact:** Backend regressions ship directly to production without static analysis.
- **Recommended Solution:** Add a `tsconfig.api.json` covering `api/**/*.ts` (with `checkJs` optional or gradual) and include it in `npm run type-check`. Extend `eslint.config.js` to lint `api/**/*.js` with Node globals and re-enable `@typescript-eslint/no-unused-vars` (with `argsIgnorePattern: "^_"`).
- **Estimated Effort:** 3 hours.

---

### HIGH-04: Superficial Health Check (`/api/health`) Gives False Positives
- **Severity:** High
- **Category:** Reliability / Observability
- **File:** `api/health.js` (lines 13–21)
- **Technical Explanation:** `buildDependencies()` only checks whether `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TMDB_API_KEY`, and `CRON_SECRET` are non-empty strings via `getMissingServerEnv()`. It never tests actual connectivity to Supabase or TMDB.
- **Why Problematic:** If Supabase is experiencing an outage, the service role key is revoked, or DNS/network fails, `/api/health` still returns `200 OK` (`status: "ok"`), misleading uptime monitors and the `/status` page.
- **Real-World Impact:** Delayed incident detection during real database or upstream outages.
- **Recommended Solution:** Perform a lightweight, timeout-bounded (e.g., 2s) Supabase query (e.g., `SELECT 1` or head query on `notification_worker_state`) and optionally a cached/lightweight upstream check, returning `503` if the database is unreachable.
- **Estimated Effort:** 1.5 hours.

---

### HIGH-05: Monolithic God Components Across Core Pages (1,000–3,535 Lines)
- **Severity:** High
- **Category:** Architecture / Maintainability
- **Files:**
  - `src/pages/Profile.tsx` (3,535 lines)
  - `src/pages/Details.tsx` (1,751 lines)
  - `src/pages/Search.tsx` (1,624 lines)
  - `src/pages/Settings.tsx` (1,565 lines)
  - `src/pages/Calendar.tsx` (1,512 lines)
  - `src/pages/Achievements.tsx` (1,158 lines)
  - `src/pages/EnhancedStats.tsx` (1,063 lines)
- **Technical Explanation:** Core pages combine data fetching, state orchestration, derived analytics calculations, modal state, and hundreds of lines of JSX in single files.
- **Why Problematic:** Tightly coupled logic prevents unit testing, increases cognitive load, causes frequent merge conflicts, and risks unintended re-renders when any local state changes.
- **Real-World Impact:** Velocity degrades rapidly as features are added; regressions in one section of `Profile` or `Details` are hard to isolate.
- **Recommended Solution:** Incrementally extract domain hooks (e.g., `useProfileAnalytics`, `useSettingsPrivacy`) and feature subcomponents into `src/features/<domain>/` or `src/components/<domain>/`.
- **Estimated Effort:** 3–5 days (incremental).

---

### HIGH-06: Per-User Notification State Duplication & Unbounded Fan-Out in Cron Worker
- **Severity:** High
- **Category:** Database Design / Scalability
- **File:** `api/jobs/check-followed-updates.js` (lines 214–261, 316–339)
- **Technical Explanation:**
  1. `followed_title_state_user` stores a full TMDB snapshot (`release_date`, `status`, `number_of_seasons`, `last_episode_air_date`, etc.) **per `(user_id, movie_id)` pair** rather than once per `movie_id`.
  2. For each batch of 12–50 titles, the worker loads **all** `movie_followers` and **all** `followed_title_state_user` rows for those titles into memory in a single serverless invocation and upserts them all at once.
- **Why Problematic:** If 5,000 users follow a single popular show, the worker stores 5,000 identical copies of TMDB metadata, fetches 5,000+5,000 rows in one lambda, and attempts to upsert 5,000 state rows + 5,000 notification rows within an 8-second deadline.
- **Real-World Impact:** Memory exhaustion, Supabase payload timeouts, and missed notifications at scale (10k–100k users).
- **Recommended Solution:** Store title state once per `movie_id` in a `followed_title_state` table, compute diffs once per title, and fan out notifications in paged batches (e.g., 500 user IDs per insert chunk) or via a Postgres RPC / queue.
- **Estimated Effort:** 1–2 days.

---

### HIGH-07: Public Profile Search Performs Full-Table Wildcard Scan + Correlated Subqueries
- **Severity:** High
- **Category:** Database Design / Performance
- **File:** `supabase/migrations/20260814190000_add_public_social_profile_rpc.sql` (`list_public_profiles`, lines 53–93)
- **Technical Explanation:** `list_public_profiles` filters with `lower(COALESCE(p.display_name, '')) LIKE '%' || lower(btrim(search_term)) || '%'` and computes `followers_count` and `comments_count` via correlated subqueries in both the `SELECT` list and `ORDER BY` clause.
- **Why Problematic:** Leading-wildcard `LIKE '%...%'` cannot use standard B-tree indexes, forcing a sequential scan of `profiles` on every search. Correlated subqueries execute per candidate row before sorting.
- **Real-World Impact:** At 100,000 accounts, `/people` search latency will spike into seconds and consume significant Postgres CPU.
- **Recommended Solution:** Enable `pg_trgm` and add a GIN trigram index on `lower(display_name)` (`WHERE is_public = true`), and/or maintain denormalized `followers_count` / `comments_count` columns or pre-aggregated counts.
- **Estimated Effort:** 3 hours.

---

### MED-01: Unguarded `JSON.parse` on `localStorage` in `AuthenticatedUserListsProvider`
- **Severity:** Medium
- **Category:** Frontend Quality / Reliability
- **File:** `src/contexts/AuthenticatedUserListsProvider.tsx` (lines 90–94)
- **Technical Explanation:** `setHiddenRecommendations(JSON.parse(storedHidden))` parses `localStorage` without a `try/catch` or schema check.
- **Why Problematic:** Any corrupted or manually edited `localStorage` value crashes the `AuthenticatedUserListsProvider` effect/state initialization.
- **Real-World Impact:** Authenticated or guest users with corrupted `cinetrekker_hidden_recommendations` data cannot use watchlist/watched lists until they clear site data.
- **Recommended Solution:** Wrap `JSON.parse` in `try/catch` and validate `Array.isArray(parsed)`, falling back to `[]`.
- **Estimated Effort:** 15 minutes.

---

### MED-02: Synchronous GoTrue Round-Trip on Every Authenticated API Request
- **Severity:** Medium
- **Category:** Performance / Reliability
- **File:** `api/_lib/supabaseAdmin.js` (lines 8–11, 54)
- **Technical Explanation:** `authenticateRequest` calls `supabase.auth.getUser(accessToken)` on every request to `/api/follow`, `/api/notifications`, and `/api/user/followed`.
- **Why Problematic:** Adds a network hop to Supabase Auth on every API call and makes all authenticated Vercel functions fail with `500` if GoTrue experiences transient latency.
- **Real-World Impact:** Higher p95 API latency (+50–150ms) and tighter coupling to GoTrue availability.
- **Recommended Solution:** Verify Supabase JWTs locally using `jose` against Supabase's JWKS endpoint (cached) for read-heavy endpoints, reserving `getUser()` for sensitive account mutations if immediate revocation checking is required.
- **Estimated Effort:** 3 hours.

---

### MED-03: Error Monitoring (Sentry) Is Installed and Documented but Never Initialized
- **Severity:** Medium
- **Category:** Reliability / Observability / Documentation Drift
- **File:** `src/lib/sentry.ts`, `src/main.tsx`, `package.json` (`@sentry/react`, `@sentry/node`)
- **Technical Explanation:** `src/lib/sentry.ts` exports `initSentry()`, and `docs/PROJECT_CONTEXT.md` states `src/main.tsx` handles Sentry error monitoring. However, `initSentry()` is never imported or called anywhere in `src/`, and `@sentry/node` is never used in `api/`.
- **Why Problematic:** Production exceptions are only logged to console or sent as coarse tokens to `/api/client-errors` (which itself has no persistent storage unless `OPERATIONAL_ALERT_WEBHOOK_URL` is configured). Meanwhile, `@sentry/react` and `@sentry/node` bloat `package.json`.
- **Real-World Impact:** No stack-trace observability in production, plus unused dependencies.
- **Recommended Solution:** Either wire `initSentry()` into `src/main.tsx` (respecting zero-PII scrubbing via `beforeSend`) and `@sentry/node` in `api/`, or remove both packages and `src/lib/sentry.ts` and update `docs/PROJECT_CONTEXT.md`.
- **Estimated Effort:** 2 hours.

---

### MED-04: Dead Code & Unused Dependencies
- **Severity:** Medium
- **Category:** Code Quality / Dependencies
- **Files:**
  - `api/_lib/rateLimitMiddleware.ts` (256 lines, never imported)
  - `src/lib/sentry.ts` (never imported)
  - `api/recommend.js:8-9` (unused `fs` and `path` imports)
  - `package.json`: `html-to-image`, `picomatch`, `@sentry/node`, `@sentry/react`, `scheduler` (direct dep), `@typescript-eslint/eslint-plugin` + `@typescript-eslint/parser` v6.15.0 (redundant with `typescript-eslint` v8.36.0).
  - `lodash` (`^4.18.1`) used only for `debounce` and `uniqBy` in `src/utils/helpers.ts`.
- **Why Problematic:** Increases install size, supply-chain surface, and developer confusion (e.g., `rateLimitMiddleware.ts` vs `requestSecurity.js`).
- **Real-World Impact:** Maintenance drag and unnecessary dependency surface.
- **Recommended Solution:** Remove unused files, imports, and packages; replace `lodash/debounce` and `lodash/uniqBy` with small native TypeScript helpers.
- **Estimated Effort:** 1.5 hours.

---

### MED-05: Duplicated TMDB Proxy Logic & Inconsistent Default Maturity Policy
- **Severity:** Medium
- **Category:** Architecture / Consistency
- **Files:** `api/tmdb-proxy.js`, `supabase/functions/tmdb-proxy/index.ts`, `src/services/tmdb.ts` (line 72–115), `src/main.tsx` (line 35–55)
- **Technical Explanation:**
  1. `api/tmdb-proxy.js` and `supabase/functions/tmdb-proxy/index.ts` duplicate TMDB proxying and maturity filtering logic.
  2. When `localStorage` has no `cinetrekker_content_policy`, `src/services/tmdb.ts` defaults to `SafetyLevel.NONE` and `src/main.tsx` defaults `includeAdult = true`, whereas `api/tmdb-proxy.js` (`parseMaturityRating(null)`) defaults to `"strict"`.
- **Why Problematic:** Divergent defaults between client cache keys and server filtering can cause subtle cache/filtering mismatches, and maintaining two proxy implementations risks security-filter drift.
- **Real-World Impact:** Inconsistent content filtering for first-time visitors.
- **Recommended Solution:** Standardize the default maturity level (`"strict"` or `"moderate"`) across `main.tsx`, `tmdb.ts`, and `api/tmdb-proxy.js`, and deprecate/remove the duplicate Supabase Edge Function proxy if Vercel `/api/tmdb-proxy` is canonical.
- **Estimated Effort:** 2 hours.

---

### MED-06: Missing Pagination on `/api/user/followed` & Unbounded In-Memory Caches in `/api/enrichment`
- **Severity:** Medium
- **Category:** Backend Quality / Scalability
- **Files:** `api/user/followed.js` (lines 68–73), `api/enrichment.ts` (lines 37–47)
- **Technical Explanation:** `/api/user/followed` returns all `movie_followers` rows for a user without `limit`/`range`. `api/enrichment.ts` stores `ratingsCache`, `tvScheduleCache`, `tvDetailsCache`, and `tvEpisodesCache` in unbounded `Map()`s without max-entry eviction.
- **Why Problematic:** Power users following thousands of titles produce large payloads; warm serverless instances caching thousands of IMDb IDs can accumulate memory.
- **Real-World Impact:** Latency spikes for heavy users and potential OOM on long-lived warm lambdas.
- **Recommended Solution:** Add pagination (`page`, `limit`) to `/api/user/followed` and cap `enrichment.ts` in-memory caches (e.g., max 500 entries with FIFO/LRU eviction), or move shared caching to Upstash Redis.
- **Estimated Effort:** 2 hours.

---

### LOW-01: Static-Regex Unit Tests Mask Missing Component & DB Integration Coverage
- **Severity:** Low (Engineering Quality)
- **Category:** Testing
- **Files:** `tests/professionalization-regression.test.mjs`, `tests/profile-privacy-rls.test.mjs`, etc.
- **Technical Explanation:** Many `.test.mjs` files read `.tsx` or `.sql` files with `fs.readFileSync` and assert regex/string matches rather than rendering components or executing queries against a test Postgres instance.
- **Why Problematic:** Refactoring component internals or renaming symbols breaks regex tests even when behavior is identical, while actual runtime bugs (like `validateReview` throwing `TypeError` in Zod v4) pass unnoticed.
- **Real-World Impact:** Brittle test maintenance and false confidence in RLS/UI behavior.
- **Recommended Solution:** Keep `node --test` for pure logic (`continueWatching`, `tvmaze`, `library-importer`), add Vitest + React Testing Library for critical UI/context behavior, and run `supabase test db` (pgTAP) or ephemeral Postgres checks in CI for RLS policies.
- **Estimated Effort:** 2–3 days (ongoing).

---

### LOW-02: Minor Code Hygiene & Documentation Drift
- **Severity:** Low
- **Category:** Maintainability
- **Files:** `src/lib/chunkErrorRecovery.ts` (lines 1–19 duplicate JSDoc; lines 86–87 duplicate `sessionStorage.removeItem`), `docs/PROJECT_CONTEXT.md` (lists React `19.2.4`, Vite `8.0.16`, Upstash Redis, and active Sentry; `package.json` has React `19.3.1`, Vite `8.3.5`, no Upstash, inactive Sentry).
- **Recommended Solution:** Clean up duplicate lines in `chunkErrorRecovery.ts` and synchronize `docs/PROJECT_CONTEXT.md` with actual `package.json` versions and implemented infrastructure.
- **Estimated Effort:** 30 minutes.

---

## D. Architectural Recommendations

| Action | Targets & Rationale |
|---|---|
| **Keep Unchanged** | • `supabase/migrations/` RLS model (`auth.uid() = user_id` + `SECURITY DEFINER` RPCs with `SET search_path = public`).<br>• 4-tier chunk-error recovery (`boot-watchdog.js`, `sw.js`, `chunkErrorRecovery.ts`, `ErrorBoundary.tsx`).<br>• Multi-provider metadata normalization layer (`api/_lib/metadata/`) and consolidated `api/enrichment.ts` pattern (respects Vercel Hobby 12-function cap).<br>• Zero-PII telemetry allowlisting (`api/client-errors.js`) and strict i18n key parity gates. |
| **Refactor** | • Split God pages (`Profile.tsx`, `Details.tsx`, `Search.tsx`, `Settings.tsx`, `Calendar.tsx`) into feature-scoped hooks and presentational subcomponents.<br>• Consolidate `tsconfig` and `eslint.config.js` to cover `api/` and `scripts/` with unused-var checks enabled.<br>• Remove `tmdbResponseCache` in `src/services/tmdb.ts` where TanStack Query already manages caching, keeping only in-flight request deduplication. |
| **Redesign** | • Replace `followed_title_state_user` per-user state duplication with a single `followed_title_state` table keyed by `movie_id` + chunked notification fan-out.<br>• Replace in-memory `requestStore` in `api/_lib/requestSecurity.js` with Upstash Redis REST sliding-window rate limiting.<br>• Gate `/api/recommend` behind user authentication + per-user quota (or Turnstile + strict budget). |
| **Remove** | • Dead files: `api/_lib/rateLimitMiddleware.ts`, `src/lib/sentry.ts` (if not wired up).<br>• Unused dependencies: `html-to-image`, `picomatch`, `@sentry/node`, `@sentry/react` (unless wired), legacy `@typescript-eslint/*` v6 packages, and `lodash` (replace 2 helpers with native TS).<br>• Duplicate Supabase Edge Function `tmdb-proxy` if Vercel `/api/tmdb-proxy` is the single canonical proxy. |
| **Introduce** | • Real DB connectivity probe in `/api/health`.<br>• `pg_trgm` GIN index on `public.profiles(lower(display_name))` for `list_public_profiles`.<br>• Behavioral unit tests for `src/lib/validation.ts` and critical contexts, plus CI `tsc` coverage for `api/`. |

---

## E. Performance & Scalability Assessment

*Note: Concurrency projections below are architectural estimates derived from code inspection, not load-test measurements.*

### Current Bottlenecks (Observed in Code)
1. **Per-request GoTrue `getUser()` (`api/_lib/supabaseAdmin.js`):** Every authenticated API call makes an external HTTP call to Supabase Auth.
2. **Public Profile Search (`list_public_profiles`):** `LIKE '%term%'` + correlated `follows`/`comments` subqueries cause sequential scans.
3. **Cron Worker Fan-Out (`api/jobs/check-followed-updates.js`):** Loads all followers and per-user state rows for a batch of titles into one serverless invocation's memory.

### Scale Projections

| Scale Target | Expected Behavior & Failure Modes |
|---|---|
| **100 Simultaneous Users** | **Mostly Smooth.** TMDB CDN/Vercel `s-maxage` caching absorbs most read traffic. In-memory rate limiting begins to drift across warm lambda instances. |
| **1,000 Simultaneous Users** | **Degraded Rate Limiting & Auth Latency.** Multiple Vercel lambda instances mean IP rate limits multiply by instance count. GoTrue `getUser()` adds latency spikes on `/api/notifications` polling. Unauthenticated `/api/recommend` bursts can hit OpenAI rate limits. |
| **10,000 Simultaneous Users** | **API & Upstream Exhaustion.** In-memory rate limiting is effectively non-existent; `/api/recommend` is vulnerable to cost/quota exhaustion; `/api/enrichment` in-memory caches miss on cold starts and risk OMDb/TVmaze upstream rate limits; Vercel Hobby function execution/bandwidth limits become a hard ceiling. |
| **100,000 Registered Accounts** | **Database & Cron Bottlenecks.** `list_public_profiles` sequential scans + correlated counts degrade `/people` search; `followed_title_state_user` duplicates popular title state across thousands of rows; `check-followed-updates` 8s deadline and single-invocation fan-out cannot process popular titles or full follower graphs without chunked queues. |

---

## F. Security Findings Summary

| ID | Risk / OWASP Category | Severity | Summary & Exploitation Scenario | Remediation |
|---|---|---|---|---|
| **CRIT-03** | A04 Insecure Design / Cost Abuse | **Critical** | `/api/recommend` is unauthenticated; bots can spoof `Origin` / `Sec-Fetch-Site: same-origin` via non-browser HTTP clients and burn OpenAI credits across serverless instances. | Require `authenticateRequest` + per-user quota (or Turnstile) + `AbortController` timeout. |
| **HIGH-01** | A04 / API4 Unrestricted Resource Consumption | **High** | Rate limiting (`api/_lib/requestSecurity.js`) is in-memory only (`Map`). Distributed requests across Vercel lambdas bypass IP/user limits. | Wire Upstash Redis REST sliding-window rate limiter. |
| **HIGH-02** | A03 Injection (DOM XSS Defense) | **High** | `src/lib/trustedTypes.ts` registers a pass-through `default` policy (`(v) => v`), neutralizing CSP `require-trusted-types-for 'script'`. | Sanitize `createHTML` via DOMPurify and allowlist `createScriptURL` origins. |
| **INFO-01** | A01 Broken Access Control (Positive) | **Pass** | `follow.ts`, `user/followed.js`, `notifications.js`, and `profiles` RLS/RPCs properly enforce `auth.uid()` and reject `user_id` mismatches (IDOR-safe). | Maintain existing server-side checks and add DB-level integration tests. |

---

## G. Prioritized Action Plan

| Priority | Task | Effort | Dependencies | Expected Benefit |
|---|---|---|---|---|
| **1. Critical** | Fix `result.error.issues` in `src/lib/validation.ts:148` | 15m | None | Restores `npm run type-check`, `test:ci`, and `validateReview` runtime safety. |
| **2. Critical** | Fix `/api/jobs/check-followed-updates.js` (`GET` + `Bearer CRON_SECRET` + `lastProcessedIndex` cursor) | 2h | None | Unblocks daily Vercel Cron notifications and eliminates infinite cursor loops. |
| **3. Critical** | Require auth + per-user quota + timeout on `/api/recommend` | 3h | Upstash or DB quota | Prevents unauthenticated OpenAI billing/quota abuse. |
| **4. High** | Implement Upstash Redis REST rate limiting in `api/_lib/requestSecurity.js` | 4h | Upstash env vars | Enforces real distributed rate limiting across serverless instances. |
| **5. High** | Harden `src/lib/trustedTypes.ts` `default` policy with DOMPurify & URL allowlist | 2h | None | Makes CSP Trusted Types enforcement genuinely effective. |
| **6. High** | Add `tsconfig.api.json` & extend `eslint.config.js` to `api/` + enable unused-vars | 3h | None | Catches backend type errors and dead code in CI. |
| **7. High** | Add real DB connectivity check to `/api/health` | 1.5h | None | Accurate production health monitoring. |
| **8. High** | Add `pg_trgm` GIN index for `list_public_profiles` & deduplicate `followed_title_state` | 1–2d | Supabase migration | Prevents 100k-user search and cron scalability cliffs. |
| **9. Medium** | Guard `JSON.parse` in `AuthenticatedUserListsProvider.tsx`, add timeout/pagination fixes, clean dead code (`rateLimitMiddleware.ts`, unused deps) | 4h | None | Eliminates client crash vector and reduces bundle/repo bloat. |
| **10. Long-Term** | Decompose `Profile.tsx`, `Details.tsx`, `Search.tsx`, `Settings.tsx`, `Calendar.tsx` into feature modules + add RTL/Vitest component tests | 1–2w | None | Sustainable engineering velocity and regression safety. |

---

## H. Final Verdict

1. **Would you approve this codebase for a professional SaaS production release?**  
   **No.** Not in its current state.

2. **What prevents it from reaching that standard?**  
   An active `tsc --noEmit` failure in `src/lib/validation.ts`, a daily notification cron job that cannot execute on Vercel Cron (`405` on `GET`), an unauthenticated OpenAI endpoint exposed to cost abuse, non-distributed in-memory rate limiting, and unmonitored/unlinted backend code.

3. **What are the five most important improvements?**  
   1. Fix `ZodError.issues` in `src/lib/validation.ts` to restore green CI type-checking.
   2. Fix `/api/jobs/check-followed-updates.js` HTTP method/auth/cursor logic.
   3. Lock down `/api/recommend` with authentication, per-user quotas, and request timeouts.
   4. Replace in-memory rate limiting with distributed Upstash Redis rate limiting.
   5. Type-check and lint `api/` in CI and wire up real error/health observability.

4. **What architectural mistakes could become expensive in the future?**  
   - **Per-user state duplication in `followed_title_state_user`:** Linearly multiplies storage and cron write amplification with user growth.
   - **3,500-line God pages (`Profile.tsx`):** Every new feature compounds coupling and regression risk.
   - **Vercel Hobby 12-function ceiling:** Multiplexing unrelated actions into single files (`enrichment.ts`, `notifications.js`) works now, but will force an architectural split or plan upgrade as the API grows.
   - **Static-regex tests instead of behavioral tests:** Creates brittle false confidence while real runtime/type bugs slip through.

5. **Realistic Engineering Maturity:**  
   **Early-Stage Beta / Solo-Built Product (4.5 / 10 overall SaaS readiness).** Strong product vision, good security instincts on RLS and privacy, and solid client resilience—now needing disciplined engineering hardening before commercial scale.

---

## Verification & Audit Limitations Log

Executed during this audit (no project files were modified):
- `npm run lint`: **Passed** (0 errors; note `eslint.config.js` excludes `.js`/`.mjs` and disables `no-unused-vars`).
- `npm run type-check`: **Failed** (`src/lib/validation.ts(148,34): error TS2339: Property 'errors' does not exist on type 'ZodError<...>'`).
- `npm run test:security`: **Passed** (17/17 tests).
- `npm run test:privacy`: **Passed** (5/5 tests).
- `npm run test:professionalization`: **Passed** (7/7 tests).
- `npm run i18n:verify`: **Passed** (`en`, `ar`, `de`, `es`, `fr`, `tr` parity verified).
- `npm run test:readiness`: **Passed** (4/4 tests).
- `npm run test:unit`: **Passed** (126/126 tests).
- `npm audit --omit=dev`: **Passed** (0 vulnerabilities).
- `npm run build`: **Blocked by local Windows environment** (`@swc/core` `ERR_SWC_NATIVE_CACHE` DACL validation error on `C:\`; production bundle size could not be measured locally).
- **Playwright E2E & Visual Regression Suites** (`test:smoke`, `test:e2e:desktop`, `test:analytics-privacy`): **Not executed** during this static/unit audit.
