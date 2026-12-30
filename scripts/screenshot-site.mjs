// Screenshots every page and combines them into a few small "contact sheets".
// Usage (with `npm run dev` running in another terminal):
//   node scripts/screenshot-site.mjs            guest pages (plus signed-in pages if a login is saved)
//   node scripts/screenshot-site.mjs --login    sign in once by hand and save the session
//   add --mobile to capture phone views too (desktop only by default)
import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";

const OUT = ".tmp/shots";
const AUTH = `${OUT}/auth.json`;

const PUBLIC = [
  "/", "/discover", "/search", "/trending", "/movie/157336", "/tv/1396", "/person/287",
  "/watchlist", "/watched", "/calendar", "/collections", "/diary", "/notifications",
  "/people", "/genres", "/decades", "/awards", "/movie-tracker", "/login", "/signup",
  "/about", "/feedback", "/privacy", "/terms", "/cookies", "/accessibility", "/status",
  "/trust", "/partnerships", "/measurement", "/does-not-exist",
];
const SIGNED_IN = [
  "/profile", "/settings", "/following", "/recommendations", "/stats",
  "/achievements", "/quests", "/year-in-review",
];
const VIEWS = {
  desktop: { width: 1440, height: 900, maxHeight: 2400, columns: 2, cell: 560 },
  mobile: { width: 390, height: 844, maxHeight: 2500, columns: 4, cell: 280 },
};
const PER_SHEET = 4;
if (!process.argv.includes("--mobile")) delete VIEWS.mobile;

async function findBaseUrl() {
  const candidates = process.env.BASE_URL
    ? [process.env.BASE_URL]
    : ["http://localhost:8080", "http://localhost:5173", "http://localhost:3000"];
  for (const url of candidates) {
    try {
      const response = await fetch(url);
      if ((await response.text()).includes("CineTrekker")) return url.replace(/\/$/, "");
    } catch {
      // Not listening here; try the next one.
    }
  }
  throw new Error("Dev server not found. Run `npm run dev`, or set BASE_URL.");
}

const base = await findBaseUrl();
await mkdir(OUT, { recursive: true });
// Keeps screenshots and the saved session out of git.
await writeFile(`${OUT}/.gitignore`, "*\n");
// Removes images from earlier runs so none of them are mistaken for current ones.
for (const file of await readdir(OUT)) {
  if (file.endsWith(".jpg")) await rm(`${OUT}/${file}`);
}

if (process.argv.includes("--login")) {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  await (await context.newPage()).goto(`${base}/login`);
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  await terminal.question("Sign in in the browser window, then press Enter here. ");
  terminal.close();
  await context.storageState({ path: AUTH });
  await browser.close();
}

const signedIn = existsSync(AUTH);
const routes = signedIn ? [...PUBLIC, ...SIGNED_IN] : PUBLIC;
const report = [`Base: ${base}`, `Signed in: ${signedIn}`];
const browser = await chromium.launch();

for (const [view, size] of Object.entries(VIEWS)) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    colorScheme: "dark",
    reducedMotion: "reduce",
    storageState: signedIn ? AUTH : undefined,
  });
  const shots = [];

  for (const route of routes) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    try {
      await page.goto(base + route, { waitUntil: "domcontentloaded", timeout: 30000 });
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await page.getByRole("button", { name: /reject|decline|necessary only/i }).first()
        .click({ timeout: 800 }).catch(() => {});
      // Scroll down so lazy sections and images load, then return to the top.
      for (let y = 0; y < size.maxHeight; y += size.height / 2) {
        await page.mouse.wheel(0, size.height / 2);
        await page.waitForTimeout(150);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(800);
      const landed = new URL(page.url()).pathname;
      if (landed !== route) report.push(`[${view}] ${route}: redirected to ${landed}`);

      const { height, overflow } = await page.evaluate(() => ({
        height: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }));
      const name = `${view}${route === "/" ? "-home" : route.replaceAll("/", "-")}.jpg`;
      const image = await page.screenshot({
        path: `${OUT}/${name}`,
        type: "jpeg",
        quality: 70,
        fullPage: true,
        clip: { x: 0, y: 0, width: size.width, height: Math.min(height, size.maxHeight) },
      });
      shots.push({ route, image });
      if (overflow > 1) report.push(`[${view}] ${route}: scrolls sideways by ${overflow}px`);
    } catch (error) {
      report.push(`[${view}] ${route}: FAILED ${error.message.split("\n")[0]}`);
    }
    for (const message of [...new Set(errors)].slice(0, 3)) {
      report.push(`[${view}] ${route}: ${message.slice(0, 160)}`);
    }
    await page.close();
    console.log(`${view} ${route}`);
  }

  const sheetPage = await context.newPage();
  await sheetPage.setViewportSize({ width: size.columns * size.cell, height: 600 });
  for (let i = 0; i < shots.length; i += PER_SHEET) {
    const cells = shots.slice(i, i + PER_SHEET).map(({ route, image }) => `
      <figure style="margin:0;width:${size.cell}px;height:${view === "desktop" ? 700 : 900}px;overflow:hidden;border:1px solid #f0f;box-sizing:border-box">
        <figcaption style="font:bold 18px sans-serif;background:#f0f;color:#000;padding:2px 6px">${route}</figcaption>
        <img style="width:100%" src="data:image/jpeg;base64,${image.toString("base64")}">
      </figure>`).join("");
    await sheetPage.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#000">${cells}</body>`);
    const number = String(i / PER_SHEET + 1).padStart(2, "0");
    await sheetPage.screenshot({ path: `${OUT}/sheet-${view}-${number}.jpg`, type: "jpeg", quality: 75, fullPage: true });
  }
  await context.close();
}

await browser.close();
await rm(`${OUT}/report.txt`, { force: true });
await writeFile(`${OUT}/report.txt`, `${report.join("\n")}\n`);
console.log(`Done. Sheets and report are in ${OUT}`);
