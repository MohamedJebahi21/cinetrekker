import { test, expect, type Page } from "@playwright/test";

async function prepareStableVisualState(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("cinetrekker_cookie_consent", "accepted");
    window.localStorage.setItem("cinetrekker_theme", "dark");
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/tmdb-proxy?**", async (route) => {
    const endpoint = new URL(route.request().url()).searchParams.get("endpoint");
    const results = endpoint === "/trending/all/week" ? [{
      id: 123, title: "Visual Spotlight", media_type: "movie", backdrop_path: "/visual.svg",
      poster_path: null, release_date: "2024-01-01", vote_average: 8, overview: "A visual test title.",
    }] : [];
    await route.fulfill({ json: { results, genres: [], page: 1, total_pages: 1, total_results: results.length } });
  });
  await page.route("https://image.tmdb.org/**", (route) => route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#30343a"/></svg>',
  }));
}

async function removeMotionForScreenshot(page: Page) {
  // The route progress bar lasts 300ms and must not end up in a screenshot.
  await expect(page.getByRole("status", { name: "Loading", exact: true })).toHaveCount(0);
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0.001ms !important;
        animation-delay: 0ms !important;
        transition-duration: 0.001ms !important;
        transition-delay: 0ms !important;
        caret-color: transparent !important;
      }
    `,
  });
}

const recoveryProfilePath = "/user/00000000-0000-0000-0000-000000000000";

test.describe("CineTrekker visual regression — desktop", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Visual baselines are reviewed and maintained for Chromium only.");
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });

  test("home discovery shell remains visually stable", async ({ page }) => {
    await prepareStableVisualState(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Visual Spotlight" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
    await expect(page.locator("header").getByRole("combobox")).toBeVisible();
    await page.locator('img[src*="visual.svg"]').first().evaluate((img: HTMLImageElement) => img.decode());
    await removeMotionForScreenshot(page);

    await expect(page).toHaveScreenshot("home-desktop.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: false,
      maxDiffPixelRatio: 0.015,
    });
  });

  test("search discovery shell remains visually stable", async ({ page }) => {
    await prepareStableVisualState(page);
    await page.goto("/search?q=yiralti", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No results found" })).toBeVisible();
    await removeMotionForScreenshot(page);

    await expect(page).toHaveScreenshot("search-desktop.png", {
      animations: "disabled",
      caret: "hide",
      clip: { x: 0, y: 0, width: 1440, height: 520 },
      maxDiffPixelRatio: 0.01,
    });
  });

  test("public-profile recovery state remains visually stable", async ({ page }) => {
    await prepareStableVisualState(page);
    await page.goto(recoveryProfilePath, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Profile not found" })).toBeVisible();
    await removeMotionForScreenshot(page);

    await expect(page).toHaveScreenshot("public-profile-recovery-desktop.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: false,
      maxDiffPixelRatio: 0.01,
    });
  });
});

test.describe("CineTrekker visual regression — mobile", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Visual baselines are reviewed and maintained for Chromium only.");
  test.use({ viewport: { width: 390, height: 844 }, colorScheme: "dark", isMobile: true });

  test("mobile home shell and bottom navigation remain visually stable", async ({ page }) => {
    await prepareStableVisualState(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 2, name: "Visual Spotlight" })).toBeVisible();
    await expect(page.locator("nav.mobile-nav-safe")).toBeVisible();
    await expect(page.locator("header").getByRole("combobox")).toBeVisible();
    await page.locator('img[src*="visual.svg"]').first().evaluate((img: HTMLImageElement) => img.decode());
    await removeMotionForScreenshot(page);

    await expect(page).toHaveScreenshot("home-mobile.png", {
      animations: "disabled",
      caret: "hide",
      fullPage: false,
      maxDiffPixelRatio: 0.015,
    });
  });

  test("mobile search shell remains visually stable", async ({ page }) => {
    await prepareStableVisualState(page);
    await page.goto("/search?q=yiralti", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No results found" })).toBeVisible();
    await removeMotionForScreenshot(page);

    await expect(page).toHaveScreenshot("search-mobile.png", {
      animations: "disabled",
      caret: "hide",
      clip: { x: 0, y: 0, width: 390, height: 460 },
      maxDiffPixelRatio: 0.01,
    });
  });
});
