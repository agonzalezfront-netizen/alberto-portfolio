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
