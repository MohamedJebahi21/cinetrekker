import { expect, test } from "@playwright/test";

test("card watched action toggles directly beside the watchlist action", async ({ page }) => {
  await page.route("**/api/tmdb-proxy?**", async (route) => {
    await route.fulfill({
      json: {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [{
          id: 12345, title: "Test Film", media_type: "movie", poster_path: null,
          backdrop_path: null, overview: "A test film.", release_date: "2024-01-01",
          vote_average: 8, vote_count: 100, popularity: 10,
        }],
      },
    });
  });
  await page.goto("/search?q=Test%20Film");
  const add = page.getByRole("button", { name: "Mark Test Film as watched" });
  const watchlist = page.getByRole("button", { name: "Add Test Film to watchlist" });
  await expect(add).toBeVisible();
  await expect(watchlist).toBeVisible();
  const [addBox, watchlistBox] = await Promise.all([add.boundingBox(), watchlist.boundingBox()]);
  expect(addBox!.x).toBeGreaterThan(watchlistBox!.x);
  await add.click();
  const remove = page.getByRole("button", { name: "Mark Test Film as not watched" });
  await expect(remove).toHaveAttribute("aria-pressed", "true");
  await remove.click();
  await expect(add).toHaveAttribute("aria-pressed", "false");
});
