import type { Locale } from "@/app/[lang]/dictionaries";
// Edited by the author in the content editor (/keystatic), see keystatic.config.ts
import content from "@/content/book.json";

export type Edition = {
  /** The book's Amazon page. null = not available yet ("coming soon"). */
  url: string | null;
  /** Cover image in public/images/. null = drawn placeholder. */
  cover: string | null;
  /** Title as printed on this edition's cover. */
  title: string;
  author: string;
};

/** The books, in the order the shop shows them. */
export const BOOK_IDS = ["compass", "quest"] as const;
export type BookId = (typeof BOOK_IDS)[number];

/**
 * The editor leaves an empty field out of the file (e.g. a removed cover), so
 * the content is read loosely and every missing value gets a safe default.
 * Editing content must never be able to break the build.
 */
type StoredEdition = Partial<Edition>;
type StoredBook = {
  authorPhoto?: string | null;
  books?: Partial<Record<BookId, Partial<Record<Locale, StoredEdition>>>>;
};
const stored = content as StoredBook;

const edition = (e: StoredEdition | undefined): Edition => ({
  url: e?.url || null,
  cover: e?.cover || null,
  title: e?.title || "Tsippo",
  author: e?.author || "",
});

/** Every book with its Dutch and English edition. */
export const BOOKS: { id: BookId; editions: Record<Locale, Edition> }[] = BOOK_IDS.map((id) => ({
  id,
  editions: {
    nl: edition(stored.books?.[id]?.nl),
    en: edition(stored.books?.[id]?.en),
  },
}));

// The home page features the first book (the compass), in the page language.
export const EDITIONS: Record<Locale, Edition> = BOOKS[0].editions;

/**
 * The edition to sell on the home page: the page language's one, or, while
 * that isn't available yet, the other language's (so the buy button always works).
 */
export function featuredEdition(lang: Locale): Edition & { url: string } | null {
  const order: Locale[] = lang === "nl" ? ["nl", "en"] : ["en", "nl"];
  for (const l of order) {
    const e = EDITIONS[l];
    if (e.url) return { ...e, url: e.url };
  }
  return null;
}

/** The author's photo on the "Wie ben ik?" page. null = placeholder. */
export const AUTHOR_PHOTO: string | null = stored.authorPhoto || null;
