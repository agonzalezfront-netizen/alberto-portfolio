import { describe, it, expect } from "vitest";
import { detectLocale, type DetectInput } from "../../src/scripts/lang-detect";

describe("detectLocale", () => {
  it("returns localStorage value when present", () => {
    const input: DetectInput = {
      stored: "en",
      browserLang: "es-CL",
      referrer: "https://google.com",
    };
    expect(detectLocale(input)).toBe("en");
  });

  it("returns es when browser is es-* and no override", () => {
    const input: DetectInput = {
      stored: null,
      browserLang: "es-CL",
      referrer: "",
    };
    expect(detectLocale(input)).toBe("es");
  });

  it("returns en when browser is en-*", () => {
    const input: DetectInput = {
      stored: null,
      browserLang: "en-US",
      referrer: "",
    };
    expect(detectLocale(input)).toBe("en");
  });

  it("returns en as fallback for non-es non-en browser", () => {
    const input: DetectInput = {
      stored: null,
      browserLang: "fr-FR",
      referrer: "",
    };
    expect(detectLocale(input)).toBe("en");
  });

  it("forces en when referrer is LinkedIn /in/ profile (anglo signal)", () => {
    const input: DetectInput = {
      stored: null,
      browserLang: "es-CL",
      referrer: "https://www.linkedin.com/in/recruiter-x",
    };
    expect(detectLocale(input)).toBe("en");
  });

  it("forces es when referrer is .cl domain (Chilean signal)", () => {
    const input: DetectInput = {
      stored: null,
      browserLang: "en-US",
      referrer: "https://laborum.cl/job/123",
    };
    expect(detectLocale(input)).toBe("es");
  });

  it("stored value beats referrer override", () => {
    const input: DetectInput = {
      stored: "es",
      browserLang: "en-US",
      referrer: "https://www.linkedin.com/in/x",
    };
    expect(detectLocale(input)).toBe("es");
  });
});
