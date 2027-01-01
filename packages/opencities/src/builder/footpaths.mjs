// Footpaths, bike paths and paved squares away from the streets, such as the paths of a campus or a city park. `npm run new` runs this, and `npm run footpaths` reads them again. It writes only footpaths.json, so nothing else about a place changes.
// The lanes of a campus are often mapped as service roads, so those count too, but no driveways, alleys or rows of a parking lot.
// They are OpenStreetMap's, read by way of Overture Maps, like the stairs. Sidewalks and crossings are left out, because the viewer draws those with their street.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FROM, WIDE } from "../engine/footpath-kinds.mjs";
import { pack, unpack } from "../engine/garden-kinds.mjs";
import { area, inside, project, simplify } from "./geo.mjs";
import { overtureRows } from "./overture.mjs";
import { wayOf } from "./stairs.mjs";

const PATHS = /^(footway|path|cycleway|track|bridleway|steps|pedestrian|service)$/;
export const COLUMNS = ["class", "subclass", "subclass_rules", "sources", "road_surface", "road_flags", "level_rules", "width_rules", "access_restrictions", "geometry"];
/** The map ids and surfaces of squares are in another of Overture's lists. */
export const SQUARES = ["class", "sources", "surface", "level", "geometry"];
const BRIDGE = /bridge/, HIDDEN = /tunnel|indoor|covered|construction|abandoned/, STREETS = /sidewalk|crosswalk|crossing|driveway|alley|parking_aisle|drive_through/;
/** Meters between the spots of a line that are looked at, how far from the curb a sidewalk may run, and the shortest piece worth drawing. */
const STEP = 1, SIDEWALK = 4.5, LEAST = 2.5;

const surfaceOf = (r) => { const s = r.road_surface?.find((s) => !s.between)?.value ?? r.road_surface?.[0]?.value; return s && s !== "unknown" ? s : ""; };
/** What a path is made of. The map often doesn't say, and then it is what such a path usually is. */
export function kindOf(cls, surface = "") {
  if (cls === "steps") return "steps";
  if (/dirt|earth|ground|mud|sand|grass|unpaved|wood/.test(surface)) return "dirt";
  if (/gravel|pebble|compacted/.test(surface)) return "gravel";
  if (/stone|sett|brick|paver/.test(surface)) return "stone";
  if (/^(cycleway|service)$/.test(cls) || /asphalt/.test(surface)) return "asphalt";
  if (/pav|concrete/.test(surface) || cls === "footway" || cls === "pedestrian") return "concrete";
  return cls === "track" ? "gravel" : "dirt";
}
/** The pieces of a line that are bridges, as shares of it. */
const bridgesOf = (r) => (r.road_flags ?? []).filter((f) => f.values?.some((v) => BRIDGE.test(v))).map((f) => f.between ?? [0, 1]);
/** Tells which shares of a line a rule such as a sidewalk or a tunnel doesn't cover. A bridge counts as free where the map lays it on the ground, which `laid` says. */
function freeOf(r) {
  const off = [], bridges = bridgesOf(r), within = (list, at) => list.some(([a, b]) => at >= a && at <= b);
  if (r.subclass_rules?.length) { for (const s of r.subclass_rules) if (STREETS.test(s.value)) off.push(s.between ?? [0, 1]); } else if (STREETS.test(r.subclass ?? "")) off.push([0, 1]);
  for (const f of r.road_flags ?? []) if (f.values?.some((v) => HIDDEN.test(v))) off.push(f.between ?? [0, 1]);
  const levels = (r.level_rules ?? []).filter((l) => l.value).map((l) => l.between ?? [0, 1]);
  return (at, laid) => !within(off, at) && ((laid && within(bridges, at)) || (!within(bridges, at) && !within(levels, at)));
}
/** Paths behind somebody's gate stay off the map. One that is closed to all but people on foot is open. */
const isPrivate = (r) => { const rules = r.access_restrictions ?? []; return rules.some((a) => a.access_type === "denied" && !a.when && !a.between) && !rules.some((a) => a.access_type !== "denied" && a.when?.mode?.includes("foot") && !a.when.recognized?.length); };

/** The part of a line between two shares of its length. */
function partOf(line, [a, b]) {
  const long = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), all = long.reduce((t, l) => t + l, 0), at = (s) => { let i = 0; while (i < long.length - 1 && s > long[i]) s -= long[i++]; const t = long[i] ? Math.min(1, s / long[i]) : 0; return line[i].map((v, k) => v + (line[i + 1][k] - v) * t); };
  let gone = 0;
  return [at(a * all), ...line.slice(1, -1).filter((_, i) => (gone += long[i]) > a * all && gone < b * all), at(b * all)];
}

