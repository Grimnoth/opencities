import { Ray, Vector3 } from "three";
import { flatten } from "./data.ts";
import { platformOf } from "./footing.ts";
import { lineOf, type Rails } from "./rails.ts";

// The middles of the mapped platforms, not the street entrances. OpenStreetMap
// contributors (ODbL), places/us/chicago/rails.json and station names in signs.json.
// https://www.openstreetmap.org/copyright
// Names and lines serving these platforms checked 2026-12-31 against CTA's route guides:
// https://www.transitchicago.com/greenline/   https://www.transitchicago.com/pinkline/
// https://www.transitchicago.com/brownline/   https://www.transitchicago.com/purpleline/
// https://www.transitchicago.com/orangeline/  https://www.transitchicago.com/redline/
// https://www.transitchicago.com/blueline/
// State/Lake is closed. The subways at Clark/Lake and Roosevelt have separate platforms.
// On the Loop, Orange, Pink and Purple run clockwise on the inner track, Brown
// counterclockwise on the outer. Green uses both tracks on Lake and Wabash.
const LAKE = ["Green", "Pink"], INNER = ["Orange", "Pink", "Purple"], OUTER = ["Brown"];
const GREEN_IN = ["Green", ...INNER], GREEN_OUT = ["Green", ...OUTER];
const NORTH = ["Brown", "Purple"], EXPRESS = ["Red", "Brown", "Purple"];
// Where services differ by platform, the first list is for the north or west side.
const STATIONS: [name: string, lat: number, lon: number, lines: string[], southOrEast?: string[]][] = [
  ["Damen", 41.88498, -87.67715, ["Green"]],
  ["Ashland", 41.88534, -87.66650, LAKE],
  ["Morgan", 41.88560, -87.65153, LAKE],
  ["Clinton", 41.88572, -87.64187, LAKE],
  ["Clark/Lake", 41.88575, -87.63136, GREEN_OUT, GREEN_IN],
  ["Washington/Wabash", 41.88247, -87.62621, GREEN_IN, GREEN_OUT],
  ["Adams/Wabash", 41.87957, -87.62613, GREEN_IN, GREEN_OUT],
  ["Roosevelt", 41.86735, -87.62665, ["Green", "Orange"]],
  ["Cermak-McCormick Place", 41.85258, -87.62642, ["Green"]],
  ["35th-Bronzeville-IIT", 41.83220, -87.62589, ["Green"]],
  ["Harold Washington Library-State/Van Buren", 41.87691, -87.62897, INNER, OUTER],
  ["LaSalle/Van Buren", 41.87688, -87.63142, INNER, OUTER],
  ["Quincy", 41.87877, -87.63376, OUTER, INNER],
  ["Washington/Wells", 41.88238, -87.63386, OUTER, INNER],
  ["Merchandise Mart", 41.88881, -87.63401, NORTH],
  ["Chicago", 41.89587, -87.63571, NORTH],
  ["Sedgwick", 41.91041, -87.63895, NORTH],
  ["Armitage", 41.91796, -87.65263, NORTH],
  ["Fullerton", 41.92510, -87.65281, EXPRESS],
  ["Diversey", 41.93250, -87.65313, NORTH],
  ["Wellington", 41.93644, -87.65327, NORTH],
  ["Belmont", 41.93973, -87.65334, EXPRESS],
  ["Cermak-Chinatown", 41.85368, -87.63111, ["Red"]],
  ["Sox-35th", 41.83235, -87.63070, ["Red"]],
  ["Polk", 41.87158, -87.66958, ["Pink"]],
  ["18th", 41.85791, -87.66920, ["Pink"]],
  ["Damen", 41.85450, -87.67710, ["Pink"]],
  ["Western", 41.85439, -87.68463, ["Pink"]],
  ["Halsted", 41.84693, -87.64809, ["Orange"]],
  ["Ashland", 41.83939, -87.66525, ["Orange"]],
  ["Western", 41.91592, -87.68692, ["Blue"]],
  ["Damen", 41.90979, -87.67751, ["Blue"]],
  ["Racine", 41.87590, -87.65942, ["Blue"]],
  ["Illinois Medical District", 41.87567, -87.67315, ["Blue"]],
  ["Western", 41.87553, -87.68864, ["Blue"]],
];

