import { type Data, type Store } from "./firestore.ts";
import { HEAVIEST, jpegIn, parse, type Report } from "./fix-it.ts";
import { type Base, DAY, HOUR, limitsOf } from "./limits.ts";

/**
 * The Fix-it cards that people sent. The database has a list for the cards, `fixits`, and one for their pictures, `fixpictures`, so reading the cards stays light.
 * How often a connection sent one is in `limits`, under a code made from it, for a day.
 */
export { DAY };
export const KEPT = 180 * DAY;
/** How many cards one connection may send in an hour, and everybody together in a day. */
export const LIMITS = { connection: 10, all: 200 };

const pack = ({ place, eye, marks, version }: Report, at: number): Data => ({ place, eye: JSON.stringify(eye), marks: JSON.stringify(marks), version, at });
const json = (x: unknown) => { try { return JSON.parse(String(x)) as unknown; } catch { return null; } };
/** Which places a card in the database may name. It was compared with the list when it came in. */
const LISTED = { has: (id: string) => /^[a-z]{2}\/[a-z0-9-]+$/.test(id) };

async function keep(base: Base, report: Report, picture: string, from: string): Promise<"sent" | "often"> {
  const { store } = base, now = base.now(), limits = limitsOf(base), card = `fixits/${report.id}`, drawn = `fixpictures/${report.id}`;
  const hour = `card ${from} ${Math.floor(now / HOUR)}`, day = `cards ${Math.floor(now / DAY)}`;
  if (await store.get(card)) return "sent";
  if (!(await limits.room(hour, LIMITS.connection)) || !(await limits.room(day, LIMITS.all))) return "often";
  // It counts before it is kept, so a card that is there stays there, and "sent" is always true. Many may come at once, and then this one can still be too many.
  if (!(await limits.take(hour, LIMITS.connection))) { await limits.back(hour); return "often"; }
  if (!(await limits.take(day, LIMITS.all))) { await limits.back(hour, day); return "often"; }
  // The same card may have arrived twice at the same moment. The other one is kept, and nothing counts twice.
  if (!(await store.commit([{ add: card, data: pack(report, now) }, { add: drawn, data: { picture, at: now } }]))) await limits.back(hour, day);
  return "sent";
}

/** Takes a card from our own page, and gives the number to answer with. `places` lists the ids of every place on the map. */
export async function receive(request: Request, base: Base | null, places: () => Promise<{ has(id: string): boolean }>): Promise<202 | 400 | 403 | 429 | 503> {
  if (!base) return 503;
  const most = HEAVIEST + 5000;
  // Only our own pages may send one, so another site can't do it in a visitor's name.
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin" || Number(request.headers.get("Content-Length") ?? 0) > most) return 403;
  const text = await request.text().catch(() => "");
  if (text.length > most) return 403;
  const body = json(text) as { report?: unknown; picture?: unknown } | null, picture = jpegIn(body?.picture), report = picture && parse(body?.report, await places());
  if (!picture || !report) return 400;
  return (await keep(base, report, picture, request.headers.get("x-real-ip") ?? "")) === "often" ? 429 : 202;
}

/** The newest cards, without their pictures. One that can't be read any more is left out. */
export async function newest(store: Pick<Store, "find">, most: number) {
  return (await store.find("fixits", "at", "GREATER_THAN", 0, most, true)).flatMap(({ id, data }) => { const report = parse({ ...data, id, eye: json(data.eye), marks: json(data.marks) }, LISTED); return report ? [{ report, at: Number(data.at) }] : []; });
}

/** Deletes cards after 180 days, with their pictures. */
export async function clean({ store, now }: Pick<Base, "store" | "now">, most = 300) {
  let gone = 0;
  for (const { id } of await store.find("fixits", "at", "LESS_THAN", now() - KEPT, most)) if (await store.commit([{ drop: `fixits/${id}` }, { drop: `fixpictures/${id}` }])) gone++;
  return gone;
}
