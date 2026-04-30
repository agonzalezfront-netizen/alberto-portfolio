import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prefersReduced } from "../../src/lib/motion/reduced-motion";

describe("prefersReduced", () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("returns true when matchMedia matches reduce", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    expect(prefersReduced()).toBe(true);
  });

  it("returns false when matchMedia does not match reduce", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
    expect(prefersReduced()).toBe(false);
  });

  it("returns false when window.matchMedia is undefined (SSR safety)", () => {
    // @ts-expect-error simulating SSR / older env
    window.matchMedia = undefined;
    expect(prefersReduced()).toBe(false);
  });
});
