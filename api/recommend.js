/**
 * Vercel Serverless Function: /api/recommend
 * - Proxies AI prompt handling to OpenAI (server-side) to keep keys secret
 * - Asks the model for a JSON array of movie/TV title suggestions
 * - Resolves suggestions via TMDB search and filters out adult content
 * - Uses bounded concurrency and request timeouts to prevent Vercel timeouts.
 */
import fs from "node:fs";
import path from "node:path";
import { json, parseBody } from "./_lib/http.js";
import { requireAuthenticatedUser } from "./_lib/requestSecurity.js";
import { getMissingServerEnv, getServerEnv } from "./_lib/env.js";
import { createServerLogger } from "./_lib/logger.js";
import { reportOperationalEvent } from "./_lib/operationalMonitor.js";

const logger = createServerLogger("recommend");

const TMDB_BASE = "https://api.themoviedb.org/3";
const MAX_PROMPT_LENGTH = 500;
const MAX_LIMIT = 20;
const MIN_LIMIT = 1;
const OPENAI_TIMEOUT_MS = 10_000;
const TMDB_TIMEOUT_MS = 4000;
const CONCURRENCY_LIMIT = 3;
const LANGUAGE_PATTERN = /^[a-z]{2}(?:-[A-Z]{2})?$/;

const REQUIRED_ENV_VARS = ["OPENAI_API_KEY"];
const missingVars = getMissingServerEnv(REQUIRED_ENV_VARS);

if (missingVars.length > 0 && process.env.NODE_ENV === "production") {
  logger.error(`Missing required environment variables: ${missingVars.join(", ")}`);
  logger.error(
    "Configure these in Vercel Dashboard -> Settings -> Environment Variables",
  );
}

