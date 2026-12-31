import { expect, test } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

test.beforeEach(({ page }) => signIn(page));

test("changes the colour theme and keeps it on every page", async ({ page }) => {
  const html = page.locator("html");
  const background = () => page.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveAttribute("data-theme", "sunny");
  expect(await background()).toBe("rgb(251, 246, 238)");

  const themes = page.getByRole("group", { name: "Colour theme" });
  await themes.getByRole("button", { name: "Ocean" }).click();
  await expect(themes.getByRole("button", { name: "Ocean" })).toHaveAttribute("aria-pressed", "true");
  await expect(themes.getByRole("button", { name: "Sunny" })).toHaveAttribute("aria-pressed", "false");
  expect(await background()).toBe("rgb(240, 248, 254)");
  await expect(page.locator("meta[name=theme-color]").first()).toHaveAttribute("content", "#f0f8fe");

  await page.goto("/");
  await expect(html).toHaveAttribute("data-theme", "ocean");
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background()).toBe("rgb(14, 19, 22)");
});

test("keeps what you typed in the setup when the theme changes", async ({ page }) => {
  await page.getByLabel("Power (kWp)").fill("6,42");
  await page.getByRole("button", { name: "Forest" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "forest");
  await expect(page.getByLabel("Power (kWp)")).toHaveValue("6,42");
});

test("shows temperatures in Fahrenheit, in the list and the curve", async ({ page }) => {
  await saveSetup(page);
  const hours = page.locator("[data-card=hours]");
  await expect(hours.getByRole("columnheader", { name: "°C" })).toBeVisible();
  await expect(hours.getByRole("row", { name: /^12:00/ }).getByRole("cell").last()).toHaveText("18");

  await page.getByRole("link", { name: "Settings" }).click();
  const fahrenheit = page.getByRole("button", { name: "Fahrenheit (°F)" });
  await fahrenheit.click();
  await expect(fahrenheit).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("link", { name: "Solar Cast" }).click();
  await expect(hours.getByRole("columnheader", { name: "°F" })).toBeVisible();
  await expect(hours.getByRole("row", { name: /^12:00/ }).getByRole("cell").last()).toHaveText("64");
  await page.getByRole("tab", { name: "Curve" }).click();
  await expect(hours.getByText("64 °F")).toBeVisible();
});
