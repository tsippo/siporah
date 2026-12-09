"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import {
  flightPath,
  MAP_TOP,
  POSTCARD_STOPS,
  POSTCARD_TINT,
  postcardFor,
  STAGE_H,
  STAGE_W,
  stopNumber,
  stops,
  type PostcardId,
  type StopId,
} from "./friends-data";
import { POSTCARD_IMAGES } from "@/lib/postcards";

type Item = { caption: string; greeting: string; text: string; alt: string };

export type FriendsText = {
  eyebrow: string;
  title: string;
  intro: string;
  hint: string;
  flipHint: string;
  signoff: string;
  mapAlt: string;
  prev: string;
  next: string;
  /** Address line on the back of a postcard, e.g. "Aan: jou!". */
  to: string;
  items: Record<PostcardId, Item>;
  /** Place names on the route, shown when hovering a pin. */
  stops: Record<StopId, string>;
};

const route = flightPath();

/** Full scenes are JPG/WebP; cut-out figures on a transparent background are PNG. */
const isScene = (src: string) => /\.(jpe?g|webp)$/i.test(src);

// Flying Tsippo on the route, in stage units
const BIRD_W = 128;
const BIRD_H = (BIRD_W * 300) / 360;
const LEG_SECONDS = 38; // one trip along the whole route; then he flies back
const START_DELAY_MS = 3400; // wait until the route has drawn itself