async function fetchWithTimeout(url, options = {}, timeoutMs = TMDB_TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

function formatTmdbRequest(urlStr, tmdbKey) {
  const isV4Token = typeof tmdbKey === "string" && tmdbKey.includes(".");
  const delimiter = urlStr.includes("?") ? "&" : "?";
  const finalUrl = isV4Token ? urlStr : `${urlStr}${delimiter}api_key=${encodeURIComponent(tmdbKey)}`;
  const headers = isV4Token
    ? { Authorization: `Bearer ${tmdbKey}`, "Content-Type": "application/json" }
    : { "Content-Type": "application/json" };
  return { url: finalUrl, headers };
}

async function fetchTmdb(urlStr, tmdbKey, timeoutMs = TMDB_TIMEOUT_MS) {
  const { url, headers } = formatTmdbRequest(urlStr, tmdbKey);
  return fetchWithTimeout(url, { headers }, timeoutMs);
}

async function mapConcurrently(items, concurrency, fn) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const currentIndex = index++;
      if (currentIndex >= items.length) break;
      try {
        const res = await fn(items[currentIndex], currentIndex);
        results[currentIndex] = res;
      } catch (_err) {
        results[currentIndex] = null;
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Method Not Allowed" });
  }

  const auth = await requireAuthenticatedUser(req, res, "recommend");
  if (!auth.ok) {
    return json(res, auth.status, { error: auth.error });
  }

  const body = parseBody(req);
  const { prompt, language: rawLanguage = "en", limit = 12 } = body;
  if (!prompt || typeof prompt !== "string") {
    return json(res, 400, { error: "Missing prompt" });
  }

  const normalizedPrompt = prompt.trim();
  if (!normalizedPrompt) {
    return json(res, 400, { error: "Missing prompt" });
  }
  if (normalizedPrompt.length > MAX_PROMPT_LENGTH) {
    return json(res, 400, { error: `Prompt exceeds ${MAX_PROMPT_LENGTH} characters` });
  }

  const language =
    typeof rawLanguage === "string" && LANGUAGE_PATTERN.test(rawLanguage.trim())
      ? rawLanguage.trim()
      : "en";

  const normalizedLimit = Number.isFinite(Number(limit))
    ? Math.max(MIN_LIMIT, Math.min(MAX_LIMIT, Math.trunc(Number(limit))))
    : 12;
  const startedAt = Date.now();
  let providerCalls = 0;
  const requestTmdb = (...args) => {
    providerCalls++;
    return fetchTmdb(...args);
  };

  const openAiKey = getServerEnv("OPENAI_API_KEY");
  const tmdbKey = getServerEnv("TMDB_API_KEY");
  const openaiBase = getServerEnv("OPENAI_API_BASE", "https://api.openai.com/v1");

  if (!openAiKey || !tmdbKey) {
    return json(res, 503, { error: "Service temporarily unavailable" });
  }

  try {
    const system = `You are a helpful film expert. Given a short user prompt, return a strict JSON object with two keys: "summary" (a short 1-2 sentence summary as a film critic, no more than ~140 characters) and "suggestions" (an array of up to ${normalizedLimit} items). Each suggestion must be an object with keys: "title" (string), optionally "year" (number), and "media_type" which must be either "movie" or "tv". Do NOT include adult content. Output MUST be valid JSON and contain only the JSON object.`;

    let openaiRes;
    try {
      openaiRes = await fetchWithTimeout(
        `${openaiBase}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: getServerEnv("OPENAI_MODEL", "gpt-4o-mini"),
            messages: [
              { role: "system", content: system },
              { role: "user", content: normalizedPrompt },
            ],
            max_tokens: 600,
            temperature: 0.8,
          }),
        },
        OPENAI_TIMEOUT_MS,
      );
    } catch (err) {
      if (err?.name === "AbortError") {
        return json(res, 504, { error: "AI service timed out" });
      }
      return json(res, 502, { error: "AI service temporarily unavailable" });
    }

    if (!openaiRes.ok) {
      return json(res, 502, { error: "AI service temporarily unavailable" });
    }

    const openaiJson = await openaiRes.json();
    const content =
      openaiJson?.choices?.[0]?.message?.content ||
      openaiJson?.choices?.[0]?.text ||
      "";

    let parsed = { summary: "", suggestions: [] };
    try {
      const obj = JSON.parse(content);
      if (obj && typeof obj === "object") {
        parsed.summary = String(obj.summary || "");
        parsed.suggestions = Array.isArray(obj.suggestions)
          ? obj.suggestions
          : [];
      }
    } catch {
      const objMatch = content.match(/\{[\s\S]*\}/);
      if (objMatch) {
        try {
          const obj = JSON.parse(objMatch[0]);
          parsed.summary = String(obj.summary || "");
          parsed.suggestions = Array.isArray(obj.suggestions)
            ? obj.suggestions
            : [];
        } catch {
          parsed = { summary: content.slice(0, 140), suggestions: [] };
        }
      } else {
        parsed = { summary: content.slice(0, 140), suggestions: [] };
      }
    }

    const suggestions = (parsed.suggestions || [])
      .slice(0, normalizedLimit)
      .filter(Boolean)
      .map((suggestion) => ({
        title: (suggestion.title || suggestion.name || "").toString(),
        year: suggestion.year || suggestion.y || null,
        media_type:
          suggestion.media_type === "tv" || suggestion.media_type === "movie"
            ? suggestion.media_type
            : suggestion.type === "tv"
              ? "tv"
              : "movie",
      }))
      .filter((item) => item.title && item.title.length > 0);

    const resolved = [];
    const seen = new Set();

    const pushIfNew = (item) => {
      const key = `${item.media_type}:${item.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      resolved.push(item);
      return true;
    };

    // Resolve distinct suggestions first. Expand only when the direct matches
    // leave room, and cap expansions to limit provider fan-out.
    const distinct = [...new Map(suggestions.map((item) => [
      `${item.media_type}:${item.title.trim().toLowerCase()}`, item,
    ])).values()];
    const matches = await mapConcurrently(distinct, CONCURRENCY_LIMIT, async (suggestion) => {
      const media = suggestion.media_type === "tv" ? "tv" : "movie";
      const searchUrl = `${TMDB_BASE}/search/${media}?query=${encodeURIComponent(suggestion.title)}&include_adult=false&language=${encodeURIComponent(language)}`;
      const response = await requestTmdb(searchUrl, tmdbKey);
      if (!response.ok) return null;
      const first = ((await response.json()).results || [])[0];
      if (!first || first.adult || !Number.isSafeInteger(first.id)) return null;
      return {
        id: first.id, media_type: media, title: first.title || first.name || suggestion.title,
        poster_path: first.poster_path || null, overview: first.overview || "",
        vote_average: first.vote_average ?? 0,
      };
    });
    for (const match of matches) if (match) pushIfNew(match);
    const seeds = resolved.slice(0, Math.min(3, normalizedLimit));
    if (resolved.length < normalizedLimit) {
      const expansions = await mapConcurrently(seeds, 2, async (seed) => {
        const url = `${TMDB_BASE}/${seed.media_type}/${seed.id}/recommendations?language=${encodeURIComponent(language)}`;
        const response = await requestTmdb(url, tmdbKey, 3000);
        if (!response.ok) return [];
        return ((await response.json()).results || []).filter((item) => !item.adult && Number.isSafeInteger(item.id))
          .slice(0, normalizedLimit).map((item) => ({
            id: item.id, media_type: seed.media_type, title: item.title || item.name || "",
            poster_path: item.poster_path || null, overview: item.overview || "", vote_average: item.vote_average ?? 0,
          }));
      });
      for (const expansion of expansions) {
        for (const item of expansion || []) {
          if (resolved.length >= normalizedLimit) break;
          pushIfNew(item);
        }
      }
    }

    if (resolved.length === 0) {
      try {
        const searchUrl = `${TMDB_BASE}/search/multi?query=${encodeURIComponent(normalizedPrompt)}&include_adult=false&language=${encodeURIComponent(language)}`;
        const searchResponse = await requestTmdb(searchUrl, tmdbKey);

        if (searchResponse.ok) {
          const searchJson = await searchResponse.json();
          for (const first of searchJson.results || []) {
            if (resolved.length >= normalizedLimit) break;
            if (first.adult) continue;
            const media = first.media_type === "tv" ? "tv" : "movie";
            pushIfNew({
              id: first.id,
              media_type: media,
              title: first.title || first.name || "",
              poster_path: first.poster_path || null,
              overview: first.overview || "",
              vote_average: first.vote_average ?? 0,
            });
          }
        }
      } catch {
        // Fall through to bundled fallback.
      }
    }

    if (resolved.length === 0) {
      try {
        const fallbackPath = path.join(
          process.cwd(),
          "public",
          "api",
          "recommend.json",
        );
        if (fs.existsSync(fallbackPath)) {
          const raw = fs.readFileSync(fallbackPath, "utf8");
          const data = JSON.parse(raw || "[]");
          for (const item of data || []) {
            if (resolved.length >= normalizedLimit) break;
            pushIfNew({
              id: item.id,
              media_type: item.media_type || "movie",
              title: item.title || item.name || "",
              poster_path: item.poster_path || null,
              overview: item.overview || "",
              vote_average: item.vote_average ?? 0,
            });
          }
        }
      } catch {
        // Still allow an empty result payload.
      }
    }

    if (process.env.ENABLE_PROVIDER_METRICS === "true") {
      await reportOperationalEvent({
        event: "recommendation_provider_usage", severity: "info", scope: "recommend",
        message: "Recommendation provider usage summary.",
        details: { providerCalls, durationMs: Date.now() - startedAt, resultCount: resolved.length },
        shouldAlert: false,
      });
    }
    return res
      .status(200)
      .json({ summary: parsed.summary || "", results: resolved.slice(0, normalizedLimit) });
  } catch (error) {
    logger.error("Unhandled recommendation error.", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

export const __testables = {
  formatTmdbRequest,
  fetchTmdb,
};
