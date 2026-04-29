// tests/e2e/home.spec.ts
import { test, expect } from "@playwright/test";

test("EN home renders hero, about, building now, selected work", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.locator("h1.tagline")).toContainText("AI Engineer building agentic systems");
  await expect(page.locator("section#about h2")).toHaveText("About");
  await expect(page.locator("section#building-now h2")).toHaveText("Building now");
  await expect(page.locator("section#selected-work h2")).toHaveText("Selected work");
});

test("ES home renders sections in Spanish", async ({ page }) => {
  await page.goto("/es/");
  await expect(page.locator("h1.tagline")).toContainText("AI Engineer construyendo sistemas agentic");
  await expect(page.locator("section#about h2")).toHaveText("Sobre mí");
  await expect(page.locator("section#building-now h2")).toHaveText("Construyendo ahora");
});

test("Lang toggle navigates from en to es and persists", async ({ page }) => {
  await page.goto("/en/");
  await page.click("a[data-locale='es']");
  await expect(page).toHaveURL(/\/es\//);
  await expect(page.locator("h1.tagline")).toContainText("construyendo sistemas agentic");
  // Verify localStorage was set
  const stored = await page.evaluate(() => localStorage.getItem("locale"));
  expect(stored).toBe("es");
});

test("Falabella case page renders with split blocks", async ({ page }) => {
  await page.goto("/en/work/falabella/");
  await expect(page.locator("article h1")).toContainText("Falabella · Design System SCC");
  await expect(page.locator(".block").first()).toBeVisible();
});
