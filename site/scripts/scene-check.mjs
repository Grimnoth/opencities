// Compares the map of a place in a pull request with the same place on main, and lists what a person would otherwise have to find by looking:
// buildings that are gone, drawn twice, in the air, in the ground, in water or on a road, models that never reached the map, landmarks under the ground, bridges beside their road, and steps in a track.
//
//   node site/scripts/scene-check.mjs 996                 a pull request, against main as it is now
//   node site/scripts/scene-check.mjs 996 --json out.json  the same, and everything it found as JSON. "-" prints only the JSON
//   node site/scripts/scene-check.mjs --head <commit> --main <commit> [--place in/kovalam]
// With --new it looks only at places that main doesn't have yet.
//
// It reads files from git as data. It never runs or checks out anything from the pull request, and it changes nothing on GitHub or in your files. Only for a new city does it also ask OpenStreetMap, once, what its entry there is.
// A shallow copy gets only the commits it asks for, without what came before them, so run `git fetch --unshallow` there before you merge main.
// An `error` is most likely a fault and a `warning` is worth a look. `info` is as common in places that were merged, so it says little by itself.
// What it finds is advice for a reviewer, so it ends well however much there is. It only fails when it couldn't look.
// A place takes a few seconds, and a large one half a minute. A map made to be slow could take far longer, so give a job a time limit, and count a run that didn't end well as not looked at.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

import { area, boxOf, inside, project } from "../../packages/opencities/src/builder/geo.mjs";
import { getJson } from "../../packages/opencities/src/builder/net.mjs";
import { isDistrict } from "../../packages/opencities/src/builder/places.mjs";
import { cornersOf } from "../../packages/opencities/src/builder/models.mjs";
import { onRoads, within } from "../../packages/opencities/src/builder/standing.mjs";

/** In meters, square meters and shares of an outline. Each was set by measuring pull requests that were sent back and ones that were merged. */
export const LIMITS = {
  /** How much of a building may have nothing on it any more, and when all of it counts as gone. */
  lost: 0.5, gone: 0.9,
  /** How much of one building may lie inside another. */
  twice: 0.8,
  /** How much of a plain block may show through the model over it. */
  through: 0.2,
  /** How far off the ground a model or a section may start. */
  floating: 1,
  /** How far the ground may rise over the foot of a model. */
  buried: 1.5,
  /** How much of a building may be in water, and when all of it counts as in water. */
  wet: 0.5, drowned: 0.9,
  /** How much of a building may be on a road, and how many meters of the road's middle line may run under it. */
  road: 0.5, middle: 3,
  /** How far the middle of a contributed bridge may be from the middle of its road. One that was sent back was 6 m off, and most that were merged are within 3. */
  aside: 4,
  /** How far apart in height two tracks may meet. One that was sent back had steps of 1.0 and 1.2 m, and 241 of the 243 places with trains have none this large. */
  step: 0.8,
  /** The same room as `checkBuilding` leaves between a height and a shape. */
  height: (said) => Math.max(3, said * 0.05),
};
/** Half meters from the center that anything on a map can be, and how many squares of 32 half meters everything on one may cover together. Real maps stay under 42,000 and 10 million. More would fill the memory. */
const FAR = 100_000, FULL = 25e6;

const pairs = (f) => { const r = []; for (let i = 0; i + 1 < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
const round = (n, k = 1) => Math.round(n * 10 ** k) / 10 ** k;
const rings = (l) => (l ?? []).map(pairs).filter((r) => r.length > 2);
const areaOf = (ring) => Math.abs(area(ring));

/** Finds the shapes near a spot, or under a box, quickly. */
function index(boxes, cell = 64) {
  const cells = new Map(), key = (i, j) => i * 100003 + j;
  boxes.forEach(([a, b, c, d], n) => { for (let i = Math.floor(a / cell); i <= Math.floor(c / cell); i++) for (let j = Math.floor(b / cell); j <= Math.floor(d / cell); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(n); else cells.set(k, [n]); } });
  return ([x, y]) => (cells.get(key(Math.floor(x / cell), Math.floor(y / cell))) ?? []).filter((n) => { const [a, b, c, d] = boxes[n]; return x >= a && x <= c && y >= b && y <= d; });
}

/** Evenly spread spots inside an outline, a meter or more apart, in half meters. */
function spotsIn(ring, most = 100) {
  const [a, b, c, d] = boxOf(ring), step = Math.max(2, Math.sqrt(((c - a) * (d - b)) / most)), out = [];
  for (let x = a + step / 2; x < c; x += step) for (let y = b + step / 2; y < d; y += step) if (inside([x, y], ring)) out.push([x, y]);
  return out.length ? out : [[ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]];
}

/** Whether two boxes overlap, or come within half a meter of each other. */
const beside = (a, b) => a[0] <= b[2] + 1 && b[0] <= a[2] + 1 && a[1] <= b[3] + 1 && b[1] <= a[3] + 1;

/** How far a spot is from a line between two others. */
const off = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };

/** Whether two outlines overlap, or come within half a meter of each other. */
function meet(a, b) {
  const left = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) > (by - ay) * (x - ax);
  return inside(a[0], b) || inside(b[0], a) || a.some((p, i) => { const q = a[(i + 1) % a.length]; return b.some((c, j) => { const d = b[(j + 1) % b.length]; return off(p, c, d) <= 1 || off(c, p, q) <= 1 || (left(p, q, c) !== left(p, q, d) && left(c, d, p) !== left(c, d, q)); }); });
}

/** The height of a triangle over a spot in it. */
function heightAt([[ax, ay, a], [bx, by, b], [cx, cy, c]], [x, y]) {
  const all = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy), u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / all, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / all;
  return a * u + b * v + c * (1 - u - v);
}

/** What of a triangle lies between two heights, as an outline on the map. Of a wall that stands straight up, that is a line. */
function between(t, low, high) {
  const cut = (l, at, side) => l.flatMap((p, i) => { const q = l[(i + 1) % l.length], d = (p[2] - at) * side, e = (q[2] - at) * side, k = d / (d - e); return [...(d >= 0 ? [p] : []), ...(d * e < 0 ? [[p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, at]] : [])]; });
  return cut(cut(t, low, 1), high, -1);
}

/** Whether two triangles come within half a meter of each other at one and the same height. From every spot of one to every spot of the other at its height is a set of steps without hollows, so its corners say whether it holds a step of half a meter or less. */
function joined(a, b) {
  const steps = (l, m, way) => l.flatMap((p, i) => { const q = l[(i + 1) % 3]; return m.flatMap((r) => { const d = p[2] - r[2], e = q[2] - r[2], k = d && d / (d - e); return d === 0 || d * e < 0 ? [[(p[0] + (q[0] - p[0]) * k - r[0]) * way, (p[1] + (q[1] - p[1]) * k - r[1]) * way]] : []; }); });
  const l = [...steps(a, b, 1), ...steps(b, a, -1)], turns = l.map(([x, y]) => Math.atan2(y, x)).sort((x, y) => x - y);
  return l.some((p, i) => l.slice(i).some((q) => off([0, 0], p, q) <= 1)) || turns.every((t, i) => (turns[i + 1] ?? turns[0] + 2 * Math.PI) - t < Math.PI);
}