/** Tells how far a spot is outside the nearest street, which way that street runs, and how wide the street for walking is that it lies on. Everything is in meters. */
function streetsOf(roads, walking) {
  const CELL = 40, cells = new Map();
  // `scene.json` has the streets for walking and the footbridges too. They are paths themselves, so they cut nothing away.
  const own = new Set(walking.flatMap((l) => l.slice(1).flatMap(([x, y], i) => { const [a, b] = l[i], n = Math.ceil(Math.hypot(x - a, y - b)) || 1; return Array.from({ length: n + 1 }, (_, k) => `${Math.round(a + ((x - a) * k) / n)},${Math.round(b + ((y - b) * k) / n)}`); })));
  // Two spots of its longest piece must lie on a path, because one also does where a path crosses it.
  const walked = (l) => { let long = -1, at = 0; for (let i = 0; i + 3 < l.length; i += 2) { const d = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); if (d > long) { long = d; at = i; } } return [0.3, 0.7].every((t) => { const [x, y] = [0, 1].map((k) => Math.round((l[at + k] + (l[at + 2 + k] - l[at + k]) * t) / 2)); return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => own.has(`${x + i},${y + j}`))); }); };
  for (const [width, ...l] of roads) { const foot = width < 9 && walked(l); for (let i = 0; i + 3 < l.length; i += 2) {
    const [ax, ay, bx, by] = [l[i], l[i + 1], l[i + 2], l[i + 3]].map((v) => v / 2), room = width / 2 + SIDEWALK, s = [ax, ay, bx, by, width / 2, foot];
    for (let x = Math.floor((Math.min(ax, bx) - room) / CELL); x <= Math.floor((Math.max(ax, bx) + room) / CELL); x++) for (let y = Math.floor((Math.min(ay, by) - room) / CELL); y <= Math.floor((Math.max(ay, by) + room) / CELL); y++) { const k = `${x},${y}`, list = cells.get(k); if (list) list.push(s); else cells.set(k, [s]); }
  } }
  return ([x, y], [dx, dy]) => {
    let out = Infinity, beside = false, laid = 0;
    for (const [ax, ay, bx, by, half, foot] of cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
      const ux = bx - ax, uy = by - ay, l = Math.hypot(ux, uy) || 1, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (l * l))), off = Math.hypot(ax + ux * t - x, ay + uy * t - y) - half;
      if (foot) { if (off + half < 1) laid = Math.max(laid, half * 2); continue; }
      out = Math.min(out, off);
      if (off < SIDEWALK && Math.abs((ux * dx + uy * dy) / l) > 0.94) beside = true;
    }
    return { out, beside, laid };
  };
}

