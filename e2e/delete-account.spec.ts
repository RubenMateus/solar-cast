import { expect, test } from "@playwright/test";
import { fillSetup, saveSetup, signIn } from "./steps";

test.beforeEach(({ page }) => signIn(page));

test("deletes the account and its data, after typing DELETE", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account and data" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Delete your account and data?" });
  const word = dialog.getByLabel("Type DELETE to confirm");
  const confirm = dialog.getByRole("button", { name: "Delete account and data" });
  await expect(word).toBeFocused();
  await expect(confirm).toBeDisabled();
  await word.fill("DELET");
  await expect(confirm).toBeDisabled();
  await word.fill("DELETE");
  await confirm.click();

  await expect(page.getByText("Your account and data have been deleted.")).toBeVisible();
  await page.goto("/settings");
  await expect(page).toHaveURL("/login");
});

test("keeps the account when cancelled, and asks for the word again", async ({ page }) => {
  await saveSetup(page);
  await page.goto("/settings");
  const open = page.getByRole("button", { name: "Delete account and data" });
  const dialog = page.getByRole("alertdialog");
  await open.click();
  await dialog.getByRole("textbox").fill("DELETE");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await open.click();
  await expect(dialog.getByRole("textbox")).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Power (kWp)")).toHaveValue("6.42");
});

test("says so when the account can't be deleted", async ({ page }) => {
  await fillSetup(page);
  await page.getByLabel("Name").last().fill("Stuck");
  await page.getByRole("button", { name: "Save setup" }).click();
  await expect(page.getByText("Stuck · 6.42 kWp")).toBeVisible();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account and data" }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill("DELETE");
  await dialog.getByRole("button", { name: "Delete account and data" }).click();
  await expect(dialog.getByText("Your account wasn’t deleted. Try again in a minute.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Power (kWp)")).toHaveValue("6.42");
});
