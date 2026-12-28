/** What there is to ride. The coupe is the car, and comes in each of the paints. */
export const RIDES = ["coupe", "bike", "carpet", "duck", "tub"] as const;
export type RideName = (typeof RIDES)[number];
export const PAINTS = { red: "#a5160f", blue: "#12408f", yellow: "#d8a50d", green: "#1d6b3a", white: "#e6e6e3", black: "#16171a" } as const;
export type PaintName = keyof typeof PAINTS;
/** What someone can choose to fly with. Without it they fly with the jetpack, which is no choice: it shows by itself in the air. */
export const GEAR = ["cloud"] as const;
export type GearName = (typeof GEAR)[number];
/** What a body can have on. */
export type Worn = GearName | "jetpack";
/** How many people fit, with whoever drives. Everything that can be chosen takes someone along. */
export const SEATS = { coupe: 4, bike: 2, carpet: 2, duck: 2, tub: 2, cloud: 2 } as const;
/** Whether others can come along on it. */
export const shared = (way: unknown): way is keyof typeof SEATS => typeof way === "string" && Object.hasOwn(SEATS, way);
/** Every way to get around, in one list. */
export const WAYS = ["walk", ...RIDES, ...GEAR] as const;
export type Way = (typeof WAYS)[number];
/** What others can also see them do, in a park under snow: ski, or roll along in a snowball after a fall. */
export const SNOW = ["ski", "snowball"] as const;
/** Every way someone can be seen to get around. */
export const SEEN = [...WAYS, ...SNOW] as const;
export type Seen = (typeof SEEN)[number];

export const isRide = (way: Seen): way is RideName => (RIDES as readonly string[]).includes(way);
/** A way that this version knows, or on foot for one from an older or newer version. */
export const wayOf = (way: unknown): Way => ((WAYS as readonly unknown[]).includes(way) ? (way as Way) : "walk");
export const seenOf = (way: unknown): Seen => ((SEEN as readonly unknown[]).includes(way) ? (way as Seen) : "walk");
export const isGear = (way: Seen): way is GearName => (GEAR as readonly string[]).includes(way);
