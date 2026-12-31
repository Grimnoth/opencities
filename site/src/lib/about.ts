import { type Place } from "opencities/engine";

/** What is known about a building beyond the map's own facts. `npm run about` gathers it. */
export type About = {
  address?: string; hours?: string; zone?: string; entry?: "free" | "ticket"; record?: string; website?: string;
  /** Streets around it, when it has a name but no address. */
  near?: string[];
  /** The neighborhood it is in, as its people write it and in English, where streets have no names. */
  area?: string[];
  /** When it was built, from the city's own records in `years.json`, or from OpenStreetMap where nobody is named. `about` says that the year is only right to about a decade. */
  built?: { year: number; about?: true; by?: string; url?: string; read?: string };
  inside?: { name: string; kind: string; website?: string }[];
};
/** The piece a building is in, as `piecesOf` in the builder cuts them. */
export const pieceOf = (id: string) => Number(id.slice(-6).replace(/\D/g, "")) % 64;

/** A website as a full link. Mappers often leave out the http://, or list two, of which this is the first. It gets http:// rather than https://, because more of these older sites answer to it, and most send people on to the secure page. Anything that isn't a web address gives nothing. */
export const web = (site?: string) => {
  const first = site?.split(/;\s*(?=http|www\.)/i)[0].trim(), link = first && !/^https?:/i.test(first) ? `http://${first}` : first;
  return link && /^https?:\/\/([\p{L}\p{N}-]+\.)+\p{L}[\p{L}\p{N}-]+\.?(:\d+)?([/?#]\S*)?$/iu.test(link) ? link : undefined;
};

/** A map id's own page on OpenStreetMap: n is a node, w a way and r a relation. */
export const mapPage = (id: string) => `https://www.openstreetmap.org/${id[0] === "n" ? "node" : id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`;
/** Where the number follows the street, and what stands between them. Everywhere else it comes first, as in `about.json`. */
const AFTER: Record<string, string> = { ...Object.fromEntries("ar at be bg ch cl co cu cz de dk ee fi gr hr hu id il is kr lt lv mx nl no pe pl ro rs se si sk tr".split(" ").map((c) => [c, " "])), ...Object.fromEntries("br by es it kz pt ru ua".split(" ").map((c) => [c, ", "])) };
/** An address the way people write it there: "Berliner Allee 10" in Germany and "Via Appia, 10" in Italy. One that can't be split for sure, such as "46 1 Sierpnia", stays as it is. */
export const addressAs = (address: string | undefined, place: Place["id"]) => {
  const between = AFTER[place.slice(0, 2)], [, number, street] = (between && address?.match(/^(\d[^\s,]*(?:, ?\d[^\s,]*)*) (\p{L}[\p{L}\p{M}.'’"״׳].*)$/u)) || [];
  return number ? `${street.split(";")[0]}${between}${number}` : address;
};

const pieces = new Map<string, Promise<Record<string, About>>>();
export function aboutBuilding(place: Place["id"], id: string): Promise<About> {
  const url = `/places/${place}/about/${pieceOf(id)}.json`;
  if (!pieces.has(url)) pieces.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).catch(() => { pieces.delete(url); return {}; }));
  return pieces.get(url)!.then((all) => ({ ...all[id], address: addressAs(all[id]?.address, place) }));
}
