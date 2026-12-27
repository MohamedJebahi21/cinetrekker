import { logger } from "./logger";
import { isPublicSupabaseKey, isSupabaseProjectUrl } from "./supabasePublicConfig";

interface EnvConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
}

const PLACEHOLDER_SUPABASE_URL = "https://placeholder.supabase.co";
const PLACEHOLDER_SUPABASE_ANON_KEY = "placeholder-anon-key";
const PROD_TMDB_PROXY_PATH = "/api/tmdb-proxy";

export function validateClientEnv(): EnvConfig {
  const missing: string[] = [];

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const supabaseProjectId = import.meta.env.VITE_SUPABASE_PROJECT_ID?.trim();
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  const supabasePublishableKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  const resolvedSupabaseUrl =
    supabaseUrl ||
    (supabaseProjectId ? `https://${supabaseProjectId}.supabase.co` : "");
  const resolvedSupabaseAnonKey = supabaseAnonKey || supabasePublishableKey;

  if (!resolvedSupabaseUrl) {
    missing.push("VITE_SUPABASE_URL or VITE_SUPABASE_PROJECT_ID");
  }

  if (!resolvedSupabaseAnonKey) {
    missing.push("VITE_SUPABASE_ANON_KEY or VITE_SUPABASE_PUBLISHABLE_KEY");
  }

  if (missing.length > 0) {
    const errorMsg =
      `Missing required environment variables:\n${missing.map((value) => `   - ${value}`).join("\n")}\n\n` +
      "Please follow these steps:\n" +
      "  1. Copy .env.example to .env.local\n" +
      "  2. Fill in the missing values (see .env.example for instructions)\n" +
      "  3. Restart your development server\n\n" +
      "For production deployment:\n" +
      "  - Vercel: Add variables in Dashboard -> Settings -> Environment Variables\n" +
      "  - Use VITE_ prefix for client-side variables\n";

    if (!import.meta.env.PROD) {
      logger.warn("Environment validation warning.");
      logger.warn(errorMsg);
      logger.warn("Continuing with placeholder values.");
    }
  }

  return {
    VITE_SUPABASE_URL: resolvedSupabaseUrl || PLACEHOLDER_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY:
      resolvedSupabaseAnonKey || PLACEHOLDER_SUPABASE_ANON_KEY,
  };
}

export function isSupabaseConfigured(env: EnvConfig = ENV): boolean {
  return (
    env.VITE_SUPABASE_URL !== PLACEHOLDER_SUPABASE_URL &&
    env.VITE_SUPABASE_ANON_KEY !== PLACEHOLDER_SUPABASE_ANON_KEY
  );
}

export function validateEnvFormat(
  key: string,
  value: string,
  pattern: RegExp,
  errorMsg: string,
): void {
  if (!pattern.test(value)) {
    const msg = `Invalid format for ${key}: ${errorMsg}`;

    if (import.meta.env.PROD) {
      throw new Error(msg);
    }

    logger.warn(msg);
  }
}

export function isProduction(): boolean {
  return import.meta.env.PROD === true;
}

export function isDevelopment(): boolean {
  return import.meta.env.DEV === true;
}

export function getTmdbProxyUrl(): string {
  return PROD_TMDB_PROXY_PATH;
}

function isEnvDebugEnabled(): boolean {
  return import.meta.env.VITE_ENV_DEBUG === "true";
}

export const ENV = validateClientEnv();

if (ENV.VITE_SUPABASE_URL !== PLACEHOLDER_SUPABASE_URL && !isSupabaseProjectUrl(ENV.VITE_SUPABASE_URL)) {
  const message = "VITE_SUPABASE_URL must be an HTTPS project origin.";
  if (import.meta.env.PROD) throw new Error(message);
  logger.warn(message);
}

if (ENV.VITE_SUPABASE_ANON_KEY !== PLACEHOLDER_SUPABASE_ANON_KEY) {
  if (!isPublicSupabaseKey(ENV.VITE_SUPABASE_ANON_KEY)) {
    const message = "VITE_SUPABASE_ANON_KEY must be a public anon JWT or publishable key.";
    if (import.meta.env.PROD) throw new Error(message);
    logger.warn(message);
  }
}

if (isDevelopment() && isEnvDebugEnabled()) {
  logger.debug("Environment Configuration:");
  logger.debug(`  - Mode: ${import.meta.env.MODE}`);
  logger.debug(
    `  - Supabase URL: ${ENV.VITE_SUPABASE_URL.replace(/https:\/\/([^.]+)\..*/, "https://$1.supabase.co")}`,
  );
}
