import { prefersReduced } from "./reduced-motion";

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