/** Stops at a shape that can't be measured, so a broken map never looks like one without faults. */
function measurable(scene, models, buildings) {
  let squares = 0;
  const number = (what, ...all) => { if (!all.every(Number.isFinite)) throw new Error(`${what} can't be read`); };
  const see = (what, flat, least, counts = true) => {
    let a = FAR, b = FAR, c = -FAR, d = -FAR;
    for (let i = 0; i < flat.length; i++) { const v = flat[i]; if (typeof v !== "number" || !(Math.abs(v) < FAR)) throw new Error(`${what} has a corner that isn't on the map`); if (i % 2) { b = Math.min(b, v); d = Math.max(d, v); } else { a = Math.min(a, v); c = Math.max(c, v); } }
    if (flat.length < least || flat.length % 2) throw new Error(`${what} has too few corners to be a shape`);
    if (counts && (squares += ((c - a) / 32 + 1) * ((d - b) / 32 + 1)) > FULL) throw new Error("its shapes cover far more ground than a map has");
  };
  for (const [kind, skip, least] of [["buildings", 2, 6], ["parts", 10, 6], ["roads", 1, 4], ["water", 0, 0], ["land", 0, 0], ["islands", 0, 0], ["piers", 0, 0]]) for (const [i, row] of (scene[kind] ?? []).entries()) see(`${kind} row ${i}`, row.slice(skip), least, kind !== "roads");
  // A road is found by its pieces, each with the road's width around it.
  for (const [i, [w, ...l]] of (scene.roads ?? []).entries()) { number(`the width of roads row ${i}`, w); const line = pairs(l); for (let k = 1; k < line.length; k++) see(`roads row ${i}`, [line[k - 1], line[k]].flatMap(([x, y]) => [x - w - 1, y - w - 1, x + w + 1, y + w + 1]), 8); }
  for (const [i, row] of (scene.buildings ?? []).entries()) number(`the height of buildings row ${i}`, row[1]);
  for (const [i, row] of (scene.parts ?? []).entries()) number(`the height of parts row ${i}`, row[0], row[1]);
  for (const b of Object.values(buildings)) number(`the height of a section of ${b.id}`, ...(b.sections ?? []).map((x) => x.top));
  for (const m of models) { number("the shape of a model", m.foot); if (!m.corners.every(Number.isFinite)) number("the shape of a model", NaN); const c = cornersOf(m); for (const [, , ...f] of m.faces) for (let i = 0; i < f.length; i += 3) see("a model", [0, 1, 2].flatMap((k) => { const [x, , y] = c[f[i + k]]; return [x / 5, y / 5]; }), 6); }
}

/** A model's corners in half meters and its heights in meters, and its triangles by corner number. */
function modelOf(m, ground) {
  const c = cornersOf(m).map(([x, up, y]) => [x / 5, y / 5, up / 10]), tris = [], steep = [];
  for (const [, , ...f] of m.faces) for (let i = 0; i < f.length; i += 3) {
    // A triangle without a size draws nothing, so its corners hold nothing up either.
    const [p, q, r] = [c[f[i]], c[f[i + 1]], c[f[i + 2]]], [u, v] = [q, r].map((e) => [(e[0] - p[0]) / 2, (e[1] - p[1]) / 2, e[2] - p[2]]), up = u[0] * v[1] - u[1] * v[0], size = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], up);
    if (!(size > 1e-6)) continue;
    tris.push([f[i], f[i + 1], f[i + 2]]);
    // Steeper than 60 degrees, so a wall and not a roof.
    if (Math.abs(up) < size / 2) steep.push([p, q, r]);
  }
  if (!tris.length) throw new Error("the shape of a model can't be read");
  const used = [...new Set(tris.flat())], top = Math.max(...used.map((i) => c[i][2])), foot = m.foot / 10;
  // Paving and railings don't stand for a building, as in `coverOf`. A model that is low all over does.
  const low = foot + Math.min(4, (top - foot) / 2), roofs = tris.map((t) => t.map((i) => c[i])).filter((t) => Math.max(...t.map((q) => q[2])) > low && areaOf(t) > 0.01), near = index(roofs.map(boxOf));
  const clear = used.map((i) => c[i][2] - ground(c[i][0] / 2, -c[i][1] / 2)), box = boxOf(used.map((i) => c[i]));
  const pieceOf = (t) => ({ low: Math.min(...t.map((q) => q[2])), high: Math.max(...t.map((q) => q[2])), box: boxOf(t), t, meets: (w) => joined(w, t) });
  let flat, under, pieces, walls;
  return {
    corners: c, tris, used, top, foot, low: Math.min(...used.map((i) => c[i][2])), stands: Math.min(...clear) <= LIMITS.floating, box, clear,
    /** How high the model is over a spot, or undefined beside it. */
    over: (q) => { let up; for (const n of near(q)) if (inside(q, roofs[n])) up = Math.max(up ?? -Infinity, heightAt(roofs[n], q)); return up; },
    /** The height of the surface under something that reaches from `up` to `high` over a spot, paving too. When it passes through a surface it is held where it is. */
    holds: (q, up, high) => {
      flat ??= tris.map((t) => t.map((i) => c[i])).filter((t) => areaOf(t) > 0.01), under ??= index(flat.map(boxOf));
      const levels = under(q).filter((n) => inside(q, flat[n])).map((n) => heightAt(flat[n], q));
      return levels.some((h) => h > up && h < high) ? up : Math.max(-Infinity, ...levels.filter((h) => h <= up + LIMITS.floating));
    },
    /** Every triangle, with how low and how high it reaches and whether a wall meets it. */
    pieces: () => (pieces ??= tris.map((t) => pieceOf(t.map((i) => c[i])))),
    /** Whether one of these pieces touches a wall of the model at a height that both have, as a bridge between two towers does. A wall that ends where a piece starts doesn't hold it, and rounding doesn't make it longer. */
    touches(others) {
      const list = others.filter((o) => beside(o.box, box) && o.low < top), all = boxOf(list.flatMap(({ box: [a, b, x, y] }) => [[a, b], [x, y]]));
      return (walls ??= steep.map(pieceOf)).some((w) => beside(w.box, all) && list.some((o) => w.high > o.low + 0.05 && w.low < o.high - 0.05 && beside(w.box, o.box) && o.meets(w.t)));
    },
  };
}

