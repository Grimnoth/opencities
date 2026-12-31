import type { SignFile } from "./explore/street-signs.ts";

/** A street with a name, and a spot on each of its stretches. `also` is the same name in Latin letters. */
export type NamedStreet = { name: string; also?: string; spots: [lat: number, lon: number][] };

/** The streets on a place's street signs, with every corner where one stands. */
export function onSigns({ names, corners }: Pick<SignFile, "names" | "corners">): NamedStreet[] {
  const streets = new Map<string, NamedStreet>();
  for (const [lat, lon, a, , b] of corners) for (const i of new Set([a, b])) {
    const [name, also] = names[i] ?? [];
    if (!name) continue;
    const street = streets.get(name) ?? { name, ...(also && { also }), spots: [] };
    street.spots.push([lat, lon]);
    streets.set(name, street);
  }
  return [...streets.values()];
}
