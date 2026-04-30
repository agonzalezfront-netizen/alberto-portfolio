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