/** The paths among Overture's rows, in order of their map id: [id, kind, line, width]. The width is left out when it is the usual one of its class. What lies on a street, or runs right beside one as its sidewalk, is cut away. `roads` are the streets of `scene.json`. A line across one of the `squares` only shows the way over it, so there it is made of what the square is. */
export function pathsFrom(rows, { center, reach }, roads = [], skip = new Set(), squares = []) {
  const { exact: to, from } = project(center), lineOf = (r) => r.geometry.coordinates.map(([lon, lat]) => to({ lat, lon }).map((v) => v / 2)), street = streetsOf(roads, rows.filter((r) => PATHS.test(r.class) && r.geometry?.type === "LineString").flatMap((r) => (r.class === "pedestrian" ? [lineOf(r)] : bridgesOf(r).map((b) => partOf(lineOf(r), b))))), out = [], count = new Map();
  const floors = squares.map(([, kind, ...rings]) => { const all = rings.map((g) => unpack(g).map(([lat, lon]) => to({ lat, lon }).map((v) => v / 2))), xs = all[0].map((p) => p[0]), ys = all[0].map((p) => p[1]); return { kind, all, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  const floorAt = (p) => floors.find(({ all: [outer, ...holes], box: [w, s, e, n] }) => p[0] >= w && p[0] <= e && p[1] >= s && p[1] <= n && inside(p, outer) && !holes.some((h) => inside(p, h)))?.kind;
  const sorted = rows.filter((r) => PATHS.test(r.class) && r.geometry?.type === "LineString" && wayOf(r) && !skip.has(wayOf(r)) && !isPrivate(r)).map((r) => [Number(wayOf(r).slice(1)), r.geometry.coordinates[0].join(), r]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map((r) => r[2]);
  for (const r of sorted) {
    const line = lineOf(r), way = wayOf(r), free = freeOf(r), long = line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0), kind = kindOf(r.class, surfaceOf(r));
    const said = r.width_rules?.find((w) => !w.between)?.value, wide = said >= WIDE.least && said <= WIDE.most ? Math.round(said * 10) / 10 : WIDE.usual[r.class];
    // Every meter of the line is looked at, and it is cut where it can't be shown.
    const spots = [];
    let s = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (!l) continue;
      const d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.max(1, Math.ceil(l / STEP));
      for (let k = i && spots.length ? 1 : 0; k <= n; k++) {
        const at = [p[0] + (d[0] * l * k) / n, p[1] + (d[1] * l * k) / n], { out: off, beside, laid } = street(at, d), share = (s + (l * k) / n) / long;
        spots.push({ at, corner: k === 0 || k === n, ok: Math.max(Math.abs(at[0]), Math.abs(at[1])) <= reach && free(share, laid) && off > 0.2, beside, wide: Math.max(wide, laid), floor: kind === "steps" ? undefined : floorAt(at) });
      }
      s += l;
    }
    // A path that meets a street runs beside another for a few steps only. A sidewalk keeps beside it.
    for (let i = 0; i < spots.length; ) { let j = i; while (j < spots.length && spots[j].beside === spots[i].beside) j++; if (spots[i].beside && (j - i > 8 || (i === 0 && j === spots.length))) for (let k = i; k < j; k++) spots[k].ok = false; i = j; }
    for (let i = 0; i < spots.length; i++) {
      if (!spots[i].ok) continue;
      let j = i;
      // A footbridge is as wide as the street that the map lays there, and a line across a square is paved like the square, so each is a piece of its own.
      const { wide: across, floor } = spots[i], made = floor ?? kind, same = (p) => p.wide === across && (p.floor ?? kind) === made;
      while (j + 1 < spots.length && spots[j + 1].ok && same(spots[j + 1])) j++;
      let a = i, b = j + (spots[j + 1]?.ok ? 1 : 0);
      const alone = b === j && !spots[i - 1]?.ok;
      i = j;
      // The viewer rounds the ends, so a piece beside a square of another paving stops half its width short and doesn't reach into it.
      const other = (p) => { const f = floorAt(p); return f && f !== made; }, reaches = (k, step) => { const [x, y] = spots[k].at, [u, v] = spots[k + step].at, l = Math.hypot(x - u, y - v) || 1, m = (across * 0.45) / l; return other([x, y]) || other([x + (x - u) * m, y + (y - v) * m]); };
      if (made !== "steps") { while (a < b && reaches(a, 1)) a++; while (b > a && reaches(b, -1)) b--; }
      const kept = simplify(spots.slice(a, b + 1).filter((p, k, all) => p.corner || k === 0 || k === all.length - 1).map((p) => p.at), 0.15), far = kept.slice(1).reduce((t, p, k) => t + Math.hypot(p[0] - kept[k][0], p[1] - kept[k][1]), 0);
      if (kept.length < 2 || far < (alone ? LEAST : 0.5)) continue;
      const n = (count.get(way) ?? 0) + 1;
      count.set(way, n);
      out.push([n > 1 ? `${way}-${n}` : way, made, pack(kept.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), across]);
    }
  }
  return out;
}

/** What a square is made of when the map doesn't say, but says that the paths across it are mostly stone or brick: the same. Asphalt or dirt says little about the rest of a square. */
function pavingOf([outer, ...holes], known) {
  const xs = outer.map((p) => p[0]), ys = outer.map((p) => p[1]), [w, s, e, n] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], sum = {};
  for (const { kind, spots, box } of known) if (box[0] <= e && box[2] >= w && box[1] <= n && box[3] >= s) for (const p of spots) if (inside(p, outer) && !holes.some((h) => inside(p, h))) sum[kind] = (sum[kind] ?? 0) + STEP;
  const [kind, far] = Object.entries(sum).sort((a, b) => b[1] - a[1])[0] ?? [];
  return kind === "stone" && far >= 5 ? kind : undefined;
}

/** The squares that people walk on, in order of their map id: [id, kind, outline, ...holes]. `lines` are the rows of the paths, which may know what a square is made of. */
export function squaresFrom(rows, { center, reach }, skip = new Set(), lines = []) {
  const { exact: to, from } = project(center), out = [], count = new Map();
  const known = lines.filter((r) => PATHS.test(r.class) && !/^(steps|service)$/.test(r.class) && r.geometry?.type === "LineString" && surfaceOf(r)).map((r) => {
    const line = r.geometry.coordinates.map(([lon, lat]) => to({ lat, lon }).map((v) => v / 2)), xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
    const spots = line.slice(1).flatMap(([x, y], i) => { const [a, b] = line[i], n = Math.round(Math.hypot(x - a, y - b) / STEP); return Array.from({ length: n }, (_, k) => [a + ((x - a) * (k + 0.5)) / n, b + ((y - b) * (k + 0.5)) / n]); });
    return { kind: kindOf(r.class, surfaceOf(r)), spots, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  for (const r of rows) {
    const id = r.sources?.find((s) => s.dataset === "OpenStreetMap")?.record_id?.match(/^[wr]\d+/)?.[0];
    if (r.class !== "pedestrian" || !id || skip.has(id) || r.level) continue;
    for (const rings of r.geometry?.type === "Polygon" ? [r.geometry.coordinates] : r.geometry?.type === "MultiPolygon" ? r.geometry.coordinates : []) {
      const kept = rings.map((ring) => simplify(ring.map(([lon, lat]) => to({ lat, lon }).map((v) => v / 2)), 0.15).slice(0, -1)), size = (g) => Math.abs(area(g)) * 4;
      if (kept[0].length < 3 || size(kept[0]) < 12 || !kept[0].every((p) => Math.max(...p.map(Math.abs)) <= reach)) continue;
      out.push([id, (!r.surface && pavingOf(kept, known)) || kindOf("pedestrian", r.surface ?? ""), ...kept.filter((g, i) => g.length > 2 && (!i || size(g) > 1)).map((g) => pack(g.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })))]);
    }
  }
  out.sort((a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? 1 : -1) || a[2][0] - b[2][0] || a[2][1] - b[2][1]);
  for (const s of out) { const n = (count.get(s[0]) ?? 0) + 1; count.set(s[0], n); if (n > 1) s[0] += `-${n}`; }
  return out;
}

/** Writes `footpaths.json`. `read` gives Overture's rows of a kind in a box, for tests and for reading many places at once. */
export async function addFootpaths(folder, say, { read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "footpaths.json"), [lat, lon] = place.center;
  // A park's paths are among its roads already.
  if (place.kind === "park") return say(`Footpaths: ${place.name} is a park, whose map has its paths already.`);
  const scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), pools = join(folder, "pools.json");
  const drawn = new Set([...(scene.models ?? []), ...(existsSync(pools) ? JSON.parse(readFileSync(pools, "utf8")).pools ?? [] : [])].flatMap((m) => [m.id, m.building, ...(m.replaces ?? [])]).filter(Boolean));
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), box = [lat - dLat, lon - dLon, lat + dLat, lon + dLon];
  const rowsOf = read ?? (async (kind) => { const rows = [], line = kind === "transportation/segment"; await overtureRows(kind, line ? "footpaths" : "squares", box, line ? COLUMNS : SQUARES, (r) => { if ((line ? PATHS : /^pedestrian$/).test(r.class)) rows.push(r); }, say); return rows; });
  const [lines, areas] = [await rowsOf("transportation/segment", box), await rowsOf("base/land_use", box)];
  const squares = squaresFrom(areas, place, drawn, lines);
  // A bridge that the map raises is drawn with its deck, and no path belongs on the ground under it.
  const ends = ([, x, y, ...l]) => [x, y, l.at(-2), l.at(-1)].join(), raised = new Set((scene.decks ?? []).flatMap(([, x, y, ...l]) => [[x, y, l.at(-3), l.at(-2)].join(), [l.at(-3), l.at(-2), x, y].join()]));
  // The outline of a square is often among the paths too.
  const paths = pathsFrom(lines, place, (scene.roads ?? []).filter((l) => !raised.has(ends(l))), new Set([...drawn, ...squares.map(([id]) => id.split("-")[0])]), squares);
  if (!paths.length && !squares.length) { if (existsSync(file)) rmSync(file); return say(`Footpaths: the map has none in ${place.name}.`); }
  const list = (l) => l.map((p) => JSON.stringify(p)).join(",\n");
  writeFileSync(file, `{"source":"${FROM.source}","license":"${FROM.license}","read":"${new Date().toISOString().slice(0, 10)}","paths":[\n${list(paths)}\n],"squares":[\n${list(squares)}\n]}\n`);
  say(`Footpaths: ${paths.length} paths and ${squares.length} squares in ${place.name}.`);
}
