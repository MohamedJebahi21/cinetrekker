const PUBLIC_SEGMENTS = new Set([
  "api", "health", "feedback", "follow", "unfollow", "user", "followed",
  "notifications", "mark-read", "unread-count", "recommend", "tmdb-proxy",
  "enrichment", "client-errors", "jobs", "check-followed-updates",
  "movie", "tv", "person", "sitemap.xml",
]);

export function safeRequestPath(url) {
  if (typeof url !== "string") return null;
  const path = url.split(/[?#]/, 1)[0];
  if (!path.startsWith("/")) return null;
  return "/" + path.split("/").filter(Boolean)
    .map((segment) => PUBLIC_SEGMENTS.has(segment) ? segment : ":id")
    .join("/");
}
