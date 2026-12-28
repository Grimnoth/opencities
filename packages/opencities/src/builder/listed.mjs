// Paints the old buildings of a place by a list of where they stand, for countries whose open list of protected buildings says little about what they are made of.
import { area, boxOf, inside, METERS } from "./geo.mjs";

/** A number from 0 to 1 that is always the same for one name. */
const roll = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32; };
const pick = (list, s) => list[Math.floor(roll(s) * list.length)];
/** Meters from a spot to an outline, or 0 inside it. */
const gap = ([x, y], ring) => {
  if (inside([x, y], ring)) return 0;
  return ring.reduce((best, a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); }, Infinity);
};

/**
 * Colors each building that a point of the list stands on or beside, and says how many. `points` are [lat, lon, kind], and `paints` holds the colors of `walls` and `roofs` for each kind, of which every building gets its own.
 * A building whose color or material is on the map keeps it. `sections` are the parts that some buildings are drawn from, which get the same colors.
 */
export function paintListed(buildings, points, center, paints, sections = []) {
  const NEAR = 8, CELL = 50, kx = METERS * Math.cos((center[0] * Math.PI) / 180), to = (lat, lon) => [(lon - center[1]) * kx, (lat - center[0]) * METERS], cells = new Map(), done = new Map();
  for (const [lat, lon, kind] of points) { const p = to(lat, lon), k = p.map((v) => Math.floor(v / CELL)).join(); cells.set(k, [...(cells.get(k) ?? []), [p, kind]]); }
  for (const b of buildings) {
    const line = (b.geometry ?? b.members?.find((m) => m.role === "outer" && m.geometry)?.geometry ?? []).filter(Boolean).map((q) => to(q.lat, q.lon)), t = b.tags ?? (b.tags = {});
    // `area` expects half meters, so this leaves out what is smaller than 40 square meters.
    if (line.length < 4 || Math.abs(area(line)) * 4 < 40 || t["building:colour"] || t["building:material"]) continue;
    const [x0, y0, x1, y1] = boxOf(line); let best = NEAR, kind;
    for (let i = Math.floor((x0 - NEAR) / CELL); i <= Math.floor((x1 + NEAR) / CELL); i++) for (let j = Math.floor((y0 - NEAR) / CELL); j <= Math.floor((y1 + NEAR) / CELL); j++) for (const [p, k] of cells.get(`${i},${j}`) ?? []) { const d = gap(p, line); if (d < best) [best, kind] = [d, k]; }
    if (!paints[kind]) continue;
    const paint = { "building:colour": pick(paints[kind].walls, b.id), ...(!t["roof:colour"] && !t["roof:material"] && { "roof:colour": pick(paints[kind].roofs, `${b.id} roof`) }) };
    Object.assign(t, paint); done.set(b.id, paint);
    for (const o of b.official ? [b.official, ...(b.official.pieces ?? [])] : []) { o.walls = paint["building:colour"]; o.color ||= paint["roof:colour"] ?? ""; }
  }
  for (const s of sections) { const paint = done.get(Math.floor(s.id / 100)); if (paint) s.tags = { ...paint, ...s.tags }; }
  return done.size;
}
