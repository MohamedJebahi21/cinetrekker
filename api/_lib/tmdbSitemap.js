import { fetchTmdbJson } from "./tmdbFetch.js";
const DEFAULT_DYNAMIC_LIMIT = 10000;
let lastGoodRoutes = null;
let lastGoodAt = 0;
const CACHE_URL = "https://cinetrekker.pages.dev/.internal/sitemap-catalog-v1";

async function readPersistentRoutes() {
  try {
    const cache = globalThis.caches?.default;
    const response = cache && await cache.match(CACHE_URL);
    return response ? await response.json() : null;
  } catch { return null; }
}

async function savePersistentRoutes(routes) {
  try {
    const cache = globalThis.caches?.default;
    if (cache) await cache.put(CACHE_URL, Response.json(routes, { headers: { "Cache-Control": "public, max-age=604800" } }));
  } catch { /* Cache availability must not prevent a fresh sitemap. */ }
}

/**
 * Slugify a title for URL path usage (server-side, no DOMPurify needed).
 * Must match src/lib/seo.ts slugifySegment logic.
 */
function slugify(value) {
  if (!value) return "";
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Build a SEO-friendly media path: /movie/{slug}-{id}
 */
function buildMediaPath(mediaType, id, title) {
  const slug = slugify(title);
  if (slug) {
    return `/${mediaType}/${slug}-${id}`;
  }
  return `/${mediaType}/${id}`;
}

async function fetchTmdb(pathname, params = {}) {
  return fetchTmdbJson(pathname, params);
}

/**
 * Collect unique IDs and their titles from multiple TMDB sources.
 * Deduplicates by ID. Returns array of { id, title, mediaType, lastmod }.
 */
async function collectTitlesForType(mediaType, limit = 10000) {
  // Fetch from multiple sources for better coverage
  const sources = [
    fetchTmdb(`/trending/${mediaType}/day`, { language: "en-US" }),
    fetchTmdb(`/trending/${mediaType}/week`, { language: "en-US" }),
    fetchTmdb(`/${mediaType}/popular`, { language: "en-US", page: "1" }),
    fetchTmdb(`/${mediaType}/top_rated`, { language: "en-US", page: "1" }),
  ];

  // Add "now playing" for movies, "airing today" / "on the air" for TV
  if (mediaType === "movie") {
    sources.push(
      fetchTmdb(`/movie/now_playing`, { language: "en-US", page: "1" }),
      fetchTmdb(`/movie/upcoming`, { language: "en-US", page: "1" }),
    );
  } else {
    sources.push(
      fetchTmdb(`/tv/airing_today`, { language: "en-US", page: "1" }),
      fetchTmdb(`/tv/on_the_air`, { language: "en-US", page: "1" }),
    );
  }

  const results = await Promise.allSettled(sources);
  const seen = new Map();

  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const data = result.value;
    if (!data?.results) continue;

    for (const item of data.results) {
      if (typeof item?.id !== "number") continue;
      if (seen.has(item.id)) continue;

      const title = item.title || item.name || "";
      const release = item.release_date || item.first_air_date || "";
      const releaseDate = new Date(release);
      seen.set(item.id, {
        id: item.id,
        title,
        mediaType,
        lastmod: release && Number.isFinite(releaseDate.getTime()) ? releaseDate.toISOString().slice(0, 10) : null,
      });

      if (seen.size >= limit) break;
    }
    if (seen.size >= limit) break;
  }

  if (!seen.size) throw new Error(`No ${mediaType} sitemap routes available`);
  return Array.from(seen.values());
}

/**
 * Fetch dynamic content routes with slug-based paths.
 * Returns routes as /movie/{slug}-{id} or /tv/{slug}-{id}.
 */
export async function fetchDynamicContentRoutes(limit = DEFAULT_DYNAMIC_LIMIT) {
  if (limit === DEFAULT_DYNAMIC_LIMIT && lastGoodRoutes && Date.now() - lastGoodAt < 3600000) return lastGoodRoutes;
  let movieEntries, tvEntries;
  try {
    [movieEntries, tvEntries] = await Promise.all([
      collectTitlesForType("movie", limit),
      collectTitlesForType("tv", limit),
    ]);
  } catch (error) {
    if (limit === DEFAULT_DYNAMIC_LIMIT && lastGoodRoutes) return lastGoodRoutes;
    if (limit === DEFAULT_DYNAMIC_LIMIT) {
      const cached = await readPersistentRoutes();
      if (Array.isArray(cached) && cached.length) return cached;
    }
    throw error;
  }

  const routes = [];

  for (const entry of movieEntries) {
    routes.push({
      path: buildMediaPath("movie", entry.id, entry.title),
      lastmod: entry.lastmod,
    });
  }

  for (const entry of tvEntries) {
    routes.push({
      path: buildMediaPath("tv", entry.id, entry.title),
      lastmod: entry.lastmod,
    });
  }

  // Sort by path to ensure stable ordering in sitemap
  routes.sort((a, b) => a.path.localeCompare(b.path));

  if (limit === DEFAULT_DYNAMIC_LIMIT) {
    lastGoodRoutes = routes;
    lastGoodAt = Date.now();
    await savePersistentRoutes(routes);
  }
  return routes;
}

// Keep backward-compatible export for callers expecting plain path arrays
export async function fetchDynamicContentPaths(limit = DEFAULT_DYNAMIC_LIMIT) {
  const routes = await fetchDynamicContentRoutes(limit);
  return routes.map((r) => r.path);
}
