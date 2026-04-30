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
