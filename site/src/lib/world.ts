import { plain } from "./brand.ts";

/** Whether this site takes requests for cities. It needs a database and an email service, so it is off in forks and local copies. */
export const WISHES = process.env.NEXT_PUBLIC_WISHES === "1";
export type City = { id: string; name: string; /** Its name with what tells it apart from others of that name. */ label: string };
/** A city in one language: its name there, and the nearest larger city when others are called the same there. */
type Own = [id: string, name: string, near?: string];
type Row = [id: string, name: string, region: string, country: string, /** The nearest larger city, when others have the same name. */ near?: string];

const NAMES = new Intl.DisplayNames("en", { type: "region" });
/** Tells cities of one name apart by their state or province, and never by a country. When two still look the same, the nearest larger city tells more: "Mwanza (Kampala)". */
function labels(own: Map<string, string>, near: Map<string, string>, found: Row[]) {
  const nameOf = (r: Row) => own.get(r[0]) ?? r[1], plainLabel = (r: Row) => { const [, name, region, country] = r; return !region || region === name || (country && region === NAMES.of(country)) ? nameOf(r) : `${nameOf(r)}, ${region}`; };
  const all = found.map(plainLabel);
  return found.map((r, i) => { const by = all.filter((l) => l === all[i]).length > 1 ? near.get(r[0]) ?? r[4] : undefined; return by ? `${all[i]} (${by})` : all[i]; });
}

/** The cities with exactly this name, in English or the visitor's language, the largest first. Several can share one, such as Springfield. After them come cities that are also called this, such as Mumbai for Bombay. */
export function named(world: Row[], own: Map<string, string>, typed: string, also: [id: string, ...names: string[]][] = [], near = new Map<string, string>(), most = 5): City[] {
  const q = plain(typed);
  if (q.length < 2) return [];
  const others = new Set(also.filter(([, ...names]) => names.some((n) => plain(n) === q)).map(([id]) => id)), first: Row[] = [], then: Row[] = [];
  for (const row of world) { const [id, name] = row, local = own.get(id), list = plain(name) === q || (local && plain(local) === q) ? first : others.has(id) ? then : null; list?.push(row); if (first.length === most) break; }
  const found = [...first, ...then].slice(0, most), label = labels(own, near, found);
  return found.map(([id, name], i) => ({ id, name: own.get(id) ?? name, label: label[i] }));
}

const files = new Map<string, Promise<unknown>>();
const load = <T>(name: string) => { let f = files.get(name) as Promise<T> | undefined; if (!f) { files.set(name, f = fetch(`/places/cities/${name}.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; })); f.catch(() => files.delete(name)); } return f; };
/** Looks a name up in the list of the world's cities. The list comes to the browser when someone first searches for a city that isn't here, so what they type is sent nowhere. */
export async function lookUp(typed: string, language: string) {
  const [world, own, also] = await Promise.all([load<Row[]>("en"), language === "en" ? [] : load<Own[]>(language).catch(() => []), load<[string, ...string[]][]>("also").catch(() => [])]);
  return named(world, new Map(own.map(([id, name]) => [id, name])), typed, also, new Map(own.flatMap(([id, , near]) => (near ? [[id, near]] : []))));
}
/** What a city is called in a language, from its number. Also one that went live in the meantime. */
export async function nameOf(id: string, language: string) {
  const [world, own, here] = await Promise.all([load<Row[]>("en").catch(() => []), language === "en" ? [] : load<Own[]>(language).catch(() => []), load<Record<string, { name: string }>>("here").catch(() => ({}) as Record<string, { name: string }>)]);
  return own.find(([x]) => x === id)?.[1] ?? world.find(([x]) => x === id)?.[1] ?? here[id]?.name ?? "OpenCities";
}
