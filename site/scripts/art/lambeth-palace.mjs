// Lambeth Palace in London, drawn in code: Morton's Tower, the Great Hall, the chapel, the three old towers, the Guard Room, Edward Blore's stone residence and the wall along the road.
// Walls, roofs and towers are measured from the Environment Agency's laser scan of 12 December 2020 (National LIDAR Programme, first return, 1 m), and the gatehouse's plan and the road wall's line come from OpenStreetMap.
// Fronts, windows and colors are read from openly licensed photos on Wikimedia Commons, so parts smaller than about a meter are estimated. Sides that no photo shows are kept plain.
// Run with: node site/scripts/art/lambeth-palace.mjs places/gb/london
// Or save it as a file: node site/scripts/art/lambeth-palace.mjs --save out.glb
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, masonry, sides } from "./masonry.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, min, max, round, sqrt } = Math;
/** Two drawings, each square to its own walls: the palace, and the gatehouse, which stands at another angle. `at` is [east, north] on Britain's National Grid, counted from 530480, 178960, and `turn` is counterclockwise from the grid.
 *  Heights are meters above the sea, and the street lies at STREET. The grid itself is turned 1.475 degrees here. */
const PALACE = { at: [100, 60], turn: -7.5 }, GATE = { at: [73.75, 61.45], turn: -16.5 }, SPOT = [140, 110], GRID = 1.475, STREET = 4.2, LOW = 2.6;
/** SPOT as latitude and longitude, turned with OSTN15. */
const AT = [51.495492, -0.119745];

// The far-away version keeps 18 colors, so the whole palace uses no more than that.
const BRICK = "brick #96493a", PLUM = "brick #74473b", RAG = "ashlar #b2aa98", BATH = "ashlar #cdb88c", STONE = "stone #d9cdb0", WHITE = "stone #dedad0", COPING = "stone #aaa69b", TILE = "slate #5b4c43", SLATE = "slate #6f747d", LEAD = "lead #8a8f94", DARKLEAD = "lead #6a7076", GLASS = "glass #39424a", WOOD = "paint #2d2825", GOLD = "gold #c9a04a", LAWN = "stone #bdb7a8";

function kit() {
  const k = masonry(), s = k.s, { quad, bar } = s;
  // The shared bar has its faces turned inward, which would light it from the wrong side.
  s.bar = (...all) => { s.quad = (m, ...p) => quad(m, ...p.reverse()); bar(...all); s.quad = quad; };
  const t = {
    k, s,
    /** A block on a side with a back too, so it can be seen from behind. */
    solid(m, f, u0, u1, y0, y1, d0, d1) { k.block(m, f, u0, u1, y0, y1, d0, d1); s.quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); },
    prism(m, plan, y0, y1, lid = m) { s.skin(m, [y0, y1].map((y) => plan.map(([e, n]) => [e, y, -n])), { cap: false }); k.lid(lid, plan, y1); },
    /** A ledge around a plan, or along some of its sides. */
    band(m, plan, y, out = 0.12, high = 0.28, only) { sides(plan).forEach((f, i) => { if (!only || only.includes(i)) k.block(m, f, -f.long / 2 - out, f.long / 2 + out, y, y + high, -0.02, out); }); },
    /** Long and short stones up the corners. */
    quoins(m, plan, y0, y1, corners, [short, long] = [0.26, 0.5], step = 0.42) {
      const all = sides(plan), n = max(1, round((y1 - y0) / step)), h = (y1 - y0) / n;
      for (const c of corners) for (let i = 0; i < n; i++) {
        const a = all.at(c - 1), b = all[c], y = y0 + i * h, [p, q] = i % 2 ? [short, long] : [long, short], o = 0.035;
        k.pane(m, a, a.long / 2 - p, a.long / 2 + o, y, y + h, o); s.quad(m, a.at(a.long / 2 - p, y, 0), a.at(a.long / 2 - p, y, o), a.at(a.long / 2 - p, y + h, o), a.at(a.long / 2 - p, y + h, 0));
        k.pane(m, b, -b.long / 2 - o, -b.long / 2 + q, y, y + h, o); s.quad(m, b.at(q - b.long / 2, y, o), b.at(q - b.long / 2, y, 0), b.at(q - b.long / 2, y + h, 0), b.at(q - b.long / 2, y + h, o));
      }
    },
    /** A battlement on the edge of a roof, from `y0` up to `y1`. */
    battlement(m, plan, y0, y1, { cap = COPING, merlon = 0.95, gap = 0.7, tooth = 0.65, thick = 0.4, skip = [] } = {}) {
      sides(plan).forEach((f, i) => {
        if (skip.includes(i)) return;
        const l = f.long, sill = y1 - tooth, n = max(1, round((l - merlon) / (merlon + gap))), pitch = n ? (l - merlon) / n : 0;
        t.solid(m, f, -l / 2, l / 2, y0, sill, -thick, 0); k.block(cap, f, -l / 2, l / 2, sill, sill + 0.07, -thick - 0.04, 0.05);
        for (let j = 0; j <= n; j++) { const u = -l / 2 + j * pitch; t.solid(m, f, u, u + merlon, sill, y1 - 0.1, -thick, 0); t.solid(cap, f, u - 0.05, u + merlon + 0.05, y1 - 0.1, y1, -thick - 0.05, 0.05); }
      });
    },
    /** Walls around a plan. `holes` lists the windows of each side by its number, and `skip` the sides nobody can see. */
    walls(m, plan, y0, y1, holes = {}, skip = []) { sides(plan).forEach((f, i) => { if (!skip.includes(i)) k.wall(typeof m === "function" ? m(i) : m, f, -f.long / 2, f.long / 2, y0, y1, 0, (holes[i] ?? []).map((h) => h(f, typeof m === "function" ? m(i) : m))); }); },
    /** A window with a flat top and small arched lights. `c` is its middle along the wall, seen from outside. */
    window(c, y, w, h, { lights = 2, rows = 1, stone = STONE, arched = true, hood = false, jambs = true, deep = 0.24, door = false } = {}) {
      return (f) => {
        const u0 = c - w / 2, u1 = c + w / 2, y1 = y + h;
        if (jambs) {
          k.block(stone, f, u0 - 0.2, u1 + 0.2, y - 0.16, y, 0, 0.07); k.block(stone, f, u0 - 0.2, u1 + 0.2, y1, y1 + 0.2, 0, 0.04);
          const n = max(2, round(h / 0.4)), e = h / n; for (let i = 0; i < n; i++) { const o = i % 2 ? 0.16 : 0.32; k.pane(stone, f, u0 - o, u0, y + i * e, y + i * e + e, 0.03); k.pane(stone, f, u1, u1 + o, y + i * e, y + i * e + e, 0.03); }
        }
        if (hood) { k.block(stone, f, u0 - 0.36, u1 + 0.36, y1 + 0.2, y1 + 0.34, 0, 0.14); for (const u of [u0 - 0.36, u1 + 0.22]) k.block(stone, f, u, u + 0.14, y1 - 0.25, y1 + 0.2, 0, 0.12); }
        return { u0, u1, y0: y, y1, deep, side: stone, fill(_, e) {
          k.pane(door ? WOOD : GLASS, f, u0, u1, y, y1, e);
          if (door) return;
          const p = w / lights, r = h / rows;
          for (let i = 1; i < lights; i++) k.block(stone, f, u0 + i * p - 0.06, u0 + i * p + 0.06, y, y1, e, e + 0.14);
          for (let j = 1; j < rows; j++) k.block(stone, f, u0, u1, y + j * r - 0.05, y + j * r + 0.05, e, e + 0.12);
          if (arched) for (let i = 0; i < lights; i++) t.spandrels(stone, f, u0 + i * p, u0 + (i + 1) * p, y1 - p * 0.42, y1, e + 0.1, (x) => p * 0.42 * sqrt(max(0, 1 - x * x)), 6);
        } };
      };
    },
    /** What is left of a rectangle over an arch. `rise` gives the arch's height over its foot, from -1 to 1 across. */
    spandrels(m, f, u0, u1, foot, top, d, rise, n = 12) { const c = (u0 + u1) / 2, a = (u1 - u0) / 2; for (let i = 0; i < n; i++) { const p = -1 + (2 * i) / n, q = -1 + (2 * (i + 1)) / n; s.quad(m, f.at(c + p * a, min(top, foot + rise(p)), d), f.at(c + q * a, min(top, foot + rise(q)), d), f.at(c + q * a, top, d), f.at(c + p * a, top, d)); } },
    /** A pointed or Tudor arch: a window with stone bars, or a doorway. `rise` is the height of its curved part. */
    arch(c, y, w, h, { rise = w * 0.75, tudor = false, lights = 3, transom = 0, stone = WHITE, frame = 0.24, deep = 0.35, fill = GLASS, tracery = true, hood = false } = {}) {
      const a = w / 2, foot = y + h - rise, R = (a * a + rise * rise) / (2 * a), curve = tudor ? (x) => rise * (0.7 * sqrt(max(0, 1 - x ** 4)) + 0.3 * (1 - abs(x))) : (x) => sqrt(max(0, R * R - (abs(x) * a + R - a) ** 2));
      return (f, wall) => {
        const u0 = c - a, u1 = c + a, y1 = y + h, N = 14, at = (x) => [c + x * a, foot + curve(x)], ring = Array.from({ length: N + 1 }, (_, i) => at(-cos((i / N) * PI)));
        t.spandrels(wall, f, u0, u1, foot, y1, 0, curve, 18);
        // A stone frame that follows the arch.
        if (frame) {
          const o = ring.map(([u, v], i) => { const p = ring[max(0, i - 1)], q = ring[min(N, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]); return i === 0 ? [u - frame, v] : i === N ? [u + frame, v] : [u - ((q[1] - p[1]) / l) * frame, v + ((q[0] - p[0]) / l) * frame]; });
          for (let i = 0; i < N; i++) { s.quad(stone, f.at(...ring[i], 0.05), f.at(...ring[i + 1], 0.05), f.at(...o[i + 1], 0.05), f.at(...o[i], 0.05)); s.quad(stone, f.at(...o[i], 0.05), f.at(...o[i + 1], 0.05), f.at(...o[i + 1], 0), f.at(...o[i], 0)); }
          k.pane(stone, f, u0 - frame, u0, y, foot, 0.05); k.pane(stone, f, u1, u1 + frame, y, foot, 0.05); k.block(stone, f, u0 - frame, u1 + frame, y - 0.2, y, 0, 0.1);
          if (hood) for (let i = 0; i < N; i++) s.bar(stone, f.at(...o[i], 0.08), f.at(...o[i + 1], 0.08), 0.16);
        }
        return { u0, u1, y0: y, y1, deep, side: stone, fill(_, e) {
          for (let i = 0; i < N; i++) s.quad(stone, f.at(...ring[i + 1], 0.05), f.at(...ring[i], 0.05), f.at(...ring[i], e), f.at(...ring[i + 1], e));
          k.pane(fill, f, u0, u1, y, foot, e); for (let i = 0; i < N; i++) s.quad(fill, f.at(ring[i][0], foot, e), f.at(ring[i + 1][0], foot, e), f.at(...ring[i + 1], e), f.at(...ring[i], e));
          const p = w / lights, g = e + 0.07;
          for (let i = 1; i < lights; i++) { const u = u0 + i * p, v = tracery ? foot + rise * 0.18 : foot + curve((u - c) / a); s.bar(stone, f.at(u, y, g), f.at(u, v, g), 0.13); }
          if (transom) s.bar(stone, f.at(u0, transom, g), f.at(u1, transom, g), 0.12);
          // Each light ends in its own small arch, and the bars go on and cross in the head.
          if (tracery) for (let i = 0; i < lights; i++) {
            const l = u0 + i * p, r = l + p, z = foot + rise * 0.18, up = p * 0.8, m = [(l + r) / 2, z + up], q = (x, v) => { const e2 = (x - c) / a; return [x, min(v, foot + curve(max(-1, min(1, e2))))]; };
            for (const [x0, x1] of [[l, r], [r, l]]) { let last = q(x0, z - 0.02); for (const [b, d] of [[0.12, 0.5], [0.5, 1], [0.85, 1.45], [1, 1.75]]) { const next = q(x0 + (x1 - x0) * b, z + up * d); if (b <= 0.5 || lights > 1) s.bar(stone, f.at(...last, g), f.at(...next, g), 0.09); last = next; } }
          }
        } };
      };
    },
    /** A pitched roof over a rectangle. `along` is the way its ridge runs. */
    roof(m, [x0, x1, y0, y1], along, eave, ridge, at = 0.5) {
      const P = (x, y, z) => [x, z, -y];
      if (along === "y") { const r = x0 + (x1 - x0) * at; s.quad(m, P(x0, y1, eave), P(x0, y0, eave), P(r, y0, ridge), P(r, y1, ridge)); s.quad(m, P(x1, y0, eave), P(x1, y1, eave), P(r, y1, ridge), P(r, y0, ridge)); }
      else { const r = y0 + (y1 - y0) * at; s.quad(m, P(x0, y0, eave), P(x1, y0, eave), P(x1, r, ridge), P(x0, r, ridge)); s.quad(m, P(x1, y1, eave), P(x0, y1, eave), P(x0, r, ridge), P(x1, r, ridge)); }
    },
    /** A gable wall with a stone edge that stands over the roof. `f` is its side, `u` its middle, `w` its width. */
    gable(m, f, u, w, eave, ridge, { cap = COPING, over = 0.45, thick = 0.5, d = 0 } = {}) {
      const a = w / 2; k.slab(m, f, [[u - a, eave - 0.6], [u + a, eave - 0.6], [u + a, eave + over], [u, ridge + over], [u - a, eave + over]], d - thick, d);
      for (const j of [-1, 1]) s.bar(cap, f.at(u + j * a, eave + over, d - thick / 2), f.at(u, ridge + over, d - thick / 2), thick + 0.14, 0.18);
    },
    /** Brick or stone chimneys: a square foot with eight-sided shafts. */
    stack(m, x, y, y0, y1, shafts, { r = 0.36, foot = 1.4, cap = m, turn = 0 } = {}) {
      const c = cos(turn), e = sin(turn), wide = max(...shafts.map((q) => abs(q[0]))) + r + 0.12, deep = max(...shafts.map((q) => abs(q[1]))) + r + 0.12, P = (a, b) => [x + a * c - b * e, y + a * e + b * c];
      t.prism(m, [P(-wide, -deep), P(wide, -deep), P(wide, deep), P(-wide, deep)], y0, y0 + foot);
      for (const [a, b] of shafts) { const [u, v] = P(a, b); k.turned(cap, u, v, [[r + 0.1, y0 + foot], [r + 0.1, y0 + foot + 0.25], [r, y0 + foot + 0.45], [r, y1 - 0.75], [r + 0.16, y1 - 0.5], [r + 0.16, y1 - 0.3], [r + 0.05, y1 - 0.2], [r + 0.05, y1]], 8); }
    },
    ball(m, x, y, z, r) { k.turned(m, x, y, [[0.05, z - r], [r * 0.7, z - r * 0.7], [r, z], [r * 0.7, z + r * 0.7], [0.03, z + r]], 10); },
    /** A buttress on a side, stepping back once on its way up. */
    buttress(m, f, u, w, y0, step, y1, deep, shallow, cap = m) {
      k.block(m, f, u - w / 2, u + w / 2, y0, step, 0, deep); const a = [u - w / 2, u + w / 2];
      s.quad(cap, f.at(a[0], step, deep), f.at(a[1], step, deep), f.at(a[1], step + 0.5, shallow), f.at(a[0], step + 0.5, shallow)); for (const [v, flip] of [[a[0], 0], [a[1], 1]]) { const q = [f.at(v, step, 0), f.at(v, step, deep), f.at(v, step + 0.5, shallow), f.at(v, step + 0.5, 0)]; s.quad(m, ...(flip ? q.reverse() : q)); }
      k.block(m, f, ...a, step + 0.5, y1, 0, shallow); s.quad(cap, f.at(a[0], y1, shallow), f.at(a[1], y1, shallow), f.at(a[1], y1 + shallow * 0.9, 0), f.at(a[0], y1 + shallow * 0.9, 0));
      for (const [v, flip] of [[a[0], 0], [a[1], 1]]) { const q = [f.at(v, y1, 0), f.at(v, y1, shallow), f.at(v, y1 + shallow * 0.9, 0)]; s.tri(m, ...(flip ? q.reverse() : q)); }
    },
  };
  return t;
}
/** Eight corners around a spot, counterclockwise, with flat sides toward the walls. */
const octagon = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI - PI / 2; return [x + (r / cos(PI / 8)) * cos(a), y + (r / cos(PI / 8)) * sin(a)]; });
const S = 0, E = 1, N = 2, W = 3;