/** Everything that stands on a map, as it is drawn: with contributed shapes in place, and with the real ground under it. */
async function standingOn({ place, scene, buildings }) {
  // The engine's own files are TypeScript, so they are loaded only when a map is checked.
  const [{ groundOf }, { applyEdits }, { solidsOf }] = await Promise.all(["hills", "data", "pick"].map((f) => import(`../../packages/opencities/src/engine/${f}.ts`)));
  if (!Array.isArray(place.center) || place.center.length !== 2 || !place.center.every(Number.isFinite)) throw new Error("place.json has no center");
  const rows = new Map(scene.buildings.map((r, i) => [r, i])), drawn = applyEdits(scene, { buildings, businesses: [] }, place.center), ground = groundOf(scene.hills);
  const blocks = drawn.buildings, parts = drawn.parts ?? [], things = [];
  measurable(drawn, drawn.models ?? [], buildings);
  const solids = solidsOf({ ...drawn, models: [] }, ground, true);
  // solidsOf lists the plain blocks first and then the parts, in the map's own order.
  for (const [i, raw] of [...blocks, ...parts].entries()) {
    const part = i >= blocks.length, ring = pairs(raw.slice(part ? 10 : 2)), { low, high } = solids[i], id = raw[part ? 9 : 0] || null, key = JSON.stringify(raw);
    if (!Number.isFinite(low) || !Number.isFinite(high)) throw new Error("the height of a block or of the ground under it can't be read");
    things.push({ kind: part ? "part" : "block", id, owner: id ?? (part ? `part ${raw[8]}` : key), row: part ? null : rows.get(raw), ring, box: boxOf(ring), low, high, base: part ? raw[1] / 2 : 0, tall: raw[part ? 0 : 1] / 2, key });
  }
  const models = (drawn.models ?? []).map((m) => ({ kind: "model", id: m.id || null, owner: `model ${m.name}`, name: m.name, raw: m, ...modelOf(m, ground), key: JSON.stringify([m.name, m.foot, m.corners, m.faces]) }));
  if (!models.every((m) => m.clear.every(Number.isFinite))) throw new Error("the height of a model or of the ground under it can't be read");
  const keys = new Set([...things, ...models].map((t) => t.key)), groups = new Map(), { from, exact } = project(place.center);
  for (const t of things) { const g = groups.get(t.owner); if (g) g.push(t); else groups.set(t.owner, [t]); }
  const near = index(things.map((t) => t.box));
  return { ground, scene: drawn, things, models, groups, keys, near, from, exact, center: place.center.join(), covers: (q) => near(q).some((n) => inside(q, things[n].ring)) || models.some((m) => m.over(q) !== undefined) };
}

const sizeOf = (list) => list.reduce((s, t) => s + areaOf(t.ring), 0);
const middleOf = (list) => { const [a, b, c, d] = boxOf(list.flatMap(({ box }) => [[box[0], box[1]], [box[2], box[3]]])); return [(a + c) / 2, (b + d) / 2]; };
const nameOf = (t) => (t.kind === "model" ? { id: t.id, name: t.name } : { id: t.id, ...(t.row != null && !t.id && { row: t.row }) });
const called = (t) => t.name ?? t.id ?? (t.row != null ? `row ${t.row}` : t.owner);
/** The same building in two versions of a map, though its row, group or height changed. */
const whoOf = ([t]) => t.id ?? JSON.stringify(t.ring);
const percent = (n) => `${Math.round(n * 100)}%`;

/** What stood on `was` and has nothing standing on it in `now`. Judged by the ground it covered, because a model of one wing can carry the map id of a whole building. */
function lostIn({ now, was, base, head }) {
  const still = now.center === was.center, here = still ? (q) => q : (q) => now.exact(was.from(q)), left = new Set((head.place.unfinished ?? []).map((u) => u.id)), idsOf = (map) => new Set([...map.things.map((t) => t.id), ...map.models.flatMap((m) => [m.id, ...(m.raw.houses ?? []).map(([id]) => id)])]), ids = idsOf(now), then = base && idsOf(base), out = [];
  const update = ". Main got it after this branch began, so the branch may only need the newest main";
  for (const list of was.groups.values()) {
    if (still && list.every((t) => now.keys.has(t.key))) continue;
    let all = 0, bare = 0;
    // Sections often stand on top of each other, and the ground under them counts once.
    for (const t of list) { const spots = spotsIn(t.ring), each = areaOf(t.ring) / spots.length; for (const q of spots) { const part = each / Math.max(1, list.filter((o) => inside(q, o.ring)).length); all += part; if (!now.covers(here(q))) bare += part; } }
    const share = bare / all, [t] = list;
    if (!(share >= LIMITS.lost)) continue;
    const newer = then && t.id && !then.has(t.id), meant = left.has(t.id), some = share < LIMITS.gone;
    const severity = !t.id || meant ? "info" : some && ids.has(t.id) ? "info" : some || newer ? "warning" : "error";
    out.push({ kind: "disappeared", severity, ...nameOf(t), ...(t.row != null && { row: undefined, rowOnMain: t.row }), spot: here(middleOf(list)), numbers: { share: round(share, 2), area: round(bare, 0) },
      text: `is on main, and ${percent(share)} of its ${round(all, 0)} m² has nothing on it now${meant ? ". place.json lists it as unfinished" : newer ? update : ids.has(t.id) && t.id ? ". Its map id is still on the map, on something else" : ""}` });
  }
  for (const m of was.models) {
    const drawn = now.models.some((k) => k.name === m.name);
    if ((still && now.keys.has(m.key)) || (!drawn && head.models.includes(m.name))) continue;
    const spots = spotsIn([[m.box[0], m.box[1]], [m.box[2], m.box[1]], [m.box[2], m.box[3]], [m.box[0], m.box[3]]], 400).filter((q) => m.over(q) !== undefined), share = spots.length ? spots.filter((q) => !now.covers(here(q))).length / spots.length : drawn ? 0 : 1;
    if (drawn && share < LIMITS.lost) continue;
    const gone = share >= LIMITS.gone, newer = base && !base.models.some((k) => k.name === m.name) && !(gone && m.id && then.has(m.id));
    out.push({ kind: "disappeared", severity: newer ? "warning" : gone ? "error" : drawn ? "info" : "warning", ...nameOf(m), spot: here(middleOf([m])), numbers: { share: round(share, 2), height: round(m.top - m.foot) }, text: `is a 3D model on main, and ${drawn ? `${percent(share)} of the ground it stood on has nothing on it now` : `it is gone${gone ? "" : ", though something else stands there"}`}${newer ? update : ""}` });
  }
  return out;
}

