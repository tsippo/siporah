// Postcard pictures, edited by the author in the content editor (/keystatic).
import content from "@/content/postcards.json";
import type { PostcardId } from "@/components/friends-data";

/**
 * The editor leaves an empty picture out of the file, so it is read loosely:
 * a card without a picture shows a watercolour placeholder instead.
 */
export const POSTCARD_IMAGES: Partial<Record<PostcardId, string>> =
  (content as { cards?: Partial<Record<PostcardId, string | null>> }).cards
    ? (Object.fromEntries(
        Object.entries((content as { cards: Record<string, string | null> }).cards).filter(
          ([, v]) => Boolean(v),
        ),
      ) as Partial<Record<PostcardId, string>>)
    : {};
