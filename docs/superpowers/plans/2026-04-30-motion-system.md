# Motion System (A + C) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a coherent motion system to the Astro portfolio — kinetic typography reveals + parallax depth tilt, applied to Hero, ProjectCard, Section reveals, and ES↔EN page transitions, while respecting `prefers-reduced-motion`.

**Architecture:** Three small vanilla TS libraries (`kinetic`, `tilt`, `reveal`) live under `src/lib/motion/`. Two thin Astro wrappers (`KineticHeading`, `TiltCard`) compose them. The Hero, ProjectCard, and Section components are refactored to consume the libraries. Page transitions use Astro's native `<ClientRouter />`. GSAP is loaded as a client-only ES module (no SSR import). Reduced-motion is checked at JS init AND mirrored in CSS for layered safety.

**Tech Stack:** Astro 6, GSAP 3.13 + ScrollTrigger, vanilla TypeScript, Vitest + happy-dom (unit), Playwright (e2e), Astro View Transitions API (page transitions).

**Spec:** [docs/superpowers/specs/2026-04-30-motion-system-design.md](../specs/2026-04-30-motion-system-design.md)

---

## Task 1: Install GSAP and scaffold the motion library directory

**Files:**
- Modify: `package.json` (add `gsap` dependency)
- Create: `src/lib/motion/.gitkeep`
- Create: `src/components/motion/.gitkeep`

- [ ] **Step 1: Install GSAP**

Run from repo root:

```bash
npm install gsap@3.13.0
```

Expected: `package.json` and `package-lock.json` updated, `gsap` appears under `dependencies`.

- [ ] **Step 2: Verify install**

```bash
npm ls gsap
```

Expected output includes `gsap@3.13.0`.

- [ ] **Step 3: Create motion lib + components directories**

```bash
mkdir -p src/lib/motion src/components/motion
touch src/lib/motion/.gitkeep src/components/motion/.gitkeep
```

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/lib/motion/.gitkeep src/components/motion/.gitkeep
git commit -m "chore(motion): install gsap 3.13 and scaffold motion dirs"
```

---

## Task 2: Reduced-motion helper (TDD)

**Files:**
- Create: `src/lib/motion/reduced-motion.ts`
- Create: `tests/unit/reduced-motion.test.ts`

- [ ] **Step 1: Write the failing test**

`tests/unit/reduced-motion.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/unit/reduced-motion.test.ts
```

Expected: FAIL with `Cannot find module '../../src/lib/motion/reduced-motion'`.

- [ ] **Step 3: Implement the helper**

`src/lib/motion/reduced-motion.ts`:

```typescript
/**
 * Returns true if the user has expressed a preference for reduced motion.
 * SSR-safe: returns false when window.matchMedia is unavailable.
 */
