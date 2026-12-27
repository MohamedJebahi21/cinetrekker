import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (relative) =>
  fs.readFileSync(path.join(root, relative), "utf8");

test("health endpoint is cache-safe, dependency-only, and does not return configuration values", () => {
  const source = read("api/health.js");

  assert.match(source, /Cache-Control", "no-store, max-age=0/);
  assert.match(source, /X-Robots-Tag", "noindex, nofollow/);
  assert.match(source, /dependencies,/);
  assert.match(source, /status: ready \? "ok" : "degraded"/);
  assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY:\s*getServerEnv/);
  assert.doesNotMatch(source, /TMDB_API_KEY:\s*getServerEnv/);
});

test("client incident reporting excludes raw errors, stacks, identifiers, and route paths", () => {
  const client = read("src/lib/operationalReporting.ts");
  const endpoint = read("api/client-errors.js");

  assert.match(client, /routeGroup/);
  assert.match(client, /errorFingerprint/);
  assert.match(client, /incidentKeys/);
  assert.doesNotMatch(client, /error\.stack/);
  assert.doesNotMatch(client, /error\.message/);
  assert.match(endpoint, /const ALLOWED_EVENTS/);
  assert.match(endpoint, /enforceRequestSecurity\(req, res, "client-errors"\)/);
  assert.doesNotMatch(endpoint, /body\.stack/);
  assert.doesNotMatch(endpoint, /body\.message/);
});

test("the public status route and localized support label remain available", () => {
  const app = read("src/AppRoutes.tsx");
  const footer = read("src/components/Footer.tsx");

  assert.match(app, /path="\/status"/);
  assert.match(app, /ServiceStatus/);
  assert.match(footer, /to="\/status"/);
  assert.match(footer, /footer\.serviceStatus/);

  for (const locale of ["en", "ar", "fr", "tr", "es", "de"]) {
    const translations = read(`src/locales/${locale}.json`);
    assert.match(translations, /"serviceStatus"\s*:/);
  }
});

test("the public readiness probe checks only safe read-only routes", () => {
  const probe = read("scripts/check-public-readiness.mjs");

  assert.match(probe, /CINETREKKER_PUBLIC_URL \|\| "https:\/\/cinetrekker\.pages\.dev"/);

  for (const route of ["/api/health", "/status", "/notifications", "/trust", "/measurement", "/partnerships"]) {
    assert.match(probe, new RegExp(route));
  }
  assert.match(probe, /readOnly: true/);
  assert.match(probe, /redirect: "manual"/);
  assert.doesNotMatch(probe, /supabase|service.role|authorization|insert|update|delete/i);
  assert.doesNotMatch(probe, /console\.log\(.*text/);
});

test("the Pages schedule calls the protected endpoint with the Actions secret", () => {
  const workflow = read(".github/workflows/followed-updates.yml");
  const runner = read("scripts/run-followed-updates.mjs");
  assert.match(workflow, /cron: '0 3 \* \* \*'/);
  assert.match(workflow, /secrets\.CRON_SECRET/);
  assert.match(workflow, /run: node scripts\/run-followed-updates\.mjs/);
  assert.match(runner, /https:\/\/cinetrekker\.pages\.dev/);
  assert.match(runner, /api\/jobs\/check-followed-updates/);
  assert.match(runner, /redirect: "error"/);
  assert.doesNotMatch(workflow, /echo.*CRON_SECRET/);
});
