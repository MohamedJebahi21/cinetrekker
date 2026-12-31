import { reportSecurityEvent } from "./securityMonitor.js";
import { authenticateRequest } from "./supabaseAdmin.js";

const RATE_LIMIT_CLEANUP_MS = 5 * 60 * 1000;
const REQUEST_ID_HEADER = "x-request-id";
const REQUEST_ID_PATTERN = /^[a-zA-Z0-9_-]{8,96}$/;
const REQUEST_ID_PROPERTY = "__cinetrekkerRequestId";
const ENDPOINT_LIMITS = {
  default: { windowMs: 60 * 1000, ipMaxRequests: 30 },
  recommend: { windowMs: 60 * 1000, ipMaxRequests: 15, userMaxRequests: 10 },
  "tmdb-proxy": { windowMs: 60 * 1000, ipMaxRequests: 240 },
  enrichment: { windowMs: 60 * 1000, ipMaxRequests: 240 },
  feedback: { windowMs: 10 * 60 * 1000, ipMaxRequests: 3 },
  "client-errors": { windowMs: 60 * 1000, ipMaxRequests: 8 },
  follow: { windowMs: 60 * 1000, ipMaxRequests: 12, userMaxRequests: 20 },
  unfollow: { windowMs: 60 * 1000, ipMaxRequests: 12, userMaxRequests: 20 },
  "notifications-mark-read": {
    windowMs: 60 * 1000,
    ipMaxRequests: 10,
    userMaxRequests: 24,
  },
  "notifications-list": {
    windowMs: 60 * 1000,
    ipMaxRequests: 20,
    userMaxRequests: 45,
  },
  "notifications-unread-count": {
    windowMs: 60 * 1000,
    ipMaxRequests: 20,
    userMaxRequests: 45,
  },
  "user-followed": {
    windowMs: 60 * 1000,
    ipMaxRequests: 15,
    userMaxRequests: 30,
  },
};

const requestStore = new Map();
let lastCleanupAt = 0;
let warnedLocalLimiter = false;

export function getRateLimitMode() {
  return process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ? "distributed-configured"
    : "instance-local";
}

function getEndpointConfig(prefix) {
  return ENDPOINT_LIMITS[prefix] || ENDPOINT_LIMITS.default;
}

