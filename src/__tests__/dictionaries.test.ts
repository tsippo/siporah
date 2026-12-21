import { describe, expect, it } from "vitest";
import { defaultLocale, fillTexts, getDictionary, hasLocale, locales } from "@/app/[lang]/dictionaries";
import shape from "@/lib/text-shape.json";
import { en, nl, rawEn, rawNl } from "../../test/texts";

/**
 * Every text "slot" in a nested object, e.g. "book.cta" or "about.facts[].label".
 * Lists count by the shape of their items, not their length: the author may
 * have a different number of facts or paragraphs per language.
 */
function keys(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefix];
  if (Array.isArray(obj)) {
    return [...new Set(obj.flatMap((v) => keys(v, `${prefix}[]`)))];
  }
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

function leaves(obj: unknown, prefix = ""): [string, unknown][] {
  if (obj === null || typeof obj !== "object") return [[prefix, obj]];
  return Object.entries(obj).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  it.each([
    ["nl", rawNl],
    ["en", rawEn],
  ])("every %s text has a slot in the text map (src/lib/text-shape.json)", (_, file) => {
    // a text outside the map would be invisible in the editor and dropped on save:
    // when adding a new text to the site, add it to the map too
    const known = new Set(keys(shape));
    expect(keys(file).filter((k) => !known.has(k))).toEqual([]);
  });

  it.each([
    ["nl", rawNl],
    ["en", rawEn],
  ])("%s has no empty texts in the file", (_, dict) => {
    const empty = leaves(dict).filter(([, v]) => typeof v === "string" && v.trim() === "");
    expect(empty.map(([k]) => k)).toEqual([]);
  });

  it("an emptied field becomes an empty text instead of breaking the page", () => {
    const filled = fillTexts(
      { a: "", list: [{ label: "", text: "" }], deep: { b: "" } },
      { list: [{ label: "x" }, { text: "y" }], extra: "ignored" },
    );
    expect(filled).toEqual({
      a: "",
      list: [{ label: "x", text: "" }, { label: "", text: "y" }],
      deep: { b: "" },
    });
  });

  it("knows which locales exist", () => {
    expect(locales).toEqual(["nl", "en"]);
    expect(defaultLocale).toBe("nl");
    expect(hasLocale("nl")).toBe(true);
    expect(hasLocale("en")).toBe(true);
    expect(hasLocale("de")).toBe(false);
    expect(hasLocale("")).toBe(false);
  });

  it("loads the right dictionary per locale", async () => {
    expect(await getDictionary("nl")).toEqual(nl);
    expect(await getDictionary("en")).toEqual(en);
  });
});
