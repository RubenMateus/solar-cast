import { expect, type Page } from "@playwright/test";

/** Signs in as a new user, who lands on the settings page. */
export async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("heading", { name: "Your setup" })).toBeVisible();
}

export async function fillSetup(page: Page) {
  const panels = page.getByRole("group", { name: "Panel group 1" });
  await panels.getByLabel("Name").fill("Garage");
  await panels.getByLabel("Power (kWp)").fill("6,42");
  await panels.getByLabel("Tilt (°)").fill("30");
  await page.getByLabel("Inverter power (kW)").fill("10");
  await page.getByLabel("Latitude").fill("38.7");
  await page.getByLabel("Longitude").fill("-9.1");
}

/** Saves a setup and lands on the forecast. */
export async function saveSetup(page: Page) {
  await fillSetup(page);
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 6.42 kWp")).toBeVisible();
}