/** Morton's Tower: two brick towers with the gate between them. x runs along its front, y into the building. */
function gatehouse() {
  const t = kit(), { k, s } = t, D = 13.6, L = [0, 6.9], C = [6.9, 15.1], R = [15.1, 21.35], IN = 6.3, TOP = 23.1, ROOF = 22.1, FLOORS = [[5.1, 1.5], [8.1, 1.65], [11.9, 1.6], [15.3, 1.55], [18.4, 1.65]];
  const column = (c, list = FLOORS, w = 1.05) => list.map(([y, h]) => t.window(c, y, w, h));
  for (const [[x0, x1], west] of [[L, 1], [R, 0]]) {
    const plan = box(x0, x1, 0, D), mid = (y) => (west ? D / 2 - y : y - D / 2);
    // Three columns of windows look over the road, and two over the yard.
    const outer = (west ? [2.6, 6.6, 10.6] : [4, 9]).flatMap((y) => column(mid(y), west ? FLOORS : FLOORS.slice(1))), inner = column(west ? 2.6 - D / 2 : D / 2 - 2.6, FLOORS, 0.7);
    t.walls(BRICK, plan, 5, ROOF, { [S]: column(0), [west ? W : E]: outer, [west ? E : W]: inner, [N]: west ? [] : [] });
    // Rubble stone at the foot, a ledge over the second floor and another under the battlement.
    t.prism(RAG, plan.map(([x, y]) => [x + (x === x0 ? -0.12 : 0.12), y + (y ? 0.12 : -0.12)]), LOW, 5);
    t.band(STONE, plan, 10.75, 0.1, 0.22); t.band(STONE, plan, 21.3, 0.14, 0.24);
    t.quoins(STONE, plan, 5, 21.3, [0, 1, 2, 3]);
    t.battlement(BRICK, plan, 21.5, TOP, { merlon: 1, gap: 0.62 }); k.lid(LEAD, plan, ROOF);
  }
  // Between them stands the lower middle, with the great gate and the wicket beside it.
  {
    const plan = box(C[0], C[1], IN, D), f = sides(plan)[S], u = -1.05;
    t.walls(BRICK, plan, LOW, 17.6, { [S]: [t.arch(u, 4, 3.1, 4, { rise: 1.35, tudor: true, stone: STONE, frame: 0.42, deep: 0.7, fill: WOOD, lights: 1, tracery: false, hood: true }), t.arch(1.85, 4, 1.15, 2.15, { rise: 0.5, tudor: true, stone: STONE, frame: 0.3, deep: 0.5, fill: WOOD, lights: 1, tracery: false, hood: true }), t.arch(0, 12, 3, 3.3, { rise: 0.95, tudor: true, stone: STONE, frame: 0.3, lights: 4, transom: 13.45, deep: 0.3 })], [N]: [t.arch(2.2, 4, 3.1, 4, { rise: 1.35, tudor: true, stone: STONE, frame: 0.42, deep: 0.7, fill: WOOD, lights: 1, tracery: false }), t.window(2.2, 11, 1.6, 2, { lights: 3 })] }, [E, W]);
    for (let i = 1; i < 5; i++) k.block(WOOD, f, u - 1.55 + i * 0.62 - 0.03, u - 1.55 + i * 0.62 + 0.03, 4, 7, -0.7, -0.62);
    k.block(STONE, f, -4.1, 4.1, 10.75, 10.97, 0, 0.12); k.block(STONE, f, -4.1, 4.1, 16, 16.18, 0, 0.12); k.block(STONE, f, -4.1, 4.1, 17, 17.2, 0, 0.14);
    t.battlement(BRICK, plan, 17.2, 18.6, { merlon: 0.95, gap: 0.7, skip: [E, W] }); k.lid(LEAD, plan, 17.6);
    for (const v of [-4.1, 4.1]) { const q = f.at(v * 0.92, 7.6, 0.5); s.bar(WOOD, f.at(v * 0.98, 7.3, 0.35), q, 0.08); s.bar("lamp #f3e2b6", [q[0], q[1], q[2]], [q[0], q[1] + 0.55, q[2]], 0.3); }
  }
  // Stair turrets on the yard side stand over the roofs.
  {
    const west = [[3.2, 11.6], [6.9, 11.6], [7.3, 12.6], [7.3, 14.4], [6.2, 16], [4.4, 16], [3.2, 14.8]], east = box(15, 19.6, 12.2, 16.3);
    for (const [plan, list] of [[west, [2, 4, 6]], [east, [0, 1, 2, 3]]]) {
      const n = plan.length, slit = (y) => t.window(0, y, 0.45, 1.1, { lights: 1 });
      t.walls(BRICK, plan, LOW, 24.6, { [n === 4 ? N : 4]: [6, 9.6, 13.2, 16.8, 20.4].map(slit) }); t.band(STONE, plan, 10.75, 0.1, 0.22); t.band(STONE, plan, 24, 0.12, 0.22); t.quoins(STONE, plan, 5, 24, list); t.battlement(BRICK, plan, 24.2, 25.6, { merlon: 0.8, gap: 0.55, tooth: 0.6 }); k.lid(LEAD, plan, 24.5);
    }
  }
  // Chimneys: pairs and threes on the parapets.
  t.stack(BRICK, 6.55, 8.6, 21.6, 26.4, [[0, -0.8], [0, 0], [0, 0.8]]); t.stack(BRICK, 0.45, 8.6, 21.6, 26.1, [[0, -0.4], [0, 0.4]]);
  t.stack(BRICK, 15.5, 8.4, 21.6, 26, [[0, -0.42], [0, 0.42]]); t.stack(BRICK, 20.9, 3.6, 21.6, 26, [[0, -0.85], [0, 0], [0, 0.85]]); t.stack(BRICK, 20.9, 8, 21.6, 26, [[0, -0.42], [0, 0.42]]);
  return t;
}