export default function FriendsAlbum({ t }: { t: FriendsText }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const birdRef = useRef<SVGGElement>(null);
  const rowRef = useRef<HTMLOListElement>(null);
  const [inView, setInView] = useState(false);
  const [flipped, setFlipped] = useState<PostcardId | null>(null);
  const [highlight, setHighlight] = useState<PostcardId | null>(null);

  // Draw the flight path the first time the map scrolls into view.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tsippo flies the route, turns around at the end and flies back.
  // Only runs while the map is on screen.
  useEffect(() => {
    const path = routeRef.current;
    const bird = birdRef.current;
    const stage = stageRef.current;
    if (!inView || !path || !bird || !stage) return;

    const len = path.getTotalLength();
    const place = (dist: number, forward: boolean, bob: number) => {
      const p = path.getPointAtLength(dist);
      const q = path.getPointAtLength(Math.min(len, Math.max(0, dist + (forward ? 6 : -6))));
      const goingLeft = q.x < p.x;
      let angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      if (goingLeft) angle -= 180;
      angle = ((angle + 540) % 360) - 180;
      const tilt = Math.max(-24, Math.min(24, angle));
      bird.setAttribute(
        "transform",
        `translate(${p.x.toFixed(1)} ${(p.y + bob).toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(${goingLeft ? -1 : 1} 1)`,
      );
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      place(0, true, 0);
      bird.classList.add("is-flying");
      return;
    }

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(stage);

    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    const startAt = last + START_DELAY_MS;
    const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = now - last;
      last = now;
      if (now < startAt || !visible || document.hidden) return;
      elapsed += dt;
      const leg = elapsed / 1000 / LEG_SECONDS;
      const forward = Math.floor(leg) % 2 === 0;
      const t = leg % 1;
      const along = forward ? ease(t) : 1 - ease(t);
      place(along * len, forward, Math.sin(now / 260) * 5);
      bird.classList.add("is-flying");
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [inView]);

  // Clear the "you are here" glow on a card a moment after jumping to it.
  useEffect(() => {
    if (!highlight) return;
    const id = window.setTimeout(() => setHighlight(null), 1600);
    return () => window.clearTimeout(id);
  }, [highlight]);

  const smooth = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  /** Scroll the postcard row (and, if needed, the page) to a card. */
  const showCard = (id: PostcardId) => {
    const row = rowRef.current;
    const card = document.getElementById(`postcard-${id}`);
    if (!row || !card) return;
    row.scrollTo({
      left: card.offsetLeft - (row.clientWidth - card.clientWidth) / 2,
      behavior: smooth(),
    });
    row.scrollIntoView({ behavior: smooth(), block: "nearest" });
    setHighlight(id);
  };

  const onPin = (e: MouseEvent, id: PostcardId) => {
    e.preventDefault();
    showCard(id);
  };

  const page = (dir: 1 | -1) => {
    const row = rowRef.current;
    if (!row) return;
    row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: smooth() });
  };

  return (
    <section id="avonturen" className="album">
      <div className="album-head">
        <Image
          className="album-sketch"
          src="/images/tsippo-sketch.png"
          alt=""
          width={374}
          height={500}
        />
        <span className="album-bubble">{t.hint}</span>
        <p className="album-eyebrow">{t.eyebrow}</p>
        <h2>{t.title}</h2>
        <p className="album-intro">{t.intro}</p>
        <Image
          className="album-flock"
          src="/images/flock.png"
          alt=""
          width={1200}
          height={400}
          sizes="(max-width: 820px) 200px, 260px"
        />
      </div>

      <div ref={stageRef} className={`album-stage${inView ? " is-in-view" : ""}`}>
        <div className="album-canvas">
          <Image
            className="album-map"
            src="/images/europe-map.png"
            alt={t.mapAlt}
            width={1536}
            height={1024}
            sizes="(max-width: 820px) 100vw, 1200px"
            style={{ top: `${(MAP_TOP / STAGE_H) * 100}%` }}
          />

          <svg className="album-lines" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
            <defs>
              {/* a solid stroke that "draws" over the dashed route */}
              <mask id="route-reveal" maskUnits="userSpaceOnUse">
                <path
                  className="route-draw"
                  d={route}
                  pathLength={1}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={14}
                />
              </mask>
            </defs>

            <path ref={routeRef} className="route" d={route} mask="url(#route-reveal)" aria-hidden="true" />

            {/* every pin links to its postcard in the row below */}
            {stops.map((s, i) => {
              const card = postcardFor(s.id);
              // the starting point gets a star instead of a number
              const mark = i === 0 ? "★" : String(i);
              const name = i === 0 ? t.stops[s.id] : `${i}. ${t.stops[s.id]}`;
              // no hover tooltip: the name is only read out by screen readers
              const pin = (
                <>
                  <circle className="pin-pulse" r={18} />
                  <circle className="pin-dot" r={15} />
                  <text className={`pin-num${i === 0 ? " is-start" : ""}`} y={5.5} aria-hidden="true">
                    {mark}
                  </text>
                </>
              );
              return card ? (
                <a
                  key={s.id}
                  href={`#postcard-${card}`}
                  className="album-pin-link"
                  aria-label={name}
                  onClick={(e) => onPin(e, card)}
                >
                  <g className="album-pin" transform={`translate(${s.x} ${s.y})`}>
                    {pin}
                  </g>
                </a>
              ) : (
                <g
                  key={s.id}
                  className="album-pin"
                  transform={`translate(${s.x} ${s.y})`}
                  role="img"
                  aria-label={name}
                >
                  {pin}
                </g>
              );
            })}
          </svg>

          {/* Tsippo gets his own layer on top */}
          <svg className="album-flyer" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
            <g ref={birdRef} className="route-bird">
              {/* scaled up on phones via CSS, around the bird's anchor point */}
              <g className="route-bird-art">
                <image
                  href="/images/tsippo-flying.webp"
                  x={-BIRD_W / 2}
                  y={-BIRD_H * 0.62}
                  width={BIRD_W}
                  height={BIRD_H}
                />
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* the postcards, in travel order: swipe or use the arrows */}
      <div className="postcards">
        <button type="button" className="postcards-nav is-prev" onClick={() => page(-1)}>
          <span aria-hidden="true">←</span>
          <span className="sr-only">{t.prev}</span>
        </button>

        <ol ref={rowRef} className="postcard-row">
          {POSTCARD_STOPS.map((id) => {
            const item = t.items[id];
            const n = stopNumber(id);
            const image = POSTCARD_IMAGES[id];
            const isFlipped = flipped === id;
            return (
              <li
                key={id}
                id={`postcard-${id}`}
                className={`postcard-slot${highlight === id ? " is-highlight" : ""}`}
                style={{ "--tint": POSTCARD_TINT[id] } as CSSProperties}
              >
                <button
                  type="button"
                  className={`postcard${isFlipped ? " is-flipped" : ""}`}
                  aria-pressed={isFlipped}
                  aria-label={`${n}. ${item.caption}. ${isFlipped ? `${item.greeting} ${item.text}` : t.flipHint}`}
                  onClick={() => setFlipped(isFlipped ? null : id)}
                >
                  <span className="postcard-inner">
                    {/* front: the picture */}
                    <span className="postcard-face postcard-front">
                      {image ? (
                        <Image
                          src={image}
                          alt={item.alt}
                          fill
                          sizes="(max-width: 820px) 80vw, 420px"
                          // a full scene (photo/JPG) fills the card; a cut-out figure (PNG) floats on the colour
                          className={`postcard-picture${isScene(image) ? " is-scene" : ""}`}
                        />
                      ) : (
                        // no drawing yet: Tsippo's sketch on a watercolour wash
                        <span className="postcard-placeholder">
                          <Image src="/images/tsippo-sketch.png" alt="" width={374} height={500} sizes="120px" />
                        </span>
                      )}
                      <span className="postcard-label">
                        <span className="postcard-num">{n}</span>
                        {item.caption}
                      </span>
                    </span>

                    {/* back: the message, with a stamp in the top right corner */}
                    <span className="postcard-face postcard-back" aria-hidden="true">
                      <span className="postcard-stamp">
                        <span className="postcard-stamp-art">
                          {image ? (
                            <Image src={image} alt="" fill sizes="70px" className="postcard-picture" />
                          ) : (
                            <span className="postcard-stamp-num">{n}</span>
                          )}
                        </span>
                      </span>
                      <span className="postcard-postmark" />
                      <span className="postcard-message">
                        <span className="postcard-greeting">{item.greeting}</span>
                        <span className="postcard-text">{item.text}</span>
                        <span className="postcard-sign">{t.signoff}</span>
                      </span>
                      <span className="postcard-address">{t.to}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <button type="button" className="postcards-nav is-next" onClick={() => page(1)}>
          <span aria-hidden="true">→</span>
          <span className="sr-only">{t.next}</span>
        </button>
      </div>
    </section>
  );
}
