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
