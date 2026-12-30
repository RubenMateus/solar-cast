import { expect, test, type Page } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

async function setPrices(page: Page, pay: string, paid: string) {
  await page.getByRole("link", { name: "Add prices" }).click();
  await expect(page.getByLabel("You pay (€ per kWh)")).toBeInViewport();
  await page.getByLabel("You pay (€ per kWh)").fill(pay);
  await page.getByLabel("You’re paid (€ per kWh)").fill(paid);
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Home · 6.42 kWp")).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
}

test("asks for the prices, then estimates savings", async ({ page }) => {
  await signIn(page);
  await saveSetup(page);
  await page.getByRole("link", { name: "History" }).click();
  await page.getByLabel("Total (kWh)").fill("10");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText("Saved.");
  await expect(page.getByText(/^Add what you pay and what you’re paid/)).toBeVisible();

  await setPrices(page, "0,16", "");
  await expect(page.getByText("€1.60 if you used it all at home")).toBeVisible();
  await expect(page.getByText(/^Add what you’re paid per kWh/)).toBeVisible();

  await setPrices(page, "0,16", "0,04");
  await expect(page.getByText("€0.40 if you sold it all")).toBeVisible();
  await expect(page.getByRole("link", { name: "Add prices" })).toHaveCount(0);
});
