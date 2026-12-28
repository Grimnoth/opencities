import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Store } from "./firestore.ts";

/**
 * "Tell me when my city is here." Someone asks, confirms from their inbox, and gets one email on the day the city goes live.
 * The database has a list for each step: `asked` (not confirmed yet), `waiting` (confirmed), `wanted` (how many wait for each city, without addresses) and `limits` (how often someone asked, under a code made from the address).
 */
export type Mail = { to: string; id: string; kind: "confirm" | "live" | "week"; city: string; language: string; /** Where its button leads. */ go: string; /** Takes them off the list, also with one click in the mail program. */ stop: string };
export type Desk = { store: Store; send: (m: Mail) => Promise<boolean>; secret: string; site: string; now: () => number };
export const DAY = 86_400_000, KEPT = 7 * DAY;
/** What someone asks for who wants the weekly email instead of one city. They are on a list of their own, `weekly`, until they leave it. */
export const WEEKLY = "weekly";
const listOf = (city: string) => (city === WEEKLY ? "weekly" : "waiting");
/** Weeks begin on Saturday, in UTC, the day OpenCities Weekly goes out. January 3, 1970 was one. */
export const weekOf = (now: number) => Math.floor((now - 2 * DAY) / (7 * DAY));
/** How often one connection may ask in an hour, one address may be written to in a day, and everybody together may ask in a day. */
export const LIMITS = { connection: 5, address: 3, all: 2000 };

