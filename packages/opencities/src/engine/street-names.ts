import type { roadFactsOf } from "./road-facts.ts";

/** A spot where a street's name can stand, in the scene's meters. The most important streets weigh most. */
export type Spot = { name: string; x: number; z: number; weight: number };
/** From this close, in meters, people can tell streets apart, and the opening view stays clean. */
export const READABLE = 2600;
/** Meters between two places where the same name stands, and the shortest piece of street that gets one. */
const APART = 350, SHORT = 60;

/** Where names can stand: in the middle of the longest straight stretch of each piece of street. */
export function namesOn({ roads, road }: Pick<NonNullable<ReturnType<typeof roadFactsOf>>, "roads" | "road">): Spot[] {
  return roads.flatMap((line, i) => {
    let all = 0, longest = 0, x = 0, z = 0;
    for (let k = 1; k + 3 < line.length; k += 2) {
      const long = Math.hypot(line[k + 2] - line[k], line[k + 3] - line[k + 1]) / 2;
      all += long;
      if (long > longest) { longest = long; x = (line[k] + line[k + 2]) / 4; z = -(line[k + 1] + line[k + 3]) / 4; }
    }
    const name = all < SHORT ? undefined : road(i)?.name;
    return name ? [{ name, x, z, weight: line[0] * 2 + Math.min(40, all / 25) }] : [];
  });
}

/** The names worth showing around a spot, the most important first. Only streets that are `seen` count, so none out of view takes the place of one that people look at. The same name stands at most twice, well apart. */
export function namesNear(spots: Spot[], x: number, z: number, distance: number, most: number, seen: (spot: Spot) => boolean = () => true) {
  const within = Math.max(500, distance * 1.15), out: Spot[] = [], near: { spot: Spot; rank: number }[] = [];
  for (const spot of spots) { const away = Math.hypot(spot.x - x, spot.z - z); if (away < within && seen(spot)) near.push({ spot, rank: spot.weight - away / 60 }); }
  for (const { spot } of near.sort((a, b) => b.rank - a.rank)) {
    const same = out.filter((o) => o.name === spot.name);
    if (same.length < 2 && same.every((o) => Math.hypot(o.x - spot.x, o.z - spot.z) >= APART) && out.push(spot) === most) break;
  }
  return out;
}
