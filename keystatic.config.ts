import { config, fields, singleton } from "@keystatic/core";
import type { ComponentSchema } from "@keystatic/core";
import rawNl from "./src/app/[lang]/dictionaries/nl.json";
import { fillTexts } from "./src/app/[lang]/dictionaries";
import shape from "./src/lib/text-shape.json";
import { POSTCARD_STOPS } from "./src/components/friends-data";

/**
 * Content editor for the author, at /keystatic.
 *
 * - Locally (npm run dev) it saves straight to the files on disk.
 * - On the live site it saves to GitHub; Vercel then republishes (1–2 min).
 *   Set NEXT_PUBLIC_KEYSTATIC_STORAGE=github to try GitHub mode locally
 *   (needed once, to create the GitHub App).
 */
const useGitHub =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github";

// ---------------------------------------------------------------------------
// The site texts live in nl.json / en.json. Their editor fields are generated
// from the file itself, so every text is editable and none can be lost on save
// (a field missing from the schema would be dropped when the file is written).
// ---------------------------------------------------------------------------

/** Friendlier names for the sections and some keys; others are derived. */
const LABELS: Record<string, string> = {
  meta: "Search engines & sharing",
  nav: "Menu",
  hero: "Home – top (hero)",
  friends: "Home – photo album",
  items: "Friends",
  book: "Home – the book",
  about: "Page – Who am I?",
  shop: "Page – Shop",
  privacy: "Page – Privacy & cookies",
  footer: "Footer",
  floatingBuy: "Floating 'buy' button",
  notFound: "Page not found (404)",
  splash: "Loading screen text",
};

const label = (key: string) =>
  LABELS[key] ??
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

/** Text slots that hold sentences rather than a few words. */
const MULTILINE = new Set([
  "description", "intro", "lead", "text", "body", "tagline", "metaDescription", "line1", "line2",
]);

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function fieldFor(key: string, value: Json): ComponentSchema {
  if (typeof value === "string") {
    return fields.text({ label: label(key), multiline: MULTILINE.has(key) });
  }
  if (Array.isArray(value)) {
    const element = fieldFor(key, value[0]);
    return fields.array(element, {
      label: label(key),
      itemLabel: (props) => {
        // first text inside the item, shortened, as its name in the list
        const p = props as unknown as {
          value?: unknown;
          fields?: Record<string, { value?: unknown }>;
        };
        const first =
          typeof p.value === "string"
            ? p.value
            : (Object.values(p.fields ?? {})
                .map((f) => f.value)
                .find((x) => typeof x === "string") as string | undefined);
        return first ? (first.length > 48 ? `${first.slice(0, 48)}…` : first) : "Item";
      },
    });
  }
  if (value && typeof value === "object") {
    return fields.object(
      Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fieldFor(k, v)])),
      { label: label(key) },
    );
  }
  throw new Error(`Unsupported value for "${key}" in the dictionary`);
}

/**
 * Built from the fixed map of every text slot (src/lib/text-shape.json), not
 * from the editable files: if the author empties a field in one language, the
 * field must still exist in the editor (or saving the other language would
 * drop it). Exported for the test that checks it covers every text.
 */
// Dutch texts, completed, for the labels of the picture fields below
const nl = fillTexts(shape, rawNl);

export const textsSchema = Object.fromEntries(
  Object.entries(shape as Json as Record<string, Json>).map(([k, v]) => [k, fieldFor(k, v)]),
);

const texts = (lang: "nl" | "en", name: string) =>
  singleton({
    label: name,
    path: `src/app/[lang]/dictionaries/${lang}`,
    format: { data: "json" },
    schema: textsSchema,
  });

/** Added to every picture field: big files make saving fail (error 499). */
const SIZE_TIP =
  " Use a JPG under 1 MB, about 1500 pixels wide. Bigger files can make saving fail. " +
  "On a Mac: open the picture in Preview → Tools → Adjust Size → width 1500 → File → Export → JPEG.";

// ---------------------------------------------------------------------------
// Book editions and the author photo
// ---------------------------------------------------------------------------
// Covers are stored as public/images/covers/books/<book>/<language>/cover.<ext>
// (the editor adds the field's place in the file to the folder below).
const edition = (name: string) =>
  fields.object(
    {
      title: fields.text({ label: "Title (as on the cover)" }),
      author: fields.text({ label: "Author" }),
      url: fields.url({
        label: "Amazon link",
        description:
          "The full address of the book on Amazon, starting with https://. Leave empty while the book isn't available yet: the shop then shows \"Coming soon\".",
      }),
      cover: fields.image({
        label: "Cover",
        description: "Upright image, about 3:4." + SIZE_TIP,
        directory: "public/images/covers",
        publicPath: "/images/covers/",
      }),
    },
    { label: name },
  );

export default config({
  storage: useGitHub
    ? { kind: "github", repo: { owner: "tsippo", name: "siporah" } }
    : { kind: "local" },
  ui: {
    brand: { name: "Tsippo" },
    navigation: {
      "Site texts": ["textsNl", "textsEn"],
      "Books & author": ["book"],
      "Photo album": ["postcards"],
    },
  },
  singletons: {
    textsNl: texts("nl", "Texts – Nederlands"),
    textsEn: texts("en", "Texts – English"),
    postcards: singleton({
      label: "Postcard pictures",
      path: "src/content/postcards",
      format: { data: "json" },
      schema: {
        cards: fields.object(
          Object.fromEntries(
            POSTCARD_STOPS.map((id) => [
              id,
              fields.image({
                label: nl.friends.stops[id] || id,
                description:
                  "Landscape picture for the front of this postcard. Leave empty to show a placeholder. The texts are under Texts → Home – photo album → Items." +
                  SIZE_TIP,
                // stored as public/images/postcards/cards/<stop>.<ext>
                directory: "public/images/postcards",
                publicPath: "/images/postcards/",
              }),
            ]),
          ),
          { label: "Postcards (in travel order)" },
        ),
      },
    }),
    book: singleton({
      label: "Books & author photo",
      path: "src/content/book",
      format: { data: "json" },
      schema: {
        authorPhoto: fields.image({
          label: "Author photo (Who am I? page)",
          description: "Upright photo, about 3:4. Leave empty to show the placeholder." + SIZE_TIP,
          directory: "public/images/author",
          publicPath: "/images/author/",
        }),
        books: fields.object(
          {
            compass: fields.object(
              { nl: edition("Dutch edition"), en: edition("English edition") },
              { label: "Book 1 – Het eigenwijze kompas / The Wayward Compass" },
            ),
            quest: fields.object(
              { nl: edition("Dutch edition"), en: edition("English edition") },
              { label: "Book 2 – Tsippo Quest" },
            ),
          },
          { label: "Books" },
        ),
      },
    }),
  },
});
