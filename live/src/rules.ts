import { type PaintName, PAINTS, SEATS, shared, type Seen, seenOf, SEEN } from "opencities/kit";

/** Who someone can be, and what they can wear. People come in the hoodie, so only the other outfits are named, as in "a+astronaut". */
export const PEOPLE = ["a", "b", "c", "d", "e", "f", "g", "h", "i"], OUTFITS = ["hoodie", "hero", "aviator", "astronaut"] as const;
/** Everything people can say to each other. The first eight have keys of their own. Add new ones at the end, because they are sent by number. */
export const EMOJI = [
  "👋", "❤️", "😂", "😮", "👍", "🎉", "📸", "👉",
  "😀", "😊", "😍", "🥰", "😎", "🤩", "🥳", "😜",
  "🤔", "🙃", "😴", "🥱", "😅", "😭", "🥺", "😱",
  "🤯", "🥶", "🥵", "🤗", "🫡", "🤝", "👏", "🙌",
  "🙏", "💪", "✌️", "🤞", "👌", "🤙", "👆", "👇",
  "👈", "👀", "💯", "🔥", "✨", "⭐", "🌈", "☀️",
  "🌙", "❄️", "🌧️", "🌸", "🌳", "⛰️", "🌊", "🏙️",
  "🌉", "🗽", "🗼", "🏠", "🚀", "🚗", "🚲", "✈️",
  "☕", "🍕", "🍜", "🍦", "🎂", "🎵", "⚽", "🐶",
] as const;

