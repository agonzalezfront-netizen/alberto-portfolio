import { describe, it, expect } from "vitest";
import { getString, isLocale } from "../../src/i18n/ui";

describe("getString", () => {
  it("returns Spanish string when locale is es", () => {
    expect(getString("es", "hero.cta_primary")).toBe("Ver trabajo actual");
  });

  it("returns English string when locale is en", () => {
    expect(getString("en", "hero.cta_primary")).toBe("See current work");
  });

  it("falls back to en when key missing from es dict (no missing key today, sanity check)", () => {
    expect(getString("en", "nav.home")).toBe("Home");
    expect(getString("es", "nav.home")).toBe("Inicio");
  });

  it("returns raw key when key missing entirely", () => {
    expect(getString("en", "nonexistent.key")).toBe("nonexistent.key");
  });
});

describe("isLocale", () => {
  it("recognizes en and es", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("es")).toBe(true);
  });

  it("rejects other strings", () => {
    expect(isLocale("fr")).toBe(false);
    expect(isLocale("")).toBe(false);
  });
});
