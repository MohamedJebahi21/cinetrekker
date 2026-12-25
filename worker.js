import tmdbProxyHandler from "./api/tmdb-proxy.js";
import sitemapHandler from "./api/sitemap.js";
import edgeMetaHandler from "./api/edge-meta.js";
import followHandler from "./api/follow.ts";
import enrichmentHandler from "./api/enrichment.ts";
import notificationsHandler from "./api/notifications.js";
import feedbackHandler from "./api/feedback.js";
import recommendHandler from "./api/recommend.js";
import clientErrorsHandler from "./api/client-errors.js";
import checkFollowedUpdatesHandler from "./api/jobs/check-followed-updates.js";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "X-XSS-Protection": "1; mode=block",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com https://cloud.umami.is https://static.cloudflareinsights.com; script-src-elem 'self' https://challenges.cloudflare.com https://cloud.umami.is https://static.cloudflareinsights.com; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; img-src 'self' data: blob: https://image.tmdb.org https://www.themoviedb.org https://*.supabase.co https:; font-src 'self' data: https://fonts.gstatic.com; worker-src 'self' blob:; manifest-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.themoviedb.org https://cloud.umami.is https://gateway.umami.is https://cloudflareinsights.com; media-src 'self' blob: data:; frame-src 'self' https://www.youtube.com https://player.vimeo.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; require-trusted-types-for 'script'; trusted-types cinetrekker default dompurify; upgrade-insecure-requests; block-all-mixed-content",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const API_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "X-XSS-Protection": "1; mode=block",
};

const STATIC_REDIRECTS = new Map([
  ["/movies", "/search?type=movie&sort=popularity.desc"],
  ["/tv", "/search?type=tv&sort=popularity.desc"],
  ["/upcoming", "/calendar"],
  ["/watch-history", "/watched"],
  ["/enhanced-stats", "/stats"],
]);

let cachedSpaShell = null;

async function ensureSpaShellLoaded(env, origin) {
  if (cachedSpaShell) {
    globalThis.__CINETREKKER_SPA_SHELL__ = cachedSpaShell;
    return cachedSpaShell;
  }

  if (env?.ASSETS?.fetch) {
    try {
      const res = await env.ASSETS.fetch(new Request(`${origin}/index.html`));
      if (res.ok) {
        cachedSpaShell = await res.text();
        globalThis.__CINETREKKER_SPA_SHELL__ = cachedSpaShell;
        return cachedSpaShell;
      }
    } catch {
      // edge-meta.js falls back safely if index.html cannot be fetched
    }
  }

  return null;
}

function getRedirectTarget(pathname) {
  const exact = STATIC_REDIRECTS.get(pathname);
  if (exact) return exact;

  // Legacy redirects: /:mediaType/:id/:slug -> /:mediaType/:slug-:id
  const legacyMatch = pathname.match(/^\/(movie|tv|person)\/(\d+)\/([^/]+)\/?$/);
  if (legacyMatch) {
    const [, mediaType, id, slug] = legacyMatch;
    return `/${mediaType}/${slug}-${id}`;
  }

  return null;
}

function buildQueryObject(url, extraQuery = {}) {
  const query = {};
  for (const [key, value] of url.searchParams.entries()) {
    query[key] = value;
  }
  return { ...query, ...extraQuery };
}

async function parseRequestBody(request) {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return undefined;
  }

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return await request.json();
    } catch {
      return {};
    }
  }

  if (contentType.includes("text/")) {
    try {
      return await request.text();
    } catch {
      return "";
    }
  }

  return undefined;
}

function normalizeHeadersObject(headers) {
  const obj = {};
  for (const [key, value] of headers.entries()) {
    obj[key.toLowerCase()] = value;
  }
  // Forward Cloudflare's authoritative client IP to requestSecurity.js
  if (obj["cf-connecting-ip"] && !obj["x-forwarded-for"]) {
    obj["x-forwarded-for"] = obj["cf-connecting-ip"];
  }
  return obj;
}

function resolveRoute(pathname) {
  if (pathname === "/sitemap.xml") {
    return { handler: sitemapHandler, extraQuery: {}, isApi: false };
  }

  if (pathname === "/api/tmdb-proxy") {
    return { handler: tmdbProxyHandler, extraQuery: {}, isApi: true };
  }

  if (
    pathname === "/api/follow" ||
    pathname === "/api/unfollow" ||
    pathname === "/api/user/followed"
  ) {
    return { handler: followHandler, extraQuery: {}, isApi: true };
  }

  if (pathname === "/api/enrichment") {
    return { handler: enrichmentHandler, extraQuery: {}, isApi: true };
  }
  if (pathname === "/api/enrichment/ratings") {
    return { handler: enrichmentHandler, extraQuery: { action: "ratings" }, isApi: true };
  }
  if (pathname === "/api/enrichment/tv-schedule") {
    return { handler: enrichmentHandler, extraQuery: { action: "tv-schedule" }, isApi: true };
  }
  if (pathname === "/api/enrichment/tv-details") {
    return { handler: enrichmentHandler, extraQuery: { action: "tv-details" }, isApi: true };
  }
  if (pathname === "/api/enrichment/tv-episodes") {
    return { handler: enrichmentHandler, extraQuery: { action: "tv-episodes" }, isApi: true };
  }

  if (pathname === "/api/notifications") {
    return { handler: notificationsHandler, extraQuery: {}, isApi: true };
  }
  if (pathname === "/api/notifications/unread-count") {
    return { handler: notificationsHandler, extraQuery: { action: "unread-count" }, isApi: true };
  }
  if (pathname === "/api/notifications/mark-read") {
    return { handler: notificationsHandler, extraQuery: { action: "mark-read" }, isApi: true };
  }

  if (pathname === "/api/feedback") {
    return { handler: feedbackHandler, extraQuery: {}, isApi: true };
  }
  if (pathname === "/api/recommend") {
    return { handler: recommendHandler, extraQuery: {}, isApi: true };
  }
  if (pathname === "/api/client-errors") {
    return { handler: clientErrorsHandler, extraQuery: {}, isApi: true };
  }
  if (pathname === "/api/jobs/check-followed-updates") {
    return { handler: checkFollowedUpdatesHandler, extraQuery: {}, isApi: true };
  }

  if (
    pathname === "/movie-tracker" ||
    pathname.startsWith("/movie/") ||
    pathname.startsWith("/tv/") ||
    pathname.startsWith("/person/")
  ) {
    return {
      handler: edgeMetaHandler,
      extraQuery: { url: pathname },
      isApi: false,
      needsSpaShell: true,
    };
  }

  return null;
}

