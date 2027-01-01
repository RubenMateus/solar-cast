import { expect, type Page, test } from "@playwright/test";

test.use({ hasTouch: true });

const day = (page: Page, index: number) => page.getByRole("button", { name: /kWh/ }).nth(index);

/** The day next to the current one, which is only there while the card moves. */
const beside = (page: Page) => page.locator("main [inert]");
const settled = (page: Page) => expect(beside(page)).toHaveCount(0);

/** Moves a real finger, so the browser decides itself what scrolls. */
async function swipe(page: Page, target: string, by: { x?: number; y?: number }, beforeLettingGo?: () => Promise<void>) {
  const element = page.locator(target);
  await settled(page);
  await expect(element).toBeVisible();
  // A finger moved before the page's scripts run does nothing, which would prove nothing.
  await expect.poll(() => element.evaluate((e) => Object.keys(e).some((key) => key.startsWith("__reactProps")))).toBe(true);
  await element.evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = (await element.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const browser = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", part = 0) => browser.send("Input.dispatchTouchEvent", {
    type, touchPoints: type === "touchEnd" ? [] : [{ x: start.x + (by.x ?? 0) * part, y: start.y + (by.y ?? 0) * part }],
  });
  await touch("touchStart");
  for (let step = 1; step <= 8; step++) await touch("touchMove", step / 8);
  await beforeLettingGo?.();
  await touch("touchEnd");
}

for (const card of ["[data-card=summary]", "[data-card=hours] table"]) {
  test(`swipes between days on ${card}`, async ({ page }) => {
    await page.goto("/");
    await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
    await swipe(page, card, { x: -120 });
    await expect(day(page, 1)).toHaveAttribute("aria-pressed", "true");
    await swipe(page, card, { x: 120, y: 20 });
    await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
    await swipe(page, card, { x: 120 });
    await expect(day(page, 6)).toHaveAttribute("aria-pressed", "true");
  });
}

for (const [card, tab] of [["summary", "List"], ["hours", "List"], ["hours", "Curve"]]) {
  test(`shows the days beside it during a swipe on the ${card} card (${tab})`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: tab }).click();
    for (const [x, other] of [[-150, 1], [150, 6]]) {
      const name = (await day(page, other).getAttribute("aria-label"))!.split(/, \d/)[0];
      // The arrows' row can be swiped in both views; on the curve a finger picks an hour.
      await swipe(page, `[data-card=${card}] h2`, { x }, async () => {
        await expect(beside(page)).toBeInViewport();
        await expect(beside(page).getByText(name, { exact: true })).toBeAttached();
        await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
      });
      await expect(day(page, other)).toHaveAttribute("aria-pressed", "true");
      await settled(page);
      await expect(page.locator(`[data-card=${card}]`).getByText(name, { exact: true })).toBeInViewport({ ratio: 1 });
      await day(page, 0).click();
    }
  });
}

test("keeps the day after a short swipe, and puts the card back", async ({ page }) => {
  await page.goto("/");
  await swipe(page, "[data-card=summary]", { x: -30 });
  await settled(page);
  const title = page.locator("[data-card=summary] h2");
  await expect(title).toHaveText("Today");
  await expect(title).toBeInViewport({ ratio: 1 });
  await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
});

test("still scrolls the page up and down from the card", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 500 });
  await page.goto("/");
  await swipe(page, "[data-card=summary]", { x: -30, y: -150 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(80);
  await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
});

test("moves the card, not the day, from its handle", async ({ page }) => {
  await page.goto("/");
  await swipe(page, "[data-handle=summary]", { x: -100, y: 450 }, () => expect(page.locator("[data-drop]")).toHaveCount(1));
  await expect(page.locator("main").getByRole("heading", { level: 2 }).first()).toHaveText("Next 7 days");
  await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
});

test("picks an hour, not a day, on the curve", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Curve" }).click();
  const hour = page.locator("[data-card=hours] b").first();
  const before = await hour.textContent();
  await swipe(page, "[data-card=hours] .recharts-wrapper", { x: -100 });
  await expect(hour).not.toHaveText(before!);
  await expect(day(page, 0)).toHaveAttribute("aria-pressed", "true");
});
