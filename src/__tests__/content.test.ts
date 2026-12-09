import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nl from "@/app/[lang]/dictionaries/nl.json";
import en from "@/app/[lang]/dictionaries/en.json";
import {
  flightPath,
  POSTCARD_STOPS,
  postcardFor,
  STAGE_H,
  STAGE_W,
  stopNumber,
  stops,
} from "@/components/friends-data";
import { POSTCARD_IMAGES } from "@/lib/postcards";
import { BOOKS } from "@/lib/book";
import { locales } from "@/app/[lang]/dictionaries";

const publicFile = (src: string) => join(process.cwd(), "public", src);

describe("book editions", () => {
  it("survives empty fields from the editor (removed cover or photo)", async () => {
    // the editor drops empty fields from the file; the site must still build and render
    const { EDITIONS, AUTHOR_PHOTO } = await import("@/lib/book");
    for (const lang of locales) {
      expect(EDITIONS[lang].cover === null || typeof EDITIONS[lang].cover === "string").toBe(true);
      const url = EDITIONS[lang].url;
      if (url) expect(url).toMatch(/^https:\/\//);
    }
    expect(AUTHOR_PHOTO === null || typeof AUTHOR_PHOTO === "string").toBe(true);
  });

  it.each(BOOKS.flatMap((b) => locales.map((l) => [b.id, l, b.editions[l]] as const)))(
    "%s (%s) edition is complete",
    (_, __, e) => {
    // no link = "coming soon"; a link must be a real https address
    if (e.url) expect(e.url).toMatch(/^https:\/\//);
    expect(e.title.trim()).not.toBe("");
    expect(e.author.trim()).not.toBe("");
    if (e.cover) expect(existsSync(publicFile(e.cover)), e.cover).toBe(true);
    },
  );

  it("has both books, each with a shop name and descriptions in both languages", () => {
    expect(BOOKS.map((b) => b.id)).toEqual(["compass", "quest"]);
    for (const dict of [nl, en]) {
      for (const b of BOOKS) {
        const t = dict.shop.books[b.id];
        expect(t.name.trim()).not.toBe("");
        expect(t.nl.text.trim() && t.en.text.trim()).toBeTruthy();
      }
    }
  });
});

describe("photo album: route and postcards", () => {
  it("flies the route in the agreed order (Norway is the start, Morocco the end)", () => {
    expect(stops.map((s) => s.id)).toEqual([
      "norway", "sweden", "denmark", "amsterdam", "london", "berlin", "vienna", "budapest",
      "greece", "rome", "switzerland", "paris", "portugal", "sevilla", "tarifa", "merjaZerga",
    ]);
  });

  it("puts every stop on the stage", () => {
    for (const p of stops) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(STAGE_W);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(STAGE_H);
    }
  });

  it("has a postcard from the first destination (Stockholm) on, in travel order", () => {
    expect(postcardFor("norway")).toBeNull(); // the starting point has no card
    expect(POSTCARD_STOPS[0]).toBe("sweden");
    expect(stopNumber("norway")).toBe(0); // start marker on the map
    expect(stopNumber("sweden")).toBe(1); // first destination = postcard 1
    expect(POSTCARD_STOPS).toHaveLength(14);
    for (const s of stops.slice(1)) expect(postcardFor(s.id), s.id).not.toBeNull();
    // cards follow the route order
    const order = POSTCARD_STOPS.map((id) => stopNumber(id));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(postcardFor("merjaZerga")).toBe("tarifa");
  });

  it.each(POSTCARD_STOPS.map((id) => [id] as const))("%s postcard has its texts in both languages", (id) => {
    for (const dict of [nl, en]) {
      const item = dict.friends.items[id];
      expect(item, `missing text for ${id}`).toBeDefined();
      expect(item.caption && item.greeting && item.text && item.alt).toBeTruthy();
    }
  });

  it("names every stop in both languages", () => {
    for (const dict of [nl, en]) {
      for (const p of stops) expect(dict.friends.stops[p.id], p.id).toBeTruthy();
    }
  });

  it("postcard pictures exist and sit where the editor looks for them", () => {
    for (const [id, src] of Object.entries(POSTCARD_IMAGES)) {
      expect(src).toBe(`/images/postcards/cards/${id}${src!.slice(src!.lastIndexOf("."))}`);
      expect(existsSync(publicFile(src!)), src).toBe(true);
    }
  });

  it("draws the route through every stop, in travel order", () => {
    const path = flightPath();
    expect(path.startsWith(`M ${stops[0].x} ${stops[0].y}`)).toBe(true);
    expect(path.match(/Q /g)).toHaveLength(stops.length - 1);
    for (const p of stops.slice(1)) expect(path).toContain(` ${p.x} ${p.y}`);
    expect(path).not.toContain("NaN");
  });
});

describe("privacy page", () => {
  it.each([
    ["nl", nl],
    ["en", en],
  ])("%s names everything we store, so the policy stays true", async (_, dict) => {
    const { SPLASH_KEY } = await import("@/lib/splash");
    const { LOCALE_COOKIE } = await import("@/lib/locale-cookie");
    const text = JSON.stringify(dict.privacy.sections);
    expect(text).toContain(SPLASH_KEY);
    expect(text).toContain(LOCALE_COOKIE);
    expect(text).toContain("{email}");
  });
});

describe("site address (sharing previews, sitemap)", () => {
  it("prefers the address set by hand", async () => {
    const { siteUrl } = await import("@/lib/site");
    expect(
      siteUrl({ NEXT_PUBLIC_SITE_URL: "https://tsippo.nl/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" }),
    ).toBe("https://tsippo.nl");
  });

  it("falls back to the Vercel production domain, never localhost on Vercel", async () => {
    const { siteUrl } = await import("@/lib/site");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "siporah.vercel.app" })).toBe(
      "https://siporah.vercel.app",
    );
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "", VERCEL_PROJECT_PRODUCTION_URL: "siporah.vercel.app" })).toBe(
      "https://siporah.vercel.app",
    );
  });

  it("uses the real domain on the live site, not the vercel.app address", async () => {
    const { siteUrl } = await import("@/lib/site");
    expect(
      siteUrl({ VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "siporah-beta.vercel.app" }),
    ).toBe("https://www.tsippo.com");
  });

  it("uses localhost on your own computer", async () => {
    const { siteUrl } = await import("@/lib/site");
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});
