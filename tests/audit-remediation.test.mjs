import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { rolldown } from "rolldown";
import { fetchTmdbJson } from "../api/_lib/tmdbFetch.js";
import { reportSecurityEvent, resetSecurityAlertsForTests } from "../api/_lib/securityMonitor.js";
import { enforceRequestSecurity } from "../api/_lib/requestSecurity.js";
import { removeImportedGuestItems, readGuestWatched, clearGuestWatched } from "../src/hooks/useGuestMediaLists.ts";

test("TMDB uses bearer authentication for read tokens and query keys for v3", async () => {
  const original = globalThis.fetch;
  const key = process.env.TMDB_API_KEY;
  try {
    const requests = [];
    globalThis.fetch = async (url, options) => {
      requests.push({ url: new URL(url), options });
      return Response.json({ id: 1 });
    };
    process.env.TMDB_API_KEY = "Bearer abc.def.ghi";
    await fetchTmdbJson("/movie/1", { language: "en" });
    assert.equal(requests[0].options.headers.Authorization, "Bearer abc.def.ghi");
    assert.equal(requests[0].url.searchParams.has("api_key"), false);
    process.env.TMDB_API_KEY = "v3-key";
    await fetchTmdbJson("/tv/1");
    assert.equal(requests[1].url.searchParams.get("api_key"), "v3-key");
  } finally {
    globalThis.fetch = original;
    if (key === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = key;
  }
});

test("security webhooks omit query strings, IPs and private details", async () => {
  const original = globalThis.fetch;
  const webhook = process.env.SECURITY_ALERT_WEBHOOK_URL;
  try {
    process.env.SECURITY_ALERT_WEBHOOK_URL = "https://example.test/alert";
    let payload;
    globalThis.fetch = async (_url, options) => { payload = JSON.parse(options.body); return Response.json({}); };
    resetSecurityAlertsForTests();
    await reportSecurityEvent({
      event: "test_redaction", message: "Test event", shouldAlert: true,
      req: { url: "/api/follow/123?email=private@example.com", headers: { "x-forwarded-for": "198.51.100.1" } },
      details: { key: "user:private", authenticatedUserId: "private", status: 403 },
    });
    const serialized = JSON.stringify(payload);
    for (const secret of ["private", "198.51.100.1", "email="]) assert.equal(serialized.includes(secret), false);
    assert.equal(payload.event.details.status, 403);
  } finally {
    globalThis.fetch = original;
    if (webhook === undefined) delete process.env.SECURITY_ALERT_WEBHOOK_URL;
    else process.env.SECURITY_ALERT_WEBHOOK_URL = webhook;
  }
});

test("guest import removes only unchanged snapshot entries and propagates write failures", () => {
  const original = globalThis.window;
  const data = new Map();
  let fail = false;
  globalThis.window = {
    localStorage: {
      getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => { if (fail) throw new Error("quota"); data.set(key, value); },
    },
    dispatchEvent() {},
  };
  try {
    const first = { id: "movie-1", mediaId: 1, mediaType: "movie" };
    const second = { id: "movie-2", mediaId: 2, mediaType: "movie" };
    data.set("mywatch_watched", JSON.stringify([first, second]));
    removeImportedGuestItems("watched", [first]);
    assert.deepEqual(readGuestWatched(), [second]);
    fail = true;
    assert.throws(() => clearGuestWatched(), /Could not save/);
    assert.deepEqual(readGuestWatched(), [second]);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

test("sensitive endpoints fail closed when the configured distributed limiter is down", async () => {
  const original = globalThis.fetch;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  try {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    globalThis.fetch = async () => new Response(null, { status: 503 });
    const result = await enforceRequestSecurity(
      { method: "GET", headers: {}, socket: { remoteAddress: "198.51.100.1" } },
      { setHeader() {} }, "feedback",
    );
    assert.equal(result.status, 503);
  } finally {
    globalThis.fetch = original;
    if (url === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = url;
    if (token === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = token;
  }
});

test("bundled Pages adapter returns JSON health, rejects unknown APIs and limits bodies", async () => {
  const directory = await mkdtemp(join(tmpdir(), "cinetrekker-worker-"));
  let bundle;
  try {
    bundle = await rolldown({ input: "worker.js", platform: "node" });
    const file = join(directory, "worker.mjs");
    await bundle.write({ file, format: "es", codeSplitting: false });
    const { default: worker } = await import(pathToFileURL(file).href);
    const origin = "https://cinetrekker.pages.dev";
    const env = { ASSETS: { fetch: async () => new Response("<html><head><title>CineTrekker</title></head><body></body></html>", { headers: { "content-type": "text/html" } }) } };
    const health = await worker.fetch(new Request(origin + "/api/health"), env);
    assert.match(health.headers.get("content-type"), /json/);
    assert.equal((await health.json()).service, "cinetrekker-api");
    const workerPolicy = health.headers.get("content-security-policy");
    const staticHeaders = await readFile(new URL("../_headers", import.meta.url), "utf8");
    const publicHeaders = await readFile(new URL("../public/_headers", import.meta.url), "utf8");
    const vercel = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
    assert.equal(staticHeaders.match(/Content-Security-Policy: ([^\r\n]+)/)[1], workerPolicy);
    assert.equal(publicHeaders.match(/Content-Security-Policy: ([^\r\n]+)/)[1], workerPolicy);
    const vercelPolicy = vercel.headers.flatMap((entry) => entry.headers)
      .find((header) => header.key === "Content-Security-Policy").value;
    for (const origin of ["https://challenges.cloudflare.com", "https://www.google.com", "https://www.gstatic.com"]) {
      assert.ok(workerPolicy.includes(origin));
      assert.ok(vercelPolicy.includes(origin));
    }
    const missing = await worker.fetch(new Request(origin + "/api/missing"), env);
    assert.equal(missing.status, 404);
    assert.match(missing.headers.get("content-type"), /json/);
    const oversized = await worker.fetch(new Request(origin + "/api/feedback", {
      method: "POST", headers: { origin, "content-type": "application/json" }, body: "x".repeat(65537),
    }), env);
    assert.equal(oversized.status, 413);
    const unknownPage = await worker.fetch(new Request(origin + "/missing", { headers: { accept: "text/html" } }), env);
    assert.equal(unknownPage.status, 404);
    assert.equal((await worker.fetch(new Request(origin + "/missing"), env)).status, 404);
    const pagesRoutes = JSON.parse(await readFile(new URL("../public/_routes.json", import.meta.url), "utf8"));
    assert.deepEqual(pagesRoutes.include, ["/*"]);
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.TMDB_API_KEY;
    try {
      process.env.TMDB_API_KEY = "test.token.value";
      globalThis.fetch = async (url, options) => {
        assert.equal(options.headers.Authorization, "Bearer test.token.value");
        const path = new URL(url).pathname;
        if (path.includes("/trending/") || /\/(popular|top_rated|now_playing|upcoming|airing_today|on_the_air)$/.test(path)) {
          const tv = path.includes("/tv");
          return Response.json({ results: [{ id: tv ? 2 : 1, title: tv ? undefined : "Example Movie", name: tv ? "Example Show" : undefined }] });
        }
        return Response.json({ id: 1, title: "Example Movie", name: "Example Person", overview: "Example description", biography: "Example biography" });
      };
      for (const [path, title] of [["/movie/example-movie-1", "Example Movie"], ["/tv/example-show-1", "Example Show"], ["/person/example-person-1", "Example Person"]]) {
        if (path.startsWith("/tv/")) {
          globalThis.fetch = async () => Response.json({ id: 1, name: "Example Show", overview: "Example description" });
        }
        if (path.startsWith("/person/")) {
          globalThis.fetch = async () => Response.json({ id: 1, name: "Example Person", biography: "Example biography" });
        }
        const response = await worker.fetch(new Request(origin + path), env);
        const html = await response.text();
        assert.equal(response.status, 200);
        assert.ok(html.includes(title), `Missing title for ${path}`);
        assert.match(html, /application\/ld\+json/);
        assert.doesNotMatch(html, /noindex,nofollow/);
      }
      globalThis.fetch = async (url) => {
        const tv = new URL(url).pathname.includes("/tv");
        return Response.json({ results: [{ id: tv ? 2 : 1, title: tv ? undefined : "Example Movie", name: tv ? "Example Show" : undefined }] });
      };
      const sitemap = await worker.fetch(new Request(origin + "/sitemap.xml"), env);
      const xml = await sitemap.text();
      assert.equal(sitemap.status, 200);
      assert.match(xml, /type=dynamic&amp;page=1/);
      const chunk = await worker.fetch(new Request(origin + "/sitemap.xml?type=dynamic&page=1"), env);
      assert.equal(chunk.status, 200);
      const chunkXml = await chunk.text();
      assert.match(chunkXml, /\/movie\/example-movie-1/);
      assert.match(chunkXml, /\/tv\/example-show-2/);
    } finally {
      globalThis.fetch = originalFetch;
      if (originalKey === undefined) delete process.env.TMDB_API_KEY;
      else process.env.TMDB_API_KEY = originalKey;
    }
  } finally {
    await bundle?.close();
    await rm(directory, { recursive: true, force: true });
  }
});
