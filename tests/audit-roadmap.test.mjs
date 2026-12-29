import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readAllLibraryRows, newestLibraryRowsFirst } from "../src/lib/readAllLibraryRows.ts";
import { buildReleaseCalendar } from "../src/lib/calendarExport.ts";
import { filterSearchParams, parseSavedSearchFilters } from "../src/lib/savedSearchFilters.ts";
import { encodeSharedCollection, decodeSharedCollection } from "../src/lib/sharedCollection.ts";
import { isDiaryDate, parseGuestDiary } from "../src/lib/viewingDiary.ts";
import { isPublicSupabaseKey, isSupabaseProjectUrl } from "../src/lib/supabasePublicConfig.ts";
import { setBoundedCache } from "../api/_lib/boundedCache.js";
import { isAllowedTmdbEndpoint } from "../supabase/functions/_shared/tmdbPolicy.js";
import { checkTmdbEdgeRateLimit, getTmdbEdgeClientKey } from "../supabase/functions/_shared/tmdbRateLimit.js";
import { checkRequestEnvelope, enforceRequestSecurity, resetRequestSecurityStateForTests } from "../api/_lib/requestSecurity.js";
import { runFollowedUpdates } from "../scripts/run-followed-updates.mjs";
import { measureTraffic, percentile } from "../scripts/measure-staging-traffic.mjs";
import { checkSecurityHeaders } from "../scripts/verify-deployment-headers.mjs";

// Requests in these tests omit Origin, which is only accepted outside production.
process.env.NODE_ENV ??= "test";

test("library pagination continues through server caps and propagates errors", async () => {
  const source = ["a", "b", "c", "d", "e"].map(id => ({ id }));
  const rows = await readAllLibraryRows(async after => source.slice(after ? source.findIndex(row => row.id === after) + 1 : 0, after ? source.findIndex(row => row.id === after) + 3 : 2));
  assert.deepEqual(rows, source);
  await assert.rejects(readAllLibraryRows(async () => [{ id: "a" }]), /did not advance/);
  await assert.rejects(readAllLibraryRows(async () => { throw Error("offline"); }), /offline/);
  assert.deepEqual(newestLibraryRowsFirst([{ id: "a", d: "2024" }, { id: "b", d: "2025" }], r => r.d).map(r => r.id), ["b", "a"]);
});

test("bounded caches evict expired and oldest entries", () => {
  const cache = new Map();
  setBoundedCache(cache, "expired", { expiresAt: 0 }, 2);
  setBoundedCache(cache, "a", { expiresAt: Date.now() + 10000 }, 2);
  setBoundedCache(cache, "b", { expiresAt: Date.now() + 10000 }, 2);
  assert.deepEqual([...cache.keys()], ["a", "b"]);
  setBoundedCache(cache, "c", { expiresAt: Date.now() + 10000 }, 2);
  assert.deepEqual([...cache.keys()], ["b", "c"]);
});

test("TMDB gateway accepts catalog paths only and fails closed on Redis errors", async () => {
  assert.equal(isAllowedTmdbEndpoint("/tv/123/season/2"), true);
  for (const path of ["/account", "/authentication/token", "/movie/1/../../account", "/search/movie?api_key=x"]) {
    assert.equal(isAllowedTmdbEndpoint(path), false);
  }
  assert.equal((await checkTmdbEdgeRateLimit({ url: "https://example.test", token: "test" }, async () => new Response("", { status: 503 }))).status, 503);
  assert.equal((await checkTmdbEdgeRateLimit({ url: "https://example.test" })).status, 503);
  const key = await getTmdbEdgeClientKey(new Request("https://example.test", { headers: { "x-forwarded-for": "192.0.2.1" } }));
  assert.match(key, /^[a-f0-9]{64}$/);
  const now = Date.now() + 60000;
  for (let i = 0; i < 240; i++) assert.equal((await checkTmdbEdgeRateLimit({ clientKey: key }, fetch, now)).allowed, true);
  assert.equal((await checkTmdbEdgeRateLimit({ clientKey: key }, fetch, now)).status, 429);
});

test("request envelope does not consume endpoint quota", async () => {
  resetRequestSecurityStateForTests();
  const req = { method: "POST", headers: {}, socket: { remoteAddress: "test-envelope" } };
  const res = { setHeader() {} };
  for (let i = 0; i < 40; i++) assert.equal((await checkRequestEnvelope(req, res, "feedback")).ok, true);
  assert.equal((await enforceRequestSecurity(req, res, "feedback")).ok, true);
  resetRequestSecurityStateForTests();
});

test("calendar export includes only distinct tracked dates and escapes text", () => {
  const item = { id: 1, type: "movie", date: "2026-12-26", title: "A, B; C\nD", isFollowed: true };
  const result = buildReleaseCalendar([item, item, { ...item, id: 2, isFollowed: false }], new Date("2026-12-26T12:00:00Z"));
  assert.equal(result.count, 1);
  assert.match(result.content, /DTSTART;VALUE=DATE:20261226/);
  assert.ok(result.content.includes("SUMMARY:A\\, B\\; C\\nD"));
  assert.ok(result.content.endsWith("END:VCALENDAR\r\n"));
  const long = buildReleaseCalendar([{ ...item, title: "映画".repeat(40) }, { ...item, date: "2026-02-30" }]);
  assert.equal(long.count, 1);
  assert.ok(long.content.split("\r\n").every(line => Buffer.byteLength(line, "utf8") <= 75));
  assert.ok(long.content.replace(/\r\n /g, "").includes("映画".repeat(40)));
});

