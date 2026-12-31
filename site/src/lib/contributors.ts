import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { type Listed, REPO } from "./brand";
import { withoutCountry } from "./countries.ts";
import { github } from "./github.ts";
import { filesOf, isGood, keep, listToSave, type Pull, SAVED } from "./merged.ts";
import { pathOf } from "./language.ts";
import { partsOf } from "./find.ts";
import { type Makers, makersOf, withParts } from "./makers.ts";
import { allPlaces } from "./places";
import { type Changed, ownOf, plain, type Shows, tell, withoutImports, type Works } from "./pull";

type Kind = "added" | "buildings" | "bridges" | "businesses";
type Credit = { user: string; places: Record<string, Partial<Record<Kind, number>> & { /** The building they shaped in the most detail. */ best?: { name: string } }> };
/** What someone did for one place. */
export type Did = Partial<Record<Kind, number>>;
export type Contributor = { user: string; founder: boolean; places: { place: Listed; did: Did }[]; pulls: { number: number; title: string; /** The first place it touched that has a picture. */ picture?: string }[]; certificates: Certificate[] };
/** One piece of work with a certificate of its own: a merged pull request, or work that came without one. */
export type Change = { user: string; /** Its certificate, after /contributors/. */ path: string; when?: string; place?: string; did?: Did; /** What the pull request is called, when it changed no place. */ title?: string };
/** One for each merged pull request, at an address such as `gdilla/3`. Work that came without one, and the founder, have a general one. */
export type Certificate = { user: string; /** Its address after /contributors/ and /certificates/. */ path: string; name: string; title: string; /** What they made, in one short line. */ made: string; /** The same thing said for posts. */ told: string; /** The place it leads to. */ link: string; /** That place, if there is one. */ place: Listed | null; /** The place whose 3D picture it shows. */ picture: string | null; /** What a postcard of a pull request should show. Only a pull request's own certificate has it. */ shows?: Shows };

/** Who started the project, in lower case. */
export const FOUNDER = REPO.split("/")[3].toLowerCase();
const USER = /^[a-z\d][a-z\d-]{0,38}$/i;

/** Every merged pull request, as saved when the site was built, so no page needs GitHub for them. Each merge makes a new version of the site. A copy that never saved the list asks the live site. */
async function merged(): Promise<Pull[]> {
  try { const list: unknown = await published(SAVED); if (isGood(list)) return list; } catch { /* Not saved yet. */ }
  return (await listToSave({ own: false, say: () => {} })) ?? [];
}

/** The same, with the credit for imported buildings left to their makers. A pull request that only imports isn't anybody's work here. */
const credited = async (list?: Pull[]) => { const [pulls, works] = await Promise.all([list ?? merged(), published("works.json") as Promise<Works>]); return pulls.flatMap((p) => { const files = withoutImports(p.user.login, filesOf(p.files), works); return files ? [{ ...p, files: keep(files) }] : []; }); };

/** A pull request that merged after this version of the site was built. Null when there is no such merged one. It fails when GitHub refuses. */
async function newer(number: number): Promise<Pull | null> {
  const init = { next: { revalidate: 60 } };
  const pull = await github<Omit<Pull, "files">>(`pulls/${number}`, init).catch((e: Error) => { if (/ 404$/.test(e.message)) return null; throw e; });
  if (!pull?.merged_at || pull.user?.type !== "User") return null;
  const files: Changed[] = [];
  for (let page = 1; page <= 30; page++) {
    const some = await github<Changed[]>(`pulls/${number}/files?per_page=100&page=${page}`, init);
    files.push(...some);
    if (some.length < 100) break;
  }
  return { number, title: pull.title, merged_at: pull.merged_at, user: { login: pull.user.login, type: "User" }, files: keep(files) };
}
/** The places a pull request added. */
const addedBy = (pull: Pull) => filesOf(pull.files).flatMap((f) => (f.status === "added" && f.filename.match(/^places\/([^/]+\/[^/]+)\/place\.json$/)?.[1]) || []);
const published = (f: string) => readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places", f), "utf8").then((t) => JSON.parse(t));

const count = (n: number | undefined, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);

