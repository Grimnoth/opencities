import { inside } from "../geo.mjs";
import { GLO30, glo30 } from "../glo30.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { sentinelPhoto } from "../sentinel.mjs";

/** The same clear day as the photo of the ground, in PHOTOS in ground.mjs. */
const DAY = "S2C_35SLA_20260615_0_L2A";

const KY = 111320, KX = KY * Math.cos((36.43 * Math.PI) / 180);
const areaOf = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) / 2;

/** Whether an outline is a whole flight of houses. Seen from above, houses on the cliff are one white shape, and the maps join it. Drawn as one block it would be a wall six floors high. So an outline of 200 m² or more on a slope steeper than 1 in 5 that falls more than 3.5 m only says where houses stand, and `caveHouses` puts them there. */
export function flight(ring, heightAt) {
  const flat = ring.map(([lon, lat]) => [lon * KX, lat * KY]), ups = ring.map(([lon, lat]) => heightAt(lat, lon)), long = Math.max(...flat.map(([x, y], i) => Math.max(...flat.slice(i).map(([a, b]) => Math.hypot(a - x, b - y)))));
  const fall = Math.max(...ups) - Math.min(...ups);
  return Math.abs(areaOf(flat.map(([x, y]) => [x - flat[0][0], y - flat[0][1]]))) >= 200 && fall > 3.5 && fall / long > 0.2;
}

/** The villages on the rim of the caldera, each with the height in meters where its houses begin: Oia, and then Fira, Firostefani and Imerovigli in one row. */
const RIM = [{ box: [36.4594, 25.3685, 36.4642, 25.387], above: 50 }, { box: [36.413, 25.4155, 36.4372, 25.4325], above: 165 }];
/** Oia's two churches with blue domes are missing from the map. Their models stand here, on [latitude, longitude, meters around it] that stay free of estimated houses. */
const CHURCHES = [36.46119, 25.37569, 13];
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** A number from 0 to 1 that is always the same for a spot. */
const roll = (x, y) => { const q = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return q - Math.floor(q); };

/** Usual sizes of a house on the cliff in meters: half its width along the slope, and half its depth into it. The largest find their place first, and smaller ones fill what is left. */
const SIZES = [[5.4, 4.2, 0.1], [4.4, 3.8, 0.3], [3.4, 3.6, 0.7], [2.6, 3.2, 1], [2, 2.6, 1]];
/** How far a house may reach into the one beside it, in meters. Houses on the cliff share walls, and stand partly on each other. */
const LEAN = 0.7;

