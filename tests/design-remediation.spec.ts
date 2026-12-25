import { expect, test } from "@playwright/test";

test("Library exposes both tracking views and retains active navigation on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/watchlist");
  const library = page.getByRole("navigation", { name: "Library" });
  await expect(library).toBeVisible();
  await library.getByRole("link", { name: "Watched" }).click();
  await expect(page).toHaveURL(/\/watched/);
  await expect(library.getByRole("link", { name: "Watched" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("button", { name: "Library" })).toHaveAttribute("aria-current", "page");
  await library.getByRole("link", { name: "Watchlist" }).click();
  await expect(page).toHaveURL(/\/watchlist/);
});

test("Calendar starts with an agenda on phones and offers explicit view choices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calendar");
  await expect(page.getByRole("button", { name: "Agenda", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Month", exact: true }).click();
  await expect(page.getByRole("button", { name: "Month", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("Policy contents links point to visible sections", async ({ page }) => {
  await page.goto("/privacy");
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toBeVisible();
  const first = contents.getByRole("link").first();
  const target = await first.getAttribute("href");
  expect(target).toMatch(/^#privacy-section-/);
  await first.click();
  await expect(page.locator(target!)).toBeVisible();
});

for (const width of [768, 1024]) {
  test("Desktop menu stays within the viewport at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Menu" });
    await trigger.click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu).toBeVisible();
    const link = menu.getByRole("link").first();
    await expect(link).toBeFocused();
    const bounds = await link.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
}

test("Home spotlight recovers from a slow failed request", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let failed = true;
  await page.route("**/api/tmdb-proxy?**", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("endpoint") !== "/trending/all/week") {
      await route.fulfill({ status: 200, json: { results: [] } });
      return;
    }
    await gate;
    await route.fulfill(failed
      ? { status: 401, json: { error: "Unauthorized" } }
      : { status: 200, json: { results: [] } });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("region", { name: "Loading weekly spotlight" })).toBeVisible();
  release();
  const spotlight = page.getByRole("region", { name: "Weekly spotlight" });
  await expect(spotlight).toBeVisible({ timeout: 15000 });
  failed = false;
  await spotlight.getByRole("button", { name: "Retry" }).click();
  await expect(spotlight.getByText("No spotlight titles are available right now.")).toBeVisible();
});

test("Arabic tablet navigation remains reachable", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.addInitScript(() => localStorage.setItem("i18nextLng", "ar"));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const trigger = page.locator('button[aria-controls="desktop-menu-overlay"]');
  await trigger.click();
  const menu = page.locator("#desktop-menu-overlay");
  await expect(menu).toBeVisible();
  const link = menu.getByRole("link").first();
  const bounds = await link.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(768);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});
