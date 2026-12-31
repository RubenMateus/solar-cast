import { expect, test } from "@playwright/test";
import { fillSetup, signIn } from "./steps";

test.use({ serviceWorkers: "allow", colorScheme: "dark" });

test("shows a loading screen while the server is slow, then the page", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Ocean" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ocean");
  await fillSetup(page);
  await page.locator("input[name=place]").fill("Slowville");
  await page.getByRole("button", { name: "Save setup" }).click();
  const forecast = page.getByText("Slowville · 6.42 kWp");
  await expect(forecast).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  const visited = await page.evaluate(() => history.length);

  let requests = 0;
  page.context().on("request", (request) => {
    if (request.serviceWorker() && new URL(request.url()).pathname === "/") requests++;
  });
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.getByRole("status")).toHaveText("Loading…");
  await expect(page.locator("body > div > svg")).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(14, 19, 22)");
  await expect(forecast).toBeVisible();
  // The server was asked once, and the loading screen is not a step in the browser's history.
  expect(requests).toBe(1);
  expect(await page.evaluate(() => history.length)).toBe(visited);
});

test("opens the same page again and again when the server is quick", async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  for (let visit = 0; visit < 3; visit++) {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Your setup" })).toBeVisible();
    // Longer than the server gets before the loading screen appears.
    await page.waitForTimeout(300);
  }
});