/** Small houses for the steep parts of those villages that neither map has. From space these slopes are solid white, which is lime-washed roofs and terraces, so somebody's house stands there. Where each one stands is our estimate. `taken` are the outlines that are known, `paths` the streets and stairs, which stay free, and `flights` the outlines around whole rows of houses, which count as white. The first wall of each house faces down the slope. */
export function caveHouses({ box, above }, heightAt, whiteAt, taken, paths, flights = []) {
  const [s, w, n, e] = box, cell = 12, grid = new Map(), key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`, add = (x, y, r) => (grid.get(key(x, y)) ?? grid.set(key(x, y), []).get(key(x, y))).push([x, y, r]);
  const flat = ([lon, lat]) => [(lon - w) * KX, (lat - s) * KY], within = ([lon, lat]) => lat > s - 0.0005 && lat < n + 0.0005 && lon > w - 0.0005 && lon < e + 0.0005;
  const dots = (line, r, closed) => line.forEach((p, i) => { const q = line[i + 1] ?? (closed ? line[0] : null); if (!q) return; const steps = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.5)); for (let k = 0; k < steps; k++) add(p[0] + ((q[0] - p[0]) * k) / steps, p[1] + ((q[1] - p[1]) * k) / steps, r); });
  const near = (list) => list.filter((r) => r.some(within)).map((r) => { const own = r.map(flat), xs = own.map((q) => q[0]), ys = own.map((q) => q[1]); return { ring: own, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  const holds = ({ ring, box: b }, x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && ring.reduce((on, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
  const rings = near(taken), rows = near(flights);
  for (const { ring } of rings) dots(ring, 0.2, true);
  for (const p of paths) if (p.some(within)) dots(p.map(flat), 1.6, false);
  const free = (x, y) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const [a, b, r] of grid.get(key(x + i * cell, y + j * cell)) ?? []) if (Math.hypot(a - x, b - y) < r) return false; return !rings.some((r) => holds(r, x, y)); };
  const up = (x, y) => heightAt(s + y / KY, w + x / KX), out = [], spots = [];
  for (let y = 0; y < (n - s) * KY; y += 1.5) for (let x = 0; x < (e - w) * KX; x += 1.5) {
    if ((whiteAt(s + y / KY, w + x / KX) < 225 && !rows.some((r) => holds(r, x, y))) || up(x, y) < above) continue;
    const fall = [up(x + 15, y) - up(x - 15, y), up(x, y + 15) - up(x, y - 15)], long = Math.hypot(...fall);
    // Steeper than 1 in 5 and not a sheer wall.
    if (long >= 6 && long <= 36) spots.push([x, y, fall.map((q) => q / long), roll(x, y)]);
  }
  // In no order, so the houses don't end up in straight rows.
  spots.sort((p, q) => p[3] - q[3]);
  SIZES.forEach(([wide, deep, share], size) => {
    for (const [x, y, v, dice] of spots) {
      if (roll(x + size * 7, y - size) > share) continue;
      // Neighbors seldom stand exactly in line.
      const lean = (roll(y, x + size) - 0.5) * 0.42, [c, z] = [Math.cos(lean), Math.sin(lean)], up1 = [v[0] * c - v[1] * z, v[0] * z + v[1] * c], u = [up1[1], -up1[0]], a = wide * (0.9 + 0.2 * dice), b = deep * (0.88 + 0.24 * roll(y + size, x));
      const at = (i, j) => [x + u[0] * i + up1[0] * j, y + u[1] * i + up1[1] * j], a1 = a - LEAN, b1 = b - LEAN;
      if (![-1, -0.5, 0, 0.5, 1].every((i) => [-1, 0, 1].every((j) => free(...at(i * a1, j * b1))))) continue;
      const ring = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => at(i, j));
      out.push(ring.map(([i, j]) => [w + i / KX, s + j / KY]));
      const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
      rings.push({ ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
    }
  });
  return out;
}

/** Every house that OpenStreetMap lacks. Outlines without a name that OpenStreetMap or Microsoft drew around a whole flight of houses give way to small ones. */
async function roofs(buildings, box, { ground, say }) {
  const up = await glo30(box, say), all = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)), onRim = ([lon, lat]) => RIM.some(({ box: b }) => lat > b[0] && lat < b[2] && lon > b[1] && lon < b[3]);
  const whole = (ring) => onRim(ring[0]) && flight(ring, up), found = all.filter((q) => !whole(q.ring)), flights = all.filter((q) => whole(q.ring)).map((q) => q.ring);
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i], line = lineOf(b), t = b.tags;
    if (b.type !== "way" || t.building !== "yes" || t.name || t.amenity || t.man_made || t.aerialway || t.tourism || t["building:levels"] || line.length < 5 || !whole(line.slice(0, -1))) continue;
    flights.push(line.slice(0, -1));
    buildings.splice(i, 1);
  }
  const [lat, lon, half] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2, ((box[2] - box[0]) / 2) * KY], size = Math.round(half / 5), photo = await (await sentinelPhoto(DAY, [lat, lon], half, size)).raw().toBuffer();
  const whiteAt = (a, o) => { const x = Math.round(((o - lon) * KX + half) / 10), y = Math.round((half - (a - lat) * KY) / 10), at = (Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x))) * 3; return Math.min(photo[at], photo[at + 1], photo[at + 2]); };
  const taken = [...buildings.map(lineOf).filter((l) => l.length > 3), ...found.map((q) => q.ring)], paths = ground.filter((g) => g.type === "way" && (g.tags?.highway || g.tags?.leisure === "swimming_pool")).map(lineOf);
  // Seen from above, a pool can pass for a roof.
  const pools = ground.filter((g) => g.type === "way" && g.tags?.leisure === "swimming_pool").map(lineOf), middle = (ring) => [0, 1].map((k) => ring.reduce((t, q) => t + q[k], 0) / ring.length);
  const [cy, cx, far] = CHURCHES, clear = ({ ring }) => ring.every(([o, a]) => Math.hypot((o - cx) * KX, (a - cy) * KY) > far) && !pools.some((pool) => inside(middle(ring), pool));
  const small = RIM.flatMap((b) => caveHouses(b, up, whiteAt, taken, paths, flights));
  say(`Added ${small.length} small houses on the white slopes of the rim, also in place of ${flights.length} outlines around whole rows of them.`);
  return { added: 0, houses: [...found, ...small.map((ring) => ({ ring }))].filter(clear) };
}

// Santorini is the rim of a drowned volcano. Its towns stand on cliffs up to 300 m high, so the ground is read from the sharpest open heights, 15 m apart.
// The map lacks many of the houses on the cliffs, so Overture's outlines fill them in. Nobody recorded heights. Houses here have one or two floors, so the usual ones are lower than elsewhere.
export default {
  box: [36.3, 25.28, 36.56, 25.56], ground: (box, say) => glo30(box, say), groundSource: GLO30, mountains: true, step: 15, roofs, usual: [4.5, 6, 7.5],
  // Churches are lime-washed too.
  stones: { "#cfc3ac": "#f3f1ec" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
