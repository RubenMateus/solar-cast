import { expect, test } from "@playwright/test";
import { fillSetup, signIn } from "./steps";

test.beforeEach(({ page }) => signIn(page));

test("adds up panels facing different ways, and removes a group", async ({ page }) => {
  await fillSetup(page);
  await page.getByRole("button", { name: "Add another direction" }).click();
  const second = page.getByRole("group", { name: "Panel group 2" });
  await second.getByLabel("Name").fill("Porch");
  await second.getByLabel("Power (kWp)").fill("1.5");
  await second.getByLabel("Direction (°)").fill("90");
  await second.getByLabel("Tilt (°)").fill("10");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 7.92 kWp")).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(second.getByLabel("Name")).toHaveValue("Porch");
  await page.getByRole("button", { name: "Remove Garage" }).click();
  await expect(second).toHaveCount(0);
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 1.5 kWp")).toBeVisible();
});

test("keeps the battery and prices", async ({ page }) => {
  await fillSetup(page);
  await page.getByLabel("Battery size (kWh)").fill("9.6");
  await page.getByLabel("You pay (€ per kWh)").fill("0,16");
  await page.getByLabel("You’re paid (€ per kWh)").fill("0.04");
  await page.getByRole("button", { name: "Save setup" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByLabel("Battery size (kWh)")).toHaveValue("9.6");
  await expect(page.getByLabel("You pay (€ per kWh)")).toHaveValue("0.16");
  await expect(page.getByLabel("You’re paid (€ per kWh)")).toHaveValue("0.04");
});

test("fills in where you are", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 41.15794, longitude: -8.61099 });
  await page.getByRole("button", { name: "Use where I am now" }).click();
  await expect(page.getByLabel("Latitude")).toHaveValue("41.158");
  await expect(page.getByLabel("Longitude")).toHaveValue("-8.611");
});

test("says so when your location is blocked", async ({ page }) => {
  await page.getByRole("button", { name: "Use where I am now" }).click();
  await expect(page.getByText("Your location isn’t available. Type it in below.")).toBeVisible();
});

test("keeps what you typed when saving fails", async ({ page }) => {
  await fillSetup(page);
  await page.getByLabel("Name").last().fill("Broken");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Your settings weren’t saved. Try again in a minute.")).toBeVisible();
  await expect(page.getByLabel("Power (kWp)")).toHaveValue("6,42");
});
