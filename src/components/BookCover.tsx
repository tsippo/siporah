import Image from "next/image";
import Link from "next/link";
import type { Edition } from "@/lib/book";

type Props = {
  edition: Edition;
  /** A page on this site to go to instead of Amazon (e.g. the books page). */
  href?: string;
  /** Accessible name for the link, e.g. "Buy the book (opens Amazon in a new tab)". */
  label: string;
  coverAlt: string;
};

/** The book as a clickable object: opens its Amazon page, or `href` on this site. */
export default function BookCover({ edition, href, label, coverAlt }: Props) {
  const art = edition.cover ? (
    <Image src={edition.cover} alt={coverAlt} fill sizes="320px" className="book-cover-img" />
  ) : (
    <span className="book-cover">
      <span className="book-title">{edition.title}</span>
      <Image className="book-art" src="/images/tsippo-compass.png" alt="" width={816} height={1100} sizes="200px" />
      <span className="book-author">{edition.author}</span>
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="book" aria-label={`${edition.title}: ${label}`}>
        {art}
      </Link>
    );
  }

  // not available yet: just the book, nothing to click
  if (!edition.url) return <div className="book">{art}</div>;

  return (
    <a href={edition.url} target="_blank" rel="noopener noreferrer" className="book" aria-label={`${edition.title}: ${label}`}>
      {art}
    </a>
  );
}
