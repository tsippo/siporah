// Layout of the album map, in "stage" units: a 1536 × 1140 canvas.
// The Europe map sits at y = 60 inside it, so stop y = map y + 60.
export const STAGE_W = 1536;
export const STAGE_H = 1140;
export const MAP_TOP = 60;

/** The places on Tsippo's route, in travel order. */
export type StopId =
  | "norway"
  | "sweden"
  | "denmark"
  | "amsterdam"
  | "london"
  | "berlin"
  | "vienna"
  | "budapest"
  | "greece"
  | "rome"
  | "switzerland"
  | "paris"
  | "portugal"
  | "sevilla"
  | "tarifa"
  | "merjaZerga";

export type Stop = { id: StopId; x: number; y: number };

// Tsippo's flight, in order. Positions are the landmarks drawn on the map
// (stage units; map y + 60). Names per language: dictionary friends.stops.
export const stops: Stop[] = [
  { id: "norway", x: 713, y: 275 }, // Oslo opera house: where he starts
  { id: "sweden", x: 918, y: 236 }, // Stockholm city hall
  { id: "denmark", x: 797, y: 322 }, // Copenhagen tower
  { id: "amsterdam", x: 650, y: 372 },
  { id: "london", x: 500, y: 350 }, // Big Ben
  { id: "berlin", x: 832, y: 405 }, // Brandenburg Gate
  { id: "vienna", x: 897, y: 507 },
  { id: "budapest", x: 1025, y: 538 }, // Chain Bridge
  { id: "greece", x: 1120, y: 785 }, // Parthenon, Athens
  { id: "rome", x: 813, y: 673 }, // Colosseum
  { id: "switzerland", x: 715, y: 560 }, // Alps chalet, Bern
  { id: "paris", x: 570, y: 510 }, // Eiffel Tower
  { id: "portugal", x: 262, y: 700 }, // Belém tower, Lisbon
  { id: "sevilla", x: 365, y: 750 }, // Giralda
  { id: "tarifa", x: 348, y: 803 }, // southern tip of Spain
  { id: "merjaZerga", x: 290, y: 862 }, // Merja Zerga lagoon, Morocco: his family
];

/**
 * Number of a stop on the route, shown on its pin and postcard. The starting
 * point (Norway) is 0 and gets a start marker; the first destination is 1.
 */
export const stopNumber = (id: StopId) => stops.findIndex((s) => s.id === id);

/** The stops that have a postcard, in travel order: from the first destination
 *  (Stockholm) on. Norway is the starting point and has no card. */
export const POSTCARD_STOPS = [
  "sweden",
  "denmark",
  "amsterdam",
  "london",
  "berlin",
  "vienna",
  "budapest",
  "greece",
  "rome",
  "switzerland",
  "paris",
  "portugal",
  "sevilla",
  "tarifa",
] as const satisfies readonly StopId[];

export type PostcardId = (typeof POSTCARD_STOPS)[number];

/** Background colour behind each postcard picture. */
export const POSTCARD_TINT: Record<PostcardId, string> = {
  sweden: "#dcefee",
  denmark: "#fbe6d4",
  amsterdam: "#fdf0cf",
  london: "#dfe9f7",
  berlin: "#e4f2dc",
  vienna: "#efe4f4",
  budapest: "#fde4d6",
  greece: "#e0ecf8",
  rome: "#fdf0cf",
  switzerland: "#e2f1e4",
  paris: "#f6e2ea",
  portugal: "#dde8f8",
  sevilla: "#fde0de",
  tarifa: "#fbebd2",
};

/** The postcard that belongs to a stop (the last stop shares Tarifa's card;
 *  the starting point, Norway, has none). */
export const postcardFor = (id: StopId): PostcardId | null =>
  id === "merjaZerga"
    ? "tarifa"
    : (POSTCARD_STOPS as readonly StopId[]).includes(id)
      ? (id as PostcardId)
      : null;

/** A gently curving dashed route through all stops, in travel order. */
export function flightPath() {
  const pts = stops;
  return pts
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const a = pts[i - 1];
      const mx = (a.x + p.x) / 2;
      const my = (a.y + p.y) / 2;
      // bend each hop sideways so the route looks like a flight arc
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = 0.28 * len;
      return `Q ${mx + (dy / len) * bend} ${my - (dx / len) * bend} ${p.x} ${p.y}`;
    })
    .join(" ");
}
