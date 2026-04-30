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
