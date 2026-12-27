import { expect, test } from "@playwright/test";

async function openLanguageMenu(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Preferences" }).click();
  await page.getByRole("menuitem", { name: /Change language English/ }).hover();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.localStorage.getItem("i18nextLng")) window.localStorage.setItem("i18nextLng", "en");
    window.localStorage.setItem("cinetrekker_guest_onboarding_seen", "true");
    window.localStorage.setItem("cinetrekker_onboarding_quickstart_dismissed", "true");
  });
});

test("switching to French loads the translated interface before the language changes", async ({ page }) => {
  await page.goto("/");
  await openLanguageMenu(page);

  await page.getByRole("menuitemradio", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.goto("/discover");
  await expect(page.getByRole("heading", { name: "Découvrir", exact: true })).toBeVisible();
});

test("switching to Arabic loads Arabic interface copy and RTL direction", async ({ page }) => {
  await page.goto("/");
  await openLanguageMenu(page);

  await page.getByRole("menuitemradio", { name: "العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.goto("/discover");
  await expect(page.getByRole("heading", { name: "اكتشف", exact: true })).toBeVisible();
});
