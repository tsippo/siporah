import shape from "@/lib/text-shape.json";

/**
 * The site texts per language, edited by the author in the content editor.
 *
 * The editor leaves an emptied field out of the file. So the texts are not
 * trusted to be complete: they are laid over a fixed map of every text slot
 * (src/lib/text-shape.json), and a missing slot becomes an empty text. Editing
 * a text can therefore never break the build or the page.
 */
const files = {
  nl: () => import("./dictionaries/nl.json").then((m) => m.default as unknown),
  en: () => import("./dictionaries/en.json").then((m) => m.default as unknown),
};

/** Every text slot on the site. Comes from the map, not from the editable files. */
export type Dictionary = typeof shape;
export type Locale = keyof typeof files;

export const locales = Object.keys(files) as Locale[];
export const defaultLocale: Locale = "nl";

export const hasLocale = (locale: string): locale is Locale => locale in files;

/** Lay `value` over `template`: same shape as the template, missing parts filled. */
export function fillTexts<T>(template: T, value: unknown): T {
  if (Array.isArray(template)) {
    const item = template[0];
    // a list keeps the author's items (any number), each completed
    return (Array.isArray(value) ? value.map((v) => fillTexts(item, v)) : []) as T;
  }
  if (template && typeof template === "object") {
    const v = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    return Object.fromEntries(
      Object.entries(template).map(([k, t]) => [k, fillTexts(t, v[k])]),
    ) as T;
  }
  return (typeof value === "string" ? value : "") as T;
}

export const getDictionary = async (locale: Locale): Promise<Dictionary> =>
  fillTexts(shape, await files[locale]());
