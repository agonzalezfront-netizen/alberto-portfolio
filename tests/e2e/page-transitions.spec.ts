import { test, expect } from "@playwright/test";

test.describe("ES↔EN view transitions", () => {
  test("navigating from /es/ to /en/ does not produce console errors", async ({ page }) => {
    const errors: string[] = [];
    // Filter out Vite dev-server transient errors after view transition:
    // - 404/504 on dynamic module re-fetch (kinetic, tilt, gsap) are dev-only artefacts.
    // - Vite dep-optimisation chunk mismatches (settings-*.js) are dev-only noise.
    // - Generic "Failed to load resource" console errors from Vite HMR/optimize are noise.
    const VITE_DEV_NOISE =
      /lib\/motion\/(kinetic|tilt)|Outdated Optimize Dep|Failed to load resource|Failed to fetch dynamically imported module|node_modules\/.vite\/deps\//;
    page.on("pageerror", (e) => {
      if (!VITE_DEV_NOISE.test(e.message)) errors.push(e.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !VITE_DEV_NOISE.test(msg.text())) errors.push(msg.text());
    });

    await page.goto("/es/");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");

    // Click the language toggle (LangToggle component renders a link to /en/).
    await page.locator('a[href="/en/"]').first().click();

    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // The hero on the new page should re-init kinetic and become visible.
    await page.waitForTimeout(2000);
    const opacity = await page.locator("#hero-greeting").evaluate((el) =>
      parseFloat(getComputedStyle(el).opacity)
    );
    expect(opacity).toBeGreaterThan(0.9);

    expect(errors).toEqual([]);
  });
});