/** Everything behind the gatehouse. x runs along the residence's front and y away from the church. */
function palace() {
  const t = kit(), { k, s } = t, P = (x, y, z) => [x, z, -y];
  const mids = (x0, x1, y0, y1) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; return { [S]: (v) => v - x, [N]: (v) => x - v, [E]: (v) => v - y, [W]: (v) => y - v }; };

  // ---------- The Great Hall: brick between white stone, under a steep tiled roof ----------
  {
    const X = [-1.75, 13.75], Y = [23, 52.6], plan = box(...X, ...Y), all = sides(plan), m = mids(...X, ...Y), BAYS = [[23.2, 29.4, -3.3], [47.5, 52.6, -2.9]], EAVE = 15.1, RIDGE = 21.05, piers = [32.9, 36.5, 40.1, 43.7];
    // The cornice, its small blocks and the battlement, along one wall.
    const crown = (f, u0, u1, d = 0) => {
      k.block(WHITE, f, u0, u1, 13.55, 14.05, d, d + 0.1); k.block(WHITE, f, u0, u1, 14.05, 14.3, d, d + 0.2); k.row(WHITE, f, u0, u1, 0.42, 0.2, 14.3, 14.5, d, d + 0.3); k.block(WHITE, f, u0, u1, 14.5, 14.78, d, d + 0.48);
      const n = max(1, round((u1 - u0 - 0.6) / 1.35)), p = (u1 - u0 - 0.6) / n; t.solid(BRICK, f, u0, u1, 14.78, 15.55, d - 0.35, d); k.block(WHITE, f, u0, u1, 15.55, 15.64, d - 0.4, d + 0.06);
      for (let i = 0; i <= n; i++) { t.solid(BRICK, f, u0 + i * p, u0 + i * p + 0.6, 15.55, 16.05, d - 0.35, d); t.solid(WHITE, f, u0 + i * p - 0.06, u0 + i * p + 0.66, 16.05, 16.2, d - 0.4, d + 0.06); }
    };
    // Piers of white blocks and brick, with a stone ball on a stepped top.
    const pier = (f, u, d = 0) => {
      const w = 0.95; t.solid(WHITE, f, u - w / 2, u + w / 2, LOW, 4.9, d, d + 1.05); t.solid(PLUM, f, u - w / 2, u + w / 2, 4.9, 8.7, d, d + 0.9); t.solid(PLUM, f, u - w / 2, u + w / 2, 9.2, 13.55, d, d + 0.55);
      s.quad(WHITE, f.at(u - w / 2, 8.7, d + 1), f.at(u + w / 2, 8.7, d + 1), f.at(u + w / 2, 9.25, d + 0.55), f.at(u - w / 2, 9.25, d + 0.55)); k.block(WHITE, f, u - w / 2 - 0.03, u + w / 2 + 0.03, 8.55, 8.72, d, d + 1);
      for (const [a, b, e] of [[4.9, 8.55, 0.9], [9.25, 13.55, 0.55]]) { const n = round((b - a) / 0.36), h = (b - a) / n; for (let i = 0; i < n; i++) for (const j of [-1, 1]) { const q = i % 2 ? 0.2 : 0.4, [p0, p1] = j < 0 ? [-w / 2 - 0.02, -w / 2 + q] : [w / 2 - q, w / 2 + 0.02]; k.block(WHITE, f, u + p0, u + p1, a + i * h, a + i * h + h, d, d + e + 0.03); } }
      k.block(WHITE, f, u - 0.6, u + 0.6, 13.55, 14.3, d, d + 0.75); k.block(WHITE, f, u - 0.75, u + 0.75, 14.5, 14.78, d - 0.1, d + 1); k.block(WHITE, f, u - 0.65, u + 0.65, 14.3, 14.5, d, d + 0.85);
      for (let i = 0; i < 4; i++) t.solid(i % 2 ? BRICK : WHITE, f, u - 0.55 + i * 0.05, u + 0.55 - i * 0.05, 14.78 + i * 0.4, 15.18 + i * 0.4, d - 0.35, d + 0.62 - i * 0.12);
      t.solid(WHITE, f, u - 0.48, u + 0.48, 16.38, 16.55, d - 0.35, d + 0.35); const [x, , z] = f.at(u, 0, d); k.turned(WHITE, x, -z, [[0.4, 16.55], [0.16, 16.95], [0.16, 17.1]], 8); t.ball(COPING, x, -z, 17.42, 0.36);
    };
    const small = (u) => t.arch(u, 8.4, 2.05, 4.7, { rise: 1.5, transom: 10.3, stone: WHITE, frame: 0.24 }), tall = (u) => t.arch(u, 5.7, 2.9, 7.55, { rise: 2, transom: 8.3, stone: WHITE, frame: 0.3 });
    const between = (a) => a.slice(1).map((v, i) => (v + a[i]) / 2), wests = between([29.4, ...piers, 47.5]), easts = [24.6, 28.7, ...piers, 45.4];
    t.walls(PLUM, plan, LOW, 14.8, { [W]: wests.map((y) => small(m[W](y))), [E]: between([...easts, 52]).map((y) => small(m[E](y))) });
    crown(all[W], m[W](47.5), m[W](29.4)); crown(all[E], m[E](23), m[E](52.6));
    for (const y of piers) pier(all[W], m[W](y)); for (const y of easts) pier(all[E], m[E](y));
    k.block(WHITE, all[W], m[W](47.5), m[W](29.4), 4.75, 4.95, 0, 0.15);
    // Two bays stand forward at the ends, each with one tall window under a small pediment.
    for (const [y0, y1, x0] of BAYS) {
      const bay = box(x0, X[0] + 0.1, y0, y1), b = sides(bay), l = y1 - y0;
      t.walls(PLUM, bay, LOW, 14.8, { [W]: [tall(0)] }, [E]); t.quoins(WHITE, bay, 4.9, 13.55, [0, 3], [0.36, 0.62], 0.4); t.band(WHITE, bay, 4.7, 0.15, 0.22, [S, N, W]);
      for (const i of [S, N, W]) crown(b[i], -b[i].long / 2, b[i].long / 2); k.lid(LEAD, box(x0, 0.4, y0, y1), 15.1);
      k.slab(WHITE, b[W], [[-l / 2 + 0.2, 14.78], [l / 2 - 0.2, 14.78], [0, 16.3]], -0.1, 0.12); for (const j of [-1, 1]) s.bar(WHITE, b[W].at(j * (l / 2 - 0.1), 14.88, 0.2), b[W].at(0, 16.4, 0.2), 0.62, 0.2);
      for (const u of [-l / 2 + 0.3, l / 2 - 0.3]) { t.solid(WHITE, b[W], u - 0.3, u + 0.3, 14.78, 16.7, -0.45, 0.1); t.solid(WHITE, b[W], u - 0.38, u + 0.38, 16.7, 16.85, -0.52, 0.18); } const [x, , z] = b[W].at(0, 0, 0); t.solid(WHITE, b[W], -0.22, 0.22, 16.3, 16.9, -0.2, 0.2); t.ball(COPING, x, -z, 17.15, 0.25);
    }
    // The roof lies behind the battlement.
    k.lid(LEAD, plan, EAVE); t.roof(TILE, [-0.1, 12.3, Y[0] + 0.3, Y[1] - 0.3], "y", 15.15, RIDGE);
    for (const [i, u] of [[S, 6.1 - 6], [N, 6 - 6.1]]) {
      const f = all[i], d = -0.05; t.gable(BRICK, f, u, 12.6, 15, RIDGE, { cap: WHITE, over: 0.4, thick: 0.6, d });
      if (i === S) { const n = 12, a = 1.6, q = (j) => { const v = (j / n) * PI; return [u - a * cos(v), 15.5 + 1.35 * sin(v)]; }; for (let j = 0; j < n; j++) s.tri(GLASS, f.at(u, 15.5, d + 0.03), f.at(...q(j + 1), d + 0.03), f.at(...q(j), d + 0.03)); for (let j = 0; j < n; j++) s.bar(WHITE, f.at(...q(j), d + 0.05), f.at(...q(j + 1), d + 0.05), 0.24); for (const v of [-0.8, 0, 0.8]) s.bar(WHITE, f.at(u + v, 15.5, d + 0.05), f.at(u + v, 16.7, d + 0.05), 0.12); k.block(WHITE, f, u - 1.9, u + 1.9, 15.3, 15.5, d, d + 0.15); }
      t.solid(WHITE, f, u - 0.42, u + 0.42, RIDGE, 22.5, d - 0.7, d + 0.1); t.solid(WHITE, f, u - 0.52, u + 0.52, 22.5, 22.65, d - 0.8, d + 0.2); const [x, , z] = f.at(u, 0, d - 0.3); k.turned(WHITE, x, -z, [[0.36, 22.65], [0.14, 23], [0.14, 23.15]], 8); t.ball(COPING, x, -z, 23.4, 0.3);
    }
    // The lantern: two glazed stages with scrolls between them, a lead dome and a golden vane.
    {
      const x = 6.1, y = 37.5, hex = (r) => Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * PI + PI / 6; return [x + r * cos(a), y + r * sin(a)]; }), ring = (m, list) => s.skin(m, list.map(([r, z]) => hex(r).map(([a, b]) => P(a, b, z))));
      ring(LEAD, [[3, 19.5], [2.25, 20.7], [2.15, 20.8]]); ring(DARKLEAD, [[2.1, 19.5], [2.1, 22]]); ring(DARKLEAD, [[2.2, 22], [2.2, 22.15]]); ring(GLASS, [[1.95, 22.1], [1.95, 24.2]]); ring(DARKLEAD, [[2.15, 24.1], [2.2, 24.35], [2.55, 24.5], [2.55, 24.65], [1.7, 24.8]]);
      ring(GLASS, [[1.35, 24.7], [1.35, 26.6]]); ring(DARKLEAD, [[1.5, 26.5], [1.55, 26.7], [1.85, 26.85], [1.85, 27], [1.5, 27.05]]); ring(LEAD, [[1.45, 27], [1.35, 27.4], [1, 27.85], [0.45, 28.1], [0.3, 28.5], [0.2, 28.7]]);
      hex(2.02).forEach(([a, b]) => s.bar(DARKLEAD, P(a, b, 20.8), P(a, b, 24.2), 0.34)); hex(1.4).forEach(([a, b]) => s.bar(DARKLEAD, P(a, b, 24.7), P(a, b, 26.6), 0.26));
      hex(1).forEach(([a, b], i) => { const [c, e] = [a - x, b - y], q = (r, z) => P(x + c * r, y + e * r, z); s.bar(DARKLEAD, q(2.15, 24.75), q(2.05, 25.15), 0.26); s.bar(DARKLEAD, q(2.05, 25.15), q(1.62, 25.7), 0.22); s.bar(DARKLEAD, q(1.62, 25.7), q(1.5, 26.5), 0.2); t.ball(LEAD, x + c * 1.72, y + e * 1.72, 27.3, 0.18); const g = sides(hex(1.95))[i], h = sides(hex(1.35))[i]; for (const v of [-0.3, 0.3]) { s.bar(DARKLEAD, g.at(v, 22.1, 0.03), g.at(v, 24.2, 0.03), 0.06); s.bar(DARKLEAD, h.at(v * 0.7, 24.8, 0.03), h.at(v * 0.7, 26.6, 0.03), 0.05); } for (const z of [22.8, 23.5]) s.bar(DARKLEAD, g.at(-0.95, z, 0.03), g.at(0.95, z, 0.03), 0.06); s.bar(DARKLEAD, h.at(-0.65, 25.7, 0.03), h.at(0.65, 25.7, 0.03), 0.05); });
      t.ball(LEAD, x, y, 28.95, 0.34); s.bar(DARKLEAD, P(x, y, 29.2), P(x, y, 31.3), 0.07); for (const z of [29.5, 30]) { s.bar(DARKLEAD, P(x - 0.25, y, z), P(x + 0.25, y, z), 0.05); s.bar(DARKLEAD, P(x, y - 0.25, z), P(x, y + 0.25, z), 0.05); }
      s.bar(GOLD, P(x, y - 0.75, 30.45), P(x, y + 0.75, 30.95), 0.09); s.quad(GOLD, P(x, y - 0.45, 30.35), P(x, y + 0.45, 30.6), P(x, y + 0.3, 31.2), P(x, y - 0.3, 31)); s.quad(GOLD, P(x, y - 0.3, 31), P(x, y + 0.3, 31.2), P(x, y + 0.45, 30.6), P(x, y - 0.45, 30.35)); t.ball(GOLD, x, y, 31.45, 0.26);
    }
  }

  // ---------- The brick end of the hall, with the way through to the court ----------
  {
    const plan = box(-0.75, 11.4, 13.1, 23), way = () => t.arch(0, 4, 3, 3.9, { rise: 1.3, tudor: true, stone: STONE, frame: 0.35, deep: 0.8, fill: WOOD, lights: 1, tracery: false });
    t.walls(PLUM, plan, LOW, 14.7, { [W]: [way(), t.window(-2.9, 9, 1, 1.9), t.window(2.9, 9, 1, 1.9)], [E]: [way(), t.window(-2.9, 9, 1, 1.9), t.window(2.9, 9, 1, 1.9)] }, [N]); t.band(STONE, plan, 8.6, 0.12, 0.22, [S, E, W]); t.band(STONE, plan, 14.1, 0.14, 0.24, [S, E, W]); t.quoins(STONE, plan, 4.4, 14.1, [0, 1]); t.battlement(PLUM, plan, 14.3, 15.6, { skip: [N], cap: STONE }); k.lid(LAWN, plan, 14.75);
    const low = [-0.6, 10.6, 7.2, 13.1], f = sides(box(...low)); t.walls(PLUM, box(...low), LOW, 6.6, { [E]: [t.window(0, 4.9, 1.2, 1.2)], [W]: [t.window(0, 4.9, 1.2, 1.2)] }, [N]); t.roof(SLATE, low, "x", 6.6, 8.5); for (const i of [E, W]) t.gable(PLUM, f[i], 0, 5.9, 6.5, 8.5, { over: 0.15, thick: 0.35 });
  }

  // ---------- Brick wings around the small cloister ----------
  {
    const deck = (plan, z, o = {}) => { k.lid(LEAD, plan, z); t.battlement(o.m ?? PLUM, plan, z - 0.3, z + 0.75, { skip: o.skip ?? [], cap: COPING, merlon: 0.9, gap: 0.6, tooth: 0.5 }); t.band(STONE, plan, z - 0.5, 0.1, 0.2, [0, 1, 2, 3].filter((i) => !(o.skip ?? []).includes(i))); };
    const west = box(-7.9, -0.2, 51.3, 63), m = mids(-7.9, -0.2, 51.3, 63), back = box(-5.95, 0.5, 63, 75.2);
    const pair = (u, w = 1.2, l = 2) => [t.window(u, 4.9, w, 1.8, { lights: l, hood: true }), t.window(u, 8.4, w, 2, { lights: l, hood: true })];
    t.walls(PLUM, west, LOW, 11.7, { [W]: [...pair(m[W](60.6)), ...pair(m[W](57.6)), t.window(m[W](54), 6.6, 2.3, 3.9, { lights: 3, rows: 2, hood: true })], [S]: [t.window(-1.6, 8.2, 0.8, 2, { lights: 1 })] }, [E]); deck(west, 11.7, { skip: [E] }); t.quoins(STONE, west, 4.4, 11.1, [0, 3]);
    t.walls(PLUM, back, LOW, 11.7, { [W]: [...pair(2.6), ...pair(-1.6)] }, [N]); deck(back, 11.7, { skip: [N, S] });
    // South and east sides of the cloister, and the walk along the chapel.
    const south = box(-0.2, 15.4, 52.6, 60), east = box(11.55, 15.45, 60, 75.2), north = box(0.5, 18.2, 71, 75.1), arches = (f, n, o = 0) => Array.from({ length: n }, (_, i) => t.window(-f / 2 + ((i + 0.5) * f) / n + o, 5, 1.5, 2.2, { lights: 2 }));
    t.walls(PLUM, south, LOW, 11.1, { [N]: arches(11, 3, 1.5) }, [S]); deck(south, 11.1, { skip: [S, E, W] }); t.walls(PLUM, east, LOW, 12.3, { [W]: arches(11, 3, 1) }, [E, S]); deck(east, 12.3, { skip: [E, S, N] }); t.walls(PLUM, north, LOW, 11.8, { [S]: arches(11, 3, -3.2) }, [N]); deck(north, 11.8, { skip: [N, E, W] });
    k.lid(LAWN, box(0.5, 11.55, 60, 71), 4.3);
  }

  // ---------- Laud's Tower and the Lollards' Tower, of pale rubble stone with brick toward the south ----------
  {
    const X = [-16.75, -5.8], laud = box(...X, 65.9, 74.8), m = mids(...X, 65.9, 74.8), lol = box(...X, 74.8, 86.1), n = mids(...X, 74.8, 86.1), tur = box(-12.55, -6.1, 86.1, 90.1);
    const w = (u, y, a, h, l = 2) => t.window(u, y, a, h, { lights: l });
    t.walls((i) => (i === W ? RAG : PLUM), laud, LOW, 16.2, { [W]: [w(m[W](68.4), 4.7, 1.2, 2.6), w(m[W](68.4), 8.3, 1.4, 2.7), w(m[W](68.4), 12.3, 1.35, 2.3), w(m[W](72.4), 4.9, 0.8, 1.6, 1), w(m[W](72.4), 8.5, 0.75, 1.9, 1), w(m[W](72.4), 12.2, 0.8, 1.9, 1)], [S]: [-3, 2.8].flatMap((u) => [w(u, 4.8, u < 0 ? 1.1 : 1.9, 1.9, u < 0 ? 2 : 3), w(u, 8.2, 1.1, 2.4), w(u, 12.2, 1.05, 2.3)]) }, [N, E]);
    t.walls(PLUM, laud, 11, 16.2, {}, [N, S, W]); k.lid(LEAD, laud, 16.3); t.band(STONE, laud, 15.75, 0.05, 0.3, [S]); t.battlement(BRICK, laud, 16, 17.5, { skip: [N] }); t.quoins(STONE, laud, 4.4, 15.7, [0, 1]);
    t.stack(BRICK, -16.05, 66.7, 15.8, 23.6, [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]], { foot: 3 }); t.stack(BRICK, -7.4, 66.4, 16, 20.6, [[0, 0]], { foot: 1.6 });
    // The Lollards' Tower: three windows below a ledge, a niche for a statue over it, and two windows on each floor above.
    t.walls(RAG, lol, LOW, 21.6, { [W]: [...[77.2, 80.3, 83.4].map((y) => w(n[W](y), 5, 1.45, 2.5, 3)), ...[78, 83.2].flatMap((y) => [w(n[W](y), 10, 1.5, 2.1, 3), w(n[W](y), 14.4, 1.3, 1.9), w(n[W](y), 18.4, 1.05, 1.5)]), t.arch(n[W](80.6), 10.2, 0.75, 2.6, { rise: 0.6, stone: STONE, frame: 0.3, lights: 1, tracery: false, fill: RAG, deep: 0.3 })], [N]: [w(n[N](-14.7), 10, 1.9, 2, 3), w(n[N](-14.7), 14.4, 1, 1.7, 1), w(n[N](-14.7), 18.2, 1, 1.7, 1), w(n[N](-14.7), 5.2, 1.1, 1.6)] }, [E]);
    t.walls(PLUM, lol, 15, 21.6, { [E]: [w(-2.5, 18.3, 1, 1.6), w(2.5, 18.3, 1, 1.6)], [S]: [w(1.6, 18.2, 1, 1.6)] }, [N, W]); k.lid(LEAD, lol, 21.5); t.band(COPING, lol, 9, 0.12, 0.24, [W, N]); t.band(COPING, lol, 21.3, 0.12, 0.22); t.battlement(COPING, lol, 21.5, 22.9, { tooth: 0.7, cap: WHITE }); t.quoins(COPING, lol, 4.4, 21.3, [3], [0.4, 0.7], 0.5);
    t.walls(RAG, tur, LOW, 23, { [N]: [w(0.6, 6, 1.6, 1.2, 3), w(1, 9.6, 0.35, 0.8, 1), w(1, 12.6, 0.35, 0.8, 1), w(1, 16.4, 0.5, 1.2, 1), w(-0.9, 20.6, 0.4, 0.9, 1)] }, [S]); k.lid(LEAD, tur, 22.7); t.band(COPING, tur, 22.6, 0.12, 0.22); t.battlement(COPING, tur, 22.8, 24.3, { tooth: 0.7, cap: WHITE }); t.quoins(COPING, tur, 4.4, 22.6, [2, 3], [0.4, 0.7], 0.5);
    // A closet hangs out over the wall on two brackets.
    { const f = sides(tur)[N]; t.solid(RAG, f, 0.9, 2.3, 18.6, 21.8, 0, 0.75); s.quad(COPING, f.at(0.9, 21.8, 0.75), f.at(2.3, 21.8, 0.75), f.at(2.3, 22.6, 0), f.at(0.9, 22.6, 0)); for (const u of [1, 1.9]) k.block(COPING, f, u, u + 0.3, 18.1, 18.6, 0, 0.6); }
    // The bell stands under a lead cap beside a chimney.
    const bell = octagon(-7.2, 84.9, 0.95); t.prism(COPING, bell, 21.4, 25); k.turned(LEAD, -7.2, 84.9, [[1.15, 25], [1.1, 25.3], [0.75, 25.9], [0.2, 26.2], [0.12, 26.4]], 10); t.ball(LEAD, -7.2, 84.9, 26.65, 0.26);
    t.solid(RAG, sides(lol)[N], n[N](-9.2), n[N](-11.8), 21.5, 24.3, -0.9, 0); for (const x of [-11.2, -10.5, -9.8]) k.turned(BRICK, x, 85.65, [[0.2, 24.3], [0.17, 24.9]], 8); t.stack(PLUM, -13, 75.3, 21.4, 26.3, [[-0.8, 0], [0, 0], [0.8, 0]], { foot: 2 });
    s.bar(WHITE, P(-9.4, 88, 22.7), P(-9.4, 88, 30.2), 0.09);
  }

  // ---------- The chapel: tall pointed windows between white buttresses ----------
  {
    const X = [-5.8, 18.3], Y = [75.05, 86.25], plan = box(...X, ...Y), all = sides(plan), m = mids(...X, ...Y), bays = [-3.35, 1.75, 6.85], lancets = (u) => t.arch(u, 6.4, 3.9, 7.3, { rise: 3, stone: WHITE, frame: 0.3, deep: 0.75, lights: 3, tracery: false }), high = (u) => t.arch(u, 12.6, 3.7, 3.1, { rise: 2.4, stone: WHITE, frame: 0.3, deep: 0.6, lights: 3, tracery: false });
    t.walls(RAG, plan, LOW, 17.4, { [N]: bays.map((x) => lancets(m[N](x))), [S]: [-3.35, 1.75, 6.85, 11.9].map((x) => high(m[S](x))) }, [W]);
    // Inside each arch the middle light is the tallest.
    for (const x of bays) { const f = all[N], u = m[N](x); for (const [v, top] of [[-1.3, 11.4], [0, 13.1], [1.3, 11.4]]) for (const j of [-1, 1]) { let last = [u + v + j * 0.62, top - 1.2]; for (const [a, b] of [[0.58, -0.85], [0.46, -0.52], [0.27, -0.23], [0, 0]]) { const q = [u + v + j * a, top + b]; s.bar(STONE, f.at(...last, -0.66), f.at(...q, -0.66), 0.14); last = q; } } }
    k.block(WHITE, all[N], m[N](9.7), m[N](-5.8), 13.95, 14.15, 0, 0.08); for (const x of [-0.8, 4.3, 9.3]) t.buttress(WHITE, all[N], m[N](x), 0.75, LOW, 6, 13.6, 1.3, 0.85, COPING); for (const x of [-0.8, 4.3, 9.3, 14.3]) k.block(WHITE, all[S], m[S](x) - 0.35, m[S](x) + 0.35, 11.7, 14.6, 0, 0.6);
    t.roof(TILE, [X[0], X[1] - 0.3, Y[0] - 0.15, Y[1] + 0.15], "x", 17.35, 21.8); t.gable(RAG, all[E], 0, Y[1] - Y[0], 17.2, 21.8, { over: 0.3 });
    // Low roofs lie between the chapel and the residence, where the scan found no return.
    k.lid(LEAD, box(15.45, 33.4, 70.9, 85.4), 12.75); k.wall(BATH, sides(box(26.6, 33.4, 74.4, 85.4))[S], -3.4, 3.4, LOW, 12.75, 0, [t.window(0.4, 8.4, 2.9, 2.6, { lights: 3, rows: 2, stone: BATH, hood: true })(sides(box(26.6, 33.4, 74.4, 85.4))[S]), t.window(-1.8, 4.2, 1.5, 2.3, { door: true, stone: BATH })(sides(box(26.6, 33.4, 74.4, 85.4))[S])]);
    t.battlement(BATH, box(26.6, 33.4, 74.4, 85.4), 12.4, 13.6, { skip: [E, N, W], cap: STONE });
  }

  // ---------- Cranmer's Tower, in brick ----------
  {
    const main = box(9.7, 18.5, 85.9, 93), tur = box(13.75, 18.75, 93, 97.1), w = (u, y, a = 0.8, h = 1.4, l = 1) => t.window(u, y, a, h, { lights: l }), mn = mids(9.7, 18.5, 85.9, 93);
    t.walls(PLUM, main, LOW, 20.8, { [N]: [w(mn[N](11.7), 5.6, 1.6, 2.6, 2), w(mn[N](11.7), 9.4), w(mn[N](11.7), 13.2, 0.75, 1.6), w(mn[N](11.7), 17.2, 0.75, 1.7)], [W]: [w(-1.7, 9, 1.3, 1.9, 2), w(-1.7, 13.2, 0.85, 1.7), w(-1.7, 17.2, 0.8, 1.7), t.window(-1.7, 4.6, 1.1, 2, { door: true })] });
    t.walls(PLUM, tur, LOW, 21.3, { [N]: [5.4, 8.6, 12.4, 16.6].map((y) => w(0.2, y)), [W]: [6.6, 10.2, 13.8, 17.6].map((y) => w(0, y, 0.85, 1.5)), [E]: [18.4].map((y) => w(0, y)) }, [S]);
    for (const [p, z, skip] of [[main, 20.8, []], [tur, 21.3, [S]]]) { k.lid(LEAD, p, z); t.band(STONE, p, 20.6, 0.13, 0.22, [0, 1, 2, 3].filter((i) => !skip.includes(i))); t.battlement(BRICK, p, 20.8, 22.5, { skip, tooth: 0.7 }); } t.quoins(STONE, main, 4.4, 20.6, [3]); t.quoins(STONE, tur, 4.4, 20.6, [2, 3]);
    k.block(BRICK, sides(main)[W], -0.6, 0.9, 8, 22.5, 0, 0.35); t.stack(PLUM, 10.2, 89.3, 22, 27.2, [[0, -0.42], [0, 0.42]], { foot: 1.4 }); t.stack(PLUM, 12.6, 86.6, 20.8, 25.4, [[-0.4, 0], [0.4, 0]]);
  }

  // ---------- The Guard Room, with its high roof and stone gable ----------
  {
    const X = [15.45, 26.45], Y = [52.2, 70.9], plan = box(...X, ...Y), all = sides(plan), m = mids(...X, ...Y), bays = [55.2, 60.1, 65, 69.2];
    t.walls(BATH, plan, LOW, 13.7, { [E]: bays.slice(0, 3).map((y) => t.arch(m[E](y), 6.6, 2.4, 4.8, { rise: 1.6, stone: STONE, lights: 3, transom: 8.6, hood: true })) }, [N, W]);
    for (const y of [52.7, 57.6, 62.5, 67.4]) t.buttress(BATH, all[E], m[E](y), 0.75, LOW, 7.2, 11.4, 1.1, 0.65, STONE); t.band(STONE, plan, 13.2, 0.15, 0.25, [E, S]); t.battlement(BATH, plan, 13.4, 14.6, { skip: [S, N], cap: STONE }); k.lid(LEAD, plan, 13.7);
    t.roof(TILE, [16.6, 25.5, Y[0] + 0.3, Y[1]], "y", 13.9, 20.1); t.gable(BATH, all[S], 0.1, 9.6, 13.7, 20.1, { cap: STONE, over: 0.35 }); t.gable(BATH, all[N], -0.1, 9.6, 13.7, 20.1, { cap: STONE, over: 0.2 }); t.quoins(STONE, plan, 4.4, 13.2, [1]);
    // The gable's window has a pointed head and a wheel of stone.
    { const f = all[S], u = 0.1, z = 14.6, at = Array.from({ length: 13 }, (_, i) => { const x = -cos((i / 12) * PI); return [u + x * 1.25, z + 0.7 + sqrt(max(0, 1.9 * 1.9 - (abs(x) * 1.25 + 0.65) ** 2))]; }); at.slice(1).forEach((q, i) => { const p = at[i]; s.quad(GLASS, f.at(p[0], z, 0.02), f.at(q[0], z, 0.02), f.at(...q, 0.02), f.at(...p, 0.02)); s.bar(STONE, f.at(...p, 0.06), f.at(...q, 0.06), 0.26); }); for (const j of [-1.25, 1.25]) s.bar(STONE, f.at(u + j, z, 0.06), f.at(u + j, z + 0.7, 0.06), 0.26); s.bar(STONE, f.at(u - 1.4, z, 0.06), f.at(u + 1.4, z, 0.06), 0.2); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI; s.bar(STONE, f.at(u - 0.95 * cos(a), z + 1.05 - 0.95 * sin(a), 0.05), f.at(u + 0.95 * cos(a), z + 1.05 + 0.95 * sin(a), 0.05), 0.1); } }
    // The lobby beside the hall, and its white porch.
    const lob = box(13.75, 21.3, 45.4, 52.4), porch = box(21.3, 23.75, 46.2, 51.8), low = (u) => t.arch(u, 4.2, 1.5, 2.5, { rise: 0.6, tudor: true, stone: WHITE, frame: 0.2, fill: WOOD, lights: 1, tracery: false });
    t.walls(PLUM, lob, LOW, 13.1, { [S]: [t.window(0.8, 8.6, 1.9, 2.8, { lights: 3, rows: 2, hood: true })], [E]: [t.window(0, 8.8, 1.7, 2.4, { lights: 3, hood: true })] }, [W, N]); k.lid(LEAD, lob, 12.9); t.band(STONE, lob, 12.4, 0.12, 0.2, [S, E]); t.battlement(PLUM, lob, 12.6, 13.9, { skip: [W, N] }); t.quoins(STONE, lob, 4.4, 12.4, [1]);
    t.walls(WHITE, porch, LOW, 6.9, { [E]: [low(-1.2), low(1.2)], [S]: [low(0)] }, [W]); k.lid(LEAD, porch, 6.9); t.band(WHITE, porch, 6.8, 0.2, 0.2, [S, E, N]); t.battlement(WHITE, porch, 7, 7.6, { merlon: 0.3, gap: 0.2, tooth: 0.25, thick: 0.25, skip: [W], cap: WHITE });
  }

  // ---------- The stone residence of the 1830s ----------
  {
    const sill = [4.8, 8.1, 12.6], TOP = 17.9, EDGE = 16.5, w = (u, i, a, h, l, o = {}) => t.window(u, sill[i], a, h, { lights: l, stone: BATH, hood: true, rows: i ? 2 : 1, ...o });
    const three = (u, a, l) => [w(u, 0, a, 1.6, l), w(u, 1, a, 3, l), w(u, 2, a, 2.5, l)];
    const edge = (plan, only) => { const skip = [0, 1, 2, 3].filter((i) => !only.includes(i)); t.band(BATH, plan, 7.2, 0.14, 0.28, only); t.band(STONE, plan, EDGE, 0.2, 0.25, only); t.battlement(BATH, plan, EDGE + 0.2, TOP, { skip, cap: STONE, merlon: 1.05, gap: 0.75 }); };
    /** A bay window with slanted sides. It returns its plan. */
    const bay = (f, u, wide, deep, slant) => [[-wide / 2, -0.05], [-wide / 2 + slant, deep], [wide / 2 - slant, deep], [wide / 2, -0.05]].map(([a, d]) => { const [x, , z] = f.at(u + a, 0, d); return [x, -z]; });

    // The garden front.
    {
      const plan = box(18.48, 64.4, 85.4, 94.2), m = mids(18.48, 64.4, 85.4, 94.2), f = sides(plan)[N], col = [26.6, 29.9, 33.2, 36.5, 39.8];
      t.walls(BATH, plan, LOW, 16.8, { [N]: [...three(m[N](22), 2.3, 3), ...col.flatMap((x) => three(m[N](x), 1.4, 2)), w(m[N](44.4), 2, 1.9, 2.5, 3), w(m[N](48.8), 1, 0.9, 3, 1), w(m[N](48.8), 2, 0.9, 2.5, 1), ...three(m[N](58.4), 0.9, 1), ...three(m[N](61.6), 1.7, 2)] }, [E, W]); edge(plan, [N]);
      for (const x of [24.5, 42, 47, 56.9]) k.block(BATH, f, m[N](x) - 0.18, m[N](x) + 0.18, 4, EDGE, 0, 0.22);
      const small = bay(f, m[N](44.4), 3, 1.1, 0.7), big = box(51, 55.8, 94.1, 95.7); t.walls(BATH, small, LOW, 12, { 1: [w(0, 1, 1.2, 3, 2, { jambs: false, hood: false })], 0: [w(0, 1, 0.7, 3, 1, { jambs: false, hood: false })], 2: [w(0, 1, 0.7, 3, 1, { jambs: false, hood: false })] }, [3]); s.skin(LEAD, [small.map(([x, y]) => P(x, y, 12)), small.map(([x, y]) => P(44.4 + (x - 44.4) * 0.2, 94.2 + (y - 94.2) * 0.1, 13))]);
      t.walls(BATH, big, LOW, 16.9, { [N]: [w(0, 0, 3, 1.5, 4), w(0, 1, 3.6, 3.1, 5, { hood: false }), w(0, 2, 3.6, 2.7, 5, { hood: false })], [E]: [1, 2].map((i) => w(0, i, 0.75, 2.8, 1, { hood: false, jambs: false })), [W]: [1, 2].map((i) => w(0, i, 0.75, 2.8, 1, { hood: false, jambs: false })) }, [S]); edge(big, [N, E, W]); k.lid(LEAD, big, 16.9);
      k.lid(LEAD, box(18.6, 34, 85.4, 94.2), 16.8); k.lid(LEAD, box(34, 67.1, 72.4, 94.2), 16.95); t.roof(SLATE, [34, 64.4, 85.2, 93.5], "x", 17, 18.8); t.roof(SLATE, [34, 67.1, 73.2, 83], "x", 17, 18.8); for (const [y, h] of [[89.35, 8.3], [78.1, 9.8]]) t.gable(BATH, sides(box(34, 64.4, y - h / 2, y + h / 2))[W], 0, h, 16.95, 18.8, { over: 0.1, thick: 0.3 });
    }
    // The court front, either side of the entrance tower.
    {
      const west = box(33.35, 46.6, 72.4, 85.4), a = mids(33.35, 46.6, 72.4, 85.4), east = box(56.9, 67.2, 72.2, 85.4), b = mids(56.9, 67.2, 72.2, 85.4);
      t.walls(BATH, west, LOW, 16.95, { [S]: [...three(a[S](36.5), 2.5, 3), ...three(a[S](41.4), 2.4, 3), ...three(a[S](45.1), 1.2, 2)], [W]: [w(-3.5, 2, 1.6, 2.4, 2)] }, [N, E]); edge(west, [S, W]); t.buttress(BATH, sides(west)[S], a[S](33.8), 0.8, LOW, 7, 12.6, 1, 0.55, STONE);
      t.walls(BATH, east, LOW, 16.95, { [S]: [...three(b[S](58.9), 1.3, 2), t.window(b[S](62.4), 8, 3.1, 7.9, { lights: 5, rows: 6, stone: BATH, arched: false }), w(b[S](61.6), 0, 1.3, 1.6, 2, { hood: false }), w(b[S](63.3), 0, 1.3, 1.6, 2, { hood: false }), w(b[S](65.9), 1, 0.8, 3, 1), w(b[S](65.9), 2, 0.8, 2.5, 1), t.arch(b[S](65.9), 4.2, 1.2, 2.5, { rise: 0.5, tudor: true, stone: BATH, frame: 0.2, fill: WOOD, lights: 1, tracery: false })] }, [N, E, W]); edge(east, [S]);
    }
    // The entrance tower, between two eight-sided turrets.
    {
      const plan = box(46.45, 57.05, 70.3, 81.9), f = sides(plan)[S], c = 52.3 - 51.75, HIGH = 24.6, front = [[48.4, 70.5], [56.1, 70.5]];
      t.walls(BATH, plan, LOW, 23.2, { [S]: [t.arch(c, 5, 2.5, 3.7, { rise: 1.2, tudor: true, stone: STONE, frame: 0.45, deep: 1, fill: WOOD, lights: 1, tracery: false, hood: true }), t.window(c, 19.4, 1.6, 1.9, { lights: 3, stone: BATH, hood: true })], [E]: [t.window(-2, 18.9, 1.4, 2, { stone: BATH }), t.window(2.5, 18.9, 1.4, 2, { stone: BATH })], [W]: [t.window(-2.5, 18.9, 1.4, 2, { stone: BATH }), t.window(2, 18.9, 1.4, 2, { stone: BATH })], [N]: [t.window(0, 19.4, 1.5, 1.8, { stone: BATH })] });
      t.band(STONE, plan, 22.3, 0.22, 0.3); t.battlement(BATH, plan, 22.6, HIGH, { cap: STONE, merlon: 1.05, gap: 0.75 }); k.lid(LEAD, plan, 23.2); s.skin(LEAD, [[0.6, 23.2], [4.7, 24.7]].map(([e, z]) => box(46.45 + e, 57.05 - e, 70.3 + e, 81.9 - e).map(([x, y]) => P(x, y, z))));
      for (const u of [c - 1.5, c + 1.5]) k.block(STONE, f, u - 0.3, u + 0.3, 21.6, 22.3, 0, 0.35);
      // The bay window over the door, on a carved bracket.
      const o = bay(f, c, 3.4, 1.15, 0.75), glazed = (u, l) => t.window(u, 11.3, l > 1 ? 1.65 : 0.85, 6, { lights: l, rows: 3, stone: BATH, jambs: false }); t.walls(BATH, o, 10.9, 17.6, { 0: [glazed(0, 1)], 1: [glazed(0, 3)], 2: [glazed(0, 1)] }, [3]); s.skin(STONE, [[0.1, 9], [0.55, 9.5], [0.75, 9.9], [1, 10.3], [1.06, 10.4], [1.06, 11.1]].map(([e, z]) => o.map(([x, y]) => P(52.3 + (x - 52.3) * e, 70.3 + (y - 70.3) * e, z)))); s.skin(STONE, [[1.08, 17.5], [1.08, 17.75], [0.75, 18.1], [0.6, 18.5]].map(([e, z]) => o.map(([x, y]) => P(52.3 + (x - 52.3) * e, 70.3 + (y - 70.3) * e, z))));
      k.block(STONE, f, -2.2, 3.1, 10, 11.05, 0, 0.18); for (let i = 0; i < 9; i++) k.block(BATH, f, -2.05 + i * 0.58, -1.62 + i * 0.58, 10.2, 10.85, 0.18, 0.28);
      for (const [i, [x, y]] of front.entries()) {
        const q = octagon(x, y, 1.6), slit = (z) => t.window(0, z, 0.42, 1.15, { lights: 1, stone: BATH, hood: true });
        t.walls(BATH, q, LOW, 27.6, { [i ? 7 : 1]: [7.8, 14, 19.6, 24.6].map(slit), 0: [5.6].map(slit) }); s.skin(BATH, [[1.95, LOW], [1.95, 5.2], [1.65, 5.6]].map(([r, z]) => octagon(x, y, r).map(([a, b]) => P(a, b, z))), { cap: false }); for (const z of [10.4, 16.5, 22, 26.4]) t.band(STONE, q, z, 0.14, 0.25); t.battlement(BATH, octagon(x, y, 1.72), 26.6, 28.8, { merlon: 0.7, gap: 0.6, tooth: 0.7, thick: 0.35, cap: STONE }); k.lid(LEAD, q, 27.4);
      }
      for (const [x, y] of [[48.2, 80.8], [56.3, 80.8]]) { const q = octagon(x, y, 1.05); t.walls(BATH, q, 22, 25.6); t.band(STONE, q, 25.2, 0.12, 0.2); t.battlement(BATH, q, 25.4, 26.8, { merlon: 0.45, gap: 0.4, tooth: 0.5, thick: 0.25, cap: STONE }); k.lid(LEAD, q, 25.6); }
      for (let i = 0; i < 5; i++) t.prism(STONE, box(48.4 - i * 0.05, 56.2 + i * 0.05, 65.8 + (4 - i) * 0.6 - 0.6, 69.6), LOW, 5 - i * 0.17);
    }
    // The wing toward the court, with a bay window under a carved spire.
    {
      const plan = box(67.1, 74.95, 68.75, 84.6), f = sides(plan)[S], back = box(74, 76.6, 78.9, 85), narrow = (u, y, h) => t.window(u, y, 0.85, h, { lights: 1, rows: 2, stone: BATH, hood: true });
      t.walls(BATH, plan, LOW, 17.4, { [S]: [narrow(-2.35, 13.6, 3), narrow(2.35, 13.6, 3), narrow(-2.5, 4.8, 2), narrow(2.5, 4.8, 2)], [E]: [-4.5, -0.5].flatMap((u) => three(u, 1.4, 2)) }, [N]); t.band(BATH, plan, 7.2, 0.14, 0.28, [S, E]); t.band(STONE, plan, EDGE, 0.2, 0.25, [E, W]); t.battlement(BATH, plan, EDGE + 0.2, 18.5, { skip: [S, N], cap: STONE });
      k.lid(LEAD, plan, 17.4); t.roof(SLATE, [67.5, 74.5, 69.1, 84.6], "y", 17.5, 19.6); t.gable(BATH, f, 0, 5.2, 17.9, 20.7, { cap: STONE, over: 0.2 }); for (const j of [-1, 1]) t.solid(BATH, f, j < 0 ? -3.92 : 2.6, j < 0 ? -2.6 : 3.92, 17.2, 18.7, -0.5, 0); k.block(STONE, f, -0.55, 0.55, 18.6, 19.6, 0, 0.12); { const [x, , z] = f.at(0, 0, -0.25); k.turned(STONE, x, -z, [[0.16, 20.9], [0.12, 21.6], [0.28, 21.8], [0.05, 22.1]], 6); }
      const o = bay(f, 0, 3.7, 1.35, 0.8), [cx, , cz] = f.at(0, 0, 0), scaled = (e, z, q = e) => o.map(([x, y]) => P(cx + (x - cx) * e, -cz + (y + cz) * q, z)); t.walls(BATH, o, 7.8, 12.9, { 0: [t.window(0, 8.5, 0.9, 4, { lights: 1, rows: 2, stone: BATH, jambs: false })], 1: [t.window(0, 8.5, 1.75, 4, { lights: 2, rows: 2, stone: BATH, jambs: false })], 2: [t.window(0, 8.5, 0.9, 4, { lights: 1, rows: 2, stone: BATH, jambs: false })] }, [3]);
      s.skin(STONE, [scaled(0.55, 5.9, 0.1), scaled(0.75, 6.5, 0.4), scaled(0.85, 6.8, 0.7), scaled(1.04, 7.3), scaled(1.04, 8.1)]); s.skin(STONE, [scaled(1.08, 12.8), scaled(1.08, 13.2), scaled(0.85, 13.4), scaled(0.42, 15.2, 0.5), scaled(0.14, 17, 0.25), scaled(0.08, 17.6, 0.2)]); { const [x, , z] = f.at(0, 0, 0.2); k.turned(STONE, x, -z, [[0.12, 17.5], [0.34, 17.8], [0.14, 18.1], [0.26, 18.3], [0.04, 18.6]], 6); }
      for (const i of [S, E, W]) for (const u of i === S ? [-3.5, 3.5] : i === E ? [-7.4] : [7.4]) t.buttress(BATH, sides(plan)[i], u, 0.8, LOW, 7.4, 13, 1.15, 0.65, STONE);
      t.walls(BATH, back, LOW, 17.4, { [E]: three(0, 1.5, 2) }, [W, N]); edge(back, [E, S]); k.lid(LEAD, back, 17.2);
    }
    // The taller wing toward the garden, with gables at both ends and a stair turret.
    {
      const plan = box(64.35, 74.8, 84.55, 99.75), all = sides(plan), f = all[N], tiers = (u, a, l) => [...three(u, a, l), t.window(u, 17.2, a, 1.9, { lights: l, stone: BATH, hood: true })];
      t.walls(BATH, plan, LOW, 21.3, { [W]: tiers(-5.2, 1.7, 2), [E]: [-0.6, 3, 6].flatMap((u) => tiers(u, 1.5, 2)), [N]: [t.window(0, 17, 2, 2.2, { lights: 3, stone: BATH, hood: true }), w(0, 0, 2.6, 1.5, 4)] }, [S]); t.walls(BATH, plan, 16, 21.3, {}, [N, E, W]); t.band(BATH, plan, 7.2, 0.14, 0.28, [N, E, W]); t.band(STONE, plan, 20.8, 0.2, 0.25, [N, E, W]); t.battlement(BATH, plan, 21, 22.4, { skip: [N, S], cap: STONE });
      k.lid(LEAD, plan, 21.2); t.roof(SLATE, [64.8, 74.4, 84.8, 99.4], "y", 21.4, 24.9); for (const i of [S, N]) { t.gable(BATH, all[i], 0, 9.4, 21.4, 24.9, { cap: STONE, over: 0.35 }); const [x, , z] = all[i].at(0, 0, -0.25); k.turned(STONE, x, -z, [[0.16, 25.2], [0.12, 26], [0.25, 26.2], [0.04, 26.5]], 6); }
      const o = bay(f, 0, 4.4, 1.3, 0.8), g = (u, i, a, l) => t.window(u, sill[i], a, i === 1 ? 3.1 : 2.6, { lights: l, rows: 2, stone: BATH, jambs: false }); t.walls(BATH, o, LOW, 16, { 0: [g(0, 1, 0.9, 1), g(0, 2, 0.9, 1)], 1: [g(0, 1, 2.3, 3), g(0, 2, 2.3, 3)], 2: [g(0, 1, 0.9, 1), g(0, 2, 0.9, 1)] }, [3]); t.band(STONE, o, 15.7, 0.12, 0.25, [0, 1, 2]); t.battlement(STONE, o, 15.9, 16.6, { skip: [3], merlon: 0.35, gap: 0.3, tooth: 0.35, thick: 0.25 }); k.lid(LEAD, o, 16);
      for (const [i, u] of [[N, -4.85], [N, 4.85], [W, -7.2], [E, 7.2]]) t.buttress(BATH, all[i], u, 0.75, LOW, 8, 15.5, 1.1, 0.6, STONE);
      const q = octagon(75.5, 86.9, 1.75); t.walls(BATH, q, LOW, 26.8, { 2: [7, 12, 17, 22].map((z) => t.window(0, z, 0.42, 1.1, { lights: 1, stone: BATH })) }); for (const z of [7.2, 16.5, 21.5, 26]) t.band(STONE, q, z, 0.13, 0.24); t.battlement(BATH, octagon(75.5, 86.9, 1.85), 26.2, 28.2, { merlon: 0.75, gap: 0.65, tooth: 0.7, thick: 0.35, cap: STONE }); k.lid(LEAD, q, 26.9);
    }
    const four = [[0, -1.2], [0, -0.4], [0, 0.4], [0, 1.2]];
    t.stack(BATH, 65, 92.3, 20.8, 27.4, four, { foot: 2.2, r: 0.33 }); t.stack(BATH, 57.2, 93.7, 16.8, 23.4, [[0, 0]], { foot: 2, r: 0.42 }); t.stack(BATH, 46.6, 93.6, 16.8, 22.6, four.map(([a, b]) => [b, a]), { foot: 1.8, r: 0.33 }); t.stack(BATH, 28.2, 93.6, 16.8, 23, [[-0.42, 0], [0.42, 0]], { foot: 2, r: 0.36 }); t.stack(BATH, 34.1, 73.2, 16.8, 23.2, [[0, 0]], { foot: 1.6, r: 0.42 }); t.stack(BATH, 66.2, 79.5, 17.5, 22.6, four, { foot: 1.8, r: 0.33 });
  }
  return t;
}

