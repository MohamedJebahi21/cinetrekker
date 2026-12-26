# Audit remediation and release checks

The issue checklist is in [CINETREKKER_AUDIT_TODO.md](../CINETREKKER_AUDIT_TODO.md). Local verification uses Node 22 and npm.

## Production configuration

Set the server-side `TMDB_API_KEY` to a TMDB v3 key or v4 read token. The metadata pages, sitemap and catalog proxy support both. Configure `APP_BASE_URL` for the public origin.

Cloudflare Pages does not run the `scheduled` handler in `worker.js`. The GitHub Actions **Followed title updates** workflow calls the protected endpoint daily at 03:00 UTC. Set the same strong `CRON_SECRET` in GitHub Actions secrets and the Cloudflare Pages production environment. Verify the workflow after merging it to `main`. If the Vercel deployment is reactivated, disable its duplicate cron before enabling both schedulers.

Feedback requires a matching public and private CAPTCHA pair. For Turnstile use `VITE_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. The legacy `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is also supported. For reCAPTCHA use `VITE_RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY`. Set the public site key in the server runtime as well as the build environment where applicable. Configure `RESEND_API_KEY`, `FEEDBACK_TO_EMAIL` and a verified `FEEDBACK_FROM_EMAIL` for delivery. Keep secrets in the hosting provider's secret store.

Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared rate limits. Health reports whether a distributed limiter is configured. Sensitive endpoints return 503 if the configured service fails. Without configuration, limits remain instance-local and the server logs a warning.

## Release verification

1. Deploy the reviewed revision through the normal release process.
2. Check that `/api/health` returns JSON and inspect its dependency status and rate-limit mode.
3. Request real movie, TV and person URLs without JavaScript. Confirm unique titles, descriptions, canonical links and JSON-LD.
4. Request `/sitemap.xml` and every linked chunk. Confirm movie and TV URLs appear and resolve.
5. Check `GET /api/feedback` for availability. Submit a test message to a controlled inbox and confirm delivery.
6. Exercise guest import with disposable accounts containing conflicting entries. Confirm existing account data and unmerged local entries survive.
7. Verify CAPTCHA widgets, mobile spotlight controls and language switching on the deployed origin.

The Cloudflare sitemap cache is per location and may be absent after eviction. If upstream data and the cache are both unavailable, the sitemap returns 503 and can be retried. The in-process cache also retains the last successful result for the lifetime of an instance.

## Local checks

Run `npm run test:ci`, `npm run test:unit`, `npm run test:smoke`, `npm run build` and `npm audit`. The unit suite includes a bundled Pages adapter test with mocked upstream responses. It does not verify production secrets, provider delivery or deployed routing.
