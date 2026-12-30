import { expect, test } from "@playwright/test";
import { LANGUAGES } from "../lib/i18n/languages";

// Some languages have much longer words, which can run off the screen or out of a button.
for (const [language, { name, locale }] of Object.entries(LANGUAGES)) {
  test(`fits the screen in ${name}`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "language", value: language, url: baseURL }]);
    // The second value shows that the page has finished loading.
    for (const [path, loaded] of [["/", "a[href='https://open-meteo.com/']"], ["/login", "h1"]]) {
      await page.goto(path);
      await expect(page.locator(loaded)).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      const tooWide = await page.locator(":is(h1, h2, h3, p, a, button, label):not(.sr-only)").evaluateAll((elements) =>
        elements.filter((element) => {
          const { left, right } = element.getBoundingClientRect();
          const offScreen = left < 0 || right > document.documentElement.clientWidth;
          // Inline elements have no width of their own to overflow.
          const overflows = element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1;
          return offScreen || overflows;
        }).map((element) => element.textContent));
      expect(tooWide, `cut off on ${path}`).toEqual([]);
    }
  });
}
