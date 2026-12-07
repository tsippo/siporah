"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";

type Props = {
  /** Where the ticket takes you: the books page of this site. */
  href: string;
  label: string;
  bonVoyage: string;
  opening: string;
};

// Timeline (ms)
const WIGGLE = 180;
const OVERLAY_AT = 420;
const GO_AT = 900;
const RESET_AT = 1900;

/**
 * The boarding pass stub. Clicking it tears the stub off, fades the page to
 * a "bon voyage" sky with Tsippo, then takes you to the books page.
 */
export default function TicketStub({ href, label, bonVoyage, opening }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "wiggle" | "torn">("idle");
  const [overlay, setOverlay] = useState(false);
  const timers = useRef<number[]>([]);

  // Next.js keeps the page alive in the background after navigating away; when
  // it hides, stop the timers and reset, so "Goede reis!" isn't still showing
  // when the visitor comes back.
  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      list.length = 0;
      setOverlay(false);
      setPhase("idle");
    };
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // keep normal behaviour for ctrl/cmd/shift/middle clicks and reduced motion
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (phase !== "idle") return;

    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    setPhase("wiggle");
    at(WIGGLE, () => setPhase("torn"));
    at(OVERLAY_AT, () => setOverlay(true));
    at(GO_AT, () => router.push(href));
    // only matters if the page didn't change (e.g. navigation failed)
    at(RESET_AT, () => {
      setOverlay(false);
      setPhase("idle");
    });
  };

  return (
    <div className={`pass-stub${phase !== "idle" ? ` is-${phase}` : ""}`}>
      <Link href={href} className="pass-cta" onClick={onClick}>
        {label} <span aria-hidden="true">→</span>
      </Link>

      {/* only exists after a click, so it is always rendered in the browser */}
      {phase !== "idle" &&
        createPortal(
          <div className={`voyage${overlay ? " is-shown" : ""}`} aria-hidden={!overlay}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="voyage-bird" src="/images/tsippo-flying.webp" alt="" width={180} height={150} />
            <p className="voyage-title">{bonVoyage}</p>
            <p className="voyage-text" role="status">
              {overlay ? opening : ""}
            </p>
          </div>,
          document.body,
        )}
    </div>
  );
}
