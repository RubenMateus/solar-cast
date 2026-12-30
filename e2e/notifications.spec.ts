import { expect, test } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

test("sends visitors to sign in", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Notifications", exact: true }).click();
  await expect(page).toHaveURL("/login");
});

test("asks for your panels first", async ({ page }) => {
  await signIn(page);
  await page.goto("/notifications");
  await expect(page.getByText(/^Each evening at 20:00/)).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Add your setup" }).click();
  await expect(page).toHaveURL("/settings");
});

test("tells what tomorrow brings, and remembers what was read", async ({ page }) => {
  await signIn(page);
  await saveSetup(page);
  await page.getByRole("link", { name: "Notifications, something new" }).click();

  const items = page.getByRole("main").getByRole("listitem");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("Tomorrow: 10.0 kWh expected");
  await expect(items.nth(0)).toContainText(/Fair solar day · Best hours 11:00–\u2060?15:00/);
  await expect(items.nth(1)).toContainText("Today: 10.0 kWh expected");
  // The dot goes, while the messages still look new during this visit.
  await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
  await expect(page.getByText("New", { exact: true })).toHaveCount(3);

  await page.getByRole("link", { name: "Solar Cast" }).click();
  await expect(page.getByText("Home · 6.42 kWp")).toBeVisible();
  await page.getByRole("link", { name: "Notifications", exact: true }).click();
  await expect(items).toHaveCount(3);
  await expect(page.getByText("New", { exact: true })).toHaveCount(0);
});