test("saved filters exclude search text and malformed storage", () => {
  assert.equal(filterSearchParams(new URLSearchParams("q=private&genre=12&sort=popularity.desc")), "genre=12&sort=popularity.desc");
  assert.deepEqual(parseSavedSearchFilters("{"), []);
  assert.deepEqual(parseSavedSearchFilters('[{"name":"Test","filters":"q=private&year=2025"}]'), [{ name: "Test", filters: "year=2025" }]);
});

test("shared collection contains only public title references and rejects malformed input", () => {
  const encoded = encodeSharedCollection({ name: "Film list", description: "Hi", items: [
    { mediaId: 1, mediaType: "movie", userId: "private" }, { mediaId: 1, mediaType: "movie" },
  ] });
  assert.deepEqual(decodeSharedCollection("#" + encoded), { name: "Film list", description: "Hi", items: [{ mediaId: 1, mediaType: "movie" }] });
  assert.ok(!decodeURIComponent(encoded).includes("private"));
  assert.equal(decodeSharedCollection("%broken"), null);
});

test("diary accepts real dates and migration restricts access to owners", () => {
  assert.equal(isDiaryDate("2024-02-29"), true);
  assert.equal(isDiaryDate("2025-02-29"), false);
  assert.deepEqual(parseGuestDiary("{}"), []);
  const sql = readFileSync(new URL("../supabase/migrations/20261227135712_add_viewing_diary.sql", import.meta.url), "utf8");
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /USING \(\(SELECT auth.uid\(\)\) = user_id\) WITH CHECK \(\(SELECT auth.uid\(\)\) = user_id\)/);
  assert.match(sql, /ON DELETE CASCADE/);
  const cursorMigration = readFileSync(new URL("../supabase/migrations/20261227135500_harden_episode_cursor_execution.sql", import.meta.url), "utf8");
  assert.match(cursorMigration, /REVOKE ALL ON FUNCTION public\.sync_followed_show_episode_cursor\(uuid, integer\)\s+FROM PUBLIC, anon, authenticated/);
});

test("public Supabase configuration rejects privileged keys and unsafe URLs", () => {
  const jwt = role => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.signature`;
  assert.equal(isPublicSupabaseKey(jwt("anon")), true);
  assert.equal(isPublicSupabaseKey(jwt("service_role")), false);
  assert.equal(isPublicSupabaseKey("sb_publishable_test"), true);
  assert.equal(isPublicSupabaseKey("sb_secret_test"), false);
  assert.equal(isSupabaseProjectUrl("https://project.example.com"), true);
  assert.equal(isSupabaseProjectUrl("https://user@project.example.com"), false);
  assert.equal(isSupabaseProjectUrl("http://project.example.com"), false);
});

test("scheduled updates resume bounded pages and surface errors", async () => {
  let calls = 0;
  const result = await runFollowedUpdates({ baseUrl: "https://example.test", secret: "test", fetcher: async (_url, options) => {
    assert.equal(options.redirect, "error");
    return Response.json({ ok: true, processedTitles: 5, hasNextPage: ++calls < 2 });
  } });
  assert.deepEqual(result, { processed: 10, batches: 2 });
  await assert.rejects(runFollowedUpdates({ baseUrl: "https://example.test", secret: "", fetcher: fetch }), /CRON_SECRET/);
  await assert.rejects(runFollowedUpdates({ baseUrl: "https://example.test", secret: "test", maxBatches: 1,
    fetcher: async () => Response.json({ ok: true, hasNextPage: true }) }), /limit/);
  await assert.rejects(runFollowedUpdates({ baseUrl: "https://example.test", secret: "test",
    fetcher: async () => Response.json({ ok: true, processedTitles: 1, errors: 1, hasNextPage: true }) }), /processing errors/);
});

test("staging traffic measurements reject production and summarize synthetic responses", async () => {
  assert.equal(percentile([4, 1, 3, 2], .5), 2);
  await assert.rejects(measureTraffic({ baseUrl: "https://cinetrekker.pages.dev" }), /staging/);
  const result = await measureTraffic({ baseUrl: "http://localhost", users: 1, seconds: 1,
    fetcher: async () => new Response("ok") });
  assert.equal(result.requests, 1);
  assert.equal(result.failures, 0);
});

test("security header checker detects missing protections", () => {
  assert.ok(checkSecurityHeaders(new Headers()).length > 0);
  const headers = new Headers({
    "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin",
    "cross-origin-opener-policy": "same-origin", "cross-origin-resource-policy": "same-origin",
    "strict-transport-security": "max-age=31536000",
    "content-security-policy": "default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
  });
  assert.deepEqual(checkSecurityHeaders(headers), []);
});