/** Models with a file that the map doesn't draw. The builder and `npm run landmark` put them into scene.json, and a second one with the same map id takes the place of the first. A shape in buildings/ hides a model too. */
function missingIn({ now, version }) {
  const drawn = new Set(now.models.map((m) => m.name)), kept = new Set((version.scene.models ?? []).map((m) => m.name));
  return version.models.filter((name) => !drawn.has(name)).map((name) => {
    const file = version.model(name), { building: id, at } = file ?? {}, rival = id && now.models.find((m) => m.id === id);
    return { kind: "missing-model", severity: "error", who: name, bad: file ? 0 : 1, id: id ?? null, name, at: Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) ? at : null, numbers: { files: version.models.length, drawn: drawn.size }, text: `is in models/, and ${kept.has(name) ? "the map doesn't draw it, because buildings/ has sections for the same map id" : `scene.json doesn't have it${rival ? `. ${rival.name} has the same map id, ${id}, and took its place` : ""}`}${file ? "" : ". The file itself can't be read"}` };
  });
}

/** Buildings that lie inside another one, or under a model. */
function doubledIn({ now }) {
  const out = [], told = new Set();
  const share = (list, others) => { const spots = list.flatMap((t) => spotsIn(t.ring, 36)); return spots.filter((q) => others.some((o) => inside(q, o.ring))).length / spots.length; };
  for (const [owner, all] of now.groups) {
    const list = all.filter((t) => t.base < LIMITS.floating), [t] = list;
    if (!list.length) continue;
    const rows = list.filter((x) => x.kind === "block"), copies = rows.map((x) => rows.filter((o) => o.key === x.key).length), times = Math.max(0, ...copies);
    if (times > 1) { const x = rows[copies.indexOf(times)]; out.push({ kind: "twice", severity: "warning", who: whoOf(list), bad: times, ...nameOf(x), spot: middleOf([x]), numbers: { share: 1, back: 1, area: round(areaOf(x.ring), 0), times }, text: `is on the map ${times} times, with the same outline and height` }); }
    const spots = list.flatMap((x) => spotsIn(x.ring, 36).map((q) => [q, x])), tall = Math.max(...list.map((x) => x.tall)), seen = new Map(), under = new Map();
    for (const [q, x] of spots) {
      for (const o of new Set(now.near(q).flatMap((n) => { const y = now.things[n]; return y.owner !== owner && y.base < tall && inside(q, y.ring) ? [y.owner] : []; }))) seen.set(o, (seen.get(o) ?? 0) + 1);
      for (const m of now.models) { const up = m.over(q); if (up === undefined) continue; const u = under.get(m) ?? { count: 0, through: 0, most: 0 }; u.count++; if (x.high > up + 0.3) { u.through++; u.most = Math.max(u.most, x.high - up); } under.set(m, u); }
    }
    for (const [other, count] of seen) {
      const others = now.groups.get(other), one = others[0], pair = [owner, other].sort().join("\n");
      if (count / spots.length < LIMITS.twice || told.has(pair)) continue;
      told.add(pair);
      const back = share(others, list), same = back >= LIMITS.twice, mapped = Boolean(t.id && one.id);
      out.push({ kind: "twice", severity: same && !mapped ? "warning" : "info", who: [whoOf(list), whoOf(others)].sort().join(), bad: count / spots.length, ...nameOf(t), with: nameOf(one), spot: middleOf(list), numbers: { share: round(count / spots.length, 2), back: round(back, 2), area: round(sizeOf(list), 0), height: tall, otherHeight: Math.max(...others.map((x) => x.tall)) },
        text: same ? `and ${called(one)} are the same building, drawn twice${mapped ? ". OpenStreetMap has both, often as a building and its parts" : ""}` : `is ${percent(count / spots.length)} inside ${called(one)}` });
    }
    for (const [m, { count, through, most }] of under) if (count / spots.length >= LIMITS.lost) {
      const shows = through / spots.length;
      out.push({ kind: "under-model", severity: shows > LIMITS.through ? "warning" : "info", who: `${whoOf(list)} ${m.name}`, bad: shows, ...nameOf(t), with: nameOf(m), spot: middleOf(list), numbers: { share: round(count / spots.length, 2), through: round(shows, 2), above: round(most), area: round(sizeOf(list), 0) }, text: `is still on the map under the model ${m.name}${shows > LIMITS.through ? `, and shows through it by up to ${round(most)} m` : ", and hidden by it"}` });
    }
  }
  return out;
}

/** Blocks that stand in water or on a road. The road's middle has to run under one, because the map's roads are drawn a little wider than they are. */
function misplacedIn({ now }) {
  const { scene } = now, islands = within(rings(scene.islands)), water = within(rings(scene.water)), land = within(rings(scene.land)), piers = within(rings(scene.piers)), sea = scene.land?.length > 0;
  const wet = (q) => !islands(q) && !piers(q) && (water(q) || (sea && !land(q))), lines = (scene.roads ?? []).map(([w, ...l]) => [w, pairs(l)]), road = onRoads(lines), pieces = lines.flatMap(([, l]) => l.slice(1).map((b, i) => [l[i], b]));
  /** How many meters of the roads' middle lines run through an outline. */
  const middle = ({ ring, box: [a, b, c, d] }) => pieces.reduce((sum, [p, q]) => {
    if (Math.max(p[0], q[0]) < a || Math.min(p[0], q[0]) > c || Math.max(p[1], q[1]) < b || Math.min(p[1], q[1]) > d) return sum;
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(long * 4);
    let count = 0;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; if (inside([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], ring)) count++; }
    return sum + (n && ((count / n) * long) / 2);
  }, 0);
  return now.things.filter((t) => t.base < LIMITS.floating).flatMap((t) => {
    const spots = spotsIn(t.ring, 60), size = areaOf(t.ring), share = (f) => spots.filter(f).length / spots.length, inWater = share(wet), onRoad = share(road), strip = onRoad >= LIMITS.road ? middle(t) : 0, out = [];
    // A building with a map id was drawn there by someone, often a boathouse or a gate. The others come from a computer's reading of photos.
    if (inWater >= LIMITS.wet) out.push({ kind: "in-water", severity: inWater >= LIMITS.drowned && !t.id ? "warning" : "info", who: whoOf([t]), bad: inWater, ...nameOf(t), spot: middleOf([t]), numbers: { share: round(inWater, 2), area: round(size, 0) }, text: `has ${percent(inWater)} of its ${round(size, 0)} m² in water` });
    if (strip >= LIMITS.middle) out.push({ kind: "on-road", severity: "info", who: whoOf([t]), bad: onRoad, ...nameOf(t), spot: middleOf([t]), numbers: { share: round(onRoad, 2), middle: round(strip), area: round(size, 0) }, text: `has ${percent(onRoad)} of its ${round(size, 0)} m² on a road, over its middle` });
    return out;
  });
}

