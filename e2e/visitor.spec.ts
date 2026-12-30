import { expect, test } from "@playwright/test";

test("shows the example roof's week", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Lisbon · 3.21 kWp")).toBeVisible();
  await expect(page.getByText("This is an example roof.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Next 7 days" })).toBeVisible();
  await expect(page.getByRole("button", { name: /kWh/ })).toHaveCount(7);
  await expect(page.getByText("Great solar day")).toBeVisible();
});

test("shows the day you pick", async ({ page }) => {
  await page.goto("/");
  const tomorrow = page.getByRole("button", { name: /kWh, Rain/ });
  await tomorrow.click();
  await expect(tomorrow).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Weak solar day")).toBeVisible();
  await expect(page.getByText(/^Best hours 10:00–\u2060?15:00$/)).toBeVisible();
  await expect(page.getByText(/^Too little sun for big appliances/)).toBeVisible();
});

for (const card of ["summary", "hours"]) {
  test(`steps through the week from the ${card} card`, async ({ page }) => {
    await page.goto("/");
    const days = page.getByRole("button", { name: /kWh/ });
    const arrows = page.locator(`[data-card=${card}]`);
    // One full round: every day in turn, then today again.
    for (const day of [1, 2, 3, 4, 5, 6, 0]) {
      await arrows.getByRole("button", { name: "Next day" }).click();
      await expect(days.nth(day)).toHaveAttribute("aria-pressed", "true");
      const name = (await days.nth(day).getAttribute("aria-label"))!.split(/, \d/)[0];
      for (const shown of ["summary", "hours"]) {
        await expect(page.locator(`[data-card=${shown}]`).getByText(day === 0 ? "Today" : name, { exact: true })).toBeVisible();
      }
    }
    await arrows.getByRole("button", { name: "Previous day" }).click();
    await expect(days.nth(6)).toHaveAttribute("aria-pressed", "true");
  });
}

test("remembers the curve view", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("rowheader", { name: "12:00" })).toBeVisible();
  await page.getByRole("tab", { name: "Curve" }).click();
  await expect(page.getByText("Point at or tap an hour to see its numbers.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tab", { name: "Curve" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Point at or tap an hour to see its numbers.")).toBeVisible();
});

test("changes the language and keeps it", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Language").selectOption("pt");
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("See what your own panels will make");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", /^pt/);
  await expect(page.getByText("This is an example roof.")).toHaveCount(0);
});

for (const path of ["/settings", "/history"]) {
  test(`asks visitors to sign in before ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  });
}

test("says so when sign-in doesn't finish", async ({ page }) => {
  await page.goto("/auth/callback");
  await expect(page.getByText("Sign-in didn’t finish. Please try again.")).toBeVisible();
});