async function runNodeHandler(handler, request, url, extraQuery = {}, isApi = false) {
  const body = await parseRequestBody(request);
  const headersObj = normalizeHeadersObject(request.headers);

  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers: headersObj,
    query: buildQueryObject(url, extraQuery),
    body,
    socket: {
      remoteAddress: headersObj["cf-connecting-ip"] || "unknown",
    },
  };

  let statusCode = 200;
  let responseBody = null;
  let ended = false;
  const responseHeaders = new Headers(
    isApi ? { ...SECURITY_HEADERS, ...API_SECURITY_HEADERS } : { ...SECURITY_HEADERS },
  );

  // Match vercel.json cache policy for private/mutating API routes
  if (
    isApi &&
    !url.pathname.startsWith("/api/tmdb-proxy") &&
    !url.pathname.startsWith("/api/enrichment")
  ) {
    responseHeaders.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate",
    );
  }

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code) {
      statusCode = code;
    },
    setHeader(name, value) {
      if (value === undefined || value === null) return;
      responseHeaders.set(String(name), String(value));
    },
    getHeader(name) {
      return responseHeaders.get(String(name));
    },
    status(code) {
      statusCode = code;
      return res;
    },
    writeHead(code, hdrs = {}) {
      statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        if (v !== undefined && v !== null) {
          responseHeaders.set(k, String(v));
        }
      }
      return res;
    },
    json(payload) {
      if (!responseHeaders.has("Content-Type")) {
        responseHeaders.set("Content-Type", "application/json; charset=utf-8");
      }
      responseBody = JSON.stringify(payload);
      ended = true;
      return res;
    },
    send(payload) {
      if (payload === undefined || payload === null) {
        responseBody = null;
      } else if (typeof payload === "string" || payload instanceof Uint8Array || payload instanceof ArrayBuffer) {
        responseBody = payload;
      } else {
        if (!responseHeaders.has("Content-Type")) {
          responseHeaders.set("Content-Type", "application/json; charset=utf-8");
        }
        responseBody = JSON.stringify(payload);
      }
      ended = true;
      return res;
    },
    end(payload) {
      if (!ended && payload !== undefined) {
        responseBody = payload;
      }
      ended = true;
      return res;
    },
  };

  await handler(req, res);

  // Strip body on redirect/no-content statuses per Fetch spec
  const noBodyStatuses = statusCode === 204 || statusCode === 304;
  return new Response(noBodyStatuses ? null : responseBody, {
    status: statusCode,
    headers: responseHeaders,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Handle 301 legacy redirects
    const redirectTarget = getRedirectTarget(pathname);
    if (redirectTarget) {
      return new Response(null, {
        status: 301,
        headers: {
          Location: new URL(redirectTarget, url.origin).toString(),
          ...SECURITY_HEADERS,
        },
      });
    }

    // 2. Match Worker-backed API, sitemap, and SSR meta routes
    const route = resolveRoute(pathname);
    if (route) {
      if (route.needsSpaShell) {
        await ensureSpaShellLoaded(env, url.origin);
      }
      try {
        return await runNodeHandler(
          route.handler,
          request,
          url,
          route.extraQuery,
          route.isApi,
        );
      } catch (error) {
        console.error("[worker] Unhandled route error:", pathname, error?.message || error);
        return new Response(JSON.stringify({ error: "Internal server error." }), {
          status: 500,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...SECURITY_HEADERS,
            ...API_SECURITY_HEADERS,
          },
        });
      }
    }

    // 3. Fallback to static assets / SPA shell
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller, env, ctx) {
    const baseUrl = env.APP_BASE_URL || "https://cinetrekker.pages.dev";
    const cronSecret = env.CRON_SECRET || "";
    const req = new Request(`${baseUrl}/api/jobs/check-followed-updates`, {
      method: "POST",
      headers: {
        "x-cron-secret": cronSecret,
        "content-type": "application/json",
      },
    });
    const url = new URL(req.url);
    ctx.waitUntil(
      runNodeHandler(checkFollowedUpdatesHandler, req, url, {}, true)
        .then((res) => {
          console.info("[worker] Scheduled cron completed with status:", res.status);
        })
        .catch((error) => {
          console.error("[worker] Scheduled cron failed:", error?.message || error);
        }),
    );
  },
};
