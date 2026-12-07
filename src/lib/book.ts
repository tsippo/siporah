import type { Locale } from "@/app/[lang]/dictionaries";
// Edited by the author in the content editor (/keystatic), see keystatic.config.ts
import content from "@/content/book.json";

export type Edition = {
  /** The book's Amazon page. */
  url: string;
  /** Cover image in public/images/. null = drawn placeholder. */
  cover: string | null;
  /** Title as printed on this edition's cover. */
  title: string;
  author: string;
};

/**
 * The editor leaves an empty field out of the file (e.g. a removed cover), so
 * the content is read loosely and every missing value gets a safe default.
 * Editing content must never be able to break the build.
 */
type StoredEdition = Partial<Edition>;
type StoredBook = { authorPhoto?: string | null; editions: Record<Locale, StoredEdition> };
const stored = content as StoredBook;

const edition = (e: StoredEdition | undefined): Edition => ({
  url: e?.url || "https://www.amazon.com",
  cover: e?.cover || null,
  title: e?.title || "Tsippo",
  author: e?.author || "",
});

// One book per language. The shop page shows both; elsewhere on the site
// the edition matching the page language is used.
export const EDITIONS: Record<Locale, Edition> = {
  nl: edition(stored.editions.nl),
  en: edition(stored.editions.en),
};

/** The author's photo on the "Wie ben ik?" page. null = placeholder. */
export const AUTHOR_PHOTO: string | null = stored.authorPhoto || null;
