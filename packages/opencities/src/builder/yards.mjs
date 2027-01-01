// What stands in a container port today: which way each crane faces, stacks of containers and ships at the quay. The terminals and most cranes are real, from ports.json. The containers and the ships are made up, like the cars in the streets. The site works them out when it prepares a place, so nothing is saved with it.
import { BOX, CRANE, DOWN, ROWS, seedOf, SHIPS, unpack, UP, YARD } from "../engine/port-kinds.mjs";
import { area, boxOf, insideOf, project } from "./geo.mjs";

/** Most ships on one map. */
const MOST = 40;
/** Meters: how long a piece of quay is looked at, the shortest quay, how far a crane may be from it, between two cranes that we add, and from the quay to the first containers. */
const PIECE = 15, QUAY = 110, FAR = 80, EVERY = 95, APRON = 58;
/** Hectares of terminal for each crane that we add. */
const EACH = 5;
/** Of ten berths, about this many have a ship. */
const TAKEN = 0.62;
/** Bays in one block, the lane at its end, and from one block to the next. */
const BAYS = 14, LANE = 22, PITCH = 27;
/** How deep a yard is behind a row of cranes that has no outline on the map. */
const DEEP = 330;
const CELL = 4;

const pairs = (flat, from = 0) => Array.from({ length: (flat.length - from) >> 1 }, (_, i) => [flat[from + i * 2] / 2, flat[from + i * 2 + 1] / 2]);
const shape = (r) => [boxOf(r), insideOf(r, 32)];
const within = (shapes, q) => shapes.some(([b, is]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && is(q));
const round = (v) => Math.round(v * 10), degrees = (x, y) => Math.round((Math.atan2(y, x) * 1800) / Math.PI + 3600) % 3600;

/** `cranes`: [east, north, which way it faces in tenths of a degree from the east, what it does, paint]. `stacks`: [east, north of the middle of its first bay, which way it runs, bays, seed]. `ships`: [east, north, which way its bow points, size, seed]. `masts`: [east, north] of each tall light. All in whole decimeters. */
export function yardsOf({ terminals, cranes }, scene, { center, reach }) {
  const { exact } = project(center), meters = (steps) => unpack(steps).map(([lat, lon]) => exact({ lat, lon }).map((v) => v / 2)), spots = cranes.map(([, p]) => meters(p)[0]);
  const yards = terminals.map(([id, r, idle]) => { const ring = meters(r); return { id: Number(id.slice(1)), ring, is: shape(ring), idle: idle === "idle" }; });
  const boxes = [...yards.map((y) => boxOf(y.ring)), ...spots.map(([x, y]) => [x, y, x, y])].map(([a, b, c, d]) => [a - 420, b - 420, c + 420, d + 420]);
  const near = ([a, b, c, d]) => boxes.some((r) => a <= r[2] && c >= r[0] && b <= r[3] && d >= r[1]), ringsIn = (list = [], from = 0) => list.map((r) => pairs(r, from)).filter((r) => r.length > 2 && near(boxOf(r)));
  const waters = ringsIn(scene.water), lands = scene.inland || !scene.land?.length ? null : ringsIn(scene.land), isles = [...ringsIn(scene.islands), ...ringsIn(scene.piers)];
  const [water, land, dry] = [waters, lands ?? [], isles].map((l) => l.map(shape)), wet = (q) => (within(water, q) || (lands !== null && !within(land, q))) && !within(dry, q);

  // Where the shore runs straight and has water on one side only, a ship can lie.
  const quays = [];
  for (const ring of [...waters, ...(lands ?? []), ...isles]) {
    let run = null;
    const end = () => { if (run) { const long = Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]); if (long >= QUAY) { const u = [(run.b[0] - run.a[0]) / long, (run.b[1] - run.a[1]) / long]; quays.push({ a: run.a, u, n: [u[1] * run.side, -u[0] * run.side], long }); } } run = null; };
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (long < 0.5) return;
      const n = Math.max(1, Math.round(long / PIECE)), u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
      for (let k = 0; k < n; k++) {
        const a = p.map((v, j) => v + ((q[j] - v) * k) / n), b = p.map((v, j) => v + ((q[j] - v) * (k + 1)) / n), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const off = (d) => wet([m[0] + u[1] * d, m[1] - u[0] * d]), side = !near([...m, ...m]) || Math.max(Math.abs(m[0]), Math.abs(m[1])) > reach - 20 ? 0 : off(10) && off(26) && !off(-10) ? 1 : off(-10) && off(-26) && !off(10) ? -1 : 0;
        if (run && side === run.side) {
          // A short bend in the drawing doesn't end a quay, and a corner does.
          const dx = b[0] - run.a[0], dy = b[1] - run.a[1], l = Math.hypot(dx, dy), v = [(run.b[0] - run.a[0]), (run.b[1] - run.a[1])], o = Math.hypot(...v);
          const drift = o < 40 ? 0 : Math.abs(v[0] * dy - v[1] * dx) / o;
          if (drift < 2.5 && l > o && (u[0] * v[0] + u[1] * v[1]) / o > 0.985) { run.b = b; continue; }
        }
        end();
        if (side) run = { a, b, side };
      }
    });
    end();
  }
  const place = (q, d, off) => [q.a[0] + q.u[0] * d + q.n[0] * off, q.a[1] + q.u[1] * d + q.n[1] * off];
  // The same shore can be the edge of the land and of the water.
  quays.sort((a, b) => b.long - a.long);
  const docks = quays.filter((q, i) => !quays.slice(0, i).some((o) => { const m = place(q, q.long / 2, 0), d = [m[0] - o.a[0], m[1] - o.a[1]], along = d[0] * o.u[0] + d[1] * o.u[1]; return along > 0 && along < o.long && Math.abs(d[0] * o.n[0] + d[1] * o.n[1]) < 12; }));
  for (const q of docks) { q.cranes = []; q.seed = Math.abs(Math.round(q.a[0] * 3 + q.a[1] * 7)); q.yard = yards.find((y) => [0.2, 0.5, 0.8].some((t) => [15, 45, 80].some((d) => within([y.is], place(q, q.long * t, -d))))); }

  const lifts = [];
  for (const [i, p] of spots.entries()) {
    let best = null, least = FAR;
    for (const q of docks) { const dx = p[0] - q.a[0], dy = p[1] - q.a[1], along = dx * q.u[0] + dy * q.u[1], off = dx * q.n[0] + dy * q.n[1]; if (along > -12 && along < q.long + 12 && off < 40 && Math.abs(off) < least) { least = Math.abs(off); best = [q, Math.min(q.long - CRANE.wide / 2, Math.max(CRANE.wide / 2, along))]; } }
    if (best) { best[0].cranes.push(best[1]); if (cranes[i][2]) best[0].idle = true; }
  }
  // Rows of cranes without an outline get a yard behind them.
  for (const q of docks) if (!q.yard && !q.idle && q.cranes.length > 2) {
    const [lo, hi] = [Math.max(0, Math.min(...q.cranes) - 110), Math.min(q.long, Math.max(...q.cranes) + 110)], ring = [place(q, lo, 0), place(q, hi, 0), place(q, hi, -DEEP), place(q, lo, -DEEP)];
    yards.push((q.yard = { id: q.seed, ring, is: shape(ring), idle: false }));
  }
  // A terminal without any crane on the map gets some, because ships can't be unloaded without.
  for (const y of yards) {
    const own = docks.filter((q) => q.yard === y && q.long >= 170), all = own.reduce((s, q) => s + q.long, 0);
    if (y.idle || docks.some((q) => q.yard === y && q.cranes.length > 1)) continue;
    const every = Math.max(EVERY, (all * EACH) / (Math.abs(area(y.ring) * 4) / 1e4));
    // Behind a breakwater, ships lie in the basin and not on the side of the open sea.
    const calm = own.filter((q) => Array.from({ length: 23 }, (_, i) => place(q, q.long / 2, 100 + i * 50)).some((p) => Math.max(...p.map(Math.abs)) < reach && !wet(p)));
    for (const q of calm.length ? calm : own) for (let d = 40, k = 0; d < q.long - 30; k++) { q.cranes.push(d); d += every * (0.45 + 1.1 * seedOf(q.seed, k, 5)); }
  }

  const ships = [], hulls = [];
  for (const q of docks) {
    if (!q.yard || q.yard.idle || !q.cranes.length) continue;
    for (let at = 8, k = 0; at < q.long - 100 && ships.length < MOST; k++) {
      const dice = (n) => seedOf(q.seed + k * 37, n, 3), first = Math.floor(dice(1) ** 1.3 * SHIPS.length);
      let done = 0;
      for (let size = first; size < SHIPS.length && !done; size++) {
        const { long, wide } = SHIPS[size];
        if (at + long + 12 > q.long + 12) continue;
        const free = [0, 0.25, 0.5, 0.75, 1].every((t) => [0.12, 0.5, 1, 1.9].every((w) => wet(place(q, at + 6 + t * (long - 12), 3 + w * wide)))), mid = place(q, at + long / 2, 2.5 + wide / 2);
        if (!free || hulls.some((h) => Math.hypot(h[0] - mid[0], h[1] - mid[1]) < (h[2] + long) / 2 + 5 && Math.abs((mid[0] - h[0]) * h[4] - (mid[1] - h[1]) * h[3]) < (h[5] + wide) / 2 + 8)) continue;
        done = long;
        if (dice(2) > TAKEN) break;
        const bow = dice(4) < 0.5 ? 1 : -1;
        hulls.push([...mid, long, ...q.u, wide]);
        ships.push([...mid.map(round), degrees(q.u[0] * bow, q.u[1] * bow), size, Math.floor(dice(6) * 1e6)]);
        (q.taken ??= []).push([at, at + long]);
      }
      at += done ? done + 22 : 40;
    }
  }
  for (const q of docks) {
    q.cranes.sort((a, b) => a - b);
    let last = -Infinity;
    for (const d of q.cranes) {
      const along = Math.max(d, last + CRANE.wide + 9);
      if (along - d > 25 || along > q.long + 5) continue;
      last = along;
      const busy = q.taken?.some(([a, b]) => along > a + 14 && along < b - 14) && seedOf(q.seed, Math.round(along), 8) < 0.85;
      lifts.push([...place(q, along, -CRANE.edge).map(round), degrees(...q.n), busy ? DOWN : UP, Math.floor(seedOf(q.yard?.id ?? q.seed, 1, 1) * 100)]);
    }
  }

  const stacks = [], masts = [];
  for (const y of yards) {
    if (y.idle) continue;
    const box = boxOf(y.ring), over = (b) => b[0] <= box[2] + 20 && b[2] >= box[0] - 20 && b[1] <= box[3] + 20 && b[3] >= box[1] - 20;
    const houses = [...ringsIn(scene.buildings, 2), ...ringsIn(scene.parts, 10)].filter((r) => over(boxOf(r))), full = houses.map(shape), blocked = new Set(), key = (p) => `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`;
    const mark = (a, b, half) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 3)); for (let i = 0; i <= n; i++) { const c = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; for (let dx = -half; dx <= half + 0.01; dx += Math.min(CELL, half || 1)) for (let dy = -half; dy <= half + 0.01; dy += Math.min(CELL, half || 1)) blocked.add(key([c[0] + dx, c[1] + dy])); } };
    for (const r of houses) r.forEach((p, i) => mark(p, r[(i + 1) % r.length], 5));
    for (const [w, ...l] of scene.roads ?? []) { const line = pairs(l); if (over(boxOf(line))) line.slice(1).forEach((p, i) => mark(line[i], p, w / 2 + 4)); }
    for (const [w, ...l] of scene.decks ?? []) { const line = Array.from({ length: Math.floor(l.length / 3) }, (_, i) => [l[i * 3] / 2, l[i * 3 + 1] / 2]); if (over(boxOf(line))) line.slice(1).forEach((p, i) => mark(line[i], p, (w || 8) / 2 + 5)); }
    const own = docks.filter((q) => q.yard === y).sort((a, b) => b.long - a.long);
    // The blocks run along the quay. Without one, along the longest side.
    let u, o;
    if (own.length) { u = own[0].u; o = place(own[0], 0, -APRON); } else { let best = 0; y.ring.forEach((p, i) => { const q = y.ring[(i + 1) % y.ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; o = p; } }); }
    const v = [-u[1], u[0]], spot = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b], local = y.ring.map(([a, b]) => [(a - o[0]) * u[0] + (b - o[1]) * u[1], (a - o[0]) * v[0] + (b - o[1]) * v[1]]), [a0, b0, a1, b1] = boxOf(local), half = (ROWS * BOX.wide) / 2;
    const apron = docks.filter((q) => over([q.a[0], q.a[1], ...place(q, q.long, 0)].reduce(([a, b, c, d], n, i) => (i % 2 ? [a, Math.min(b, n), c, Math.max(d, n)] : [Math.min(a, n), b, Math.max(c, n), d]), [Infinity, Infinity, -Infinity, -Infinity])));
    const open = ([p, q]) => Math.max(Math.abs(p), Math.abs(q)) < reach - 5 && within([y.is], [p, q]) && !blocked.has(key([p, q])) && !within(full, [p, q]) && !wet([p, q]) && !apron.some((k) => { const dx = p - k.a[0], dy = q - k.a[1], along = dx * k.u[0] + dy * k.u[1], off = dx * k.n[0] + dy * k.n[1]; return along > 0 && along < k.long && off < 30 && off > -(k.cranes.length ? APRON - 12 : 14); });
    for (let row = Math.floor(b0 / PITCH); row * PITCH < b1; row++) {
      const mid = row * PITCH;
      let start = 0, run = 0;
      const put = () => { if (run >= 3) { const p = spot(start, mid), seed = seedOf(y.id % 1e6, row + 500, Math.round(start)); stacks.push([...p.map(round), degrees(...u), run, Math.floor(seed * 1e6)]); if (run > 6 && seed < 0.4) lifts.push([...spot(start + (2 + Math.floor(seed * 20)) * BOX.long, mid + 2.2).map(round), degrees(...v), YARD, Math.floor(seedOf(y.id % 1e6, 1, 1) * 100)]); } run = 0; };
      for (let block = Math.floor(a0 / (BAYS * BOX.long + LANE)); block * (BAYS * BOX.long + LANE) < a1; block++) {
        // Tall lights stand in the lanes between the blocks.
        const light = spot(block * (BAYS * BOX.long + LANE) - 3, mid + PITCH / 2);
        if (row % 4 === 0 && open(light)) masts.push(light.map(round));
        for (let bay = 0; bay < BAYS; bay++) {
          const a = block * (BAYS * BOX.long + LANE) + (bay + 0.5) * BOX.long, ok = [-1, 0, 1].every((i) => [-1, -0.4, 0.4, 1].every((j) => open(spot(a + i * 7, mid + j * (half + 2)))));
          if (ok) { if (!run) start = a; run++; } else put();
        }
        put();
      }
    }
  }
  return { cranes: lifts, stacks, ships, masts };
}