type Call = { x: number; y: number; z: number; dx: number; dz: number };
/** The stop distances are on the route before its line was simplified, as in buildRails. */
function stationsOn(routes: Rails["routes"], center: [number, number]) {
  const project = flatten(center);
  const stations = STATIONS.map(([name, lat, lon, lines, southOrEast]) => {
    const [east, north] = project([lat, lon]);
    return { name, lines, southOrEast, x: east / 2, z: -north / 2, calls: [] as Call[] };
  });
  for (const route of routes) {
    const served = stations.filter((s) => s.lines.includes(route.name) || s.southOrEast?.includes(route.name));
    if (!served.length) continue;
    const path = lineOf(route.line), at = [0];
    for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    let i = 1;
    for (const [stop] of route.stops) {
      if (route.hidden.some(([from, to]) => from <= stop && stop <= to)) continue;
      const distance = (stop / route.long) * at[at.length - 1];
      while (i + 1 < at.length && at[i] < distance) i++;
      const a = path[i - 1], b = path[i], length = at[i] - at[i - 1];
      if (!length) continue;
      const t = (distance - at[i - 1]) / length, x = a.x + t * (b.x - a.x), z = a.z + t * (b.z - a.z);
      // Opposing directions often stop at opposite ends of a 180 m platform.
      const station = served.find((s) => Math.hypot(s.x - x, s.z - z) < 110);
      station?.calls.push({ x, z, y: a.y + t * (b.y - a.y), dx: (b.x - a.x) / length, dz: (b.z - a.z) / length });
    }
  }
  return stations;
}

export const POST = 0.9;
export type PlatformSign = { name: string; lines: readonly string[]; x: number; z: number; dx: number; dz: number; left: number; right: number };

/** One two-sided sign per platform. Both posts must stand on the actual triangles, including on slopes. */
export function platformSigns(data: Rails, center: [number, number]) {
  const stations = stationsOn(data.routes, center), signs: PlatformSign[] = [];
  const ray = new Ray(new Vector3(), new Vector3(0, -1, 0)), hit = new Vector3();
  for (const flat of data.platforms) {
    const { box, ring, faces } = platformOf(flat), cx = (box[0] + box[2]) / 2, cz = (box[1] + box[3]) / 2;
    const station = stations.find((s) => s.calls.length && Math.hypot(s.x - cx, s.z - cz) < 32);
    if (!station) continue;
    let longest = 0, dx = 0, dz = 0;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length > longest) { longest = length; dx = (b.x - a.x) / length; dz = (b.z - a.z) / length; }
    });
    const along = ring.map((p) => p.x * dx + p.z * dz), across = ring.map((p) => p.z * dx - p.x * dz);
    const start = Math.min(...along), end = Math.max(...along);
    if (end - start < 20) continue;
    const corners = ring.map((p) => new Vector3(p.x, p.y, p.z));
    const floor = (x: number, z: number) => {
      ray.origin.set(x, 1000, z);
      for (const [a, b, c] of faces) if (ray.intersectTriangle(corners[a], corners[b], corners[c], false, hit)) return hit.y;
    };
    // At a stairwell the platform can pinch down to under a meter. Try a wider part instead.
    for (const offset of [0, 15, -15, 30, -30]) {
      const at = (start + end) / 2 + offset, edges: number[] = [];
      along.forEach((a, i) => {
        const j = (i + 1) % ring.length, b = along[j];
        if ((a < at) !== (b < at)) edges.push(across[i] + (across[j] - across[i]) * (at - a) / (b - a));
      });
      if (edges.length !== 2 || Math.abs(edges[1] - edges[0]) < 2.5) continue;
      const side = (edges[0] + edges[1]) / 2, x = dx * at - dz * side, z = dz * at + dx * side;
      const left = floor(x - dx * POST, z - dz * POST), right = floor(x + dx * POST, z + dz * POST);
      if (left === undefined || right === undefined) continue;
      if (!station.calls.some((p) => Math.abs(dx * p.dx + dz * p.dz) > 0.95 && Math.abs((x - p.x) * dz - (z - p.z) * dx) < 8 && Math.abs((left + right) / 2 - p.y - 0.8) < 3)) continue;
      const southOrEast = Math.abs(dx) > Math.abs(dz) ? cz > station.z : cx > station.x;
      const lines = southOrEast && station.southOrEast ? station.southOrEast : station.lines;
      if (signs.some((s) => Math.hypot(s.x - x, s.z - z) < 2)) break;
      signs.push({ name: station.name, lines, x, z, dx, dz, left, right });
      break;
    }
  }
  return signs;
}
