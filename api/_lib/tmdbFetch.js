import { getRequiredServerEnv } from "./env.js";

export async function fetchTmdbJson(pathname, params = {}) {
  const key = getRequiredServerEnv("TMDB_API_KEY").replace(/^Bearer\s+/i, "").trim();
  const token = key.includes(".");
  const query = new URLSearchParams(params);
  if (!token) query.set("api_key", key);
  const response = await fetch(`https://api.themoviedb.org/3${pathname}?${query}`, {
    headers: token ? { Accept: "application/json", Authorization: `Bearer ${key}` } : { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw Object.assign(new Error(`TMDB request failed (${response.status})`), { status: response.status });
  return response.json();
}
