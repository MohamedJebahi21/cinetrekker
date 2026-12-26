import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 820, 1024]) {
  test(`Discover spotlight controls remain separate at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      localStorage.setItem("i18nextLng", "en");
      localStorage.setItem("cinetrekker_guest_onboarding_seen", "true");
      localStorage.setItem("cinetrekker_onboarding_quickstart_dismissed", "true");
    });
    await page.route("**/api/tmdb-proxy?**", async (route) => {
      const endpoint = new URL(route.request().url()).searchParams.get("endpoint") || "";
      const prefix = endpoint.includes("/week") ? "Weekly" : "Daily";
      await route.fulfill({ json: {
        page: 1, total_pages: 1, total_results: 5,
        results: Array.from({ length: 5 }, (_, index) => ({
          id: index + 1, title: `${prefix} title ${index + 1}`, media_type: "movie",
          overview: "A featured title.", poster_path: null, backdrop_path: null,
          vote_average: 8, vote_count: 100, popularity: 10,
        })),
      } });
    });
    await page.goto("/discover");
    const explore = page.getByRole("link", { name: "Explore All" });
    const slide = page.getByRole("button", { name: "Go to slide 1" });
    await expect(explore).toBeVisible();
    await expect(slide).toBeVisible();
    await slide.scrollIntoViewIfNeeded();
    const [linkBox, slideBox] = await Promise.all([explore.boundingBox(), slide.boundingBox()]);
    expect(linkBox).not.toBeNull();
    expect(slideBox).not.toBeNull();
    if (linkBox && slideBox) {
      const overlaps = linkBox.x < slideBox.x + slideBox.width &&
        linkBox.x + linkBox.width > slideBox.x &&
        linkBox.y < slideBox.y + slideBox.height &&
        linkBox.y + linkBox.height > slideBox.y;
      expect(overlaps).toBe(false);
    }
    await page.getByRole("tab", { name: "Week" }).click();
    await expect(page.getByText("This week’s spotlight", { exact: true })).toBeVisible();
  });
}
