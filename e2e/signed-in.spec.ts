import { expect, test, type Page } from "@playwright/test";

// Every sign-in is a new user, so each test starts with nothing saved.
test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("heading", { name: "Your setup" })).toBeVisible();
});

async function saveSetup(page: Page) {
  const panels = page.getByRole("group", { name: "Panel group 1" });
  await panels.getByLabel("Name").fill("Garage");
  await panels.getByLabel("Power (kWp)").fill("6,42");
  await panels.getByLabel("Tilt (°)").fill("30");
  await page.getByLabel("Inverter power (kW)").fill("10");
  await page.getByLabel("Latitude").fill("38.7");
  await page.getByLabel("Longitude").fill("-9.1");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 6.42 kWp")).toBeVisible();
}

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
