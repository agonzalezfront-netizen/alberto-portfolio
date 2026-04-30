import { test, expect } from "@playwright/test";

test.describe("Hero kinetic reveal", () => {
  test("greeting and lead become visible after kinetic timeline completes", async ({ page }) => {
    await page.goto("/es/");

    const greeting = page.locator("#hero-greeting");
    const lead = page.locator("#hero-lead");

    // After the kinetic timeline (~1500ms), the greeting must be opaque (animation finished).
    await expect(greeting).toBeVisible();
    await expect(lead).toBeVisible();

    // After ~2s, opacity of every word inner span must be > 0.9
    await page.waitForTimeout(2000);
    const opacities = await greeting.locator(".word > span").evaluateAll((nodes) =>
      nodes.map((n) => parseFloat(getComputedStyle(n as HTMLElement).opacity))
    );
    expect(opacities.length).toBeGreaterThan(0);
    opacities.forEach((o) => expect(o).toBeGreaterThan(0.9));
  });

  test("CTAs become visible after lead reveal", async ({ page }) => {
    await page.goto("/es/");
    const ctas = page.locator("#hero-ctas");
    await expect(ctas).toBeVisible();
    await page.waitForTimeout(2000);
    const opacity = await ctas.evaluate((el) => parseFloat(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0.9);
  });
});