/** The parts of a shape that nothing holds up: neither the ground, nor another part that reaches them, nor another building or model right under them, nor the wall of a model beside them. With them comes how far each of them is above what is there. */
function hangingIn(now, list) {
  const models = (x) => now.models.filter((m) => m.stands || m.low < x.low), fixed = (x) => models(x).some((m) => beside(m.box, x.box) && m.touches([{ ...x, meets: (w) => meet(between(w, x.low, x.high), x.ring) }]));
  const held = new Set(list.filter((t) => t.base <= LIMITS.floating || fixed(t))), touch = (a, b) => beside(a.box, b.box) && a.base <= b.tall + 0.5 && b.base <= a.tall + 0.5 && meet(a.ring, b.ring);
  const gapsOf = (x) => spotsIn(x.ring, 36).map((q) => Math.max(0, Math.min(x.base, ...now.near(q).map((n) => now.things[n]).filter((o) => (o.owner !== x.owner || held.has(o)) && o.base < x.base && inside(q, o.ring)).map((o) => x.base - o.tall), ...models(x).map((m) => x.low - m.holds(q, x.low, x.high)))));
  for (;;) {
    for (const h of held) for (const t of list) if (!held.has(t) && touch(h, t)) held.add(t);
    const hanging = list.filter((t) => !held.has(t)).map((t) => [t, gapsOf(t)]), resting = hanging.filter(([, gaps]) => gaps.filter((g) => g <= LIMITS.floating).length / gaps.length >= LIMITS.lost);
    if (!resting.length) return hanging;
    for (const [t] of resting) held.add(t);
  }
}

/** Whether a raised road or a track runs through the space that a model takes up, as on a truss bridge. That can't show that it holds the model. */
function crossed(m, { scene, model, rails }) {
  // A model with a `road` of its own holds the road, and no posts stand under tracks of kinds 4 and 5, so those can't hold a model either.
  const file = model(m.name), room = [[m.box[0], m.box[2]], [m.box[1], m.box[3]], [m.low, m.top]];
  if (!file || file.road) return false;
  const spots = (l) => { const out = []; for (let i = 1; i + 2 < l.length; i += 3) out.push(l.slice(i, i + 3)); return out; };
  // Tracks are in decimeters, each spot counted from the one before it.
  const along = (l) => { let at = [0, 0, 0]; return spots(l).map((d) => (at = at.map((v, k) => v + d[k]))).map(([x, y, up]) => [x / 5, y / 5, up / 10]); };
  const enters = (a, b) => { let from = 0, to = 1; room.forEach(([low, high], k) => { const d = b[k] - a[k], ends = d ? [(low - a[k]) / d, (high - a[k]) / d] : a[k] >= low && a[k] <= high ? [0, 1] : [1, 0]; from = Math.max(from, d ? Math.min(...ends) : ends[0]); to = Math.min(to, d ? Math.max(...ends) : ends[1]); }); return from <= to; };
  const lines = [...(scene.decks ?? []).map((l) => spots(l).map(([x, y, up]) => [x, y, up / 2])), ...(rails()?.tracks ?? []).filter(([kind]) => kind !== 4 && kind !== 5).map(along)];
  return lines.some((l) => l.some((b, i) => i > 0 && enters(l[i - 1], b)));
}

/** How models and raised parts meet the ground. A plain block always stands on it. */
function footingsIn({ now, version }) {
  const out = [];
  for (const m of now.models.filter((x) => !x.raw.site)) {
    // A crane can stand on a quay that is a model of its own, so what is under each corner counts like the ground. Only what stands on the ground or starts lower than the model can hold it, so two in the air never hold each other.
    const others = now.models.filter((o) => o !== m && (o.stands || o.low < m.low)), fixed = () => others.some((o) => beside(o.box, m.box) && o.touches(m.pieces()));
    const under = (q) => Math.max(...now.near(q).map((n) => now.things[n]).filter((o) => (o.base <= LIMITS.floating || o.low < m.low) && inside(q, o.ring)).map((o) => o.high), ...others.map((o) => o.holds(q, q[2], m.top)));
    const bare = Math.min(...m.clear), gap = bare > LIMITS.floating ? Math.min(bare, ...m.used.map((i) => Math.max(0, m.corners[i][2] - under(m.corners[i])))) : bare, clear = gap > LIMITS.floating && fixed() ? 0 : gap, over = m.used.filter((i) => m.corners[i][2] <= m.foot + 0.3).map((i) => m.corners[i]).reduce((most, [x, y]) => Math.max(most, now.ground(x / 2, -y / 2) - m.foot), 0), at = { ...nameOf(m), spot: middleOf([m]) };
    const through = clear > LIMITS.floating && crossed(m, version);
    if (clear > LIMITS.floating) out.push({ kind: "floating", severity: through ? "warning" : "error", who: m.name, bad: clear, slack: 0.5, ...at, numbers: { clear: round(clear), height: round(m.top - m.foot) }, text: `hangs in the air. Its lowest corner is ${round(clear)} m above the ground and above anything else under it${through ? ". A road or track runs through it, which may hold it as on a truss bridge" : ""}` });
    if (Math.max(...m.clear) <= 0) out.push({ kind: "buried", severity: "error", who: m.name, bad: -Math.max(...m.clear), slack: 0.5, ...at, numbers: { under: round(-Math.max(...m.clear)) }, text: `is wholly under the ground` });
    else if (over >= LIMITS.buried) out.push({ kind: "buried", severity: "info", who: m.name, bad: over, slack: 0.5, ...at, numbers: { under: round(over), height: round(m.top - m.foot) }, text: `stands on a slope. The map's ground rises up to ${round(over)} m over its foot` });
  }
  for (const list of now.groups.values()) {
    const [t] = list, made = Boolean(version.buildings[t.id]?.sections?.length), loose = list.every((x) => x.kind === "part") ? hangingIn(now, list) : [], hanging = loose.map(([x]) => x);
    if (hanging.length) {
      const base = Math.min(...hanging.map((x) => x.base)), gap = round(Math.min(...loose.filter(([x]) => x.base <= base + 0.5).flatMap(([, gaps]) => gaps.filter((g) => g > LIMITS.floating))));
      out.push({ kind: "floating", severity: made ? "warning" : "info", who: whoOf(list), bad: gap, slack: 0.5, ...nameOf(t), spot: middleOf(hanging), numbers: { gap, base: round(base), parts: hanging.length, of: list.length, area: round(sizeOf(hanging), 0) }, text: `has ${hanging.length} of its ${list.length} parts in the air, with ${gap} m of nothing under them${made ? "" : ". OpenStreetMap maps many roofs that way"}` });
    }
    const under = list.map((x) => { const spots = spotsIn(x.ring, 36); return spots.filter(([a, b]) => now.ground(a / 2, -b / 2) > x.high).length / spots.length; });
    if (under.every((u) => u > 0.5)) { const tall = Math.max(...list.map((x) => x.tall)); out.push({ kind: "buried", severity: tall >= 1 ? "warning" : "info", who: whoOf(list), bad: Math.min(...under), ...nameOf(t), spot: middleOf(list), numbers: { share: round(Math.min(...under), 2), height: tall }, text: `is ${tall} m tall, and the ground is over the top of most of it` }); }
  }
  return out;
}