export async function contributors(known?: Pull[]): Promise<Contributor[]> {
  const [credits, places, pulls] = await Promise.all([published("credits.json") as Promise<Credit[]>, allPlaces(), known ?? credited()]);
  const people = new Map<string, Contributor>(), pictured = new Set(places.filter((p) => p.picture).map((p) => p.id));
  const person = (user: string) => { const k = user.toLowerCase(); if (!people.has(k)) people.set(k, { user, founder: k === FOUNDER, places: [], pulls: [], certificates: [] }); return people.get(k)!; };
  for (const p of pulls) {
    const picture = p.files.map((f) => f.match(/^\+?places\/([^/]+\/[^/]+)\//)?.[1]).find((id) => id && pictured.has(id));
    person(p.user.login).pulls.push({ number: p.number, title: withoutCountry(plain(p.title)), ...(picture && { picture }) });
  }
  for (const c of credits) if (USER.test(c.user)) for (const p of places) {
    const did = c.places[p.id];
    if (!did) continue;
    person(c.user).places.push({ place: p, did });
  }
  for (const c of people.values()) {
    const work = credits.filter((x) => x.user.toLowerCase() === c.user.toLowerCase()).flatMap((x) => Object.entries(x.places)), sum = (kind: Kind) => work.reduce((n, [, did]) => n + (did[kind] ?? 0), 0), size = (did: Credit["places"][string]) => (did.added ?? 0) * 1000 + (did.buildings ?? 0) + (did.bridges ?? 0) + (did.businesses ?? 0);
    const added = places.filter((p) => work.some(([id, did]) => id === p.id && did.added)).sort((a, b) => (a.added ?? "").localeCompare(b.added ?? "")), most = [...work].sort((a, b) => size(b[1]) - size(a[1]))[0];
    // Without a place of their own, it shows the one they did the most for. The founder's shows the first place on the map.
    const shown = c.founder ? [places[0]] : added.length ? added : [places.find((p) => p.id === most?.[0])];
    c.certificates = shown.map((main, i) => {
      const did = work.find(([id]) => id === main?.id)?.[1], best = did?.best, put = !c.founder && did?.added;
      const total = (kind: Kind) => (c.founder ? sum(kind) : did?.[kind] ?? 0), rest = total("buildings") - 1;
      const other = [...count(total("buildings"), "building", "buildings"), ...count(total("bridges"), "bridge", "bridges"), ...count(total("businesses"), "business", "businesses")][0];
      return {
        // The first place keeps the short address, so links already shared never change.
        user: c.user, path: i && main ? `${c.user}${pathOf(main.id)}` : c.user, name: main?.name ?? "OpenCities",
        link: main ? pathOf(main.id) : "/", place: main ?? null, picture: main?.picture ? main.id : null,
        title: `${c.user} ${c.founder ? "started OpenCities" : !main ? "helped build OpenCities" : put ? `put ${main.name} on the map` : `improved ${main.name}`}`,
        made: best ? `${best.name}${rest > 0 ? ` and ${rest} more ${rest === 1 ? "building" : "buildings"}` : ""}, in 3D` : other ? `${other}, in 3D` : "The open-source 3D map",
        told: `${c.user} ${c.founder ? "started" : !main ? "helped build" : put ? `put ${main.name} on` : `improved ${main.name} on`} OpenCities, the open-source 3D map.`,
      };
    });
  }
  // The newest contributor comes first, and the founder last.
  return [...people.values()].sort((a, b) => Number(a.founder) - Number(b.founder) || (b.pulls[0]?.number ?? 0) - (a.pulls[0]?.number ?? 0));
}

/** Every change, newest first, then the work that came without a pull request. A pull request with several places shows the first one it added, or else the first one it built in. */
export async function changes(): Promise<Change[]> {
  const ids = new Set((await allPlaces()).map((p) => p.id)), people = await contributors(), general = await Promise.all(people.map(generalOf));
  return [
    ...(await credited()).map((p): Change => {
      const did = new Map<string, Did>();
      for (const f of filesOf(p.files)) {
        const [, id, kind] = f.filename.match(/^places\/([^/]+\/[^/]+)\/(place\.json|buildings|bridges|businesses)/) ?? [], k = kind === "place.json" ? (f.status === "added" ? "added" : null) : (kind as Kind | undefined);
        if (id && k && ids.has(id)) did.set(id, { ...did.get(id), [k]: (did.get(id)?.[k] ?? 0) + 1 });
      }
      const [place, does] = [...did].find(([, d]) => d.added) ?? [...did][0] ?? [], user = p.user.login;
      return { user, path: `${user}/${p.number}`, when: p.merged_at, ...(place && does ? { place, did: does } : { title: withoutCountry(plain(p.title)) }) };
    }).sort((a, b) => b.when!.localeCompare(a.when!)),
    ...people.flatMap((c, i) => general[i].map((w): Change => { const did = c.places.find((p) => p.place.id === w.place?.id)?.did; return { user: c.user, path: w.path, ...(!c.founder && w.place && did ? { place: w.place.id, did } : { title: c.founder ? "" : w.title }) }; })),
  ];
}

/** What finds a change besides what its row says: the title of its pull request, and the names of what it built in the place it shows. By the address of its certificate. */
export async function namesOfChanges(): Promise<Record<string, string>> {
  const [all, pulls, works] = await Promise.all([changes(), credited(), published("works.json") as Promise<Works>]), byPath = new Map(pulls.map((p) => [`${p.user.login}/${p.number}`, p]));
  return Object.fromEntries(all.flatMap(({ user, path, place }) => {
    if (!place) return [];
    const pull = byPath.get(path), own = (f: string) => f.startsWith(`${place}/`) && works[f] !== undefined;
    const files = pull ? filesOf(pull.files).map((f) => f.filename.slice(7, -5)).filter(own) : Object.keys(works).filter((f) => own(f) && works[f].by?.toLowerCase() === user.toLowerCase());
    return [[path, [...new Set([...(pull ? [plain(pull.title)] : []), ...files.map((f) => works[f].name)])].join("\n")]];
  }));
}

/** Who built one place, or null when there is no such place. */
export async function makers(id: string): Promise<Makers | null> {
  const [credits, works, places] = await Promise.all([published("credits.json") as Promise<Credit[]>, published("works.json") as Promise<Works>, allPlaces()]);
  if (!places.some((p) => p.id === id)) return null;
  const of = (one: string) => makersOf(one, { added: credits.filter((c) => c.places[one]?.added).map((c) => c.user), works });
  return withParts(of(id), partsOf(places).get(id) ?? [], of);
}

/** The general certificates to offer: only for work that no pull request of theirs already has one for. */
export async function generalOf(c: Contributor) {
  if (c.founder || !c.pulls.length) return c.certificates;
  if (!c.places.some((p) => p.did.added)) return [];
  const numbers = new Set(c.pulls.map((p) => p.number)), own = new Set((await credited()).filter((p) => numbers.has(p.number)).flatMap(addedBy));
  return c.certificates.filter((w) => w.place && !own.has(w.place.id));
}

/** The certificate at an address such as `gdilla`, `gdilla/3` (a pull request) or `gdilla/vancouver`. It is "soon" for a pull request that this version of the site doesn't know while GitHub refuses to say more. */
export async function findCertificate(path: string): Promise<Certificate | "soon" | undefined> {
  const list = await credited(), number = Number(path.match(/^[^/]+\/(\d{1,7})$/)?.[1]);
  if (!number || list.some((p) => p.number === number)) return certificateIn(list, path);
  let pull: Pull | null;
  try { pull = await newer(number); } catch (e) { console.warn(`Certificate ${number} has to wait:`, (e as Error).message); return "soon"; }
  return pull ? certificateIn([...(await credited([pull])), ...list], path) : undefined;
}
async function certificateIn(list: Pull[], path: string): Promise<Certificate | undefined> {
  const people = await contributors(list), [user, ...place] = path.toLowerCase().split("/"), person = people.find((c) => c.user.toLowerCase() === user), all = person?.certificates;
  if (person && place.length === 1 && /^\d+$/.test(place[0])) {
    const pull = person.pulls.find((p) => String(p.number) === place[0]), saved = list.find((p) => String(p.number) === place[0]);
    if (!pull || !saved) return undefined;
    const files = filesOf(saved.files), [works, places] = await Promise.all([published("works.json") as Promise<Works>, allPlaces()]), { place: id, ...words } = tell(person.user, pull.title, ownOf(person.user, files, people), works, places), main = places.find((p) => p.id === id) ?? null;
    return { user: person.user, path: `${person.user}/${pull.number}`, name: main?.name ?? "OpenCities", ...words, link: main ? pathOf(main.id) : "/", place: main, picture: main?.picture ? main.id : null };
  }
  return place.length ? all?.find((w) => w.link === `/${place.join("/")}`) : all?.[0];
}

/** When each building of a place, or of all places, was last improved, as the version that is live knows it. */
export async function improved(id?: string): Promise<Map<string, number>> {
  const [pulls, works] = await Promise.all([merged(), published("works.json") as Promise<Works>]), last = new Map<string, number>();
  for (const p of pulls) for (const f of filesOf(p.files)) {
    const key = f.filename.slice(7, -5), work = !id || key.startsWith(`${id}/`) ? works[key] : undefined;
    if (work) last.set(work.id, Math.max(last.get(work.id) ?? 0, Date.parse(p.merged_at)));
  }
  return last;
}