/** The brick wall along the road, from the gatehouse past the towers and the garden to the new library. [east, north] on the grid. */
function roadWall() {
  const t = kit(), { k } = t, LINE = [[77.7, 74.6], [88.5, 137.1], [146.4, 284.2], [150.6, 293], [156.1, 302.8], [161, 310.9], [167.6, 320.3]], BEND = 126, GATEWAY = [147, 150.4];
  const run = (a, b, high, piers, m = BRICK) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = (u, d) => [a[0] + e[0] * u + e[1] * d, a[1] + e[1] * u - e[0] * d], bar = (mat, u0, u1, d, y0, y1) => t.prism(mat, [q(u0, d), q(u1, d), q(u1, -d), q(u0, -d)], y0, y1);
    bar(m, 0, l, m === WOOD ? 0.1 : 0.24, LOW, high); if (m === WOOD) return;
    if (!piers) return bar(COPING, 0, l, 0.32, high, high + 0.16);
    // North of the brick wall the coping slopes, with a small gable on every pier.
    const f = [q(0, 0.34), q(l, 0.34), q(l, -0.34), q(0, -0.34)], top = [q(0, 0), q(l, 0)]; bar(COPING, 0, l, 0.34, high, high + 0.08); const z = ([x, y], h) => [x, h, -y]; t.s.quad(COPING, z(f[0], high + 0.08), z(f[1], high + 0.08), z(top[1], high + 0.4), z(top[0], high + 0.4)); t.s.quad(COPING, z(f[2], high + 0.08), z(f[3], high + 0.08), z(top[0], high + 0.4), z(top[1], high + 0.4));
    const n = max(1, round(l / 4.4)); for (let i = 0; i <= n; i++) { const u = min(l - 0.3, max(0.3, (i * l) / n)); bar(BRICK, u - 0.3, u + 0.3, 0.42, LOW, high); const c = [q(u - 0.36, 0.48), q(u + 0.36, 0.48), q(u + 0.36, -0.48), q(u - 0.36, -0.48)]; t.s.skin(COPING, [c.map((p) => z(p, high)), c.map((p) => z(p, high + 0.12)), c.map(() => z(q(u, 0), high + 0.5))], { cap: false }); }
  };
  const cut = (a, b, y) => { const v = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * v, y]; };
  run(LINE[0], cut(LINE[0], LINE[1], BEND), 7, false); run(cut(LINE[0], LINE[1], BEND), LINE[1], 6.2, true);
  const g = GATEWAY.map((y) => cut(LINE[1], LINE[2], y)); run(LINE[1], g[0], 6.2, true); run(...g, 6.4, false, WOOD); run(g[1], LINE[2], 6.2, true); for (let i = 2; i + 1 < LINE.length; i++) run(LINE[i], LINE[i + 1], 6.2, true);
  return t;
}