/** Heights in buildings/ that differ from what the map draws. Without a shape of its own, a building keeps the map's height, and only its page shows the contributed one. */
function heightsIn({ now, version }) {
  const drawn = new Map(), spot = new Map(), bridges = new Set((version.place.landmarks ?? []).filter((l) => l?.shape).map((l) => l.id));
  const add = (id, tall, t) => { if (!id) return; drawn.set(id, Math.max(drawn.get(id) ?? 0, tall)); if (!spot.has(id)) spot.set(id, middleOf([t])); };
  for (const t of now.things) add(t.id, t.tall, t);
  for (const m of now.models) { if (m.raw.houses) for (const [id, high] of m.raw.houses) add(id, high / 10 - m.foot, m); else add(m.id, m.top - m.foot, m); }
  return Object.values(version.buildings).flatMap((b) => {
    const said = b.facts?.height?.value, tall = drawn.get(b.id);
    if (typeof said !== "number" || bridges.has(b.id) || (tall !== undefined && Math.abs(tall - said) <= LIMITS.height(said))) return [];
    return [{ kind: "height", severity: "warning", who: `${b.id} ${said}`, bad: tall === undefined ? said : Math.abs(tall - said), slack: 0.5, id: b.id, spot: spot.get(b.id) ?? null, numbers: { said, drawn: tall === undefined ? null : round(tall), sections: b.sections?.length ?? 0 }, text: tall === undefined ? `says ${said} m, and the map doesn't draw this building` : `says ${said} m, and the map draws ${round(tall)} m` }];
  });
}

/** Whether a list holds the latitude and longitude of a number of spots. */
const spotsOf = (l) => Array.isArray(l) && l.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite));

/** Landmarks whose `shape` is wholly under the ground, so that nobody can click them. Its heights count from the map's zero, and are easily given from the ground instead. */
function hiddenIn({ now, version }) {
  return (version.place.landmarks ?? []).flatMap((l) => {
    const blocks = (Array.isArray(l?.shape) ? l.shape : []).filter((b) => spotsOf(b?.ends) && b.ends.length === 2 && Number.isFinite(b.high));
    if (!blocks.length) return [];
    const deep = Math.min(...blocks.flatMap((b) => { const [p, q] = b.ends.map(([lat, lon]) => now.exact({ lat, lon })); return [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => now.ground((p[0] + (q[0] - p[0]) * t) / 2, -(p[1] + (q[1] - p[1]) * t) / 2) - b.high); }));
    return deep > 0 ? [{ kind: "landmark", severity: "error", who: `${l.id} ${l.name}`, bad: deep, slack: 0.5, id: l.id ?? null, name: l.name, at: blocks[0].ends[0], numbers: { under: round(deep) }, text: `can't be clicked, because its \`shape\` in place.json is ${round(deep)} m or more under the ground. \`low\` and \`high\` count from the map's zero, not from the ground` }] : [];
  });
}

/** Contributed bridges that stand beside their road. The road can be two roadways, so the middle is halfway between the outermost ones. */
function besideIn({ now, version }) {
  const decks = (now.scene.decks ?? []).map(([, ...l]) => { const line = []; for (let i = 0; i + 2 < l.length; i += 3) line.push([l[i], l[i + 1]]); return line; });
  return (version.bridges?.() ?? []).flatMap((b) => {
    const towers = (b?.towers ?? []).map((t) => t?.at), line = towers.length > 1 ? towers : b?.ends;
    if (!spotsOf(line) || line.length < 2) return [];
    const [p, q] = [line[0], line.at(-1)].map(([lat, lon]) => now.exact({ lat, lon })), long = Math.hypot(q[0] - p[0], q[1] - p[1]), [ux, uy] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], wide = (Number.isFinite(b.width) ? b.width : 20) * 2.4;
    if (!long) return [];
    const aside = [0.25, 0.4, 0.5, 0.6, 0.75].flatMap((t) => {
      const [x, y] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], sides = [];
      for (const l of decks) for (let i = 1; i < l.length; i++) {
        const [a, c] = [l[i - 1], l[i]].map(([e, f]) => [(e - x) * ux + (f - y) * uy, (f - y) * ux - (e - x) * uy]);
        if (a[0] * c[0] > 0 || a[0] === c[0]) continue;
        const side = a[1] + ((c[1] - a[1]) * a[0]) / (a[0] - c[0]);
        if (Math.abs(side) < wide) sides.push(side / 2);
      }
      return sides.length ? [(Math.min(...sides) + Math.max(...sides)) / 2] : [];
    }).sort((x, y) => x - y);
    // A railway bridge has no road here, and one spot can be where a ramp leaves.
    const far = aside.length > 2 ? Math.abs(aside[aside.length >> 1]) : 0;
    return far > LIMITS.aside ? [{ kind: "bridge", severity: "warning", who: b.id, bad: far, slack: 0.5, id: null, name: b.name ?? b.id, at: line[0], numbers: { aside: round(far) }, text: `stands beside its road. Its middle is ${round(far)} m from the middle of the roadways` }] : [];
  });
}

/** Spots where one track ends and the next begins at another height, so trains jump. A switch or a crossing joins more than two tracks, and says less. */
function steppedIn({ version }) {
  const ends = new Map();
  for (const [, ...l] of version.rails?.()?.tracks ?? []) {
    if (l.length < 6 || l.length % 3 || !l.every(Number.isFinite)) continue;
    const last = [0, 0, 0];
    l.forEach((v, i) => { last[i % 3] += v; });
    for (const [x, y, up] of [l.slice(0, 3), last]) { const k = `${Math.round(x / 5)},${Math.round(y / 5)}`; ends.set(k, [...(ends.get(k) ?? []), up / 10]); }
  }
  return [...ends].flatMap(([k, l]) => {
    const step = l.length === 2 ? Math.abs(l[0] - l[1]) : 0;
    return step >= LIMITS.step ? [{ kind: "track", severity: "warning", who: k, bad: step, slack: 0.3, id: null, name: "A track", spot: k.split(",").map(Number), numbers: { step: round(step) }, text: `has a step of ${round(step)} m where it meets the next one, so trains jump there` }] : [];
  });
}

