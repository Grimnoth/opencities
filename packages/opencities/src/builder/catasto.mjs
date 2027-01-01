// The plots of Italy's land registry, which show where one house ends and the next begins. For old towns whose blocks OpenStreetMap draws as one building.
import { parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { boxOf, inside, METERS, middle, project, simplify, tidy } from "./geo.mjs";
import { getBytes } from "./net.mjs";

const RELEASE = "2026-09-23", FILES = "https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/ondata/cadastral-italy-geospatial-data";
export const PLOTS = { name: "Agenzia delle Entrate and ISTAT, republished by onData APS, edited by OpenCities", license: "CC BY 4.0", url: "https://source.coop/ondata/cadastral-italy-geospatial-data" };

/** Every plot of a town, by its land registry code such as L331, as { sheet, ring } with corners in [longitude, latitude]. Streets and water are left out. The file holds shapes and plot numbers, and nothing about owners. */
export async function plotsOf(region, code) {
  const b = await getBytes(`${FILES}/rilascio%3D${RELEASE}/particelle/regione%3D${region}/cod_catastale%3D${code}/${code}_particelle.parquet`), file = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  const rows = await parquetReadObjects({ file, compressors, columns: ["tipo", "foglio", "allegato", "sviluppo", "geometry"] });
  return rows.filter((r) => r.tipo === "particella").flatMap((r) => (r.geometry.type === "Polygon" ? [r.geometry.coordinates] : r.geometry.coordinates).map(([ring]) => ({ sheet: `${r.foglio}|${r.allegato ?? ""}|${r.sviluppo ?? ""}`, ring: ring.slice(0, -1).map(([x, y]) => [x, y]) })));
}

/** Moves the plots of a sheet to where they belong, from { at: [lat, lon], east, north, turn }: turned around `at` by degrees against the clock, then moved by meters. The registry's old paper sheets can lie tens of meters off. */
export function laid(ring, { at: [lat, lon], east, north, turn }) {
  const kx = METERS * Math.cos((lat * Math.PI) / 180), c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  return ring.map(([x, y]) => { const u = (x - lon) * kx, v = (y - lat) * METERS; return [lon + (u * c - v * s + east) / kx, lat + (u * s + v * c + north) / METERS]; });
}

const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const signed = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) / 2;
/** The nearest point to `p` on the line from `a` to `b`. */
const onto = ([x, y], [ax, ay], [bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; return [ax + t * (bx - ax), ay + t * (by - ay)]; };
const off = (p, a, b) => { const q = onto(p, a, b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

/** Cuts lines wherever they meet, with every corner on a whole number, until none cross. */
function noded(lines) {
  const name = (p) => p.join(","), all = new Map(), add = (into, a, b) => { if (a[0] !== b[0] || a[1] !== b[1]) into.set([name(a), name(b)].sort().join(" "), [a, b]); };
  for (const [a, b] of lines) add(all, a, b);
  for (let now = all, turn = 0; turn < 12; turn++) {
    const list = [...now.values()], spots = new Map(list.flat().map((p) => [name(p), p]));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const [a, b] = list[i], [c, d] = list[j];
      if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue;
      const u = cross(c, d, a), v = cross(c, d, b), s = cross(a, b, c), t = cross(a, b, d);
      if (u * v < 0 && s * t < 0) { const k = u / (u - v), p = [Math.round(a[0] + k * (b[0] - a[0])), Math.round(a[1] + k * (b[1] - a[1]))]; spots.set(name(p), p); }
    }
    const next = new Map();
    for (const [a, b] of list) {
      const on = [...spots.values()].filter((p) => p !== a && p !== b && name(p) !== name(a) && name(p) !== name(b) && off(p, a, b) < 0.71).sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]));
      [a, ...on, b].slice(1).forEach((p, i, l) => add(next, i ? l[i - 1] : a, p));
    }
    if (next.size === now.size && [...next.keys()].every((k) => now.has(k))) return list;
    now = next;
  }
  return null;
}

