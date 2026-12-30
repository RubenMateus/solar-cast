import { expect, test } from "@playwright/test";
import { fillSetup, saveSetup, signIn } from "./steps";

const lisbonDay = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });

test.beforeEach(({ page }) => signIn(page));

test("asks for your panels first", async ({ page }) => {
  await page.goto("/history");
  await expect(page.getByText(/^Add your panels first\./)).toBeVisible();
  await page.getByRole("link", { name: "Add your setup" }).click();
  await expect(page).toHaveURL("/settings");
});

test("adds and changes the total of an older day", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/history");
  await page.getByLabel("Day", { exact: true }).fill(lisbonDay(-5));
  await page.getByLabel("Total (kWh)").fill("7,5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toContainText("Saved.");
  await expect(page.getByText("7.5 kWh")).toBeVisible();
  // No forecast was saved for that day, so there is nothing to compare.
  await expect(page.getByText("No forecast was saved for this day.")).toBeVisible();
  await expect(page.getByText(/^Each evening at 20:00/)).toBeVisible();

  await page.getByLabel("Day", { exact: true }).fill(lisbonDay(-1));
  await expect(page.getByLabel("Total (kWh)")).toHaveValue("");
  await page.getByRole("button", { name: /^Change: / }).click();
  await expect(page.getByLabel("Total (kWh)")).toHaveValue("7.5");
  await page.getByLabel("Total (kWh)").fill("8");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("8.0 kWh")).toBeVisible();
});

test("points out totals and days that can't be right", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/history");
  const total = page.getByLabel("Total (kWh)");
  const save = page.getByRole("button", { name: "Save" });
  await total.fill("lots");
  await save.click();
  await expect(page.getByText("Enter the day’s total in kWh, such as 4.7.")).toBeVisible();
  await total.fill("5000");
  await save.click();
  await expect(page.getByText(/^That’s more than your panels can make in a day\./)).toBeVisible();
  await page.getByLabel("Day", { exact: true }).fill(lisbonDay(1));
  await total.fill("5");
  await save.click();
  await expect(page.getByText("Pick today or an earlier day.")).toBeVisible();
});

test("shows tomorrow's saved forecast, without asking for its total", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/history");
  const tomorrow = page.getByRole("listitem").first();
  await expect(tomorrow).toContainText("Tomorrow");
  await expect(tomorrow).toContainText("10.0 kWh");
  await expect(tomorrow.getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("listitem").nth(1).getByRole("button", { name: /^Add total: / })).toBeVisible();
});

test("deletes a day's total and forecast, after asking", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/history");
  await page.getByLabel("Day", { exact: true }).fill(lisbonDay(-1));
  await page.getByLabel("Total (kWh)").fill("7.5");
  await page.getByRole("button", { name: "Save" }).click();
  const yesterday = page.getByRole("listitem").filter({ hasText: "7.5 kWh" });
  await expect(yesterday).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(3);

  await yesterday.getByRole("button", { name: /^Delete: / }).click();
  await expect(yesterday.getByText(/^Delete everything saved for this day\?/)).toBeVisible();
  await yesterday.getByRole("button", { name: "Cancel" }).click();
  await expect(yesterday.getByText("7.5 kWh")).toBeVisible();

  await yesterday.getByRole("button", { name: /^Delete: / }).click();
  await yesterday.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText(/: Deleted\.$/)).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByLabel("Total (kWh)")).toHaveValue("");
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(2);
});

test("says so when a day can't be deleted", async ({ page }) => {
  await fillSetup(page);
  await page.getByLabel("Name").last().fill("Stuck");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Stuck · 6.42 kWp")).toBeVisible();
  await page.goto("/history");
  const today = page.getByRole("listitem").nth(1);
  await today.getByRole("button", { name: /^Delete: / }).click();
  await today.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(today.getByText("That wasn’t deleted. Try again in a minute.")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(3);
});

test("shows a week, and older days on request", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/history");
  // Yesterday and today have a forecast already, so these make eight days.
  for (let ago = 2; ago <= 7; ago++) {
    const day = lisbonDay(-ago);
    await page.getByLabel("Day", { exact: true }).fill(day);
    await page.getByLabel("Total (kWh)").fill(`${ago}`);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status")).toContainText(` ${Number(day.slice(8))} `);
  }
  // Tomorrow comes on top of the seven.
  await expect(page.getByRole("listitem")).toHaveCount(8);
  await expect(page.getByText("7.0 kWh")).toHaveCount(0);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByText("7.0 kWh")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(9);
  await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(0);
});
