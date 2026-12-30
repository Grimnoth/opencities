// Finer ground around chosen spots, such as a river between quay walls. The map's usual heights lie 16 m or more apart, which turns a wall into a long ramp.
import { ringsOf } from "./areas.mjs";
import { METERS, inside } from "./geo.mjs";

const SMALL = 8, ROUGH = 0.35;

/** Outlines of all water that is drawn as an area, as [longitude, latitude] corners. */
export const waterIn = (list) => list.filter((e) => e.tags?.natural === "water").flatMap((e) => (e.geometry ? [e.geometry.map((p) => [p.lon, p.lat])] : ringsOf(e.members ?? []))).filter((r) => r.length > 3);

/**
 * Cuts the squares of `hills` around `spots`, each [latitude, longitude, meters], into 8 by 8 smaller ones wherever flat ground would miss the real one.
 * `read` takes a center and half a width in meters, and answers with a function that gives the bare ground there in meters above the sea, or undefined.
 * `roads` gives the road's height on a model of a bridge, above the map's zero, or undefined. Outside the water, the ground comes up to it, because a survey leaves a hole where the bridge meets the bank. Not on the floor of a basin, so a street can pass under the bridge there.
 * `basins` are floors that the survey blurs or leaves out, such as an open-air bath below the street, a street that passes under a bridge, or the walk over a small bridge: a list of { corners, up }, with [latitude, longitude] corners and the floor in meters above the sea.
 * `rough` is how many meters flat ground may miss the real one by. On a bare hill, 0 cuts every square, because a finer square beside an ordinary one shows as a facet.
 * Surveys often keep a bridge as ground, so water never stands more than 1.5 m above the lowest water within `across` meters.
 */
export async function finerGround(hills, center, spots, read, { water = [], roads, basins = [], across: wide = 14, rough = ROUGH } = {}) {
  const { half, across, low = 0, steps } = hills, cell = (2 * half) / (across - 1), small = cell / SMALL, kx = METERS * Math.cos((center[0] * Math.PI) / 180), up = [];
  steps.reduce((s, v) => { up.push((s + v) / 10); return s + v; }, 0);
  const near = await Promise.all(spots.map(async ([lat, lon, r]) => ({ x: (lon - center[1]) * kx, y: (lat - center[0]) * METERS, r, ground: await read([lat, lon], r + cell + wide + 4) })));
  const wet = new Map(), at = new Map(), key = (i, j) => j * across * SMALL + i, place = (i, j) => [i * small - half, half - j * small];
  const raw = ([x, y]) => { for (const s of near) if (Math.abs(x - s.x) <= s.r + cell + wide && Math.abs(y - s.y) <= s.r + cell + wide) { const v = s.ground(x - s.x, y - s.y); if (v !== undefined) return v; } };
  const isWet = (i, j) => { const k = key(i, j); if (!wet.has(k)) { const [x, y] = place(i, j), q = [center[1] + x / kx, center[0] + y / METERS]; wet.set(k, water.some((r) => inside(q, r))); } return wet.get(k); };
  const height = (i, j) => {
    const k = key(i, j); if (at.has(k)) return at.get(k);
    let v = raw(place(i, j));
    if (v !== undefined && isWet(i, j)) {
      const n = Math.ceil(wide / small); let least = v;
      for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.hypot(a, b) * small <= wide && isWet(i + a, j + b)) least = Math.min(least, raw(place(i + a, j + b)) ?? least);
      if (v > least + 1.5) v = least;
    }
    const [x, y] = place(i, j), basin = basins.find((b) => inside([center[1] + x / kx, center[0] + y / METERS], b.corners.map(([lat, lon]) => [lon, lat])));
    if (basin) v = basin.up;
    const road = v === undefined || basin ? undefined : roads?.(x, y);
    if (road !== undefined && v < road + low && !isWet(i, j)) v = road + low;
    v = v === undefined ? undefined : Math.round((v - low) * 10) / 10; at.set(k, v); return v;
  };
  const chosen = [];
  for (let r = 0; r + 1 < across; r++) for (let c = 0; c + 1 < across; c++) {
    const x = (c + 0.5) * cell - half, y = half - (r + 0.5) * cell; if (!near.some((s) => Math.hypot(x - s.x, y - s.y) <= s.r)) continue;
    const k = r * across + c, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]]; let miss = 0, all = true;
    for (let j = 0; j <= SMALL && all; j++) for (let i = 0; i <= SMALL && all; i++) { const v = height(c * SMALL + i, r * SMALL + j), s = i / SMALL, t = j / SMALL; if (v === undefined) all = false; else miss += (v - (s + t <= 1 ? a + (b - a) * s + (d - a) * t : e + (d - e) * (1 - s) + (b - e) * (1 - t))) ** 2; }
    if (all && Math.sqrt(miss / (SMALL + 1) ** 2) > rough) chosen.push(k);
  }
  if (!chosen.length) return hills;
  // The corners belong to the ordinary squares beside them too.
  for (const k of chosen) for (const q of [k, k + 1, k + across, k + across + 1]) up[q] = height((q % across) * SMALL, Math.floor(q / across) * SMALL);
  const change = (list) => { let last = 0; return list.map((v) => { const n = Math.round(v * 10), s = n - last; last = n; return s; }); };
  const inner = chosen.flatMap((k) => Array.from({ length: SMALL ** 2 }, (_, n) => height((k % across) * SMALL + (n % SMALL), Math.floor(k / across) * SMALL + Math.floor(n / SMALL))));
  return { ...hills, steps: change(up), fine: { across: SMALL, squares: chosen.map((k, n) => k - (n ? chosen[n - 1] : 0)), steps: change(inner) } };
}
