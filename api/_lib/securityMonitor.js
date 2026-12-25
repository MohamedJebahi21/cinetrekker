import { getServerEnv, isServerProduction } from "./env.js";
import { createServerLogger } from "./logger.js";
import { safeRequestPath } from "./safeRequestPath.js";

const logger = createServerLogger("security");
const ALERT_THROTTLE_MS = 5 * 60 * 1000;
const alertState = new Map();

function safeDetails(details) {
  if (!details || typeof details !== "object" || details instanceof Error) return {};
  const safe = {};
  for (const key of ["limitKind", "retryAfter", "status", "provider", "hasCronHeader"]) {
    const value = details[key];
    if (typeof value === "number" || typeof value === "boolean" ||
        (key === "limitKind" && ["ip", "user"].includes(value)) ||
        (key === "provider" && ["turnstile", "recaptcha"].includes(value))) safe[key] = value;
  }
  return safe;
}

export async function reportSecurityEvent({
  event,
  severity = "warning",
  message,
  scope = "api",
  req,
  details = {},
  shouldAlert = false,
}) {
  const payload = {
    event,
    severity,
    scope,
    message,
    timestamp: new Date().toISOString(),
    requestId:
      typeof req?.__cinetrekkerRequestId === "string"
        ? req.__cinetrekkerRequestId
        : null,
    method: req?.method || null,
    path: safeRequestPath(req?.url),
    details: safeDetails(details),
  };

  const logLine = JSON.stringify(payload);
  if (severity === "critical" || severity === "error") {
    logger.error(logLine);
  } else if (severity === "warning") {
    logger.warn(logLine);
  } else {
    logger.info(logLine);
  }

  if (!shouldAlert) return;

  const webhook = getServerEnv("SECURITY_ALERT_WEBHOOK_URL");
  if (!webhook || typeof fetch !== "function") return;

  const throttleKey = `${event}:${severity}`;
  const now = Date.now();
  const lastSentAt = alertState.get(throttleKey) || 0;
  if (now - lastSentAt < ALERT_THROTTLE_MS) return;

  alertState.set(throttleKey, now);

  try {
    await fetch(webhook, {
      method: "POST",
      signal: AbortSignal.timeout(3000),
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: `[${severity.toUpperCase()}] ${scope}: ${message}`,
        event: payload,
        production: isServerProduction(),
      }),
    });
  } catch {
    logger.error(
      JSON.stringify({
        event: "security_alert_delivery_failed",
        severity: "error",
        scope,
        message: "Failed to deliver security alert webhook.",
        timestamp: new Date().toISOString(),
        details: { deliveryFailed: true },
      }),
    );
  }
}

export function resetSecurityAlertsForTests() {
  alertState.clear();
}
