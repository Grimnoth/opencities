import { readFile, stat } from "node:fs/promises";
import { request as plain } from "node:http";
import { request as secure } from "node:https";
import { join } from "node:path";

/** What `site/scripts/postcard.mjs` writes for each postcard, as `<number>.<version>.json` beside `<number>.<version>.jpg`, and again as `<number>.json`, which names the newest. Versioned files never change, so a card's address always means one picture. */
export type About = { /** The place pictured. */ place: string; /** The credit line that the map showed, which the card prints in full. */ credit: string; /** The certificate's headline, subtitle and subject when it was taken. A postcard shows only while all three are the same. */ title: string; made: string; subject: string; /** When it was taken, such as 2026-12-29T01:02:03Z. It names the version. */ taken: string };
export type Postcard = About & { version: string };
/** The words that a postcard must match. */
export type Words = { path: string; title: string; made: string; shows?: { place: string; work?: string } | { places: string[] } };

const PLACE = /^[a-z]{2}\/[a-z0-9-]+$/, TAKEN = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/, VERSION = /^\d{14}$/;
const text = (s: unknown, most: number): s is string => typeof s === "string" && !!s && s.length <= most;

/** The map's own part of every credit, which each card prints in full. */
export const OSM = "© OpenStreetMap contributors";
/** Only a postcard that says exactly what it shows, with a credit that names OpenCities and OpenStreetMap, counts. */
export function aboutOf(said: unknown): About | null {
  const a = said as Partial<About> | null;
  if (!a || typeof a !== "object" || typeof a.place !== "string" || !PLACE.test(a.place)) return null;
  if (typeof a.credit !== "string" || !a.credit.startsWith("OpenCities") || !a.credit.split(" | ").includes(OSM) || a.credit.length > 1500 || /[<>\n\r]/.test(a.credit)) return null;
  if (!text(a.title, 200) || !text(a.made, 300) || !text(a.subject, 300) || typeof a.taken !== "string" || !TAKEN.test(a.taken)) return null;
  return { place: a.place, credit: a.credit, title: a.title, made: a.made, subject: a.subject, taken: a.taken };
}

/** What a certificate's picture is of: one work's file, or one place. Null when no one picture can show it. */
export const subjectOf = (shows: Words["shows"]) => (shows && "place" in shows ? (shows.work ?? shows.place) : null);
export const versionOf = (taken: string) => taken.replace(/\D/g, "").slice(0, 14);

/** The most a postcard's files may weigh. A larger one isn't a postcard, and `site/scripts/postcard.mjs` sends none. */
export const MOST = { json: 16_000, jpg: 3_000_000 };
class TooLarge extends Error { constructor() { super("the file is too large"); } }
/** One file from storage, read with Node's own client rather than fetch, so that Next.js keeps no copy of its own: the time limit and the size limit hold to the last byte, and a larger file is never read to its end.
 * Follows up to three redirects, within the same limits, and only on storage's own origin, so a redirect can't lead to another server, plain http or a private address. The body only for 200; any other answer is given with its status. */
function get(url: string, most: number, signal: AbortSignal, hops = 3): Promise<{ status: number; body: Buffer | null }> {
  return new Promise((done, fail) => {
    const ask = (url.startsWith("https:") ? secure : plain)(url, { signal, headers: { "accept-encoding": "identity" } }, (r) => {
      const status = r.statusCode ?? 0, to = r.headers.location;
      if ([301, 302, 303, 307, 308].includes(status) && to && hops > 0) {
        r.destroy();
        let next: URL;
        try { next = new URL(to, url); } catch { return done({ status, body: null }); }
        if (next.origin !== new URL(url).origin) return done({ status, body: null });
        return get(next.href, most, signal, hops - 1).then(done, fail);
      }
      if (status !== 200) { r.destroy(); return done({ status, body: null }); }
      if (Number(r.headers["content-length"]) > most) { r.destroy(); return fail(new TooLarge()); }
      const parts: Buffer[] = [];
      let size = 0;
      r.on("data", (b: Buffer) => { if ((size += b.length) > most) { r.destroy(); fail(new TooLarge()); } else parts.push(b); });
      r.on("end", () => done({ status, body: Buffer.concat(parts) }));
      r.on("error", fail);
      r.on("close", () => { if (!r.complete) fail(signal.aborted ? signal.reason : new Error("storage stopped sending")); });
    });
    ask.on("error", fail);
    ask.end();
  });
}

/** Where postcards are: file storage when POSTCARDS_URL is set, else `public/postcards`, which is empty in the repository. So forks and local copies need no keys and show what they showed before.
 * Null when the file isn't there (404). When it is too large, or storage answers anything else, fails, or is slower than `wait`, `strict` throws, so that what is drawn instead isn't kept under a postcard's address; without `strict` that is null too. */
async function read(name: string, { strict = false, wait = 1500, signal }: { strict?: boolean; wait?: number; signal?: AbortSignal } = {}): Promise<Buffer | null> {
  const from = process.env.POSTCARDS_URL, most = name.endsWith(".jpg") ? MOST.jpg : MOST.json;
  try {
    if (!from) {
      const at = join(/*turbopackIgnore: true*/ process.cwd(), "public/postcards", name), size = await stat(at).then((s) => s.size, () => null);
      if (size === null) return null;
      const body = size > most ? null : await readFile(at).catch(() => null);
      if (body && body.length <= most) return body;
      if (strict) throw new TooLarge();
      return null;
    }
    const r = await get(`${from.replace(/\/$/, "")}/${name}`, most, signal ? AbortSignal.any([AbortSignal.timeout(wait), signal]) : AbortSignal.timeout(wait));
    if (r.status === 404) return null;
    if (r.status !== 200) throw new Error(`storage answered ${r.status} for ${name}`);
    return r.body;
  } catch (e) { if (!strict) return null; throw e; }
}