function createRequestId() {
  if (globalThis.crypto?.randomUUID) {
    return `ct_${globalThis.crypto.randomUUID().replace(/-/g, "")}`;
  }

  return `ct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function ensureRequestId(req, res) {
  const existing = req?.[REQUEST_ID_PROPERTY];
  if (typeof existing === "string" && REQUEST_ID_PATTERN.test(existing)) {
    if (res?.setHeader) res.setHeader("X-Request-Id", existing);
    return existing;
  }

  const requested = req?.headers?.[REQUEST_ID_HEADER];
  const requestId =
    typeof requested === "string" && REQUEST_ID_PATTERN.test(requested)
      ? requested
      : createRequestId();

  if (req) req[REQUEST_ID_PROPERTY] = requestId;
  if (res?.setHeader) res.setHeader("X-Request-Id", requestId);
  return requestId;
}

export function getRequestId(req) {
  const requestId = req?.[REQUEST_ID_PROPERTY];
  return typeof requestId === "string" && REQUEST_ID_PATTERN.test(requestId)
    ? requestId
    : null;
}

export function getClientIP(req) {
  // The Pages adapter supplies the platform-provided address directly.
  if (typeof req?.trustedClientIp === "string" && req.trustedClientIp) return req.trustedClientIp;
  const forwarded = req?.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }

  const realIp = req?.headers?.["x-real-ip"];
  if (typeof realIp === "string" && realIp.length > 0) {
    return realIp;
  }

  return req?.socket?.remoteAddress || "unknown";
}

// Anything not explicitly marked as development or test is treated as production.
function isDevelopment() {
  return ["development", "test"].includes(process.env.NODE_ENV);
}

export function isAllowedOrigin(origin, method = "GET") {
  if (!origin) {
    // Browsers omit Origin on ordinary same-origin safe requests. Keep
    // production mutations protected while allowing public read endpoints to
    // serve the page that initiated them.
    const normalizedMethod = typeof method === "string" ? method.toUpperCase() : "GET";
    return (
      isDevelopment() ||
      normalizedMethod === "GET" ||
      normalizedMethod === "HEAD" ||
      normalizedMethod === "OPTIONS"
    );
  }

  const allowedOrigins = new Set([
    // Kept temporarily for legacy Vercel deployments and existing security tests.
    "https://cinetrekker.vercel.app",
    "https://www.cinetrekker.vercel.app",
    "https://cinetrekker.cinetrekker.workers.dev",
    "https://cinetrekker.pages.dev",
  ]);

  const configuredBaseUrl = process.env.APP_BASE_URL?.trim();
  if (configuredBaseUrl) {
    try {
      allowedOrigins.add(new URL(configuredBaseUrl).origin);
    } catch {
      // Ignore malformed APP_BASE_URL
    }
  }

  const isPreview =
    /^https:\/\/cinetrekker-[a-zA-Z0-9-]+\.vercel\.app$/.test(origin) ||
    /^https:\/\/[a-zA-Z0-9-]+\.cinetrekker\.pages\.dev$/.test(origin) ||
    /^https:\/\/[a-zA-Z0-9-]+\.cinetrekker\.workers\.dev$/.test(origin);
  const isLocal =
    isDevelopment() &&
    /^http:\/\/localhost:(5173|5174|8080|4173)$/.test(origin);

  return allowedOrigins.has(origin) || isPreview || isLocal;
}

function cleanupRateLimitStore(now) {
  if (now - lastCleanupAt <= RATE_LIMIT_CLEANUP_MS) return;

  for (const [storeKey, entry] of requestStore.entries()) {
    if (now > entry.resetAt) {
      requestStore.delete(storeKey);
    }
  }

  lastCleanupAt = now;
}

function isRateLimitedInMemory(key, config, limit) {
  const now = Date.now();
  cleanupRateLimitStore(now);

  const entry = requestStore.get(key);
  if (!entry || now > entry.resetAt) {
    requestStore.set(key, { count: 1, resetAt: now + config.windowMs });
    return { limited: false, retryAfter: 0 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { limited: true, retryAfter };
  }

  return { limited: false, retryAfter: 0 };
}

async function isRateLimitedDistributed(key, config, limit) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!redisUrl || !redisToken) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(`${redisUrl.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", `rl:${key}`],
        ["PTTL", `rl:${key}`],
      ]),
    });

    if (!response.ok) return null;
    const results = await response.json();
    const count = Number(results?.[0]?.result);
    let ttlMs = Number(results?.[1]?.result);

    if (!Number.isFinite(count)) return null;

    if (!Number.isFinite(ttlMs) || ttlMs < 0) {
      await fetch(`${redisUrl.replace(/\/+$/, "")}/pexpire/${encodeURIComponent(`rl:${key}`)}/${config.windowMs}`, {
        method: "POST",
        signal: controller.signal,
        headers: { Authorization: `Bearer ${redisToken}` },
      }).catch(() => {});
      ttlMs = config.windowMs;
    }

    if (count > limit) {
      return {
        limited: true,
        retryAfter: Math.max(1, Math.ceil(ttlMs / 1000)),
      };
    }

    return { limited: false, retryAfter: 0 };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function applyRateLimit(req, res, prefix, key, limitKind, limit) {
  const config = getEndpointConfig(prefix);
  const distributedCheck = await isRateLimitedDistributed(key, config, limit);
  if (!distributedCheck) {
    const configured = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
    if (!warnedLocalLimiter) {
      warnedLocalLimiter = true;
      console.warn("[security] Distributed rate limiter unavailable; using local limits where permitted.");
    }
    if (configured && ["feedback", "recommend", "follow", "unfollow", "notifications-mark-read"].includes(prefix)) {
      res.setHeader("Retry-After", "30");
      return { ok: false, status: 503, error: "Request protection temporarily unavailable." };
    }
  }
  const limitCheck = distributedCheck ?? isRateLimitedInMemory(key, config, limit);

  if (!limitCheck.limited) {
    return { ok: true };
  }

  res.setHeader("Retry-After", String(limitCheck.retryAfter));
  await reportSecurityEvent({
    event: "rate_limit_hit",
    severity: "warning",
    scope: prefix,
    message: `Rate limit exceeded for ${prefix}.`,
    req,
    details: {
      limitKind,
      retryAfter: limitCheck.retryAfter,
    },
    shouldAlert: false,
  });

  return {
    ok: false,
    status: 429,
    error: "Too many requests. Please try again later.",
  };
}