/** Walks around every area that lines enclose. Areas come out against the clock, and whatever lies around them with the clock. Sides are names of corners. */
function areasIn(sides) {
  const from = new Map(), spot = (n) => n.split(",").map(Number), left = new Set(sides.map(([a, b]) => `${a} ${b}`)), out = [];
  const angle = (a, b) => { const [x, y] = spot(a), [u, v] = spot(b); return Math.atan2(v - y, u - x); }, round = (v) => { const t = v % (2 * Math.PI); return t > 1e-9 ? t : t + 2 * Math.PI; };
  for (const [a, b] of sides) (from.get(a) ?? from.set(a, []).get(a)).push(b);
  for (const start of left) {
    const ring = [];
    // At each corner it takes the sharpest turn to the left, until it is back at the start.
    for (let side = start; side && left.has(side); ) { left.delete(side); const [a, b] = side.split(" "), came = angle(b, a); ring.push(a); const next = [...(from.get(b) ?? [])].sort((p, q) => round(came - angle(b, p)) - round(came - angle(b, q)))[0]; side = next && `${b} ${next}`; }
    out.push(ring);
  }
  return out;
}

/** A spot well inside an outline and outside its holes. */
function heart(ring, holes = []) {
  const [a, b, c, d] = boxOf(ring), sides = [ring, ...holes].flatMap((r) => r.map((q, n) => [q, r[(n + 1) % r.length]])); let best = null, far = -1;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const p = [a + ((i + 0.5) / 12) * (c - a), b + ((j + 0.5) / 12) * (d - b)]; if (!inside(p, ring) || holes.some((h) => inside(p, h))) continue; const k = Math.min(...sides.map(([q, r]) => off(p, q, r))); if (k > far) [best, far] = [p, k]; }
  return best && { at: best, far };
}

/**
 * Cuts a block into its houses along the plots that lie on it. Everything is in half meters, so houses share their walls exactly and together fill the block as it was.
 * A plot's corner within `snap` of the block's edge moves onto it, because the two maps differ by a meter or two. A scrap too small or thin for a house joins the neighbor with which it shares the longest wall.
 * Gives a list of outlines, or null when the block stays whole.
 */
