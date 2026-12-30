import { expect, type Locator, type Page, test } from "@playwright/test";
import { saveSetup, signIn } from "./steps";

const USUAL = ["Today", "Next 7 days", "Hour by hour"];
const headings = (page: Page) => page.locator("main").getByRole("heading", { level: 2 });
const handle = (page: Page, name: string) => page.getByRole("button", { name: `Move: ${name}` });

/** Drags with the mouse from one element to just inside the top of another. */
async function drag(page: Page, from: Locator, to: Locator) {
  await from.scrollIntoViewIfNeeded();
  const start = (await from.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2 - 20, { steps: 4 });
  // The page may scroll along, so look again where the target is.
  await expect(async () => {
    const end = (await to.boundingBox())!;
    await page.mouse.move(end.x + end.width / 2, Math.max(end.y + 10, 5), { steps: 5 });
    expect(end.y).toBeGreaterThanOrEqual(0);
  }).toPass();
  await expect(page.locator("[data-drop]")).toHaveCount(1);
  await page.mouse.up();
}

test("drags a card to another place and remembers it", async ({ page }) => {
  await page.goto("/");
  await expect(headings(page)).toHaveText(USUAL);
  await drag(page, handle(page, "Next 7 days"), page.locator("[data-card=summary]"));
  const changed = ["Next 7 days", "Today", "Hour by hour"];
  await expect(headings(page)).toHaveText(changed);
  await page.reload();
  await expect(headings(page)).toHaveText(changed);
});

test("grabs a card by its title, and keeps the chosen view", async ({ page }) => {
  await signIn(page);
  await saveSetup(page);
  await page.getByRole("tab", { name: "Curve" }).click();
  await drag(page, page.getByRole("heading", { name: /^What did your panels make/ }), page.locator("[data-card=hours]"));
  await expect(headings(page)).toHaveText(["Today", "Next 7 days", /^What did your panels make/, "Hour by hour"]);
  await expect(page.getByRole("tab", { name: "Curve" })).toHaveAttribute("aria-selected", "true");
});

test("leaves everything in place when a drag is cancelled", async ({ page }) => {
  await page.goto("/");
  const box = (await handle(page, "Next 7 days").boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 20, box.y - 200, { steps: 5 });
  await expect(page.locator("[data-drop]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(page.locator("[data-drop]")).toHaveCount(0);
  await expect(headings(page)).toHaveText(USUAL);
});

test("moves a card with the keyboard", async ({ page }) => {
  await page.goto("/");
  await handle(page, "Next 7 days").focus();
  await page.keyboard.press("ArrowUp");
  await expect(headings(page)).toHaveText(["Next 7 days", "Today", "Hour by hour"]);
  await expect(handle(page, "Next 7 days")).toBeFocused();
  await expect(page.getByText(/^Next 7 days, .*1 of \d$/)).toBeAttached();
  await page.keyboard.press("ArrowDown");
  await expect(headings(page)).toHaveText(USUAL);
});
