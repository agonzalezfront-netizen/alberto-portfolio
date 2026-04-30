import { describe, it, expect, vi, beforeEach } from "vitest";
import { attachTilt } from "../../src/lib/motion/tilt";

describe("attachTilt", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes("hover: hover"),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    })) as unknown as typeof window.matchMedia;
  });

  it("returns a cleanup function", () => {
    const el = document.createElement("div");
    const cleanup = attachTilt(el);
    expect(typeof cleanup).toBe("function");
    cleanup();
  });

  it("returns noop when reduced motion is on", () => {
    window.matchMedia = vi.fn(() => ({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    })) as unknown as typeof window.matchMedia;
    const el = document.createElement("div");
    const spy = vi.spyOn(el, "addEventListener");
    attachTilt(el);
    expect(spy).not.toHaveBeenCalled();
  });

  it("sets --tilt-max custom property when active", () => {
    const el = document.createElement("div");
    attachTilt(el, { maxRotation: 12 });
    expect(el.style.getPropertyValue("--tilt-max")).toBe("12");
  });
});
