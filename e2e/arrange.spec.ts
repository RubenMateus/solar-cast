import { expect, type Page, test } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

const headings = (page: Page) => page.locator("main").getByRole("heading", { level: 2 });
const arrange = (page: Page) => page.getByRole("button", { name: "Arrange this page" });
const bars = (page: Page) => page.getByRole("listitem");

test("moves a card with the buttons and remembers it", async ({ page }) => {
  await page.goto("/");
  await expect(headings(page)).toHaveText(["Today", "Next 7 days", "Hour by hour"]);
  await arrange(page).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeFocused();
  await expect(bars(page)).toHaveText(["Day summary", "Next 7 days", "Hour by hour"]);

  const up = page.getByRole("button", { name: "Move up: Next 7 days" });
  await up.focus();
  await page.keyboard.press("Enter");
  await expect(bars(page)).toHaveText(["Next 7 days", "Day summary", "Hour by hour"]);
  await expect(up).toBeFocused();
  await expect(up).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText(/^Next 7 days, .*1 of \d$/)).toBeAttached();

  await page.getByRole("button", { name: "Done" }).click();
  await expect(headings(page)).toHaveText(["Next 7 days", "Today", "Hour by hour"]);
  await expect(arrange(page)).toBeFocused();
  await page.reload();
  await expect(headings(page)).toHaveText(["Next 7 days", "Today", "Hour by hour"]);

  await arrange(page).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(headings(page)).toHaveText(["Today", "Next 7 days", "Hour by hour"]);
});

test("drags a card to another place", async ({ page }) => {
  await signIn(page);
  await saveSetup(page);
  await page.getByLabel(/total in kWh/).fill("12");
  await page.getByRole("tab", { name: "Curve" }).click();
  await arrange(page).click();
  const from = (await bars(page).filter({ hasText: "What your panels made" }).boundingBox())!;
  const to = (await bars(page).filter({ hasText: "Hour by hour" }).boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 40, to.y + to.height / 2, { steps: 12 });
  await expect(page.locator(".cursor-grabbing")).toBeVisible();
  await page.mouse.up();
  await expect(bars(page)).toHaveText(["Day summary", "Next 7 days", "What your panels made", "Hour by hour"]);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(headings(page)).toHaveText(["Today", "Next 7 days", /^What did your panels make/, "Hour by hour"]);
  await expect(page.getByRole("tab", { name: "Curve" })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(headings(page)).toHaveText(["Today", "Next 7 days", /^What did your panels make/, "Hour by hour"]);
});
