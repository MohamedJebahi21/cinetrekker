// A fixed-window guard for the optional Edge proxy. Redis shares the global
// budget across isolates when configured. The local guard also caps bursts.
let windowStart = 0;
let count = 0;
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 1200;
const CLIENT_MAX_REQUESTS = 240;
const clients = new Map();

/** Use a short-lived digest for the gateway-provided client address. */
export async function getTmdbEdgeClientKey(request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * @param {{ url?: string; token?: string; clientKey?: string }} config
 * @param {typeof fetch} [fetcher]
 * @param {number} [now]
 */
export async function checkTmdbEdgeRateLimit(config, fetcher = fetch, now = Date.now()) {
  if (now < windowStart || now - windowStart >= WINDOW_MS) {
    windowStart = now;
    count = 0;
    clients.clear();
  }
  if (++count > MAX_REQUESTS) return { allowed: false, status: 429 };
  const clientKey = config.clientKey || "unknown";
  if (!clients.has(clientKey) && clients.size >= 5000) return { allowed: false, status: 429 };
  const clientCount = (clients.get(clientKey) || 0) + 1;
  clients.set(clientKey, clientCount);
  if (clientCount > CLIENT_MAX_REQUESTS) return { allowed: false, status: 429 };
  if (!config.url && !config.token) return { allowed: true, status: 200 };
  if (!config.url || !config.token) return { allowed: false, status: 503 };
  try {
    const response = await fetcher(config.url.replace(/\/+$/, "") + "/pipeline", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", "rl:tmdb-edge:global"], ["PEXPIRE", "rl:tmdb-edge:global", WINDOW_MS, "NX"],
        ["INCR", `rl:tmdb-edge:client:${clientKey}`], ["PEXPIRE", `rl:tmdb-edge:client:${clientKey}`, WINDOW_MS, "NX"],
      ]),
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return { allowed: false, status: 503 };
    const results = await response.json();
    const total = Number(results?.[0]?.result);
    const clientTotal = Number(results?.[2]?.result);
    if (!Number.isFinite(total) || !Number.isFinite(clientTotal) || results?.[1]?.error || results?.[3]?.error) return { allowed: false, status: 503 };
    const allowed = total <= MAX_REQUESTS && clientTotal <= CLIENT_MAX_REQUESTS;
    return { allowed, status: allowed ? 200 : 429 };
  } catch {
    return { allowed: false, status: 503 };
  }
}
