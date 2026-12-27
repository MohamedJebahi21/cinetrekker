import { pathToFileURL } from "node:url";

export function checkSecurityHeaders(headers) {
  const problems = [];
  for (const [name, expected] of [
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
    ["cross-origin-opener-policy", "same-origin"],
    ["cross-origin-resource-policy", "same-origin"],
  ]) if (headers.get(name) !== expected) problems.push(name);
  if (!headers.get("strict-transport-security")?.includes("max-age=")) problems.push("strict-transport-security");
  const csp = headers.get("content-security-policy") || "";
  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'"]) {
    if (!csp.includes(directive)) problems.push("CSP " + directive);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.env.CINETREKKER_PUBLIC_URL || "https://cinetrekker.pages.dev";
  try {
    const response = await fetch(base, { redirect: "error", signal: AbortSignal.timeout(10000) });
    const problems = checkSecurityHeaders(response.headers);
    console.log(JSON.stringify({ status: response.status, missingOrUnexpected: problems }, null, 2));
    if (!response.ok || problems.length) process.exitCode = 1;
  } catch { console.error("Could not check deployment headers."); process.exitCode = 1; }
}