export function prefersReduced(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/unit/reduced-motion.test.ts
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/motion/reduced-motion.ts tests/unit/reduced-motion.test.ts
git commit -m "feat(motion): add prefersReduced helper with SSR-safe matchMedia check"
```

---

## Task 3: Word splitter for kinetic reveals (TDD)

The kinetic reveal works by wrapping each word in `<span class="word"><span>...</span></span>`. The outer span clips, the inner span translates. We test the splitter in isolation before adding GSAP.

**Files:**
- Create: `src/lib/motion/kinetic.ts`
- Create: `tests/unit/kinetic-split.test.ts`

- [ ] **Step 1: Write the failing test**

`tests/unit/kinetic-split.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { splitWords } from "../../src/lib/motion/kinetic";

describe("splitWords", () => {
  it("wraps each word in nested spans preserving order", () => {
    const el = document.createElement("h1");
    el.textContent = "Hola Soy Alberto";
    splitWords(el);
    const wrappers = el.querySelectorAll(".word");
    expect(wrappers.length).toBe(3);
    expect(wrappers[0].textContent).toBe("Hola");
    expect(wrappers[1].textContent).toBe("Soy");
    expect(wrappers[2].textContent).toBe("Alberto");
  });

  it("each word has an inner span for the translate animation", () => {
    const el = document.createElement("p");
    el.textContent = "two words";
    splitWords(el);
    el.querySelectorAll(".word").forEach((w) => {
      expect(w.children.length).toBe(1);
      expect(w.children[0].tagName).toBe("SPAN");
    });
  });

  it("collapses runs of whitespace to single space and trims", () => {
    const el = document.createElement("p");
    el.textContent = "  spaced   out  ";
    splitWords(el);
    expect(el.querySelectorAll(".word").length).toBe(2);
  });

  it("is idempotent — calling twice does not duplicate", () => {
    const el = document.createElement("p");
    el.textContent = "uno dos";
    splitWords(el);
    splitWords(el);
    expect(el.querySelectorAll(".word").length).toBe(2);
  });

  it("returns the array of inner spans for animation targets", () => {
    const el = document.createElement("p");
    el.textContent = "a b";
    const inners = splitWords(el);
    expect(inners.length).toBe(2);
    expect(inners[0]).toBe(el.querySelectorAll(".word > span")[0]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/unit/kinetic-split.test.ts
```

Expected: FAIL with module not found.

- [ ] **Step 3: Implement `splitWords`**

`src/lib/motion/kinetic.ts`:

```typescript
/**
 * Splits the textContent of `el` into words, wrapping each in
 * <span class="word"><span>word</span></span>. Returns the inner spans
 * (the elements you animate). Idempotent: re-running on an already-split
 * element rebuilds from the original textContent.
 */
export function splitWords(el: HTMLElement): HTMLElement[] {
  // Read raw text. If the element is already split, reconstruct from word spans.
  const existingWords = el.querySelectorAll<HTMLElement>(".word");
  let text: string;
  if (existingWords.length > 0) {
    text = Array.from(existingWords).map((w) => w.textContent ?? "").join(" ");
  } else {
    text = el.textContent ?? "";
  }
  const words = text.trim().split(/\s+/).filter(Boolean);

  el.textContent = "";
  const inners: HTMLElement[] = [];

  words.forEach((word, idx) => {
    const outer = document.createElement("span");
    outer.className = "word";
    const inner = document.createElement("span");
    inner.textContent = word;
    outer.appendChild(inner);
    el.appendChild(outer);
    if (idx < words.length - 1) {
      el.appendChild(document.createTextNode(" "));
    }
    inners.push(inner);
  });

  return inners;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/unit/kinetic-split.test.ts
```

Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/motion/kinetic.ts tests/unit/kinetic-split.test.ts
git commit -m "feat(motion): add splitWords helper for kinetic reveals"
```

---

## Task 4: GSAP-based kinetic reveal animation

We extend `kinetic.ts` with `kineticReveal()` that applies GSAP to the inner spans. GSAP is dynamically imported so it's tree-shaken from SSR. We don't unit-test the GSAP timeline (it's GSAP's responsibility); we test it with Playwright in Task 13.

**Files:**
- Modify: `src/lib/motion/kinetic.ts`

- [ ] **Step 1: Add `kineticReveal` to kinetic.ts**

Append to `src/lib/motion/kinetic.ts`:

```typescript
import { prefersReduced } from "./reduced-motion";

export interface KineticOptions {
  /** ms before the timeline starts */
  delay?: number;
  /** ms between consecutive word reveals */
  stagger?: number;
  /** total reveal duration per word (ms) */
  duration?: number;
  /** indices (0-based) of words to render in accent color */
  accentWords?: number[];
  /** CSS color for accent words (must be a valid CSS color) */
  accentColor?: string;
}

const DEFAULTS: Required<Omit<KineticOptions, "accentWords" | "accentColor">> = {
  delay: 0,
  stagger: 80,
  duration: 900,
};

/**
 * Splits `el` into words and animates each word's inner span from
 * translateY(110%) opacity:0 → translateY(0) opacity:1.
 * If `prefersReduced()` is true, falls back to instantaneous reveal
 * (no movement, opacity:1 immediately) and skips GSAP entirely.
 *
 * The element MUST have these CSS rules applied (added in Task 8):
 *   .word { display: inline-block; overflow: hidden; vertical-align: bottom; }
 *   .word > span { display: inline-block; }
 */
export async function kineticReveal(
  el: HTMLElement,
  options: KineticOptions = {}
): Promise<void> {
  const opts = { ...DEFAULTS, ...options };
  const inners = splitWords(el);

  // Apply accent color before animation kicks off
  if (options.accentWords && options.accentColor) {
    options.accentWords.forEach((idx) => {
      if (inners[idx]) inners[idx].style.color = options.accentColor!;
    });
  }

  if (prefersReduced()) {
    inners.forEach((s) => {
      s.style.transform = "translateY(0)";
      s.style.opacity = "1";
    });
    return;
  }

  const { gsap } = await import("gsap");
  gsap.set(inners, { yPercent: 110, opacity: 0 });
  gsap.to(inners, {
    yPercent: 0,
    opacity: 1,
    duration: opts.duration / 1000,
    delay: opts.delay / 1000,
    stagger: opts.stagger / 1000,
    ease: "expo.out",
  });
}
```

- [ ] **Step 2: Verify the existing splitWords tests still pass**

```bash
npx vitest run tests/unit/kinetic-split.test.ts
```

Expected: 5 tests pass (we only appended new code).

- [ ] **Step 3: Type-check**

```bash
npm run astro -- check
```

Expected: 0 errors. (If `astro check` is slow, `npx tsc --noEmit` is acceptable.)

- [ ] **Step 4: Commit**

```bash
git add src/lib/motion/kinetic.ts
git commit -m "feat(motion): add kineticReveal with GSAP, reduced-motion fallback, accent words"
```

---

## Task 5: Vanilla depth tilt library

No GSAP needed. We use `mousemove` → CSS variables on the container, and the consumer's CSS uses those variables on `transform: rotateX/rotateY` and on inner layers.

**Files:**
- Create: `src/lib/motion/tilt.ts`

- [ ] **Step 1: Implement `attachTilt`**

`src/lib/motion/tilt.ts`:

```typescript
import { prefersReduced } from "./reduced-motion";

export interface TiltOptions {
  /** max rotation in degrees on each axis. Default 10. */
  maxRotation?: number;
  /** ms for the return-to-rest transition on mouseleave. Default 700. */
  returnDuration?: number;
}

/**
 * Attaches a depth-tilt mousemove listener to `container`. Writes two CSS
 * custom properties on the container itself:
 *   --tilt-x: a number between -1 and 1 (cursor X relative to container, centered)
 *   --tilt-y: a number between -1 and 1 (cursor Y, centered)
 * Consumer CSS reads these vars to apply rotateX/rotateY on the container
 * and translateZ on inner layers.
 *
 * Skips entirely if:
 *   - prefersReduced() is true
 *   - the device does not support hover (no fine pointer)
 *
 * Returns a cleanup function that removes the listeners.
 */
export function attachTilt(
  container: HTMLElement,
  options: TiltOptions = {}
): () => void {
  const noop = () => {};
  if (prefersReduced()) return noop;
  if (typeof window === "undefined") return noop;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return noop;

  const maxRotation = options.maxRotation ?? 10;
  container.style.setProperty("--tilt-max", String(maxRotation));
  container.style.setProperty(
    "--tilt-return-ms",
    String(options.returnDuration ?? 700)
  );

  let raf = 0;
  const onMove = (e: MouseEvent) => {
    const rect = container.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      // multiply by 2 so range is -1..1
      container.style.setProperty("--tilt-x", (x * 2).toFixed(3));
      container.style.setProperty("--tilt-y", (y * 2).toFixed(3));
      container.dataset.tiltActive = "1";
    });
  };

  const onLeave = () => {
    if (raf) cancelAnimationFrame(raf);
    container.style.setProperty("--tilt-x", "0");
    container.style.setProperty("--tilt-y", "0");
    container.dataset.tiltActive = "0";
  };

  container.addEventListener("mousemove", onMove);
  container.addEventListener("mouseleave", onLeave);
  // Initialize at rest
  onLeave();

  return () => {
    container.removeEventListener("mousemove", onMove);
    container.removeEventListener("mouseleave", onLeave);
    if (raf) cancelAnimationFrame(raf);
  };
}
```

- [ ] **Step 2: Add a smoke unit test**

Create `tests/unit/tilt.test.ts`:

```typescript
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
```

- [ ] **Step 3: Run tests**

```bash
npx vitest run tests/unit/tilt.test.ts
```

Expected: 3 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/lib/motion/tilt.ts tests/unit/tilt.test.ts
git commit -m "feat(motion): add attachTilt — vanilla depth tilt with hover guard"
```

---

## Task 6: IntersectionObserver reveal helper (TDD)

**Files:**
- Create: `src/lib/motion/reveal.ts`
- Create: `tests/unit/reveal.test.ts`

- [ ] **Step 1: Write the failing test**

`tests/unit/reveal.test.ts`:

```typescript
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
    lastCallback!([{ target: a, isIntersecting: true } as IntersectionObserverEntry]);
    expect(cb).toHaveBeenCalledOnce();
    expect(cb).toHaveBeenCalledWith(a);
  });

  it("unobserves the element after first intersection (one-shot)", () => {
    const a = document.createElement("div");
    observeReveal([a], () => {});
    lastCallback!([{ target: a, isIntersecting: true } as IntersectionObserverEntry]);
    expect(unobserved).toContain(a);
  });

  it("does not call callback when not intersecting", () => {
    const a = document.createElement("div");
    const cb = vi.fn();
    observeReveal([a], cb);
    lastCallback!([{ target: a, isIntersecting: false } as IntersectionObserverEntry]);
    expect(cb).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/unit/reveal.test.ts
```

Expected: FAIL with module not found.

- [ ] **Step 3: Implement `observeReveal`**

`src/lib/motion/reveal.ts`:

```typescript
/**
 * Calls `callback(element)` exactly once when each element enters the viewport
 * (intersection ratio >= threshold). After firing, the element is unobserved.
 *
 * Default threshold 0.15, default rootMargin "-10% 0px" (don't trigger near edges).
 */
export function observeReveal(
  elements: Element[],
  callback: (el: Element) => void,
  options: { threshold?: number; rootMargin?: string } = {}
): () => void {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    // SSR or unsupported — trigger immediately so content is at least visible.
    elements.forEach((el) => callback(el));
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          callback(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: options.threshold ?? 0.15,
      rootMargin: options.rootMargin ?? "-10% 0px",
    }
  );

  elements.forEach((el) => observer.observe(el));

  return () => observer.disconnect();
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/unit/reveal.test.ts
```

Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/motion/reveal.ts tests/unit/reveal.test.ts
git commit -m "feat(motion): add observeReveal one-shot IntersectionObserver helper"
```

---

## Task 7: KineticHeading component

A thin Astro wrapper around an `<h2>` (or `<h1>`) that triggers `kineticReveal` when it enters the viewport.

**Files:**
- Create: `src/components/motion/KineticHeading.astro`

- [ ] **Step 1: Implement the component**

`src/components/motion/KineticHeading.astro`:

```astro
---
// src/components/motion/KineticHeading.astro
// Wraps a heading and triggers kineticReveal when it enters the viewport.
interface Props {
  level?: 1 | 2 | 3;
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
  /** Use immediate reveal (no scroll trigger) — for above-the-fold elements */
  immediate?: boolean;
}
const { level = 2, text, delay = 0, stagger = 60, className, immediate = false } = Astro.props;
const Tag = `h${level}` as "h1" | "h2" | "h3";
const id = `kh-${Math.random().toString(36).slice(2, 9)}`;
---
<Tag id={id} class:list={["kinetic-heading", className]} data-immediate={immediate ? "1" : "0"}>{text}</Tag>

<style>
  .kinetic-heading :global(.word) {
    display: inline-block;
    overflow: hidden;
    vertical-align: bottom;
  }
  .kinetic-heading :global(.word > span) {
    display: inline-block;
    will-change: transform, opacity;
  }
  /* Hide unsplit text initially to prevent FOUC; the splitter and reveal
     replace this with translated spans. */
  .kinetic-heading:not(.kh-ready) {
    visibility: hidden;
  }
  @media (prefers-reduced-motion: reduce) {
    .kinetic-heading { visibility: visible !important; }
  }
</style>

<script define:vars={{ id, delay, stagger, immediate }}>
  (async () => {
    const { kineticReveal } = await import("../../lib/motion/kinetic.ts");
    const { observeReveal } = await import("../../lib/motion/reveal.ts");
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("kh-ready");

    const trigger = async () => {
      await kineticReveal(el, { delay, stagger });
    };

    if (immediate) {
      trigger();
    } else {
      observeReveal([el], trigger);
    }
  })();
</script>
```

- [ ] **Step 2: Verify the project still builds**

```bash
npm run build
```

Expected: build succeeds, 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/motion/KineticHeading.astro
git commit -m "feat(motion): add KineticHeading component (immediate or scroll-triggered)"
```

---

## Task 8: TiltCard component

A wrapper that applies `attachTilt` and exposes CSS variables for layered depth. Children that want to "lift" use `data-tilt-z="N"` where N is the translateZ in pixels.

**Files:**
- Create: `src/components/motion/TiltCard.astro`

- [ ] **Step 1: Implement the component**

`src/components/motion/TiltCard.astro`:

```astro
---
// src/components/motion/TiltCard.astro
// Wraps a slot with depth tilt. Children with data-tilt-z="N" translateZ(Npx).
interface Props {
  maxRotation?: number;
  className?: string;
}
const { maxRotation = 8, className } = Astro.props;
const id = `tc-${Math.random().toString(36).slice(2, 9)}`;
---
<div
  id={id}
  class:list={["tilt-card", className]}
  data-max-rotation={maxRotation}
>
  <slot />
</div>

<style>
  .tilt-card {
    --tilt-x: 0;
    --tilt-y: 0;
    --tilt-max: 8;
    --tilt-return-ms: 700;
    perspective: 900px;
    transform-style: preserve-3d;
  }
  .tilt-card > :global(*) {
    transform-style: preserve-3d;
    transform:
      rotateY(calc(var(--tilt-x) * var(--tilt-max) * 1deg))
      rotateX(calc(var(--tilt-y) * var(--tilt-max) * -1deg));
    transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }
  /* When tilt is actively engaged, switch to the fast cursor-tracking transition */
  .tilt-card[data-tilt-active="1"] > :global(*) {
    transition: transform 80ms linear;
  }
  /* Layered children opt in via data-tilt-z="N" */
  .tilt-card :global([data-tilt-z]) {
    transform: translateZ(calc(attr(data-tilt-z px, 0) * 1px));
    transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }
  @media (prefers-reduced-motion: reduce) {
    .tilt-card,
    .tilt-card > :global(*),
    .tilt-card :global([data-tilt-z]) {
      transform: none !important;
      transition: none !important;
    }
  }
</style>

<script define:vars={{ id, maxRotation }}>
  (async () => {
    const { attachTilt } = await import("../../lib/motion/tilt.ts");
    const el = document.getElementById(id);
    if (!el) return;
    attachTilt(el, { maxRotation });
  })();
</script>
```

**Note on `attr()`:** the CSS `attr()` function for non-string types is not yet universally supported. We rely on `data-tilt-z` being set on inner elements, but the actual `translateZ` will be applied via inline `style="--tz: 60px;"` in consumer components for browser compatibility. Update the CSS rule to:

Replace this block in the `<style>`:

```css
.tilt-card :global([data-tilt-z]) {
  transform: translateZ(calc(attr(data-tilt-z px, 0) * 1px));
  ...
}
```

With this safer version:

```css
.tilt-card :global([style*="--tz"]) {
  transform: translateZ(var(--tz, 0));
  transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
}
```

So consumers will write `style="--tz: 60px;"` on layered children. Update the example in the JSDoc accordingly (no code change needed beyond the style block).

- [ ] **Step 2: Verify build still passes**

```bash
npm run build
```

Expected: 0 errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/motion/TiltCard.astro
git commit -m "feat(motion): add TiltCard component with --tz layered children"
```

---

## Task 9: Refactor Hero to use kinetic + tilt

We refactor `Hero.astro` to: split greeting and lead into `KineticHeading` + a kinetic-animated lead `<p>`, wrap the whole grid in tilt logic, and add `--tz` declarations to layered children. We do NOT use `TiltCard` here because the hero has a custom layout — we apply `attachTilt` directly.

**Files:**
- Modify: `src/components/Hero.astro` (full refactor — see new content)

- [ ] **Step 1: Replace the contents of `src/components/Hero.astro`**

```astro
---
// src/components/Hero.astro
import { getString, type Locale } from "../i18n/ui";

interface Props { locale: Locale; }
const { locale } = Astro.props;

const greeting = locale === "es" ? "Hola." : "Hi.";
const lead = locale === "es"
  ? "Construyo productos agentic con LLMs."
  : "I build agentic products with LLMs.";
const verticalLabel = "Product · Engineer";
const stats = locale === "es"
  ? [
      { n: "+8", label: "años UX" },
      { n: "+5", label: "productos shipped" },
      { n: "+1", label: "SaaS founder" },
    ]
  : [
      { n: "+8", label: "yrs UX" },
      { n: "+5", label: "products shipped" },
      { n: "+1", label: "SaaS founder" },
    ];
---
<section class="hero" id="hero-stage">
  <span class="vertical-label" aria-hidden="true">{verticalLabel}</span>
  <span class="watermark" aria-hidden="true" style="--tz: -200px;">PORTFOLIO</span>

  <div class="hero-grid" id="hero-grid">
    <div class="hero-text">
      <ul class="stats" style="--tz: 20px;">
        {stats.map((s) => (
          <li>
            <span class="stat-n">{s.n}</span>
            <span class="stat-label">{s.label}</span>
          </li>
        ))}
      </ul>

      <h1 class="greeting" id="hero-greeting" style="--tz: 40px;">{greeting}</h1>
      <p class="lead" id="hero-lead" style="--tz: 30px;">{lead}</p>

      <p class="tagline">{getString(locale, "hero.tagline")}</p>
      <p class="subtitle">{getString(locale, "hero.subtitle")}</p>

      <div class="ctas" id="hero-ctas" style="--tz: 50px;">
        <a class="cta primary" href="#building-now">{getString(locale, "hero.cta_primary")}</a>
        <a class="cta secondary" href="#selected-work">{getString(locale, "hero.cta_secondary")}</a>
      </div>
    </div>

    <div class="hero-photo" style="--tz: 60px;">
      <img
        src="/profile-hero.png"
        alt="Alberto González"
        loading="eager"
        width="864"
        height="1184"
      />
    </div>
  </div>
</section>

<style>
  .hero {
    position: relative;
    padding: var(--sp-12) var(--sp-6) var(--sp-16);
    overflow: hidden;
    min-height: 600px;
    perspective: 1400px;
    perspective-origin: center 40%;
    --tilt-x: 0;
    --tilt-y: 0;
    --tilt-max: 10;
    --tilt-return-ms: 700;
  }

  .hero-grid {
    position: relative;
    z-index: 2;
    max-width: var(--container-max);
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: var(--sp-12);
    align-items: center;
    transform-style: preserve-3d;
    transform:
      rotateY(calc(var(--tilt-x) * var(--tilt-max) * 1deg))
      rotateX(calc(var(--tilt-y) * var(--tilt-max) * -1deg));
    transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }
  .hero[data-tilt-active="1"] .hero-grid { transition: transform 80ms linear; }

  .hero-grid > *,
  .hero-text > [style*="--tz"],
  .hero-photo {
    transform: translateZ(var(--tz, 0));
    transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }

  .hero-text { display: flex; flex-direction: column; gap: var(--sp-4); transform-style: preserve-3d; }

  /* Kinetic: hide before split runs */
  .greeting:not(.kh-ready),
  .lead:not(.kh-ready) {
    visibility: hidden;
  }
  .greeting :global(.word),
  .lead :global(.word) {
    display: inline-block;
    overflow: hidden;
    vertical-align: bottom;
  }
  .greeting :global(.word > span),
  .lead :global(.word > span) {
    display: inline-block;
    will-change: transform, opacity;
  }

  .stats {
    list-style: none;
    padding: 0;
    margin: 0 0 var(--sp-6);
    display: flex;
    gap: var(--sp-6);
    flex-wrap: wrap;
    font-family: var(--font-mono);
  }
  .stats li { display: flex; flex-direction: column; gap: 2px; }
  .stat-n {
    color: var(--accent-amber);
    font-size: var(--fs-xl);
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  .stat-label {
    color: var(--text-muted);
    font-size: var(--fs-xs);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .greeting {
    font-family: var(--font-serif);
    font-size: clamp(72px, 12vw, 160px);
    line-height: 0.95;
    letter-spacing: -0.04em;
    margin: 0;
    color: var(--text-primary);
  }
  .lead {
    font-family: var(--font-serif);
    font-size: clamp(22px, 2.6vw, 32px);
    line-height: 1.25;
    color: var(--text-secondary);
    margin: 0 0 var(--sp-6);
    max-width: 480px;
    font-style: italic;
  }

  .tagline {
    font-size: var(--fs-base);
    color: var(--text-muted);
    margin: 0;
    max-width: 460px;
  }
  .subtitle {
    color: var(--text-muted);
    font-size: var(--fs-sm);
    margin: 0 0 var(--sp-6);
  }

  .ctas { display: flex; gap: var(--sp-3); flex-wrap: wrap; margin-top: var(--sp-2); opacity: 0; transform: translateZ(50px) translateY(8px); }
  .ctas.is-revealed { animation: ctaIn 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  @keyframes ctaIn {
    to { opacity: 1; transform: translateZ(50px) translateY(0); }
  }
  .cta {
    padding: var(--sp-3) var(--sp-6);
    border-radius: var(--r-md);
    font-size: var(--fs-base);
    transition: all var(--t-fast);
    font-family: var(--font-sans);
  }
  .cta.primary {
    background: var(--accent-amber);
    color: var(--bg-base);
    font-weight: 500;
  }
  .cta.primary:hover { background: var(--accent-amber-bright); transform: translateY(-1px); }
  .cta.secondary {
    border: 1px solid var(--border-strong);
    color: var(--text-primary);
  }
  .cta.secondary:hover { border-color: var(--accent-amber); color: var(--accent-amber); }

  .hero-photo {
    position: relative;
    aspect-ratio: 866 / 1196;
    max-width: 480px;
    justify-self: end;
    width: 100%;
  }
  .hero-photo img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }

  .vertical-label {
    position: absolute;
    left: var(--sp-4);
    top: 50%;
    transform: translateY(-50%) rotate(-90deg);
    transform-origin: center;
    font-family: var(--font-mono);
    font-size: var(--fs-xs);
    color: var(--text-muted);
    letter-spacing: 0.4em;
    text-transform: uppercase;
    white-space: nowrap;
    z-index: 1;
  }

  .watermark {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-serif);
    font-size: clamp(140px, 20vw, 320px);
    font-weight: 500;
    color: var(--bg-elevated);
    opacity: 0.25;
    letter-spacing: 0.05em;
    pointer-events: none;
    z-index: 0;
    user-select: none;
    overflow: hidden;
    transform: translateX(calc(var(--tilt-x) * 20px)) translateZ(var(--tz, -200px));
    transition: transform var(--tilt-return-ms) cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }

  @media (max-width: 880px) {
    .hero-grid { grid-template-columns: 1fr; gap: var(--sp-8); }
    .hero-photo { max-width: 320px; justify-self: start; order: -1; }
    .vertical-label { display: none; }
    .watermark { font-size: 24vw; }
    .greeting { font-size: clamp(56px, 18vw, 120px); }
  }

  @media (prefers-reduced-motion: reduce) {
    .hero-grid,
    .hero-grid > *,
    .hero-photo,
    .watermark {
      transform: none !important;
      transition: none !important;
    }
    .greeting:not(.kh-ready), .lead:not(.kh-ready) { visibility: visible; }
    .ctas { opacity: 1; transform: none; }
  }
</style>

<script>
  import { kineticReveal } from "../lib/motion/kinetic.ts";
  import { attachTilt } from "../lib/motion/tilt.ts";

  function init() {
    const stage = document.getElementById("hero-stage");
    const greeting = document.getElementById("hero-greeting");
    const lead = document.getElementById("hero-lead");
    const ctas = document.getElementById("hero-ctas");
    if (!stage || !greeting || !lead || !ctas) return;

    greeting.classList.add("kh-ready");
    lead.classList.add("kh-ready");

    // Kinetic timeline: greeting → lead → CTAs fade-up
    kineticReveal(greeting, { delay: 200, stagger: 80, duration: 900 });
    kineticReveal(lead, {
      delay: 600,
      stagger: 100,
      duration: 900,
      // last word colored amber
    }).then(() => {
      // We can color the last word as accent post-split:
      const words = lead.querySelectorAll<HTMLElement>(".word > span");
      const last = words[words.length - 1];
      if (last) last.style.color = "var(--accent-amber)";
    });

    // Reveal CTAs after the lead finishes (~1300ms total)
    setTimeout(() => ctas.classList.add("is-revealed"), 1300);

    // Depth tilt
    attachTilt(stage, { maxRotation: 10, returnDuration: 700 });
  }

  // Run on load AND on Astro view-transition swap
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("astro:after-swap", init);
</script>
```

- [ ] **Step 2: Build to verify no errors**

```bash
npm run build
```

Expected: 0 errors. The site builds.

- [ ] **Step 3: Run dev server and visually inspect**

```bash
npm run dev
```

Open `http://localhost:4321/es/`. Verify:
- "Hola." appears at ~200ms with words rising.
- "Construyo productos agentic con LLMs." reveals word-by-word starting ~600ms.
- Stats and CTAs appear after.
- Moving the mouse over the hero tilts the grid.
- Watermark "PORTFOLIO" pans slightly with cursor.

Stop the server with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/components/Hero.astro
git commit -m "feat(hero): add kinetic reveal + depth tilt motion system"
```

---

## Task 10: Refactor ProjectCard with depth tilt

Each card gets its own tilt. We don't use `TiltCard` wrapper to keep the article as the root element (better for semantics). We inline the tilt setup.

**Files:**
- Modify: `src/components/ProjectCard.astro`

- [ ] **Step 1: Replace `src/components/ProjectCard.astro`**

```astro
---
// src/components/ProjectCard.astro
import type { Locale } from "../i18n/ui";

interface Project {
  data: {
    title: { en: string; es: string };
    summary: { en: string; es: string };
    tags: string[];
    cover: string;
    link: string;
    repo?: string;
    year: string;
    role: { en: string; es: string };
  };
}

interface Props { project: Project; locale: Locale; }
const { project, locale } = Astro.props;
const { title, summary, tags, cover, link, repo, year, role } = project.data;
const cardId = `pc-${Math.random().toString(36).slice(2, 9)}`;
---
<article class="project-card tilt-card" id={cardId} data-reveal>
  <a href={link} target="_blank" rel="noopener" class="cover-link" style="--tz: 40px;">
    <img src={cover} alt={title[locale]} loading="lazy" />
  </a>
  <div class="body">
    <header class="card-header" style="--tz: 20px;">
      <h3>{title[locale]}</h3>
      <span class="year">{year}</span>
    </header>
    <p class="role">{role[locale]}</p>
    <p class="summary">{summary[locale]}</p>
    <ul class="tags" style="--tz: 30px;">
      {tags.map((t) => <li>{t}</li>)}
    </ul>
    <div class="actions" style="--tz: 60px;">
      <a href={link} target="_blank" rel="noopener">↗ {link.replace(/^https?:\/\//, "")}</a>
      {repo && <a href={repo} target="_blank" rel="noopener" class="secondary">repo</a>}
    </div>
  </div>
</article>

<style>
  .project-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-lg);
    overflow: hidden;
    transition: border-color var(--t-base), transform 700ms cubic-bezier(0.2, 0.9, 0.3, 1.05), box-shadow 300ms ease;
    perspective: 800px;
    transform-style: preserve-3d;
    --tilt-x: 0;
    --tilt-y: 0;
    --tilt-max: 6;
    transform:
      rotateY(calc(var(--tilt-x) * var(--tilt-max) * 1deg))
      rotateX(calc(var(--tilt-y) * var(--tilt-max) * -1deg));
    box-shadow: 0 8px 20px rgba(0,0,0,0.2);

    /* reveal entry state */
    opacity: 0;
    transform: translateY(24px);
  }
  .project-card.is-revealed {
    opacity: 1;
    transform: translateY(0);
    transition: opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .project-card[data-tilt-active="1"].is-revealed {
    transition: transform 80ms linear, box-shadow 300ms ease;
  }
  .project-card.is-revealed:hover {
    border-color: var(--accent-amber);
    box-shadow: 0 20px 40px rgba(0,0,0,0.4);
  }
  .project-card > * {
    transform: translateZ(var(--tz, 0));
    transition: transform 700ms cubic-bezier(0.2, 0.9, 0.3, 1.05);
  }
  .cover-link { display: block; aspect-ratio: 16 / 9; overflow: hidden; background: var(--bg-elevated); }
  .cover-link img { width: 100%; height: 100%; object-fit: cover; }
  .body { padding: var(--sp-6); transform-style: preserve-3d; }
  .body > [style*="--tz"] { transform: translateZ(var(--tz, 0)); transition: transform 700ms cubic-bezier(0.2, 0.9, 0.3, 1.05); }
  .card-header { display: flex; justify-content: space-between; align-items: baseline; gap: var(--sp-4); }
  .card-header h3 { font-size: var(--fs-xl); margin: 0 0 var(--sp-2); }
  .year { color: var(--text-muted); font-family: var(--font-mono); font-size: var(--fs-sm); }
  .role { color: var(--text-muted); font-size: var(--fs-sm); margin: 0 0 var(--sp-3); }
  .summary { color: var(--text-secondary); margin: 0 0 var(--sp-4); }
  .tags { list-style: none; padding: 0; margin: 0 0 var(--sp-4); display: flex; flex-wrap: wrap; gap: var(--sp-2); }
  .tags li {
    font-size: var(--fs-xs);
    font-family: var(--font-mono);
    background: var(--chip-bg);
    color: var(--chip-text);
    padding: 2px 8px;
    border-radius: var(--r-sm);
    border: 1px solid var(--chip-border);
  }
  .actions { display: flex; gap: var(--sp-4); font-size: var(--fs-sm); }
  .actions a.secondary { color: var(--text-muted); }

  @media (prefers-reduced-motion: reduce) {
    .project-card,
    .project-card > *,
    .body > [style*="--tz"] {
      transform: none !important;
      transition: opacity 200ms ease !important;
    }
    .project-card { opacity: 1; }
  }
</style>

<script define:vars={{ cardId }}>
  (async () => {
    const { attachTilt } = await import("../lib/motion/tilt.ts");
    const { observeReveal } = await import("../lib/motion/reveal.ts");
    const card = document.getElementById(cardId);
    if (!card) return;
    observeReveal([card], (el) => el.classList.add("is-revealed"));
    attachTilt(card, { maxRotation: 6 });
  })();
</script>
```

- [ ] **Step 2: Build to verify**

```bash
npm run build
```

Expected: 0 errors.

- [ ] **Step 3: Dev-server visual check**

```bash
npm run dev
```

Open `http://localhost:4321/es/`, scroll to selected work. Verify:
- Cards fade-up as they enter viewport.
- Hovering each card tilts it in 3D.
- Cover, header, tags, and actions are at different Z depths (slight separation visible at extreme tilt).

Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/components/ProjectCard.astro
git commit -m "feat(project-card): add reveal-on-scroll + depth tilt with layered children"
```

---

## Task 11: Refactor Section to use kinetic + reveal

The Section component needs to: reveal its `<h2>` with kinetic on viewport entry, and fade-up its slot content.

**Files:**
- Modify: `src/components/Section.astro`

- [ ] **Step 1: Replace `src/components/Section.astro`**

```astro
---
// src/components/Section.astro
interface Props { id?: string; heading?: string; intro?: string; }
const { id, heading, intro } = Astro.props;
const sectionId = id ?? `s-${Math.random().toString(36).slice(2, 9)}`;
const headingId = `${sectionId}-h`;
---
<section id={sectionId} class="section" data-reveal>
  <div class="section-inner">
    {heading && <h2 id={headingId} class="section-heading">{heading}</h2>}
    {intro && <p class="section-intro">{intro}</p>}
    <div class="section-body"><slot /></div>
  </div>
</section>

<style>
  .section { padding: var(--sp-16) var(--sp-6); }
  .section-inner { max-width: var(--container-max); margin: 0 auto; }
  .section-heading {
    font-size: var(--fs-2xl);
    margin-bottom: var(--sp-4);
    color: var(--accent-amber);
  }
  .section-heading:not(.kh-ready) { visibility: hidden; }
  .section-heading :global(.word) {
    display: inline-block;
    overflow: hidden;
    vertical-align: bottom;
  }
  .section-heading :global(.word > span) {
    display: inline-block;
    will-change: transform, opacity;
  }
  .section-intro {
    font-size: var(--fs-lg);
    color: var(--text-secondary);
    max-width: 720px;
    margin-bottom: var(--sp-8);
  }
  .section-intro,
  .section-body {
    opacity: 0;
    transform: translateY(16px);
    transition: opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1);
    transition-delay: 150ms;
  }
  .section.is-revealed .section-intro,
  .section.is-revealed .section-body {
    opacity: 1;
    transform: translateY(0);
  }
  @media (prefers-reduced-motion: reduce) {
    .section-heading:not(.kh-ready) { visibility: visible; }
    .section-intro, .section-body {
      opacity: 1 !important;
      transform: none !important;
      transition: none !important;
    }
  }
</style>

<script define:vars={{ sectionId, headingId, hasHeading: Boolean(heading) }}>
  (async () => {
    const { kineticReveal } = await import("../lib/motion/kinetic.ts");
    const { observeReveal } = await import("../lib/motion/reveal.ts");
    const section = document.getElementById(sectionId);
    if (!section) return;

    observeReveal([section], async (el) => {
      el.classList.add("is-revealed");
      if (hasHeading) {
        const heading = document.getElementById(headingId);
        if (heading) {
          heading.classList.add("kh-ready");
          await kineticReveal(heading, { delay: 0, stagger: 60, duration: 800 });
        }
      }
    });
  })();
</script>
```

- [ ] **Step 2: Build to verify**

```bash
npm run build
```

Expected: 0 errors.

- [ ] **Step 3: Dev-server check**

```bash
npm run dev
```

Open `http://localhost:4321/es/`. Scroll slowly through every section. Verify:
- Each `<h2>` reveals word-by-word as the section enters the viewport.
- The body content fades up after the heading completes.
- Sections don't re-animate on scroll-back (one-shot).

Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/components/Section.astro
git commit -m "feat(section): add kinetic h2 reveal + body fade-up on viewport enter"
```

---

## Task 12: Page transitions ES↔EN with View Transitions API

**Files:**
- Modify: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: Add ClientRouter import and component**

In `src/layouts/BaseLayout.astro`, add this import inside the frontmatter (line 5, after the existing imports):

```astro
import { ClientRouter } from "astro:transitions";
```

Then, inside `<head>`, add `<ClientRouter />` just before the closing `</head>` (after the lang detection script, around line 68):

```astro
    <ClientRouter fallback="swap" />
  </head>
```

The `fallback="swap"` flag ensures graceful fallback in browsers without View Transitions API support.

- [ ] **Step 2: Add transition CSS for fade + slight scale**

Append this `<style is:global>` block right after `<ClientRouter />`:

```astro
    <style is:global>
      ::view-transition-old(root),
      ::view-transition-new(root) {
        animation-duration: 400ms;
        animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
      }
      ::view-transition-old(root) {
        animation-name: vt-fade-out;
      }
      ::view-transition-new(root) {
        animation-name: vt-fade-in;
      }
      @keyframes vt-fade-out {
        from { opacity: 1; transform: scale(1); }
        to   { opacity: 0; transform: scale(0.985); }
      }
      @keyframes vt-fade-in {
        from { opacity: 0; transform: scale(1.015); }
        to   { opacity: 1; transform: scale(1); }
      }
      @media (prefers-reduced-motion: reduce) {
        ::view-transition-old(root),
        ::view-transition-new(root) {
          animation: none !important;
        }
      }
    </style>
```

- [ ] **Step 3: Build to verify**

```bash
npm run build
```

Expected: 0 errors.

- [ ] **Step 4: Dev-server check**

```bash
npm run dev
```

Open `http://localhost:4321/es/`. Click the language toggle to switch to English. Verify:
- The page swaps with a fade + slight scale.
- Hero motion re-fires on the new page (because `astro:after-swap` listener in Hero re-inits).
- No console errors.

Stop with Ctrl+C.

- [ ] **Step 5: Commit**

```bash
git add src/layouts/BaseLayout.astro
git commit -m "feat(layout): add ClientRouter with fade+scale view transitions"
```

---

## Task 13: E2E test — hero motion fires on initial load

**Files:**
- Create: `tests/e2e/motion-hero.spec.ts`

- [ ] **Step 1: Write the e2e test**

`tests/e2e/motion-hero.spec.ts`:

```typescript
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
```

- [ ] **Step 2: Install Playwright browsers if needed**

```bash
npx playwright install chromium
```

- [ ] **Step 3: Run the test**

```bash
npx playwright test tests/e2e/motion-hero.spec.ts
```

Expected: 2 tests pass. (Astro dev server starts automatically per the Playwright config.)

- [ ] **Step 4: Commit**

```bash
git add tests/e2e/motion-hero.spec.ts
git commit -m "test(motion): e2e for hero kinetic reveal completion"
```

---

## Task 14: E2E test — reduced-motion fallback

**Files:**
- Create: `tests/e2e/motion-reduced.spec.ts`

- [ ] **Step 1: Write the e2e test**

`tests/e2e/motion-reduced.spec.ts`:

```typescript
import { test, expect } from "@playwright/test";

test.use({ colorScheme: "dark" });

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
```

- [ ] **Step 2: Run the test**

```bash
npx playwright test tests/e2e/motion-reduced.spec.ts
```

Expected: 2 tests pass.

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/motion-reduced.spec.ts
git commit -m "test(motion): e2e for reduced-motion fallback"
```

---

## Task 15: E2E test — page transitions

**Files:**
- Create: `tests/e2e/page-transitions.spec.ts`

- [ ] **Step 1: Write the test**

`tests/e2e/page-transitions.spec.ts`:

```typescript
import { test, expect } from "@playwright/test";

test.describe("ES↔EN view transitions", () => {
  test("navigating from /es/ to /en/ does not produce console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });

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
```

- [ ] **Step 2: Run the test**

```bash
npx playwright test tests/e2e/page-transitions.spec.ts
```

Expected: 1 test passes.

If it fails because the LangToggle link selector is different in your codebase, inspect `src/components/LangToggle.astro` and adjust the selector. Run again.

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/page-transitions.spec.ts
git commit -m "test(motion): e2e for page transitions ES↔EN with no console errors"
```

---

## Task 16: Run full test suite + Lighthouse check

- [ ] **Step 1: Run all unit tests**

```bash
npm run test
```

Expected: all unit tests pass (existing + the 4 new motion tests).

- [ ] **Step 2: Run all e2e tests**

```bash
npx playwright test
```

Expected: all e2e tests pass.

- [ ] **Step 3: Build for production**

```bash
npm run build
```

Expected: build succeeds, no warnings except expected ones (image optimization, etc.). Inspect output for bundle size.

- [ ] **Step 4: Lighthouse manual check**

Run a production preview:

```bash
npm run preview
```

Open Chrome DevTools → Lighthouse → run a Performance + Accessibility audit on `http://localhost:4321/es/`.

**Acceptance**:
- Performance ≥ 90
- Accessibility = 100
- LCP < 1.5s
- CLS = 0

If Performance falls below 90, the most likely cause is the GSAP bundle. Mitigations (only apply if needed):
1. Add `loading="lazy"` to images below the fold.
2. Defer GSAP import behind a `requestIdleCallback` wrapper.
3. Code-split: only import GSAP in Hero.astro (the only above-the-fold consumer).

- [ ] **Step 5: Manual cross-browser smoke test**

Open the production preview in:
- Chrome desktop — verify tilt works, kinetic plays, page transitions smooth.
- Firefox desktop — same checks.
- Mobile (Chrome Android emulator in DevTools) — verify tilt is NOT engaged (no rotation on touch); kinetic still plays.
- Chrome with `prefers-reduced-motion: reduce` (DevTools → Rendering pane) — verify all motion is absent, content visible immediately.

Stop the preview server with Ctrl+C.

- [ ] **Step 6: Final commit if QA found anything**

If any tweak was needed in Step 4 (e.g., lazy-loading), commit:

```bash
git add <changed files>
git commit -m "perf(motion): <specific fix from lighthouse>"
```

If no changes needed, skip the commit.

- [ ] **Step 7: Push to remote (manual)**

Notify the user that all tasks pass and ask whether to push to GitHub Pages. The user controls the deploy step.

---

## Self-Review Notes

**Spec coverage**:
- §3.1 Hero entry + tilt → Task 9 ✓
- §3.2 ProjectCard reveal + tilt → Task 10 ✓
- §3.3 Section reveals → Task 11 ✓
- §3.4 Page transitions → Task 12 ✓
- §4 Stack (GSAP, vanilla tilt, View Transitions) → Tasks 1, 4, 5, 12 ✓
- §5 Architecture (lib/motion + components/motion) → Tasks 2-8 ✓
- §6 Reduced-motion → Task 2 (helper), Tasks 4, 5 (lib usage), Tasks 9-12 (CSS fallbacks), Task 14 (e2e) ✓
- §7 Performance budget → Task 16 ✓
- §8 Testing (Vitest + Playwright) → Tasks 2, 3, 5, 6 (unit), Tasks 13-15 (e2e) ✓

**Type / name consistency**:
- `prefersReduced` consistent across reduced-motion.ts, kinetic.ts, tilt.ts ✓
- `splitWords` returns `HTMLElement[]` — consumers in `kineticReveal` use `inners[idx]` correctly ✓
- `attachTilt` cleanup function is unused by consumers (we don't currently re-init/destroy on swap; if added, the cleanup is available) — acceptable.
- `observeReveal` callback signature `(el: Element) => void` consistent in Tasks 6, 10, 11 ✓

**Notes on dynamic `import()` paths**: Astro's `<script>` and `<script define:vars>` blocks require relative paths from the file's actual location. The paths in Tasks 7, 8, 10, 11 (`../../lib/motion/...` and `../lib/motion/...`) reflect the directory depth — `src/components/motion/X.astro` needs `../../lib/...`, while `src/components/X.astro` needs `../lib/...`. Verified.
