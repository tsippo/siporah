import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import BookCover from "@/components/BookCover";
import SiteHeader from "@/components/SiteHeader";
import { BOOKS } from "@/lib/book";
import { getDictionary, hasLocale, locales } from "../dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    title: t.shop.metaTitle,
    description: t.shop.lead,
    alternates: { languages: { nl: "/nl/shop", en: "/en/shop" } },
  };
}

export default async function ShopPage({ params }: PageProps<"/[lang]/shop">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  const s = t.shop;

  // Show the visitor's own language first.
  const order = [lang, ...locales.filter((l) => l !== lang)];

  return (
    <div className="subpage">
      <div className="subpage-top">
        <SiteHeader lang={lang} nav={t.nav} path="/shop" />
      </div>

      <main className="shop">
        <header className="shop-head">
          <p className="about-eyebrow">{s.eyebrow}</p>
          <h1>{s.title}</h1>
          <p className="shop-lead">{s.lead}</p>
        </header>

        {BOOKS.map((book) => {
          const b = s.books[book.id];
          return (
            <section key={book.id} className="shop-series" aria-labelledby={`book-${book.id}`}>
              <h2 id={`book-${book.id}`} className="shop-series-title">
                {b.name}
              </h2>
              <ul className="shop-books">
                {order.map((code) => {
                  const edition = book.editions[code];
                  const e = s.editions[code];
                  return (
                    <li key={code} className="shop-card">
                      <span className="shop-lang">{e.language}</span>
                      <div className="shop-book">
                        <BookCover
                          edition={edition}
                          label={`${e.cta} (${s.newTab})`}
                          coverAlt={`${e.coverAlt}: ${edition.title}`}
                        />
                      </div>
                      <p className="shop-edition">{e.edition}</p>
                      <h3 lang={code}>{edition.title}</h3>
                      <p className="shop-text" lang={code}>
                        {b[code].text}
                      </p>
                      {edition.url ? (
                        <a
                          href={edition.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cta shop-cta"
                        >
                          {e.cta} <span aria-hidden="true">→</span>
                          <span className="sr-only"> ({s.newTab})</span>
                        </a>
                      ) : (
                        <p className="shop-soon">{s.soon}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <div className="shop-gift">
          <Image src="/images/tsippo-sketch.png" alt="" width={374} height={500} />
          <span>{s.gift}</span>
        </div>
      </main>
    </div>
  );
}