export function divide(block, yards, plots, { snap = 6, least = 120, thin = 3 } = {}) {
  const whole = [block, ...yards], sidesOf = (r) => r.map((p, i) => [p, r[(i + 1) % r.length]]), edges = whole.flatMap(sidesOf), corners = whole.flat();
  const settle = (p) => {
    const near = corners.map((q) => [Math.hypot(p[0] - q[0], p[1] - q[1]), q]).sort((a, b) => a[0] - b[0])[0];
    if (near[0] <= snap * 0.7) return near[1];
    const [d, q] = edges.map(([a, b]) => { const s = onto(p, a, b); return [Math.hypot(p[0] - s[0], p[1] - s[1]), s]; }).sort((a, b) => a[0] - b[0])[0];
    return (d <= snap ? q : p).map(Math.round);
  };
  const laidOut = plots.map((r) => r.map(settle).filter((p, i, l) => { const q = l[(i + 1) % l.length]; return p[0] !== q[0] || p[1] !== q[1]; })).filter((r) => r.length > 2);
  const lines = noded([...edges, ...laidOut.flatMap(sidesOf)]);
  if (!lines) return null;
  const name = (p) => p.join(","), spot = (n) => n.split(",").map(Number), within = (p) => inside(p, block) && !yards.some((y) => inside(p, y));
  // Each area belongs to the smallest plot over it, or to none.
  const owner = new Map(), groups = [];
  const rings = areasIn(lines.flatMap(([a, b]) => [[name(a), name(b)], [name(b), name(a)]])).map((names) => { const ring = names.map(spot); return { names, ring, size: signed(ring), holes: [] }; }), areas = rings.filter((q) => q.size > 0).sort((a, b) => a.size - b.size);
  // Something that touches nothing around it, such as a courtyard, is a hole in the smallest area around it.
  for (const q of rings) if (q.size <= 0) areas.find((o) => o.size > -q.size && !o.names.includes(q.names[0]) && inside(q.ring[0], o.ring))?.holes.push(q);
  for (const { names, ring, size, holes } of areas) {
    const c = heart(ring, holes.map((h) => h.ring)); if (c && !within(c.at)) continue;
    const plot = c ? laidOut.map((r, i) => [i, r]).filter(([, r]) => inside(c.at, r)).sort((a, b) => Math.abs(signed(a[1])) - Math.abs(signed(b[1])))[0]?.[0] ?? -1 : -1, group = groups.push({ size: size + holes.reduce((t, h) => t + h.size, 0), plot }) - 1;
    for (const l of [names, ...holes.map((h) => h.names)]) l.forEach((n, i) => owner.set(`${n} ${l[(i + 1) % l.length]}`, group));
  }
  const back = (k) => k.split(" ").reverse().join(" "), long = (k) => { const [a, b] = k.split(" ").map(spot); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const join = (from, to) => { for (const [k, g] of owner) if (g === from) owner.set(k, to); groups[to].size += groups[from].size; groups[from].size = 0; };
  const touching = (g) => { const by = new Map(); for (const [k, o] of owner) if (o === g) { const n = owner.get(back(k)) ?? -1; if (n >= 0 && n !== g) by.set(n, (by.get(n) ?? 0) + long(k)); } return [...by].sort((a, b) => b[1] - a[1]); };
  // The parts of one plot that touch are one house.
  for (let again = true; again; ) { again = false; for (const [k, g] of owner) { const n = owner.get(back(k)) ?? -1; if (g >= 0 && n >= 0 && n !== g && groups[g].plot >= 0 && groups[g].plot === groups[n].plot) { join(n, g); again = true; break; } } }
  const ringsOf = (g) => areasIn([...owner].filter(([k, o]) => o === g && owner.get(back(k)) !== g).map(([k]) => k.split(" "))).map((r) => r.map(spot));
  for (let done = false; !done; ) {
    done = true;
    const small = groups.map((q, i) => [q.size, i]).filter(([s]) => s > 0).sort((a, b) => a[0] - b[0]);
    for (const [size, g] of small) {
      const rings = ringsOf(g), outer = rings.filter((r) => signed(r) > 0);
      if (size >= least && outer.length === 1 && (heart(outer[0], rings.filter((r) => signed(r) < 0))?.far ?? 0) >= thin) continue;
      const to = touching(g)[0]; if (!to) continue;
      join(g, to[0]); done = false; break;
    }
  }
  const out = groups.flatMap((q, g) => { if (!q.size) return []; const rings = ringsOf(g), outer = rings.filter((r) => signed(r) > 0); return outer.length ? [{ ring: outer.sort((a, b) => signed(b) - signed(a))[0], holes: rings.filter((r) => signed(r) < 0) }] : []; });
  return out.length > 1 ? out : null;
}

const lineOf = (e) => (e.geometry ?? e ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
/** One building, however many plots it stands on. */
const ONE = /^(church|cathedral|chapel|monastery|basilica|palace|castle|public|government|civic|hospital|school|university|train_station|industrial|warehouse|hangar|sports_centre|stadium|museum|hotel|ship)$/;
const size = (r) => Math.abs(signed(r)) / 4;
/** Gives a function that cuts one block of a town along its plots, in half meters around `center`, or null where the block stays whole. `sheets` says where each map sheet belongs, or `true` for one that lies right as it is. A sheet that isn't in it is left out. */
export async function cutter({ region, code, sheets }, center) {
  const { exact } = project(center), to = ([lon, lat]) => exact({ lat, lon }).map(Math.round);
  const plots = (await plotsOf(region, code)).filter((q) => sheets[q.sheet]).map((q) => { const at = sheets[q.sheet], ring = (at === true ? q.ring : laid(q.ring, at)).map(to); return { sheet: q.sheet, ring, box: boxOf(ring) }; });
  return (ring, yards) => {
    const [x0, y0, x1, y1] = boxOf(ring), spots = [];
    for (let x = x0 + 2; x < x1; x += 4) for (let y = y0 + 2; y < y1; y += 4) if (inside([x, y], ring) && !yards.some((h) => inside([x, y], h))) spots.push([x, y]);
    // Two sheets can show the same block. The one that covers most of it goes first, and the others only fill what it leaves open.
    const over = plots.filter((q) => q.box[0] < x1 && q.box[2] > x0 && q.box[1] < y1 && q.box[3] > y0).map((q) => ({ ...q, on: spots.flatMap((p, i) => (inside(p, q.ring) ? [i] : [])) })).filter((q) => q.on.length && q.on.length < spots.length * 0.9), by = {}, taken = new Set(), used = [];
    for (const q of over) by[q.sheet] = (by[q.sheet] ?? 0) + q.on.length;
    for (const q of over.sort((p, q) => by[q.sheet] - by[p.sheet] || q.on.length - p.on.length)) {
      const twice = q.on.filter((i) => taken.has(i)).length;
      if (used.length && q.sheet !== used[0].sheet ? twice : twice > q.on.length * 0.3) continue;
      q.on.forEach((i) => taken.add(i)); used.push(q);
    }
    return used.length ? divide(ring, yards, used.map((q) => q.ring)) : null;
  };
}

/** For a city's `split`: cuts each block that OpenStreetMap draws as one building into its houses. `registry` is as for `cutter`, `level` gives the height of an outline up to the gutter, and `roof` what stands on it. */
export const byPlots = ({ registry, town, level, roof, from = 300 }) => async (buildings, center, box, say = () => {}) => {
  const { to: spot, from: place } = project(center), to = ([lon, lat]) => spot({ lat, lon }), back = (p) => { const { lat, lon } = place(p); return [lon, lat]; };
  const cutUp = await cutter(registry, center), heights = await level(box, say), found = [], half = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  let blocks = 0, houses = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, outer = b.geometry ? [b] : (b.members ?? []).filter((m) => m.role === "outer");
    if (outer.length !== 1 || ONE.test(t.building) || t.amenity === "place_of_worship" || t.historic || (t["roof:shape"] && t["roof:shape"] !== "flat")) continue;
    const line = lineOf(outer[0]); if (line.length < 4 || !inside(middle(line), town)) continue;
    const ring = tidy(simplify(line.map(to), 0.7)); if (!ring || size(ring) < from) continue;
    const yards = (b.members ?? []).filter((m) => m.role === "inner").map((m) => tidy(simplify(lineOf(m).map(to), 0.7))).filter((h) => h && size(h) > 30 && h.every((p) => inside(p, ring)));
    const parts = cutUp(ring, yards); if (!parts) continue;
    const lines = parts.map((q) => { const own = q.ring.map(back); return [...own, own[0]]; }), own = lines.map(heights), known = own.filter(Boolean);
    found.push({ b, t, line, parts, lines, own, usual: parseFloat(t.height) || heights(line) || half(known) || b.official?.eaves });
  }
  // A block without any height stands as high as most of the others.
  const most = half(found.flatMap((q) => q.own.filter(Boolean)));
  for (const { b, t, line, parts, lines, own, usual = most } of found) {
    if (!usual) continue;
    const close = (r) => [...r, r[0]].map(([x, y]) => [x / 2, y / 2]), pieces = parts.map((q, i) => { const m = own[i] ?? usual; return { ...roof(t, lines[i], m), eaves: m, ring: close(q.ring), holes: q.holes.map(close) }; });
    b.official = { ...(b.official ?? roof(t, line, usual)), pieces }; blocks++; houses += pieces.length;
  }
  say(`The land registry divides ${blocks} blocks of the old town into ${houses} houses.`);
  return { houses, source: { ...PLOTS, used: "Where one house ends and the next begins" } };
};

/** Cuts the outlines of a coarse survey that hold a whole block, as pieces { ring, holes, m } in [longitude, latitude]. Each house takes its own height where `heights` has one. */
export async function housesOf(pieces, registry, center, heights, from = 300) {
  const { to: spot, from: place } = project(center), to = ([lon, lat]) => spot({ lat, lon }), back = (p) => { const { lat, lon } = place(p); return [lon, lat]; }, cutUp = await cutter(registry, center);
  return pieces.flatMap((q) => {
    const ring = tidy(simplify(q.ring.map(to), 0.7)); if (!ring || size(ring) < from) return [q];
    const yards = (q.holes ?? []).map((h) => tidy(simplify(h.map(to), 0.7))).filter((h) => h && size(h) > 30 && h.every((p) => inside(p, ring)));
    return cutUp(ring, yards)?.map((o) => { const own = o.ring.map(back); return { ...q, ring: own, holes: o.holes.map((h) => h.map(back)), m: heights([...own, own[0]]) ?? q.m }; }) ?? [q];
  });
}
