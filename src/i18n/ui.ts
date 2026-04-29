// src/i18n/ui.ts
import en from "./en.json";
import es from "./es.json";

const dictionaries = { en, es } as const;
export type Locale = keyof typeof dictionaries;

export function getString(locale: Locale, key: string): string {
  const dict = dictionaries[locale] as Record<string, string>;
  if (key in dict) return dict[key];
  // Fallback to en if not in current locale
  const enDict = dictionaries.en as Record<string, string>;
  if (key in enDict) return enDict[key];
  // Return raw key as last resort
  return key;
}

export function isLocale(value: string): value is Locale {
  return value === "en" || value === "es";
}
