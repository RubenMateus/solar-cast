import { expect, test, type Page } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

const lisbonDay = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });

/** Opens a page with its scripts held back, as on a slow connection, until the returned function is called. */
async function openWithoutScripts(page: Page, path: string, field = "#kwh") {
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/*.js*", async (route) => {
    await released;
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  return async () => {
    release();
    // React has taken over a field once it carries React's own property.
    await page.waitForFunction((selector) => {
      const element = document.querySelector(selector);
      return element && Object.keys(element).some((key) => key.startsWith("__reactProps"));
    }, field);
  };
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await saveSetup(page);
});

test("saves to the day picked before the page's scripts load", async ({ page }) => {
  const day = page.getByLabel("Day", { exact: true });
  const total = page.getByLabel("Total (kWh)");
  const status = page.getByRole("status");
  const loadScripts = await openWithoutScripts(page, "/history");
  await day.fill(lisbonDay(-5));
  await total.fill("7.5");
  await loadScripts();
  await expect(day).toHaveValue(lisbonDay(-5));
  await expect(total).toHaveValue("7.5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(status).toContainText("Saved.");
  await day.fill(lisbonDay(-4));
  await expect(total).toHaveValue("");
  await day.fill(lisbonDay(-5));
  await expect(total).toHaveValue("7.5");
});

test("shows and removes the total of a day picked before the page's scripts load", async ({ page }) => {
  await page.goto("/history");
  const day = page.getByLabel("Day", { exact: true });
  const total = page.getByLabel("Total (kWh)");
  const normalDay = await day.inputValue();
  for (const [date, kwh] of [[normalDay, "3"], [lisbonDay(-5), "7.5"]]) {
    await day.fill(date);
    await total.fill(kwh);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(`Made: ${Number(kwh).toFixed(1)} kWh`, { exact: true })).toBeVisible();
  }

  const loadScripts = await openWithoutScripts(page, "/history");
  await expect(total).toHaveValue("3");
  await day.fill(lisbonDay(-5));
  await loadScripts();
  await expect(total).toHaveValue("7.5");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText(/Removed\./)).toBeVisible();
  await expect(page.getByText("Made: 7.5 kWh", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Made: 3.0 kWh", { exact: true })).toBeVisible();
});

test("saves a total typed on the forecast page before its scripts load", async ({ page }) => {
  const loadScripts = await openWithoutScripts(page, "/");
  const total = page.getByLabel(/total in kWh/);
  await total.fill("12");
  await loadScripts();
  await expect(total).toHaveValue("12");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("The forecast was 10.0 kWh. You made 20% more.")).toBeVisible();
});

test("saves settings changed before the page's scripts load", async ({ page }) => {
  const loadScripts = await openWithoutScripts(page, "/settings", "#inverterKw");
  await page.getByLabel("Power (kWp)").fill("9");
  await page.getByLabel("Battery size (kWh)").fill("9.6");
  await loadScripts();
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 9 kWp")).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByLabel("Battery size (kWh)")).toHaveValue("9.6");
  // Untouched fields keep what was saved.
  await expect(page.getByLabel("Inverter power (kW)")).toHaveValue("10");
});
