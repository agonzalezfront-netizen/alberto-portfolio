// src/scripts/lang-detect.ts
import { isLocale, type Locale } from "../i18n/ui";

export type DetectInput = {
  stored: string | null;        // localStorage value
  browserLang: string;          // navigator.language
  referrer: string;             // document.referrer
};

const ES_REFERRER_PATTERNS = [
  /\.cl(\/|$)/i,               // Chilean TLD
  /laborum\./i,
  /computrabajo\./i,
  /getonbrd\.com/i,            // GetOnBoard mostly ES
];

const EN_REFERRER_PATTERNS = [
  /linkedin\.com\/in\//i,      // LinkedIn profile, mostly anglo
  /\.io(\/|$)/i,
  /github\.io/i,
  /wellfound\./i,
  /weworkremotely\./i,
];

export function detectLocale(input: DetectInput): Locale {
  // 1. Stored explicit user choice wins
  if (input.stored && isLocale(input.stored)) {
    return input.stored;
  }

  // 2. Referrer override
  if (input.referrer) {
    if (EN_REFERRER_PATTERNS.some((p) => p.test(input.referrer))) {
      return "en";
    }
    if (ES_REFERRER_PATTERNS.some((p) => p.test(input.referrer))) {
      return "es";
    }
  }

  // 3. Browser locale
  if (input.browserLang.toLowerCase().startsWith("es")) {
    return "es";
  }
  if (input.browserLang.toLowerCase().startsWith("en")) {
    return "en";
  }

  // 4. Fallback
  return "en";
}

// Browser-only entry point used by inline script in BaseLayout.
// Reads from window/document and returns the detected locale.
export function detectLocaleFromBrowser(): Locale {
  if (typeof window === "undefined") return "en";
  return detectLocale({
    stored: window.localStorage.getItem("locale"),
    browserLang: window.navigator.language || "en",
    referrer: document.referrer || "",
  });
}