export async function checkRequestEnvelope(req, res, prefixOrOptions) {
  ensureRequestId(req, res);
  const options =
    typeof prefixOrOptions === "object" && prefixOrOptions !== null
      ? prefixOrOptions
      : {};
  const prefix =
    typeof prefixOrOptions === "string"
      ? prefixOrOptions
      : (options.rateLimitPrefix || options.prefix || "default");

  if (Array.isArray(options.allowedMethods) && options.allowedMethods.length > 0) {
    if (!options.allowedMethods.includes(req?.method)) {
      if (typeof res?.setHeader === "function") {
        res.setHeader("Allow", options.allowedMethods.join(", "));
      }
      return {
        ok: false,
        status: 405,
        error: `Method ${req?.method} not allowed.`,
      };
    }
  }

  const origin = req?.headers?.origin;
  const secFetchSite = req?.headers?.["sec-fetch-site"];
  if (secFetchSite === "same-origin") {
    // Allow same-origin navigation/subresources
  } else if (!isAllowedOrigin(origin, req?.method)) {
    await reportSecurityEvent({
      event: "forbidden_origin",
      severity: "warning",
      scope: prefix,
      message: "Request blocked due to forbidden origin.",
      req,
      details: { origin },
      shouldAlert: false,
    });
    return { ok: false, status: 403, error: "Forbidden origin" };
  }

  return { ok: true };
}

export async function enforceRequestSecurity(req, res, prefixOrOptions) {
  const envelope = await checkRequestEnvelope(req, res, prefixOrOptions);
  if (!envelope.ok) return envelope;
  const options = typeof prefixOrOptions === "object" && prefixOrOptions !== null ? prefixOrOptions : {};
  const prefix = typeof prefixOrOptions === "string"
    ? prefixOrOptions : (options.rateLimitPrefix || options.prefix || "default");
  const config = getEndpointConfig(prefix);
  const ip = getClientIP(req);
  return applyRateLimit(req, res, prefix, `${prefix}:ip:${ip}`, "ip", config.ipMaxRequests);
}

export async function enforceAuthenticatedRequestSecurity(
  req,
  res,
  prefix,
  userId,
) {
  ensureRequestId(req, res);
  const config = getEndpointConfig(prefix);
  if (!config.userMaxRequests || !userId) {
    return { ok: true };
  }

  const ip = getClientIP(req);
  return applyRateLimit(
    req,
    res,
    prefix,
    `${prefix}:user:${userId}:ip:${ip}`,
    "user",
    config.userMaxRequests,
  );
}

/**
 * Enforces IP security, bearer authentication, and per-user rate limiting in one step.
 */
export async function requireAuthenticatedUser(req, res, scope, options = {}) {
  const security = await enforceRequestSecurity(req, res, scope, options);
  if (!security.ok) {
    return { ok: false, status: security.status, error: security.error };
  }

  const auth = await authenticateRequest(req);
  if (!auth.ok || !auth.userId) {
    return { ok: false, status: auth.status || 401, error: auth.error };
  }

  const authedSecurity = await enforceAuthenticatedRequestSecurity(
    req,
    res,
    scope,
    auth.userId,
  );
  if (!authedSecurity.ok) {
    return {
      ok: false,
      status: authedSecurity.status,
      error: authedSecurity.error,
    };
  }

  return { ok: true, userId: auth.userId };
}

export function setRateLimitDependenciesForTests() {
  // Maintained for backward compatibility with test suites
}

export function resetRequestSecurityStateForTests() {
  requestStore.clear();
  lastCleanupAt = 0;
  warnedLocalLimiter = false;
}
