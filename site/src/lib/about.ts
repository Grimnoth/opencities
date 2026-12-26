import { type Place } from "opencities/engine";

/** What is known about a building beyond the map's own facts. `npm run about` gathers it. */
export type About = {
  address?: string; hours?: string; zone?: string; entry?: "free" | "ticket"; record?: string; website?: string;
  /** Streets around it, when it has a name but no address. */
  near?: string[];
  /** The neighborhood it is in, as its people write it and in English, where streets have no names. */
  area?: string[];
  inside?: { name: string; kind: string; website?: string }[];
};
/** The piece a building is in, as `piecesOf` in the builder cuts them. */
export const pieceOf = (id: string) => Number(id.slice(-6).replace(/\D/g, "")) % 64;

/** A website as a full link. Mappers often leave out the http://, or list two, of which this is the first. It gets http:// rather than https://, because more of these older sites answer to it, and most send people on to the secure page. Anything that isn't a web address gives nothing. */
export const web = (site?: string) => {
  const first = site?.split(/;\s*(?=http|www\.)/i)[0].trim(), link = first && !/^https?:/i.test(first) ? `http://${first}` : first;
  return link && /^https?:\/\/([\p{L}\p{N}-]+\.)+\p{L}[\p{L}\p{N}-]+\.?(:\d+)?([/?#]\S*)?$/iu.test(link) ? link : undefined;
};

const pieces = new Map<string, Promise<Record<string, About>>>();
export function aboutBuilding(place: Place["id"], id: string): Promise<About> {
  const url = `/places/${place}/about/${pieceOf(id)}.json`;
  if (!pieces.has(url)) pieces.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).catch(() => { pieces.delete(url); return {}; }));
  return pieces.get(url)!.then((all) => all[id] ?? {});
}
