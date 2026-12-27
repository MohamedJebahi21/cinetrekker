import { pathToFileURL } from "node:url";

export async function runFollowedUpdates({ baseUrl, secret, fetcher = fetch, maxBatches = 40, now = Date.now }) {
  if (!secret) throw new Error("CRON_SECRET is not configured.");
  const deadline = now() + 8 * 60_000;
  let processed = 0;
  for (let batch = 0; batch < maxBatches && now() < deadline; batch++) {
    const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/jobs/check-followed-updates`, {
      method: "POST", headers: { "x-cron-secret": secret }, redirect: "error",
      signal: AbortSignal.timeout(Math.max(1, Math.min(25_000, deadline - now()))),
    });
    if (!response.ok) throw new Error(`Scheduled update returned HTTP ${response.status}.`);
    const result = await response.json();
    if (result.ok !== true || typeof result.hasNextPage !== "boolean") throw new Error("Invalid scheduled update response.");
    processed += Number(result.processedTitles) || 0;
    if (result.errors > 0) throw new Error("Scheduled update reported processing errors.");
    if (!result.hasNextPage) return { processed, batches: batch + 1 };
  }
  throw new Error("Scheduled update reached its batch or time limit. Run it again to resume.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runFollowedUpdates({ baseUrl: "https://cinetrekker.pages.dev", secret: process.env.CRON_SECRET });
    console.log(`Scheduled updates completed in ${result.batches} batches.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