const numberOf = (path: string) => path.match(/^[^/]+\/(\d{1,7})$/)?.[1];

/** A postcard of these words, from one of its files: the newest when `version` is null. Null when there is none, or when the words changed since it was taken, because a picture of something the words don't name would say the wrong thing.
 * The page asks without `strict`, and waits at most `wait`: when storage is slow, it shows today's card. */
export async function postcardOf(work: Words, version: string | null = null, strict = false, how: { wait?: number; signal?: AbortSignal } = {}): Promise<Postcard | null> {
  const number = numberOf(work.path), subject = subjectOf(work.shows), place = work.shows && "place" in work.shows ? work.shows.place : null;
  if (!number || !subject || (version !== null && !VERSION.test(version))) return null;
  const said = await read(version ? `${number}.${version}.json` : `${number}.json`, { strict, ...how });
  let about: About | null = null;
  try { about = aboutOf(JSON.parse(said?.toString("utf8") ?? "null")); } catch { /* Not a postcard. */ }
  // At a postcard's own address, a file that is there but isn't a postcard is an error, not a postcard that is gone.
  if (said && !about && strict) throw new Error(`${number}.${version}.json isn't a postcard`);
  const found = about && versionOf(about.taken);
  // A file that says it was taken at another time than its name says is broken, not gone.
  if (about && version && found !== version && strict) throw new Error(`${number}.${version}.json says it was taken at ${found}`);
  if (!about || !found || about.place !== place || about.title !== work.title || about.made !== work.made || about.subject !== subject) return null;
  return version && found !== version ? null : { ...about, version: found };
}

/** A postcard's picture, which never changes. Null when it isn't there. */
export const pictureOf = (path: string, version: string, strict = false, how: { wait?: number; signal?: AbortSignal } = {}) => read(`${numberOf(path)}.${version}.jpg`, { strict, wait: 3000, ...how });

/** A postcard with its picture, for a card's address that names its version: null when it is gone or the words changed, so today's card is right there.
 * When storage fails or is slow, it asks once more, and then throws, all within `within` milliseconds, so that nothing is kept under the postcard's address and the next visitor asks again. */
export async function loadPostcard(work: Words, version: string, within = 6000): Promise<(Postcard & { shot: Buffer }) | null> {
  const signal = AbortSignal.timeout(within), once = async () => {
    signal.throwIfAborted();
    const card = await postcardOf(work, version, true, { wait: 2000, signal });
    const shot = card && (await pictureOf(work.path, card.version, true, { signal }));
    return card && shot ? { ...card, shot } : null;
  };
  return once().catch(() => once());
}

/** The card's address after `/certificates/`. With a postcard it names its version, so that sites which keep a shared card for weeks fetch the new one. */
export const cardPath = (path: string, postcard: Pick<Postcard, "version"> | null) => `${path}${postcard ? `.p${postcard.version}` : ""}.jpg`;

/** Reads a card's address: its certificate's path and the version of the postcard it was made with, if any. */
export function readCardPath(file: string): { path: string; version: string | null } | null {
  const m = file.match(/^(.+?)(?:\.p(\d{14}))?\.jpg$/);
  return m ? { path: m[1], version: m[2] ?? null } : null;
}

/** The credit for a place's own pictures, as the map shows it in its corner: OpenCities, then every source that isn't in the public domain. */
export const creditOf = (sources: { name: string; license?: string }[] = []) => creditParts(sources).join(" | ");
/** The same, one part for each source, so that a source whose name holds " | " stays one source. */
export function creditParts(sources: { name: string; license?: string }[] = []) {
  const parts = ["OpenCities"];
  for (const s of sources) if (!/public domain/i.test(s.license ?? "") && !parts.includes(`© ${s.name}`)) parts.push(`© ${s.name}`);
  return parts;
}

/** Where links don't work, the map's credit in full, as ATTRIBUTION.md asks: OpenCities and OpenStreetMap with their addresses and the ODbL, then every other source as it wrote its own name. */
export const NOTICE = "Map: OpenCities (opencities.dev), © OpenStreetMap contributors (openstreetmap.org/copyright), data under the ODbL (opendatacommons.org/licenses/odbl)";
/** A postcard keeps the credit as the map printed it, so it is read in parts at " | " as the map joined them. A place's own credit comes in parts already. */
export function bandOf(credit: string | string[] | null) {
  // A line break, of any kind, would make the band taller than it was measured to be.
  // Only the map's own first part and OpenStreetMap's are taken out, as the notice names them, so a source whose name ends in " | OpenCities" keeps it.
  const parts = (typeof credit === "string" ? credit.split(" | ") : [...(credit ?? [])]).map((part) => part.replace(/[\n\r\v\f\x85\u2028\u2029]+/g, " "));
  if (parts[0] === "OpenCities") parts.shift();
  const osm = parts.indexOf(OSM);
  if (osm >= 0) parts.splice(osm, 1);
  return [NOTICE, ...new Set(parts.filter(Boolean))].join(" | ");
}

/** A map shows only with its credit: when the credit's band can't be drawn, the card has no map, rather than a map without the credit that its data's licence asks for. */
export async function withCredit<Map, Band>(map: Map | null, band: () => Promise<Band | null>): Promise<{ map: Map; credit: Band } | null> {
  if (!map) return null;
  const credit = await band().catch(() => null);
  return credit ? { map, credit } : null;
}
