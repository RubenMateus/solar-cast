import { expect, test } from "@playwright/test";
import { fillSetup, saveSetup, signIn } from "./steps";

// Every sign-in is a new user, so each test starts with nothing saved.
test.beforeEach(({ page }) => signIn(page));

test("saves a setup and forecasts for it", async ({ page }) => {
  await saveSetup(page);
  await expect(page.getByText("This is an example roof.")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Next 7 days" })).toBeVisible();

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByLabel("Power (kWp)")).toHaveValue("6.42");
  await expect(page.getByLabel("Inverter power (kW)")).toHaveValue("10");
});

test("points out setup fields that are wrong", async ({ page }) => {
  await page.getByLabel("Tilt (°)").fill("120");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Some fields need another look.")).toBeVisible();
  await expect(page.getByText("Enter degrees from 0 to 90.")).toBeVisible();
  await expect(page).toHaveURL("/settings");
});

test("compares what the panels made with the forecast", async ({ page }) => {
  await saveSetup(page);
  await page.getByLabel(/total in kWh/).fill("12");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("The forecast was 10.0 kWh. You made 20% more.")).toBeVisible();

  await page.getByRole("link", { name: "Compare past days" }).click();
  await expect(page.getByText("Made: 12.0 kWh. Forecast: 10.0 kWh. Days compared: 1.")).toBeVisible();

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText(/Removed\./)).toBeVisible();
  await expect(page.getByText(/Days compared/)).toHaveCount(0);
});

test("signs out", async ({ page }) => {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("This is an example roof.")).toBeVisible();
  await page.goto("/settings");
  await expect(page).toHaveURL("/login");
});

test("skips the sign-in page when already signed in", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveURL("/settings");
});

test("changes the language in settings", async ({ page }) => {
  await page.getByRole("button", { name: "Português" }).click();
  await expect(page.getByRole("button", { name: "Português" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("lang", /^pt/);
});

test("shows a friendly page when there is no weather, and recovers", async ({ page }) => {
  await fillSetup(page);
  await page.getByLabel("Latitude").fill("1");
  // A place no other test uses, because the stand-in only refuses the first request for each.
  await page.getByLabel("Longitude").fill((Math.random() * 100).toFixed(6));
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("This page couldn’t load. Try again in a minute.")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Next 7 days" })).toBeVisible();
});
