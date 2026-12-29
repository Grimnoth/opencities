import { inviteLink } from "./invite.ts";
import { pathOf } from "./language.ts";

/**
 * The Fix-it card: a picture of the map with up to three marks on it, for the maintainers.
 * It is its own file, so the page, the server and the script read a card in the same way. Nothing on a card is typed.
 */
export const TAGS = ["broken", "shape", "place", "missing", "unreal", "name", "other"] as const;
export type Tag = (typeof TAGS)[number];
/** How many marks a card can have, and how long its picture may be, as text. */
export const MOST = 3, HEAVIEST = 700_000;
/** `x` and `y` count in thousandths of the picture. `on` is the map id of what is there, or empty. */
export type Mark = { tag: Tag; x: number; y: number; on: string; lat: number; lon: number };
export type Report = {
  /** Made once for each card in the browser, so a card that is sent twice is kept once. */
  id: string; place: string;
  /** Where the picture was taken from, as in an invitation. */
  eye: { lat: number; lon: number; y: number; facing: number; tilt: number };
  marks: Mark[];
  /** Which version of the site it was, or empty where nobody knows. */
  version: string;
};
/** Map ids as OpenStreetMap has them. */
export const MAP_ID = /^[wrn]\d{1,15}$/;

const within = (x: unknown, least: number, most: number): x is number => typeof x === "number" && x >= least && x <= most;
const step = (x: unknown): x is number => within(x, 0, 1000) && Number.isInteger(x);
const like = (x: unknown, shape: RegExp): x is string => typeof x === "string" && shape.test(x);
const fields = (x: unknown) => (x && typeof x === "object" ? x : {}) as Record<string, unknown>;

/** Reads a card that anyone may have sent, or gives null. Whatever a card doesn't have is left out. */
export function parse(sent: unknown, places: { has(id: string): boolean }): Report | null {
  const { id, place, eye, marks, version } = fields(sent), { lat, lon, y, facing, tilt } = fields(eye);
  if (!like(id, /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/) || typeof place !== "string" || !places.has(place) || !like(version, /^([0-9a-f]{40})?$/)) return null;
  if (!within(lat, -90, 90) || !within(lon, -180, 180) || !within(y, -1000, 100_000) || !within(facing, -4, 4) || !within(tilt, -2, 2)) return null;
  if (!Array.isArray(marks) || !marks.length || marks.length > MOST) return null;
  const read: Mark[] = [];
  for (const m of marks) {
    const { tag, x, y, on, lat, lon } = fields(m);
    if (!TAGS.includes(tag as Tag) || !step(x) || !step(y) || (on !== "" && !like(on, MAP_ID)) || !within(lat, -90, 90) || !within(lon, -180, 180)) return null;
    read.push({ tag: tag as Tag, x, y, on, lat, lon });
  }
  return { id, place, eye: { lat, lon, y, facing, tilt }, marks: read, version };
}
/** The picture of a card as base64, or null when it isn't a JPEG or too large. Every JPEG begins with the same three bytes and ends with the same two, so one that was cut off is none. Nobody looks at what is between them. */
export const jpegIn = (x: unknown) => (typeof x === "string" && x.length <= HEAVIEST && x.length > 4 && x.length % 4 === 0 && x.startsWith("/9j/") && /^[A-Za-z0-9+/]+={0,2}$/.test(x) && atob(x.slice(-8)).endsWith("\xff\xd9") ? x : null);

/** The link that brings someone to where a card's picture was taken. An invitation ends at 20 km up. */
export const linkOf = (site: string, { place, eye }: Pick<Report, "place" | "eye">) => inviteLink(`${site}${pathOf(place)}`, { at: [eye.lat, eye.lon], y: Math.min(20_000, eye.y), facing: eye.facing }, null);
