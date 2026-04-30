import { test, expect } from "@playwright/test";

test.describe("Reduced motion", () => {
  test("hero content is immediately visible without animation", async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto("/es/");

    const greeting = page.locator("#hero-greeting");
    await expect(greeting).toBeVisible();

    // No timeline wait — content should be visible at <500ms
    await page.waitForTimeout(300);
    const opacity = await greeting.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0.9);

    // Verify tilt was not attached (no data-tilt-active attribute)
    const stage = page.locator("#hero-stage");
    const tiltActive = await stage.getAttribute("data-tilt-active");
    expect(tiltActive).toBeNull();

    await context.close();
  });

  test("project cards are visible without scroll-reveal animation", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("/es/");

    // Find any project card and assert it's already opaque without scrolling.
    const card = page.locator(".project-card").first();
    await expect(card).toBeVisible();
    const opacity = await card.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0.9);

    await context.close();
  });
});
