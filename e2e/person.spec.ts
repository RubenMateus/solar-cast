import { expect, test } from "@playwright/test";
import { signIn } from "./steps";

test("shows who is signed in, until they sign out", async ({ page }) => {
  await signIn(page);
  const settings = page.getByRole("link", { name: "Settings" });
  await expect(settings).toHaveAttribute("title", "test@example.com");
  const picture = settings.locator("img");
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((image: HTMLImageElement) => image.decode().then(() => image.naturalWidth))).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await expect(settings).toBeVisible();
  await expect(picture).toHaveCount(0);
  await expect(settings).not.toHaveAttribute("title");
});

test("shows an initial when the picture doesn't load", async ({ page }) => {
  await page.route("**/picture", (route) => route.abort());
  await signIn(page);
  const settings = page.getByRole("link", { name: "Settings" });
  await page.reload();
  await expect(settings.getByText("T", { exact: true })).toBeVisible();
  await expect(settings.locator("img")).toBeHidden();
});
