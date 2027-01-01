import type { SceneData } from "./build.ts";
import { flatten } from "./data.ts";
import { pairs } from "./facades.ts";
import { joined, type Road } from "./traffic.ts";

// FRA Form 71, open at-grade crossings with roadway gates on the Milwaukee District tracks,
// checked 2026-12-31: https://data.transportation.gov/resource/m2f8-22s6.json?$where=crossingid%20in('863849D','522446Y','372057C','372059R','522443D','522442W','522441P','522440H')
// Widths are those of the streets drawn from OpenStreetMap, not surveyed gate lengths.
const GATED: [id: string, latitude: number, longitude: number, width: number][] = [
  ["863849D", 41.887521, -87.639938, 9], // Canal
  ["522446Y", 41.888005, -87.641375, 9], // Clinton
  ["372057C", 41.888156, -87.648696, 9], // Green
  ["372059R", 41.888471, -87.652221, 6], // Morgan
  ["522443D", 41.888454, -87.653387, 6], // Carpenter
  ["522442W", 41.888439, -87.654559, 6], // Aberdeen
  ["522441P", 41.888441, -87.655714, 6], // May
  ["522440H", 41.888413, -87.656883, 9], // Racine
];

/** In scene meters, for matching the inventory to the map's actual street/track intersections. */
export function chicagoCrossings(center: [number, number]) {
  if (Math.abs(center[0] - 41.888) > 0.1 || Math.abs(center[1] + 87.65) > 0.1) return [];
  const project = flatten(center);
  return GATED.map(([id, lat, lon, width]) => {
    const [east, north] = project([lat, lon]);
    // A yard track in rails.json runs 4.3 m south of the last passenger track at Racine.
    return { id, x: east / 2, z: -north / 2, width, south: id === "522440H" ? 4.3 : 0 };
  });
}

/** Green Street's ground road continues across all three tracks, but its bank starts
 * on the middle one. Trim the overlap after smoothing, without moving the junction uphill. */
export function clearGreenStreet({ roads, decks, banks, hills }: Pick<SceneData, "roads" | "decks" | "banks" | "hills">, center: [number, number]) {
  const green = chicagoCrossings(center).find((s) => s.id === "372057C");
  if (!green || !decks || !banks || hills) return;
  const index = banks.find((i) => {
    const d = decks[i];
    return d[3] === 0 && Math.hypot(d[1] / 2 - green.x, -d[2] / 2 - green.z) < 3 && d.at(-2)! > d[2];
  });
  if (index === undefined) return;
  const bank = decks[index];
  for (const road of roads) {
    const x = road.at(-2)!, y = road.at(-1)!;
    if (road[0] !== green.width || Math.abs(x - bank[1]) > 2 || road[2] >= bank[2] || y <= bank[2] || y - bank[2] > 40) continue;
    // Rejoin the existing slope where the climb from the end of the street is at most 10%.
    for (let i = 4; i < bank.length; i += 3) {
      if (bank[i + 1] - y < 10 * bank[i + 2]) continue;
      decks[index] = [bank[0], x, y, 0, ...bank.slice(i)];
      return;
    }
  }
}

/** Not every street gets a simulated car. Include the mapped street through each gated site
 * after the car routes, so gatesOf can still match those other streets to running trains. */
export function crossingStreets(roads: Road[], sites: { x: number; z: number }[]) {
  const nearby = roads.filter((road) => {
    for (let i = 3; i < road.length; i += 2) {
      const ax = road[i - 2] / 2, az = -road[i - 1] / 2, bx = road[i] / 2, bz = -road[i + 1] / 2;
      if (Math.abs(bx - ax) > Math.abs(bz - az) * 0.25) continue;
      for (const { x, z } of sites) {
        if (x >= Math.min(ax, bx) - 3 && x <= Math.max(ax, bx) + 3 && z >= Math.min(az, bz) - 12 && z <= Math.max(az, bz) + 12) return true;
      }
    }
    return false;
  });
  return joined(nearby).map(([, ...line]) => ({ points: pairs(line) }));
}

// Other at-grade sites for pavement, not a record of gates. FRA Form 71, checked 2026-12-31:
// https://data.transportation.gov/resource/m2f8-22s6.json?$where=crossingid%20in('004219P','080096K','080089A','913840G','080097S','080095D','080093P','080098Y','840473W','523004X')
const OTHER: [number, number][] = [
  [41.84457, -87.680551], [41.849696, -87.670891], [41.84666, -87.67805], [41.858591, -87.636197],
  [41.850822, -87.66846], [41.848522, -87.67331], [41.84777, -87.67555], [41.852116, -87.66604],
  [41.8568329, -87.6341524], [41.856623, -87.637003],
];

/** Chicago's flat map alone can't distinguish a grade crossing from a street above a cutting. */
export function chicagoAtGrade(center: [number, number]) {
  const gates = chicagoCrossings(center);
  if (!gates.length) return;
  const project = flatten(center);
  return [...gates, ...OTHER.map((at) => {
    const [east, north] = project(at);
    return { x: east / 2, z: -north / 2 };
  })];
}