const ORDER = ["error", "warning", "info"], KINDS = ["district", "missing-model", "disappeared", "landmark", "bridge", "track", "floating", "buried", "under-model", "twice", "height", "in-water", "on-road"];

/**
 * Everything worth a look in a place. `head` and `main` are the place as `versionAt` reads it, and `main` is null for a new one.
 * `base` is the place where the branch left main, when main has changed it since.
 */
export async function findingsIn({ head, main = null, base = null }) {
  const now = await standingOn(head), was = main && (await standingOn(main)), old = base && (await standingOn(base));
  const faults = (map, version) => [missingIn, hiddenIn, besideIn, steppedIn, footingsIn, doubledIn, heightsIn, misplacedIn].flatMap((kind) => kind({ now: map, version })), found = faults(now, head), fresh = new Set(found), key = (f) => `${f.kind} ${f.who}`;
  // Main can have the same fault already, and then this pull request didn't bring it. A block that stays where it is still counts when the ground, the water or a road under it changed.
  // Each fault there stands for one here, the nearest of the same building that isn't clearly worse: by 0.1 for a share, and by its `slack` in meters.
  for (const [map, version] of [[was, main], [old, base]]) if (map) {
    const open = new Map();
    for (const f of found) open.set(key(f), [...(open.get(key(f)) ?? []), f]);
    for (const k of faults(map, version)) {
      const like = (open.get(key(k)) ?? []).filter((f) => ORDER.indexOf(k.severity) <= ORDER.indexOf(f.severity) && f.bad <= k.bad + (k.slack ?? 0.1)), at = k.spot && now.exact(map.from(k.spot)), far = (f) => (at && f.spot ? Math.hypot(f.spot[0] - at[0], f.spot[1] - at[1]) : 0);
      if (!like.length) continue;
      const same = like.reduce((a, b) => (far(b) < far(a) ? b : a));
      fresh.delete(same);
      open.set(key(k), open.get(key(k)).filter((f) => f !== same));
    }
  }
  const weight = (f) => f.numbers.area ?? 0;
  return [...(was ? lostIn({ now, was, base: old, head }) : []), ...fresh].map(({ spot, at, who, bad, slack, ...f }) => { const p = spot ? now.from(spot) : at && { lat: at[0], lon: at[1] }; return { ...f, at: p ? [round(p.lat, 6), round(p.lon, 6)] : null }; })
    .sort((a, b) => ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity) || KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || Boolean(a.id) - Boolean(b.id) || weight(b) - weight(a));
}

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const git = (args, options = {}) => execFileSync("git", args, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"], ...options });
const say = (...args) => git(args).toString().trim();
const quiet = (f) => { try { return f(); } catch { return null; } };
const PLACE = /^places\/[a-z0-9-]+\/[a-z0-9-]+$/;

/** A place at a commit, or null if it isn't there. Only its data is read. */
export function versionAt(commit, place) {
  const files = git(["ls-tree", "-r", "-z", "--name-only", commit, "--", `${place}/`]).toString().split("\0"), folder = (name) => files.filter((f) => f.startsWith(`${place}/${name}/`) && /^[^/]+\.json$/.test(f.slice(place.length + name.length + 2)));
  if (!files.includes(`${place}/scene.json`)) return null;
  const wanted = [`${place}/place.json`, `${place}/scene.json`, ...folder("buildings")], said = git(["cat-file", "--batch"], { input: wanted.map((f) => `${commit}:${f}\n`).join("") }), read = [];
  for (let at = 0; read.length < wanted.length; ) { const end = said.indexOf(10, at), size = Number(said.subarray(at, end).toString().split(" ").at(-1)); if (!Number.isInteger(size)) throw new Error(`${wanted[read.length]} can't be read at ${commit}`); read.push(JSON.parse(said.subarray(end + 1, end + 1 + size))); at = end + size + 2; }
  const [about, scene, ...shapes] = read, odd = shapes.findIndex((b) => !/^[nwr]\d+$/.test(b?.id));
  if (odd >= 0) throw new Error(`${wanted[odd + 2]} has no map id`);
  return { place: about, scene, buildings: Object.assign(Object.create(null), Object.fromEntries(shapes.map((b) => [b.id, b]))), bridges: () => folder("bridges").flatMap((f) => quiet(() => JSON.parse(git(["show", `${commit}:${f}`]))) ?? []), models: folder("models").map((f) => f.split("/").at(-1).slice(0, -5)), model: (name) => quiet(() => JSON.parse(git(["show", `${commit}:${place}/models/${name}.json`]))), rails: () => quiet(() => JSON.parse(git(["show", `${commit}:${place}/rails.json`]))) };
}

/** What git keeps for the files of a place that a map is drawn from, to see whether two commits draw the same one. */
const drawnFrom = (commit, place) => git(["ls-tree", "-r", commit, "--", `${place}/place.json`, `${place}/scene.json`, `${place}/rails.json`, `${place}/buildings/`, `${place}/bridges/`, `${place}/models/`]).toString();

/** Gets commits that aren't here yet, without moving a branch. A shallow copy stays shallow. */
function bring(remote, commits) {
  const lacking = commits.filter((c) => quiet(() => git(["cat-file", "-e", `${c}^{commit}`], { env: { ...process.env, GIT_NO_LAZY_FETCH: "1" } })) === null);
  if (lacking.length) git(["fetch", "-q", "--no-tags", "--no-write-fetch-head", ...(say("rev-parse", "--is-shallow-repository") === "true" ? ["--depth=1"] : []), remote, ...lacking]);
}

const gh = (path, pick) => execFileSync("gh", ["api", path, "--jq", pick], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();

/** Where a branch left main. A shallow copy can only tell when one is part of the other, so GitHub is asked for the rest. */
async function leftAt(main, head) {
  for (const [a, b] of [[main, head], [head, main]]) if (quiet(() => say("merge-base", "--is-ancestor", a, b)) !== null) return a;
  const here = say("rev-parse", "--is-shallow-repository") === "false" && quiet(() => say("merge-base", main, head));
  if (here) return here;
  const { REPO, mainRemote } = await import("./pull-request.mjs"), base = gh(`repos/${REPO}/compare/${main}...${head}`, ".merge_base_commit.sha");
  bring(await mainRemote(ROOT), [base]);
  return base;
}

/** The entries on the map that new cities say they are, by id. */
const entriesOf = async (ids) => new Map((await getJson(`https://nominatim.openstreetmap.org/lookup?${new URLSearchParams({ osm_ids: ids.map((o) => o[0].toUpperCase() + o.split("/")[1]).join(","), format: "jsonv2", extratags: "1", addressdetails: "1", "accept-language": "en" })}`, { tries: 2, timeout: 20_000 })).map((r) => [`${r.osm_type}/${r.osm_id}`, r]));

/** Adds a finding to each new city that is a whole district on the map, so that the site would show the district's people and names. When the map can't be asked, that says nothing against anyone. `cities` holds pairs of a place in the answer and its place.json. */
export async function findDistricts(cities, ask = entriesOf) {
  const list = cities.filter(([, { kind, osm }]) => kind === "city" && /^(node|way|relation)\/\d+$/.test(osm));
  if (!list.length) return;
  const found = await ask([...new Set(list.map(([, { osm }]) => osm))].slice(0, 50)).catch((e) => { console.error(`No look at the districts: ${e.message}`); return new Map(); });
  for (const [about, { osm, name }] of list) if (found.has(osm) && isDistrict(found.get(osm))) about.findings.unshift({ kind: "district", severity: "error", id: null, name: String(name), at: null, numbers: {}, text: `points to a whole district in \`osm\` in place.json (https://www.openstreetmap.org/${osm}), and not to the town. So its population, its names in other languages and its Wikidata entry are the district's. Run \`npm run new\` again with the town or municipality itself. If the town and the district are one and the same, say so` });
}

/** The places to look at: all that changed, or with `fresh` only those that main lacks. A pull request that joined many others changed 250 places beside one new city, and looking at all of them took too long. */
export const placesToCheck = (changed, fresh, onMain) => (fresh ? changed.filter((p) => !onMain(p)) : changed);

/** Checks every place that a pull request changes, or with `fresh` only those that main lacks, and returns what the JSON holds. */
export async function sceneCheck({ pr = null, head, main, place, fresh = false }) {
  const full = (c) => say("rev-parse", "--verify", "--end-of-options", `${c}^{commit}`);
  if (pr) {
    const { mainRemote } = await import("./pull-request.mjs"), remote = await mainRemote(ROOT);
    const tips = Object.fromEntries(say("ls-remote", remote, "refs/heads/main", `refs/pull/${pr}/head`).split("\n").filter(Boolean).map((l) => l.split("\t").reverse()));
    head ??= tips[`refs/pull/${pr}/head`];
    if (!head) throw new Error(`There is no pull request ${pr}.`);
    main ??= tips["refs/heads/main"];
    bring(remote, [head, main]);
  }
  [head, main] = [full(head), full(main)];
  const base = await leftAt(main, head);
  if (base === head && !place) throw new Error("Main has everything of this pull request already. To check it as it was, add --main with the commit before its merge.");
  const changed = place ? [place] : [...new Set(say("diff", "--name-only", "--no-renames", "-z", base, head).split("\0").flatMap((f) => /^places\/[^/]+\/[^/]+(?=\/(place|scene|rails)\.json$|\/(buildings|bridges|models)\/)/.exec(f)?.[0] ?? []))].sort();
  const places = [], cities = [];
  for (const p of placesToCheck(changed, fresh, (p) => quiet(() => say("cat-file", "-e", `${main}:${p}/place.json`)) !== null)) {
    const about = { place: p, new: false, findings: [], problem: null };
    places.push(about);
    try {
      if (!PLACE.test(p)) throw new Error("its folder has a name that no place can have");
      const now = versionAt(head, p), was = versionAt(main, p), moved = was && drawnFrom(base, p) !== drawnFrom(main, p);
      about.new = !was;
      if (!now) throw new Error("it has no scene.json at the head of this pull request");
      if (about.new) cities.push([about, now.place]);
      about.findings = await findingsIn({ head: now, main: was, base: moved ? versionAt(base, p) : null });
    } catch (e) { about.problem = plain(e?.message ?? e).trim() || "it can't be read"; }
  }
  await findDistricts(cities);
  return { version: 1, pr, head, main, base, places };
}

/** Names come from the pull request, so nothing in one may steer the terminal. */
const plain = (s) => String(s).replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, "?").slice(0, 300);

/** The findings in words. Every error and warning has a line, and the rest is counted, with the largest few of each kind. */
export function reportOf({ pr, head, main, places }, few = 3) {
  const lines = [`Scene check${pr ? ` of #${pr}` : ""}, ${head} against main at ${main}`], line = (f) => `  ${f.kind}  ${plain(called(f))}${f.id && f.name ? ` (${plain(f.id)})` : ""}  ${f.at ? f.at.join(", ") : "no spot"}  ${plain(f.text)}`;
  if (!places.length) lines.push("", "It changes no place's map.");
  for (const { place, findings, problem, ...p } of places) {
    const of = (s) => findings.filter((f) => f.severity === s);
    lines.push("", `${plain(place)}${p.new ? ", a new place" : ""}`);
    if (problem !== null) { lines.push(`  This place couldn't be checked: ${plain(problem)}`); continue; }
    for (const [s, title] of [["error", "Most likely a fault"], ["warning", "Look at these"]]) if (of(s).length) lines.push(`${title} (${of(s).length}):`, ...of(s).map(line));
    if (!of("error").length && !of("warning").length) lines.push("Nothing to look at.");
    if (of("info").length) lines.push(`Only for information (${of("info").length}), as merged places have many of these too:`);
    for (const k of KINDS) { const l = of("info").filter((f) => f.kind === k); if (l.length) lines.push(`  ${l.length} × ${k}${l.length > few ? `, the largest ${few}` : ""}`, ...l.slice(0, few).map((f) => `  ${line(f)}`)); }
  }
  return lines.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(`--${name}`); if (i < 0) return undefined; const [, v] = args.splice(i, 2); if (!v) throw new Error(`--${name} needs a value`); return v; };
  try {
    const fresh = args.includes("--new"); if (fresh) args.splice(args.indexOf("--new"), 1);
    const [head, main, json, where] = ["head", "main", "json", "place"].map(take), pr = args.shift()?.replace(/^#/, ""), place = where && `places/${where.replace(/^places\/|\/$/g, "")}`;
    if (args.length || (pr && !/^\d+$/.test(pr)) || (!pr && !(head && main)) || (place && !PLACE.test(place))) throw new Error("Use it like this: node site/scripts/scene-check.mjs 996 [--json out.json] [--place in/kovalam] [--main <commit>], or with --head and --main instead of a number");
    const found = await sceneCheck({ pr: pr ? Number(pr) : null, head, main, place, fresh });
    if (json !== "-") console.log(reportOf(found));
    if (json) (json === "-" ? process.stdout.write.bind(process.stdout) : (s) => writeFileSync(json, s))(`${JSON.stringify(found, null, 2)}\n`);
    if (found.places.some((p) => p.problem !== null)) process.exitCode = 1;
  } catch (e) { console.error(String(e?.stderr || e?.message || e).trim()); process.exitCode = 1; }
}
