import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const dist = path.join(root, "dist");
const entryHtml = path.join(dist, "index.html");
const MAX_INITIAL_JS_BYTES = 1_050_000;
const MAX_INITIAL_GZIP_BYTES = 340_000;
const MAX_ENTRY_BYTES = 530_000;

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

if (!fs.existsSync(entryHtml)) {
  throw new Error("Build output is missing. Run `vite build` before checking bundle budgets.");
}

const html = fs.readFileSync(entryHtml, "utf8");
const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?]+\.js)"/g)]
  .map((match) => match[1])
  .filter((asset, index, list) => list.indexOf(asset) === index);

if (assets.length === 0) {
  throw new Error("No JavaScript entry or preload assets were found in dist/index.html.");
}

// Include static imports even when Vite did not emit a preload link for them.
const pending = [...assets];
const visited = new Set();
const measurements = [];
while (pending.length) {
  const asset = pending.pop();
  if (visited.has(asset)) continue;
  visited.add(asset);
  const file = path.join(dist, asset.replace(/^\//, ""));
  if (!fs.existsSync(file)) {
    throw new Error(`Referenced bootstrap asset is missing: ${asset}`);
  }
  const contents = fs.readFileSync(file);
  measurements.push({ asset, bytes: contents.length, gzipBytes: gzipSync(contents).length });
  for (const match of contents.toString("utf8").matchAll(/(?:from|import)\s*["'](\.\/?[^"']+\.js)["']/g)) {
    const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(asset), match[1]));
    if (!visited.has(dependency)) pending.push(dependency);
  }
}

const initialBytes = measurements.reduce((sum, item) => sum + item.bytes, 0);
const initialGzipBytes = measurements.reduce((sum, item) => sum + item.gzipBytes, 0);
const entry = measurements.find((item) => /\/assets\/index-[^/]+\.js$/.test(item.asset));

console.log("Initial JavaScript budget");
for (const item of measurements) {
  console.log(`  ${formatBytes(item.bytes).padStart(11)}  ${item.asset}`);
}
console.log(`  ${formatBytes(initialBytes).padStart(11)}  total initial static graph`);
console.log(`  ${formatBytes(initialGzipBytes).padStart(11)}  gzip initial static graph`);

const failures = [];
if (initialBytes > MAX_INITIAL_JS_BYTES) {
  failures.push(
    `Initial preload graph is ${formatBytes(initialBytes)}; budget is ${formatBytes(MAX_INITIAL_JS_BYTES)}.`,
  );
}
if (entry && entry.bytes > MAX_ENTRY_BYTES) {
  failures.push(
    `Application entry is ${formatBytes(entry.bytes)}; budget is ${formatBytes(MAX_ENTRY_BYTES)}.`,
  );
}
if (initialGzipBytes > MAX_INITIAL_GZIP_BYTES) {
  failures.push(`Gzip preload graph is ${formatBytes(initialGzipBytes)}; budget is ${formatBytes(MAX_INITIAL_GZIP_BYTES)}.`);
}

if (failures.length > 0) {
  throw new Error(`Bundle budget exceeded:\n${failures.join("\n")}`);
}
