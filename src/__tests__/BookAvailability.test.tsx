import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BookCover from "@/components/BookCover";
import { featuredEdition, type Edition } from "@/lib/book";

const soon: Edition = { title: "Tsippo – Het eigenwijze kompas", author: "Mickey ten Have", url: null, cover: null };

describe("a book that isn't on sale yet", () => {
  it("shows the cover without a link", () => {
    render(<BookCover edition={soon} label="Koop op Amazon" coverAlt="Omslag" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(soon.title)).toBeInTheDocument();
  });

  it("the home page always sells an edition that has a link", () => {
    for (const lang of ["nl", "en"] as const) {
      const e = featuredEdition(lang);
      if (e) expect(e.url).toMatch(/^https:\/\//);
    }
  });
});

describe("the book on the home page", () => {
  it("links to the books page of this site, not to Amazon", () => {
    const e: Edition = { title: "Tsippo", author: "Mickey ten Have", url: "https://www.amazon.com/dp/1", cover: null };
    render(<BookCover edition={e} href="/nl/shop" label="Koop het boek" coverAlt="Omslag" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/nl/shop");
    expect(link).not.toHaveAttribute("target");
  });
});
