import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { observeReveal } from "../../src/lib/motion/reveal";

type IOCallback = (entries: IntersectionObserverEntry[]) => void;
let lastCallback: IOCallback | null = null;
let observed: Element[] = [];
let unobserved: Element[] = [];

class MockIO {
  constructor(cb: IOCallback) { lastCallback = cb; }
  observe(el: Element) { observed.push(el); }
  unobserve(el: Element) { unobserved.push(el); }
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
  root = null;
  rootMargin = "";
  thresholds = [];
}

describe("observeReveal", () => {
  beforeEach(() => {
    lastCallback = null;
    observed = [];
    unobserved = [];
    (globalThis as { IntersectionObserver: typeof IntersectionObserver }).IntersectionObserver =
      MockIO as unknown as typeof IntersectionObserver;
  });

  afterEach(() => { lastCallback = null; });

  it("observes each element passed in", () => {
    const a = document.createElement("div");
    const b = document.createElement("div");
    observeReveal([a, b], () => {});
    expect(observed).toContain(a);
    expect(observed).toContain(b);
  });

  it("calls callback once per element when it intersects", () => {
    const a = document.createElement("div");
    const cb = vi.fn();
    observeReveal([a], cb);
    lastCallback!([{ target: a, isIntersecting: true } as unknown as IntersectionObserverEntry]);
    expect(cb).toHaveBeenCalledOnce();
    expect(cb).toHaveBeenCalledWith(a);
  });

  it("unobserves the element after first intersection (one-shot)", () => {
    const a = document.createElement("div");
    observeReveal([a], () => {});
    lastCallback!([{ target: a, isIntersecting: true } as unknown as IntersectionObserverEntry]);
    expect(unobserved).toContain(a);
  });

  it("does not call callback when not intersecting", () => {
    const a = document.createElement("div");
    const cb = vi.fn();
    observeReveal([a], cb);
    lastCallback!([{ target: a, isIntersecting: false } as unknown as IntersectionObserverEntry]);
    expect(cb).not.toHaveBeenCalled();
  });
});