/** How many names there are to choose from. Every language has its own list, and only the number of a name is sent, so nobody can write one. */
export const NAMES = 100;
/** The most people on one map. Whoever comes next roams alone until someone leaves. */
export const FULL = 50;
/** The most avatars from one browser, on all maps together: two windows side by side, and no more. */
export const EACH = 2;
/** The most people from one internet address, on all maps together. A whole school shares one address, so this only stops a flood. */
export const CROWD = 100;
/** The random id that a browser made for itself and keeps, from an address such as `?d=0123…`: 32 hex digits, or null for anything else. It says nothing about the person or the device. */
export const deviceIn = (search: string) => { const d = new URLSearchParams(search).get("d"); return d !== null && /^[0-9a-f]{32}$/.test(d) ? d : null; };
/** The part of an internet address that belongs to one home or office. With IPv6 that is the first half, because each home has the rest to itself. */
export function homeOf(ip: string) {
  if (!ip.includes(":")) return ip;
  const [a, b] = ip.toLowerCase().split("::"), front = a ? a.split(":") : [], back = b ? b.split(":") : [];
  const all = b === undefined ? front : [...front, ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
/** The server closes a connection with this when it was sent too much. */
export const FLOOD = 4002;
/** A message is never longer than this. */
export const LONGEST = 512;

/** Where someone is on Earth, in degrees and in meters above the sea, which way they face, and how they get around. */
export type Spot = { lat: number; lon: number; y: number; turn: number; /** Off the ground. */ air: boolean; /** Held up by something, instead of falling. */ hover: boolean; way: Seen; coat: PaintName };
export type Packed = readonly [lat: number, lon: number, y: number, turn: number, up: number, way: string, coat: string];
/** What two people on one ride share, so they find each other again on the next map. It names nobody. */
export type Ticket = { key: string; /** Whether this is the one who drives. */ drives: boolean };
/** Asking someone for a ride, offering one, the answer, getting off or dropping someone off, and telling riders which map comes next. */
export type Ride = { t: "ride"; do: "ask" | "offer" | "yes" | "no"; to: string } | { t: "ride"; do: "off"; to?: string } | { t: "ride"; do: "go"; map: string };
/** How long an invitation to a private room lets new people in, and how long someone who came in can come back, as after a lost connection or on the next map. In milliseconds. */
export const LASTS = 600_000, STAYS = 12 * 3_600_000;
export type Said = { /** A new invitation to this private room: 16 random hex digits that the link carries. */ t: "pass"; pass: string } | { t: "join"; avatar: string; /** The number of a name, if they chose one. */ name?: number; ride?: Ticket } | { t: "at"; at: Packed } | { t: "emoji"; n: number } | Ride;
/** Whose ride someone is on, and in which seat. The one who drives has seat 0. */
export type Riding = { on?: string; seat?: number };
export type Heard =
  | { /** The invitation to this private room has ended, or there was none. */ t: "ended" }
  | { t: "hello"; /** The id that others know this person by, until they leave. */ me: string; /** Lets whoever came with an invitation come back to this private room later. */ stay?: string; people: ({ id: string; avatar: string; name?: number; at: Packed } & Riding)[] }
  | { /** Someone asks for a ride, offers one, or says no. */ t: "ride"; do: "ask" | "offer" | "no"; id: string }
  | { /** The one who drives goes on to this map. */ t: "ride"; do: "go"; id: string; map: string }
  | ({ /** Someone got on a ride, or off it when `on` is missing. */ t: "on"; id: string } & Riding)
  | { /** Only for the people on one ride. */ t: "key"; key: string }
  | { /** No free place here now. */ t: "full" }
  | { t: "at"; id: string; at: Packed; /** Only the first time, and so is the name. */ avatar?: string; name?: number }
  | { t: "emoji"; id: string; n: number }
  | { t: "gone"; id: string };

const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;
export const pack = (s: Spot): Packed => [round(s.lat, 7), round(s.lon, 7), round(s.y, 2), round(Math.atan2(Math.sin(s.turn), Math.cos(s.turn)), 2), Number(s.air) + 2 * Number(s.hover), s.way, s.coat];
export const unpack = ([lat, lon, y, turn, up, way, coat]: Packed): Spot => ({ lat, lon, y, turn, air: (up & 1) > 0, hover: (up & 2) > 0, way: seenOf(way), coat: Object.hasOwn(PAINTS, coat) ? (coat as PaintName) : "red" });
/** How far apart two people are, in meters. */
export const apart = (a: Packed, b: Packed) => Math.hypot((a[0] - b[0]) * 111_320, (a[1] - b[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180), a[2] - b[2]);
/** How close two people must be to share a ride. They move while the question is on its way, so it is generous. */
export const NEAR = 80;
/** How long a question waits for its answer, in milliseconds. */
export const PATIENCE = 30_000;
/** How many can come along on what someone rides: none on foot. */
export const roomOn = (at: Packed) => (shared(at[5]) ? SEATS[at[5]] - 1 : 0);
/** Where everybody sits after the driver changes rides, from the seats they had: the first ones stay, and null is for whoever no longer fits. */
export const reseat = (seats: number[], room: number) => { const order = [...seats].sort((a, b) => a - b); return seats.map((s) => { if (s <= room) return s; const free = Array.from({ length: room }, (_, i) => i + 1).filter((n) => !seats.includes(n)); return free[order.filter((o) => o > room).indexOf(s)] ?? null; }); };
/** A new ticket for the people on one ride. */
export const ticket = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
const isTicket = (v: unknown): v is Ticket => Boolean(v) && typeof v === "object" && typeof (v as Ticket).key === "string" && /^[0-9a-f]{16}$/.test((v as Ticket).key) && typeof (v as Ticket).drives === "boolean";

/** Ways that are gone. A page opened before they went may still name one, and that person is then on foot for everybody else. */
const GONE: unknown[] = ["saucer", "jetpack", "balloons", "bird", "broom"];
const within = (v: unknown, least: number, most: number): v is number => typeof v === "number" && v >= least && v <= most;
export const isAvatar = (v: unknown): v is string => {
  if (typeof v !== "string") return false;
  const [person, outfit, more] = v.split("+");
  return more === undefined && PEOPLE.includes(person) && (outfit === undefined || (outfit !== "hoodie" && (OUTFITS as readonly string[]).includes(outfit)));
};
export const isName = (v: unknown): v is number => Number.isInteger(v) && within(v, 0, NAMES - 1);
const isSpot = (v: unknown): v is Packed => Array.isArray(v) && v.length === 7
  && within(v[0], -90, 90) && within(v[1], -180, 180) && within(v[2], -1000, 20_000) && within(v[3], -4, 4) && Number.isInteger(v[4]) && within(v[4], 0, 3)
  && ((SEEN as readonly unknown[]).includes(v[5]) || GONE.includes(v[5])) && typeof v[6] === "string" && Object.hasOwn(PAINTS, v[6]);

/** What a browser said, or null for anything it shouldn't. Only the parts we know are kept, so nobody can pass words along. */
export function read(text: unknown): Said | null {
  if (typeof text !== "string" || text.length > LONGEST) return null;
  let m: Record<string, unknown> | null;
  try { m = JSON.parse(text); } catch { return null; }
  if (!m || typeof m !== "object") return null;
  if (m.t === "join" && isAvatar(m.avatar)) return { t: "join", avatar: m.avatar, ...(isName(m.name) && { name: m.name }), ...(isTicket(m.ride) && { ride: { key: m.ride.key, drives: m.ride.drives } }) };
  if (m.t === "pass" && isPass(m.pass)) return { t: "pass", pass: m.pass };
  if (m.t === "ride") {
    if ((m.do === "ask" || m.do === "offer" || m.do === "yes" || m.do === "no") && isId(m.to)) return { t: "ride", do: m.do, to: m.to };
    if (m.do === "off") return { t: "ride", do: "off", ...(isId(m.to) && { to: m.to }) };
    if (m.do === "go" && typeof m.map === "string" && roomIn(`/${m.map}`) === m.map && !m.map.includes("~")) return { t: "ride", do: "go", map: m.map };
    return null;
  }
  if (m.t === "at" && isSpot(m.at)) return { t: "at", at: [m.at[0], m.at[1], m.at[2], m.at[3], m.at[4], seenOf(m.at[5]), m.at[6]] };
  if (m.t === "emoji" && Number.isInteger(m.n) && within(m.n, 0, EMOJI.length - 1)) return { t: "emoji", n: m.n };
  return null;
}

/**
 * The room in an address such as /us/new-york. A road between two cities is a map too, such as connector/bay-bridge.
 * A private room has a code after the map, as in /us/new-york~0k3n8s2d9f4g7h1j. Only people who were given the code find it.
 */
export const roomIn = (path: string) => /^\/((?:[a-z]{2}|connector)\/[a-z0-9-]{1,80}(?:~[a-z0-9]{16})?)$/.exec(path)?.[1] ?? null;
/** Whether a room is private, which nobody counts or lists. */
export const hidden = (room: string) => room.includes("~");
/** A new code for a private room: 16 letters and digits, which nobody can guess. */
export const roomCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
export const isRoomCode = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{16}$/.test(v);
export const isPass = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{16}$/.test(v);
/**
 * The room that belongs to a secret code. Its owner keeps the code and shows it to come in, and everybody else sees only the room, which leads back to no code.
 * So nobody gets into a private room with its name alone: they need an invitation that is still good.
 */
export const roomFor = async (code: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`room ${code}`)))].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
/** What someone shows to get into a private room: the owner's code `k`, an invitation `p`, or what they got when they came in before, `s`. */
export const keysIn = (search: string) => { const q = new URLSearchParams(search), k = q.get("k"), p = q.get("p"), s = q.get("s"); return { ...(isRoomCode(k) && { k }), ...(isPass(p) && { p }), ...(isPass(s) && { s }) }; };
/** The invitations or returns that are still good, with room for one more: the oldest go first. */
export const fresh = (all: Record<string, number>, lasts: number, most: number, now: number) => Object.fromEntries(Object.entries(all).filter(([, at]) => now - at < lasts).sort((a, b) => b[1] - a[1]).slice(0, most - 1));

/** What one person may send: 8 steps, 1 emoji and 2 words about a ride or an invitation a second. The rest is left out, and someone who keeps going is a flood. */
export function limits() {
  let since = 0, steps = 0, rides = 0, all = 0, said = -Infinity, bad = 0;
  return (kind: Said["t"] | null, now: number): "ok" | "skip" | "flood" => {
    if (now - since >= 1000) { bad = all > 20 ? bad + 1 : 0; since = now; steps = rides = all = 0; }
    all++;
    if (all > 100 || (all > 20 && bad >= 3)) return "flood";
    if (kind === null) return "skip";
    if (kind === "at") return ++steps > 8 ? "skip" : "ok";
    if (kind === "ride" || kind === "pass") return ++rides > 2 ? "skip" : "ok";
    if (kind === "emoji") { if (now - said < 1000) return "skip"; said = now; }
    return "ok";
  };
}
