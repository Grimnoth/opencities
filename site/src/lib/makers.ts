import type { Did } from "./contributors";
import type { Listed } from "./brand.ts";
import type { Works } from "./pull.ts";

/** Someone who helped build a place: what they did, and their most detailed work by name. */
export type Maker = { user: string; did: Did; names: string[] };
/** Everyone who built one place, and whose shape each building has, by its map id. */
export type Makers = { people: Maker[]; shapes: Record<string, string>; /** The parts of this city with a map of their own, and who built each. They are credited there, never for the whole city. */ parts?: { id: string; name: string; names?: Listed["names"]; users: string[] }[] };

const NAMES = 3, USER = /^[a-z\d][a-z\d-]{0,38}$/i;

/** Who built the place `id`. Whoever added it comes first, then whoever made the most. */
export function makersOf(id: string, { added, works }: { /** Who added the place. */ added: string[]; works: Works }): Makers {
  type Own = Maker & { things: Map<string, { kind: "buildings" | "bridges" | "businesses"; name: string; size: number }> };
  const people = new Map<string, Own>(), best = new Map<string, { user: string; size: number }>();
  const person = (user: string) => { const k = user.toLowerCase(); if (!people.has(k)) people.set(k, { user, did: {}, names: [], things: new Map() }); return people.get(k)!; };
  for (const user of added) if (USER.test(user)) person(user).did.added = 1;
  for (const [path, w] of Object.entries(works)) {
    if (!path.startsWith(`${id}/`) || !w.by || !USER.test(w.by)) continue;
    const folder = path.slice(id.length + 1).split("/")[0], kind = folder === "bridges" || folder === "businesses" ? folder : "buildings", { things } = person(w.by), key = `${kind} ${w.id}`, old = things.get(key);
    // A building's facts and its 3D model are one building.
    if (!old || w.size > old.size) things.set(key, { kind, name: w.name, size: w.size });
    // Checked facts alone aren't a shape. With two shapes, the more detailed one is on the map.
    if (kind === "buildings" && w.size > (best.get(w.id)?.size ?? 0)) best.set(w.id, { user: w.by, size: w.size });
  }
  const total = (m: Own) => (m.did.added ? 1e6 : 0) + m.things.size;
  return {
    people: [...people.values()].map((m) => { for (const { kind } of m.things.values()) m.did[kind] = (m.did[kind] ?? 0) + 1; return m; }).sort((a, b) => total(b) - total(a)).map(({ things, ...m }) => ({
      ...m, names: [...new Set([...things.values()].sort((a, b) => b.size - a.size).map((x) => x.name).filter(Boolean))].slice(0, NAMES),
    })),
    shapes: Object.fromEntries([...best].map(([k, { user }]) => [k, user])),
  };
}

/** The same, with who built each part of this city. `of` says who built a place. */
export function withParts(city: Makers, parts: Listed[], of: (id: string) => Makers): Makers {
  const built = parts.map((p) => ({ id: p.id, name: p.name, names: p.names, users: of(p.id).people.map((m) => m.user) })).filter((p) => p.users.length);
  return built.length ? { ...city, parts: built } : city;
}
