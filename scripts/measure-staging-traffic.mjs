import { pathToFileURL } from "node:url";

export function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}

export async function measureTraffic({ baseUrl, users = 100, seconds = 10, fetcher = fetch, provider = false }) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol) || base.hostname === "cinetrekker.pages.dev" ||
      base.hostname === "cinetrekker.vercel.app") throw new Error("Use an isolated staging or local target.");
  if (!Number.isInteger(users) || users < 1 || users > 5000 || seconds < 1 || seconds > 300) throw new Error("Invalid test size.");
  const until = Date.now() + seconds * 1000;
  const latencies = [];
  let failures = 0, limited = 0, misses = 0;
  await Promise.all(Array.from({ length: users }, async (_, index) => {
    await new Promise((resolve) => setTimeout(resolve, Math.min(5000, index * 5000 / users)));
    while (Date.now() < until) {
      const start = performance.now();
      try {
        const path = provider ? "/api/tmdb-proxy?endpoint=%2Fsearch%2Fmovie&query=example" : "/search";
        const response = await fetcher(new URL(path, base), { redirect: "error", signal: AbortSignal.timeout(10000) });
        if (response.status === 429) limited++;
        if (!response.ok) failures++;
        if (provider && response.ok) {
          const body = await response.json();
          if (Array.isArray(body.results) && !body.results.length) misses++;
        } else await response.arrayBuffer();
      } catch { failures++; }
      latencies.push(Math.round(performance.now() - start));
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }));
  return { users, requests: latencies.length, failures, limited, searchMisses: provider ? misses : null,
    p50: percentile(latencies, .5), p95: percentile(latencies, .95), p99: percentile(latencies, .99) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.AUDIT_LOAD_ACK !== "staging-only" || !process.env.AUDIT_STAGING_BASE_URL) {
    console.error("Set AUDIT_LOAD_ACK=staging-only and AUDIT_STAGING_BASE_URL.");
    process.exitCode = 1;
  } else {
    try {
      console.log(JSON.stringify(await measureTraffic({
        baseUrl: process.env.AUDIT_STAGING_BASE_URL,
        users: Number(process.env.AUDIT_LOAD_USERS || 100),
        seconds: Number(process.env.AUDIT_LOAD_SECONDS || 10),
        provider: process.env.AUDIT_LOAD_PROVIDER === "true",
      }), null, 2));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
