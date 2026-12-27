import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/tmdb-proxy?**", (route) => route.fulfill({
    json: { results: [], page: 1, total_pages: 1, total_results: 0 },
  }));
});

test("saved discovery filters persist without saving search text", async ({ page }) => {
  await page.goto("/search?type=movie&q=private");
  await page.getByText("Saved filters", { exact: true }).click();
  await page.getByRole("textbox", { name: "Filter name" }).fill("Movies");
  await page.getByRole("button", { name: "Save current filters" }).click();
  const saved = await page.evaluate(() => localStorage.getItem("cinetrekker_saved_search_filters_v1"));
  expect(saved).toContain("type=movie");
  expect(saved).not.toContain("private");
  await page.reload();
  await page.getByText("Saved filters", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Movies", exact: true })).toBeVisible();
  await page.goto("/search?type=tv&q=another");
  await page.getByText("Saved filters", { exact: true }).click();
  await page.getByRole("button", { name: "Movies", exact: true }).click();
  await expect(page).toHaveURL(/type=movie/);
  await expect(page).toHaveURL(/q=another/);
});

test("guest diary lists and removes only the selected entry", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("cinetrekker_guest_viewing_diary_v1", JSON.stringify([
      { id: "entry-a", media_id: 1, media_type: "movie", title: "First", watched_on: "2025-01-02" },
      { id: "entry-b", media_id: 2, media_type: "tv", title: "Second", watched_on: "2025-02-03" },
    ]));
  });
  await page.goto("/diary");
  await expect(page.getByText("First", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("listitem").filter({ hasText: "First" }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("First", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Second", { exact: true })).toBeVisible();
});

test("a title can be logged twice on different dates", async ({ page }) => {
  await page.route("**/api/tmdb-proxy?**", async (route) => {
    const endpoint = new URL(route.request().url()).searchParams.get("endpoint");
    await route.fulfill({ json: endpoint === "/movie/123" ? {
      id: 123, title: "Test Film", original_title: "Test Film", overview: "A film.",
      release_date: "2024-01-01", genres: [], production_countries: [], credits: { cast: [], crew: [] },
      videos: { results: [] }, images: { backdrops: [], posters: [] }, similar: { results: [] },
      recommendations: { results: [] }, vote_average: 8, vote_count: 20,
    } : { results: [], page: 1, total_pages: 1 } });
  });
  await page.goto("/movie/test-film-123");
  for (const date of ["2025-01-02", "2025-02-03"]) {
    await page.getByRole("button", { name: "Log viewing" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Viewing date").fill(date);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog.getByText("Viewing saved.")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  await page.goto("/diary");
  await expect(page.getByText("Test Film", { exact: true })).toHaveCount(2);
});

test("dialogs return keyboard focus and remain usable at enlarged text scale", async ({ page }) => {
  const video = { key: "test-trailer", name: "Official trailer", type: "Trailer", site: "YouTube" };
  await page.route("https://www.youtube.com/**", (route) => route.abort());
  await page.route("**/api/tmdb-proxy?**", async (route) => {
    const endpoint = new URL(route.request().url()).searchParams.get("endpoint");
    await route.fulfill({ json: endpoint === "/movie/123" ? {
      id: 123, title: "Test Film", overview: "A film.", release_date: "2024-01-01",
      genres: [], production_countries: [], credits: { cast: [], crew: [] },
      videos: { results: [video] }, similar: { results: [] }, recommendations: { results: [] },
    } : endpoint === "/movie/123/videos" ? { results: [video] } : { results: [] } });
  });
  await page.setViewportSize({ width: 640, height: 450 });
  await page.goto("/movie/test-film-123");
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  const log = page.getByRole("button", { name: "Log viewing" });
  await log.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: /Log viewing/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("Viewing date")).toBeVisible();
  await dialog.getByLabel("Viewing date").fill("2999-01-01");
  await dialog.getByRole("button", { name: "Save" }).click();
  expect(await dialog.getByLabel("Viewing date").evaluate((el: HTMLInputElement) => el.validity.rangeOverflow)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(log).toBeFocused();
  const trailer = page.getByRole("button", { name: "Watch Trailer" });
  await trailer.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Play trailer" })).toBeVisible();
  await expect(page.locator('iframe[title="Official trailer"]')).toHaveAttribute("src", /test-trailer/);
  await page.keyboard.press("Escape");
  await expect(trailer).toBeFocused();
});

test("shared collection links render and malformed links are safe", async ({ page }) => {
  const snapshot = encodeURIComponent(JSON.stringify({ name: "Weekend films", description: "A list", items: [{ mediaId: 1, mediaType: "movie" }] }));
  await page.goto("/shared-collection#" + snapshot);
  await expect(page.getByRole("heading", { name: "Weekend films" })).toBeVisible();
  await page.goto("/shared-collection#%broken");
  await expect(page.getByRole("heading", { name: "This collection link is invalid." })).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`detail actions sit close to the hero at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/api/tmdb-proxy?**", async (route) => {
      const endpoint = new URL(route.request().url()).searchParams.get("endpoint");
      await route.fulfill({ json: endpoint === "/movie/123" ? {
        id: 123, title: "Test Film", overview: "A film.", release_date: "2024-01-01",
        genres: [], production_countries: [], credits: { cast: [], crew: [] },
        videos: { results: [] }, similar: { results: [] }, recommendations: { results: [] },
      } : { results: [], page: 1, total_pages: 1 } });
    });
    await page.goto("/movie/test-film-123");
    await expect(page.getByText("More actions", { exact: true })).toBeVisible();
    const gap = await page.evaluate(() => {
      const hero = document.querySelector(".details-hero")!.getBoundingClientRect();
      const panel = document.querySelector(".details-main .details-panel")!.getBoundingClientRect();
      return panel.top - hero.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(48);
  });
}

test("search filters have accessible names on a narrow RTL viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "ar"));
  await page.goto("/search");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "النوع" })).toBeVisible();
  await expect(page.locator("body")).toBeVisible();
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport + 1);
});

for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
  test(`search layout stays within the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/search");
    await expect(page.getByRole("heading", { name: "Search", exact: true })).toBeVisible();
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport + 1);
  });
}