const code = (secret: string, text: string) => createHmac("sha256", secret).update(text).digest("hex").slice(0, 32);
/** An address as people write it, or null when it can't be one. */
export const addressOf = (x: unknown) => { const a = typeof x === "string" ? x.trim() : ""; return a.length <= 254 && /^[^\s@<>"(),:;\\[\]]{1,64}@[^\s@<>"(),:;\\[\]]+\.[^\s@<>"(),:;\\[\].]{2,}$/.test(a) ? a : null; };
/** Whether the key of a link belongs to its id. */
export const fits = (secret: string, id: string, key: string) => /^[0-9a-f]{32}$/.test(id) && /^[0-9a-f]{32}$/.test(key) && timingSafeEqual(Buffer.from(key), Buffer.from(code(secret, `link ${id}`)));
const links = ({ secret, site }: Desk, id: string, city: string) => { const q = `w=${id}&k=${code(secret, `link ${id}`)}&c=${city}`; return { yes: `${site}/wish?${q}`, stop: `${site}/wish?${q}&stop=1`, post: `${site}/api/wishes/answer?w=${id}&k=${code(secret, `link ${id}`)}&stop=1` }; };

/** Keeps a request and sends the email that asks to confirm it. */
export async function ask(desk: Desk, { email, city, language, from }: { email: string; city: string; language: string; /** The connection it came from. Only a code made from it is kept, for a day. */ from: string }): Promise<"sent" | "often"> {
  const { store, secret } = desk, now = desk.now(), id = code(secret, `${email.toLowerCase()} ${city}`), day = Math.floor(now / DAY), hour = Math.floor(now / 3_600_000);
  const limit = async (what: string, most: number) => ((await store.commit([{ count: `limits/${code(secret, what)}`, by: 1, data: { at: now } }]))?.[0] ?? Infinity) <= most;
  if (!(await limit(`${from} ${hour}`, LIMITS.connection))) return "often";
  // Whoever asked for this city before hears the same answer, so nobody can find out who is on the list.
  if ((await store.get(`${listOf(city)}/${id}`)) || !(await limit(`${email.toLowerCase()} ${day}`, LIMITS.address))) return "sent";
  if (!(await limit(`all ${day}`, LIMITS.all))) return "often";
  await store.commit([{ add: `asked/${id}`, data: { email, city, language, at: now } }]);
  const { yes, stop } = links(desk, id, city);
  if (!(await desk.send({ to: email, id: `confirm/${id}/${day}`, kind: "confirm", city, language, go: yes, stop }))) throw new Error("The email could not be sent");
  return "sent";
}

/** What someone chose on the page that an email leads to. */
export async function answer({ store, now }: Desk, id: string, stop: boolean): Promise<"on" | "off" | "old"> {
  const [asked, waiting, weekly] = await Promise.all([store.get(`asked/${id}`), store.get(`waiting/${id}`), store.get(`weekly/${id}`)]);
  if (stop) {
    if (waiting) await store.commit([{ drop: `waiting/${id}` }, { count: `wanted/${waiting.city}`, by: -1 }]);
    if (weekly) await store.commit([{ drop: `weekly/${id}` }]);
    if (asked) await store.commit([{ drop: `asked/${id}` }]);
    return "off";
  }
  if (waiting || weekly) return "on";
  if (!asked) return "old";
  // Whoever joins gets the next one, not one about the days before.
  if (asked.city === WEEKLY) { await store.commit([{ drop: `asked/${id}` }, { add: `weekly/${id}`, data: { ...asked, sent: weekOf(now()) } }]); return "on"; }
  // A second press at the same moment changes nothing, because the first one took the request away.
  await store.commit([{ drop: `asked/${id}` }, { add: `waiting/${id}`, data: asked }, { count: `wanted/${asked.city}`, by: 1 }]);
  return "on";
}

/** The cities most people wait for. */
export const wanted = async ({ store }: Pick<Desk, "store">, most: number) => (await store.find("wanted", "n", "GREATER_THAN", 0, most, true)).map(({ id, data }) => ({ city: id, people: Number(data.n) }));

/** Writes to everybody whose city is here now, and takes each one off the list. `open` says where a city's streets are, once its page answers. */
export async function tell(desk: Desk, open: (city: string) => Promise<string | null>, most = 100) {
  const { store } = desk;
  let sent = 0;
  for (const { city } of await wanted(desk, 1000)) {
    const go = await open(city);
    if (!go) continue;
    for (const { id, data } of await store.find("waiting", "city", "EQUAL", city, most - sent)) {
      // An email that failed stays on the list for the next round. Its id keeps it from arriving twice.
      if (!(await desk.send({ to: String(data.email), id: `live/${id}`, kind: "live", city, language: String(data.language), go, stop: links(desk, id, city).stop }))) continue;
      await store.commit([{ drop: `waiting/${id}` }, { count: `wanted/${city}`, by: -1 }]);
      sent++;
    }
    if (sent >= most) break;
  }
  return sent;
}

/** Those who get this week's email at once and only once, also while sending is off. Only the database's owner can mark someone so, with `trial` 1. */
export const trials = ({ store }: Pick<Desk, "store">) => store.find("weekly", "trial", "EQUAL", 1, 5);
/** Sends this week's email to everybody who hasn't had it. `about` is the newest place it shows. */
export async function weeklies(desk: Desk, about: { city: string; go: string }, trial = false, most = 100) {
  const { store } = desk, week = weekOf(desk.now()), hour = Math.floor(desk.now() / 3_600_000);
  let sent = 0;
  for (const { id, data } of trial ? await trials(desk) : await store.find("weekly", "sent", "LESS_THAN", week, most)) {
    if (!(await desk.send({ to: String(data.email), id: trial ? `trial/${id}/${hour}` : `week/${id}/${week}`, kind: "week", city: about.city, language: String(data.language), go: about.go, stop: links(desk, id, WEEKLY).stop }))) continue;
    await store.commit([{ set: `weekly/${id}`, data: trial ? { trial: 0 } : { sent: week } }]);
    sent++;
  }
  return sent;
}

/** The secret that signs the links and makes codes from addresses. The site makes it the first time and keeps it in its database, so nobody ever sees or types it. */
export async function secretOf(store: Store) {
  const read = async () => (await store.get("own/secret"))?.is;
  const is = (await read()) ?? ((await store.commit([{ add: "own/secret", data: { is: randomBytes(32).toString("hex") } }])), await read());
  if (!is) throw new Error("The database has no secret");
  return String(is);
}

/** Whether nobody has started the round in this hour yet. Only the first one who asks hears yes. */
export const firstThisHour = async ({ store, now }: Pick<Desk, "store" | "now">) => (await store.commit([{ count: `limits/round-${Math.floor(now() / 3_600_000)}`, by: 1, data: { at: now() } }]))?.[0] === 1;

export type Totals = { weekly_subscribers: number; waiting_for_city: number };
/** Once a day in New York, how many confirmed entries each list has. Two numbers, and nothing about anyone. `send` says whether they arrived. If not, the next round tries again. */
export async function totals({ store, now }: Pick<Desk, "store" | "now">, send: (day: string, n: Totals) => Promise<boolean>) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", dateStyle: "short" }).format(now()), mark = `limits/totals-${day}`;
  if (!(await store.commit([{ add: mark, data: { at: now() } }]))) return false;
  let ok = false;
  try { const [weekly_subscribers, waiting_for_city] = await Promise.all([store.size("weekly"), store.size("waiting")]); ok = await send(day, { weekly_subscribers, waiting_for_city }); }
  finally { if (!ok) await store.commit([{ drop: mark }]); }
  return ok;
}

/** Deletes requests that nobody confirmed for 7 days, and yesterday's limits. */
export async function clean({ store, now }: Desk, most = 300) {
  let gone = 0;
  for (const [list, age] of [["asked", KEPT], ["limits", DAY]] as const) for (const { id } of await store.find(list, "at", "LESS_THAN", now() - age, most)) if (await store.commit([{ drop: `${list}/${id}` }])) gone++;
  return gone;
}
export const oneClick = (desk: Desk, id: string) => links(desk, id, "").post;