/** Drawings put together: meters east, up and south of SPOT. */
function joined(...drawings) {
  const all = new Map(), a = (GRID * PI) / 180;
  for (const [t, { at, turn }] of drawings) {
    t.k.lower(STREET); t.k.turn(turn - GRID);
    const x = at[0] - SPOT[0], y = at[1] - SPOT[1], e = x * cos(a) + y * sin(a), n = y * cos(a) - x * sin(a);
    for (const [m, list] of t.s.sets) { if (!all.has(m)) all.set(m, []); const to = all.get(m); for (let i = 0; i < list.length; i += 3) to.push(list[i] + e, list[i + 1], list[i + 2] - n); }
  }
  return { sets: all };
}
export const lambethPalace = () => joined([palace(), PALACE], [gatehouse(), GATE]);
/** On its own, because the site takes everything between a model's outer corners as one solid building, and the wall runs far beyond the palace. */
export const gardenWall = () => joined([roadWall(), { at: [0, 0], turn: 0 }]);

if (process.argv[2] === "--save") writeFileSync(process.argv[3], glb(process.argv[4] === "wall" ? gardenWall() : lambethPalace()));
else if (process.argv[2]) {
  const dir = mkdtempSync(join(tmpdir(), "lambeth-")), file = join(dir, "model.glb");
  const shared = { by: "jasoncartwright", at: AT, source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme" };
  writeFileSync(file, glb(lambethPalace()));
  await addLandmark(process.argv[2], file, {
    ...shared, building: "r1403938", id: "lambeth-palace", name: "Lambeth Palace", replaces: ["w1472868037", "w1182593769"],
    notes: "Drawn in site/scripts/art/lambeth-palace.mjs. Walls, roofs and towers measured from the Environment Agency's 1 m laser scan of 12 December 2020. The gatehouse's plan from OpenStreetMap. Fronts, windows, chimneys and colors read from open photos, so parts under about 1 m are estimated. Sides that no photo shows are kept plain.",
  }, console.log);
  writeFileSync(file, glb(gardenWall()));
  await addLandmark(process.argv[2], file, {
    ...shared, building: "w1472868039", id: "lambeth-palace-garden-wall", name: "Lambeth Palace garden wall",
    notes: "Drawn in site/scripts/art/lambeth-palace.mjs. The wall's line from OpenStreetMap and the Environment Agency's 1 m laser scan of 12 December 2020. Its height, piers and gateway are estimated from open photos.",
  }, console.log);
  rmSync(dir, { recursive: true });
}
