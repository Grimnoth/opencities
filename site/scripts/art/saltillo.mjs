// Landmarks of Saltillo, in code: the cathedral with the Capilla del Santo Cristo, the Ateneo Fuente, and the Rectoría of the Universidad Autónoma de Coahuila.
// node site/scripts/art/saltillo.mjs OUT_FOLDER
// The outlines are OpenStreetMap's, ways 89826767, 180616456 and 180617640. Shapes and colors come from the photos listed in places/mx/saltillo/SOURCES.md, and places/mx/saltillo/LESSONS.md says where each height comes from.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { round } from "./tools.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/saltillo.mjs OUT_FOLDER");
mkdirSync(out, { recursive: true });
const { PI, cos, sin, abs, hypot } = Math;

/** A plain recessed window or door: its glass, and a cross of bars. */
const pane = (k, f, glass, bar, lights = 2) => (h, e) => {
  k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e + 0.02);
  for (let i = 1; i < lights; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / lights; k.pane(bar, f, u - 0.06, u + 0.06, h.y0, h.y1 - (h.arch ? 0.4 : 0), e + 0.06); }
};
const hole = (u, w, y0, y1, more = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.35, ...more });
/** A thin cross that faces the front. */
function cross(k, m, x, n, y, tall, thick) {
  k.s.bar(m, [x, y, -n], [x, y + tall, -n], thick);
  k.s.bar(m, [x - tall * 0.27, y + tall * 0.66, -n], [x + tall * 0.27, y + tall * 0.66, -n], thick);
}
/** Half an egg on a round drum, as [radius, height] steps. */
const dome = (r, y, rise) => Array.from({ length: 9 }, (_, i) => [r * cos((i / 9) * (PI / 2)), y + rise * sin((i / 9) * (PI / 2))]);

// The cathedral. Drawn as if its front looked north, with east to the right of someone who comes out of it, and turned at the end. The front really looks at 299 degrees, over the Plaza de Armas.
{
  const k = masonry(), { s } = k, rough = "stone #a99d8b", cut = "ashlar #cdbb9f", pink = "ashlar #c6a88a", carved = "stone #c4b498", cream = "paint #dfcfae", trim = "paint #eadfc6", red = "paint #b23a30", tile = "slate #8f8576", dark = "paint #3a332c", glass = "glass #39424a", iron = "metal #2e2c2a", bell = "copper #5b5a47", roof = "concrete #b3a996";

  // The long body: the nave, the wider part around the altar, and the chapel beside it.
  const hall = (x0, x1, n0, n1, top, wall, skip = [], windows = {}) => {
    const plan = box(x0, x1, n0, n1);
    sides(plan).forEach((f, i) => { if (!skip.includes(i)) k.wall(wall, f, -f.long / 2, f.long / 2, -4, top, 0, (windows[i] ?? []).map(([u, w, y0, y1, o]) => hole(u, w, y0, y1, { deep: 0.6, fill: pane(k, f, glass, iron), ...o }))); });
    k.lid(roof, grow(plan, -0.5), top - 0.6); k.ledge(cut, plan, [[0, top - 0.7], [0.35, top - 0.45], [0.35, top - 0.15], [0, top]]);
    k.ledge(wall, [...grow(plan, -0.5)].reverse(), [[0, top - 0.6], [0, top]]); k.ledge(cut, plan, [[0, top], [-0.5, top]]);
  };
  hall(-10, 7.5, -26.5, 29, 19.5, rough, [2], { 3: [-21, -13.5, -6].map((u) => [u, 1.8, 12.5, 15.5]) });
  hall(-20.8, -10, -26.5, -11.5, 16, rough, [1], { 3: [-3.5, 3.5].map((u) => [u, 1.7, 9.5, 12.5]) });
  hall(-9.5, 7.5, -36.7, -26.5, 16, rough, [2], { 3: [[0, 1.7, 9.5, 12.5]], 0: [-4, 4].map((u) => [u, 1.7, 9.5, 12.5]) });
  hall(7.5, 20.8, -36.7, 22.5, 14, cream, [3], { 1: [-22, -14, -6, 2, 10, 18].map((u) => [u, 1.6, 8.5, 11.5]) });

  // The red dome over the crossing, on eight sides.
  const X = -1.6, N = -16;
  k.turned(cut, X, N, [[6.4, 19], [6.4, 19.8], [6, 20], [6, 23.6], [6.5, 23.9], [6.5, 24.3], [5.9, 24.5]], 8);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, r = 5.56, t = [-sin(a), cos(a)], q = (w, y) => [X + r * cos(a) + t[0] * w, y, -(N + r * sin(a) + t[1] * w)]; s.quad(glass, q(-0.8, 20.7), q(0.8, 20.7), q(0.8, 23), q(-0.8, 23)); }
  k.turned(red, X, N, [...dome(5.8, 24.5, 5.2), [0.9, 29.7]], 24);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, steps = dome(5.9, 24.5, 5.3); for (let j = 0; j + 1 < steps.length; j++) { const p = ([r, y]) => [X + r * cos(a), y, -(N + r * sin(a))]; s.bar(trim, p(steps[j]), p(steps[j + 1]), 0.28); } }
  k.turned(trim, X, N, [[1.3, 29.5], [1.3, 30], [0.95, 30.1], [0.95, 32.2], [1.25, 32.4], [1.2, 32.7], [0.7, 33.4], [0.2, 33.9]], 8); cross(k, iron, X, N, 33.8, 1.8, 0.12);

  // The tall tower: a rough stone base with a deep arch on each open side, three floors of paired columns around open arches, and a swelling tiled roof. 77 m to the foot of the cross, and 81 m with it.
  const TX = -13.4, TN = 23.3, half = 7.6, base = box(TX - half, TX + half, TN - half, TN + half), BASE = 25;
  sides(base).forEach((f, i) => {
    const deep = i === 2 || i === 3;
    k.wall(rough, f, -half + 1.3, half - 1.3, -4, BASE - 1.4, 0, deep ? [hole(0, 9.6, 0, 20.6, { deep: 2.6, arch: true, side: cut, fill: (h, e) => { k.pane(rough, f, h.u0, h.u1, h.y0, h.y1, e); k.block(cut, f, -1.6, 1.6, 11.3, 15.2, e, e + 0.25); k.pane(dark, f, -0.95, 0.95, 11.9, 14.6, e + 0.27); if (i === 3) k.pane(dark, f, -1.1, 1.1, 0, 3.2, e + 0.05); } })] : []);
    for (const u of [-half + 0.65, half - 0.65]) k.block(cut, f, u - 0.65, u + 0.65, -4, BASE - 1.4, -0.1, 0.12);
    if (deep) { k.hoop(cut, f, [0, 15.8], [[5.6, 0], [5.55, 0.16], [4.8, 0.16]], 40, 0, 0.5); for (const u of [-5.2, 5.2]) k.block(cut, f, u - 0.4, u + 0.4, 0, 15.8, 0, 0.16); }
  });
  k.ledge(cut, base, [[0.12, BASE - 1.4], [0.25, BASE - 1.2], [0.25, BASE - 0.7], [0.75, BASE - 0.35], [0.75, BASE - 0.05], [0.1, BASE]]); k.lid(cut, grow(base, 0.1), BASE);
  const floors = [[25, 39, 6.2], [39, 53, 5.95], [53, 66.5, 5.7]];
  floors.forEach(([y0, y1, r], n) => {
    const plan = box(TX - r, TX + r, TN - r, TN + r), foot = y0 + 2.1, head = y1 - 2.6, w = 2.35, at = 2.2, open = [-at, at].map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0: foot, y1: head - 0.4, arch: true }));
    k.ledge(pink, plan, [[0.55, y0], [0.55, y0 + 0.5], [0.4, y0 + 0.6], [0.4, foot - 0.3], [0.55, foot - 0.2], [0.55, foot], [0, foot]]);
    for (const f of sides(plan)) {
      k.wall(pink, f, -r, r, foot, y1 - 2.4, 0, open.map((h) => ({ ...h, deep: 1.3 })));
      // Paired columns at the corners and between the arches.
      for (const u of [-r + 0.42, -r + 1.05, -0.42, 0.42, r - 1.05, r - 0.42]) {
        const [x, , z] = f.at(u, 0, 0.12);
        k.turned(cut, x, -z, [[0.4, foot], [0.4, foot + 0.3], [0.3, foot + 0.45], [0.27, head - 0.55], [0.42, head - 0.15], [0.44, head]], 10);
      }
      for (const u of [-at, at]) k.hoop(cut, f, [u, head - 0.4 - w / 2], [[w / 2 + 0.3, 0], [w / 2 + 0.28, 0.12], [w / 2, 0.12]], 20, 0, 0.5);
      if (!n) for (const u of [-at, at]) { const [x, , z] = f.at(u, 0, -0.9); k.turned(bell, x, -z, [[0.95, head - 4.9], [0.8, head - 4.5], [0.6, head - 3.7], [0.5, head - 3.1], [0.15, head - 2.9]], 14); s.bar(dark, f.at(u - w / 2, head - 2.75, -0.9), f.at(u + w / 2, head - 2.75, -0.9), 0.25); }
    }
    // The walls inside, seen through the arches.
    const inner = [...grow(plan, -1.3)].reverse(); for (const f of sides(inner)) k.wall(rough, f, -f.long / 2, f.long / 2, foot, y1 - 2.4, 0, open.map((h) => ({ ...h, deep: 0.01 })));
    k.lid(rough, grow(plan, -1.3), foot);
    k.ledge(cut, plan, [[0.45, head], [0.5, head + 0.6], [0.4, head + 0.7], [0.4, y1 - 1.1], [0.6, y1 - 0.95], [0.95, y1 - 0.5], [0.95, y1 - 0.15], [0.3, y1]]); k.lid(cut, grow(plan, 0.3), y1);
  });
  k.square(tile, TX, TN, [[5.9, 66.5], [5.95, 67.1], [5.75, 68.2], [5.1, 69.4], [4, 70.3], [3.2, 70.7]]); k.square(cut, TX, TN, [[3.2, 70.6], [3.2, 71.1], [2.9, 71.2], [2.9, 71.8], [3.3, 72], [3.3, 72.3]]); k.square(tile, TX, TN, [[3.2, 72.3], [2.3, 73.6], [1.3, 75], [0.7, 76.2], [0.25, 77]]);
  cross(k, iron, TX, TN, 76.8, 4.2, 0.2);

  // The carved front between the towers: two floors of columns, some of them twisted, under a curling top.
  const front = sides(box(-6.4, 7.8, 27.6, 29))[2], top = [[-7.1, 19], [-6.4, 20.4], [-5.5, 20.7], [-5.1, 22.5], [-4.2, 23.4], [-3.4, 25.2], [-2.3, 26], [-1.4, 27.2], [0, 27.8], [1.4, 27.2], [2.3, 26], [3.4, 25.2], [4.2, 23.4], [5.1, 22.5], [5.5, 20.7], [6.4, 20.4], [7.1, 19]];
  k.wall(carved, front, -7.1, 7.1, -4, 19, 0, [hole(0, 3.6, 0, 7, { deep: 1.2, arch: true, fill: (h, e) => { k.pane("paint #4b3423", front, h.u0, h.u1, h.y0, h.y1, e + 0.02); k.pane(dark, front, -0.05, 0.05, 0, 6.8, e + 0.05); } }), hole(0, 2.6, 12.8, 16.4, { deep: 0.9, fill: pane(k, front, glass, iron, 5) })]);
  k.slab(carved, front, top, -1, 0);
  // The shell over the door, the frame of the window, and the niche above.
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI, p = (r, d) => front.at(r * cos(a), 7.2 + r * sin(a), d); s.bar(cut, p(1.9, 0.2), p(3.1, 0.45), 0.34); }
  k.hoop(cut, front, [0, 7.1], [[3.5, 0], [3.45, 0.55], [3.05, 0.55], [3, 0.1]], 32, 0, 0.5); k.hoop(cut, front, [0, 5.2], [[2.2, 0], [2.15, 0.3], [1.8, 0.3]], 32, 0, 0.5);
  k.block(cut, front, -1.75, 1.75, 16.4, 16.9, 0, 0.5); k.block(cut, front, -1.75, 1.75, 12.2, 12.8, 0, 0.5); for (const u of [-1.6, 1.6]) k.block(cut, front, u - 0.2, u + 0.2, 12.8, 16.4, 0, 0.35);
  k.hoop(cut, front, [0, 23.2], [[1.5, 0], [1.45, 0.4], [1.1, 0.4]], 24, 0, 0.5); for (const u of [-1.3, 1.3]) k.block(cut, front, u - 0.2, u + 0.2, 20.6, 23.2, 0, 0.4); k.pane(rough, front, -1.1, 1.1, 20.6, 23.2, 0.06);
  /** A column with a foot and a leafy top. A twisted one swells and narrows as it climbs. */
  const column = (u, r, y0, y1, twist) => { const [x, , z] = front.at(u, 0, 0.45), a = y0 + 0.9, b = y1 - 0.9, many = twist ? 14 : 3; k.turned(twist ? cut : carved, x, -z, [[r * 1.5, y0], [r * 1.5, y0 + 0.5], [r * 1.15, y0 + 0.7], ...Array.from({ length: many * 2 + 1 }, (_, i) => [r * (twist ? 0.86 + 0.16 * (i % 2) : 0.95 + 0.06 * (i % 2)), a + ((b - a) * i) / (many * 2)]), [r * 1.1, b + 0.2], [r * 1.5, y1 - 0.2], [r * 1.5, y1]], 10); };
  for (const e of [-1, 1]) {
    column(e * 2.95, 0.42, 1.2, 10.2, true); column(e * 4.3, 0.42, 1.2, 10.2, true); column(e * 6.1, 0.7, 1.2, 10.2, false);
    column(e * 2.8, 0.38, 12, 18.6, false); column(e * 4.2, 0.38, 12, 18.6, false); column(e * 6.1, 0.65, 12, 18.6, false);
    column(e * 2.1, 0.3, 20.6, 25, false); column(e * 3.4, 0.3, 20.2, 23.6, false);
    // Statues in the narrow bays.
    for (const y of [4.2, 13.6]) { const [x, , z] = front.at(e * 3.6, 0, 0.25); k.turned(cut, x, -z, [[0.42, y], [0.3, y + 0.4], [0.36, y + 1.3], [0.2, y + 1.7], [0.18, y + 2.1]], 8); }
  }
  for (const [y, u] of [[10.2, 7.1], [18.6, 7.1]]) k.block(cut, front, -u, u, y, y + 0.7, 0, 1), k.block(cut, front, -u, u, y + 0.7, y + 1.1, 0, 1.35), k.block(carved, front, -u, u, y + 1.1, y + 1.7, 0, 1.05);
  k.block(cut, front, -7.1, -2.1, -1.5, 1.2, 0, 1.15); k.block(cut, front, 2.1, 7.1, -1.5, 1.2, 0, 1.15);
  // The curling edge, and the finials along it.
  for (let i = 0; i + 1 < top.length; i++) s.bar(cut, front.at(...top[i], -0.4), front.at(...top[i + 1], -0.4), 0.5, 0.5);
  for (const u of [-5.3, -3.4, -1.4, 0, 1.4, 3.4, 5.3]) { const i = top.findIndex(([x]) => x >= u - 0.01), [x, , z] = front.at(u, 0, -0.4), y = top[i][1] + 0.2; k.turned(cut, x, -z, [[0.35, y - 0.3], [0.2, y + 0.3], [0.42, y + 0.8], [0.3, y + 1.2], [0.05, y + 1.5]], 8); }

  // The chapel's front: a plain cream wall with a blind arch of rough stone, a carved door and a wavy top.
  const CX = 17, CN = 25.6, c = 3.8, block = box(CX - c, CX + c, CN - c, CN + c), LOW = 15;
  sides(block).forEach((f, i) => k.wall(cream, f, -c, c, -4, LOW - 0.8, 0, i === 2 || i === 1 ? [hole(0, 4.4, 0, 9.4, { deep: 0.3, arch: true, fill: (h, e) => k.pane(rough, f, h.u0, h.u1, h.y0, h.y1, e + 0.01) })] : []));
  k.ledge(trim, block, [[0, LOW - 0.8], [0.45, LOW - 0.4], [0.45, LOW - 0.1], [0, LOW]]); k.lid(trim, block, LOW);
  const door = sides(box(7.4, 13.2, 22, 28.8))[2], wave = [[-2.9, 14], [-2.9, 15], [-2.1, 15.2], [-1.6, 16.2], [-0.9, 17], [0, 17.3], [0.9, 17], [1.6, 16.2], [2.1, 15.2], [2.9, 15], [2.9, 14]];
  k.wall(cream, door, -2.9, 2.9, -4, 14, 0, [hole(0, 2.4, 0, 4.6, { arch: true, deep: 0.8, fill: (h, e) => k.pane("paint #4b3423", door, h.u0, h.u1, h.y0, h.y1, e + 0.02) }), hole(0, 1.5, 9.2, 11.6, { fill: pane(k, door, glass, iron, 4) })]);
  k.slab(cream, door, wave, -0.8, 0); k.lid(roof, box(7.4, 13.2, 22, 28.2), 13.9);
  for (let i = 1; i + 2 < wave.length; i++) s.bar(trim, door.at(...wave[i], -0.3), door.at(...wave[i + 1], -0.3), 0.75, 0.35);
  for (const e of [-1, 1]) { k.block(carved, door, e * 1.9 - 0.35, e * 1.9 + 0.35, 0, 7, 0, 0.35); k.block(carved, door, e * 1.4 - 0.25, e * 1.4 + 0.25, 8.6, 12.4, 0, 0.3); }
  k.block(carved, door, -2.5, 2.5, 7, 7.7, 0, 0.5); k.block(carved, door, -2, 2, 12.4, 12.9, 0, 0.45); k.block(carved, door, -1.9, 1.9, 8.1, 8.6, 0, 0.4); k.hoop(carved, door, [0, 14.8], [[0.9, 0], [0.88, 0.25], [0.6, 0.25]], 20);

  // The chapel's tower: a square floor with bells, one of eight sides with the clocks, a red dome and a lantern.
  const T1 = 24.2, r1 = 3.35, first = box(CX - r1, CX + r1, CN - r1, CN + r1);
  k.ledge(trim, first, [[0.35, LOW], [0.35, LOW + 0.7], [0.2, LOW + 0.9], [0.2, LOW + 1.4], [0, LOW + 1.5]]);
  const holes = [-1.35, 1.35].map((u) => hole(u, 1.45, LOW + 2.4, T1 - 2, { arch: true, deep: 0.8 }));
  for (const f of sides(first)) {
    k.wall(cream, f, -r1, r1, LOW + 1.5, T1 - 1, 0, holes); for (const u of [-r1 + 0.35, 0, r1 - 0.35]) k.block(trim, f, u - 0.28, u + 0.28, LOW + 1.5, T1 - 1.2, 0, 0.18);
    for (const u of [-1.35, 1.35]) { const [x, , z] = f.at(u, 0, -0.5); k.turned(bell, x, -z, [[0.55, LOW + 4], [0.42, LOW + 4.4], [0.32, LOW + 5], [0.1, LOW + 5.2]], 12); }
  }
  for (const f of sides([...grow(first, -0.8)].reverse())) k.wall(cream, f, -f.long / 2, f.long / 2, LOW + 1.5, T1 - 1, 0, holes.map((h) => ({ ...h, deep: 0.01 })));
  k.lid(cream, first, LOW + 1.5);
  k.ledge(trim, first, [[0.2, T1 - 1.2], [0.3, T1 - 0.7], [0.65, T1 - 0.4], [0.65, T1 - 0.1], [0, T1]]); k.lid(trim, first, T1);
  const eight = (r, turn = 0.5) => Array.from({ length: 8 }, (_, i) => { const a = ((i + turn) / 8) * 2 * PI; return [CX + r * cos(a), CN + r * sin(a)]; }), T2 = 32, second = eight(3.15);
  for (const f of sides(second)) {
    const w = f.long / 2, front4 = abs(f.out[0]) < 0.01 || abs(f.out[1]) < 0.01;
    k.wall(cream, f, -w, w, T1, T2 - 0.9, 0, [hole(0, 1.05, T1 + 2.9, T2 - 1.6, { arch: true, deep: 0.5, fill: (h, e) => k.pane(dark, f, h.u0, h.u1, h.y0, h.y1, e + 0.01) })]);
    k.block(trim, f, -w, -w + 0.28, T1, T2 - 1, -0.05, 0.16); k.block(trim, f, w - 0.28, w, T1, T2 - 1, -0.05, 0.16);
    if (front4) { const disc = (r) => Array.from({ length: 24 }, (_, i) => [r * cos((i / 24) * 2 * PI), T1 + 1.4 + r * sin((i / 24) * 2 * PI)]); k.slab(trim, f, disc(1.05), 0, 0.3); k.slab("lamp #dfe8ee", f, disc(0.85), 0.3, 0.33); for (const [a, l] of [[0.6, 0.45], [2.2, 0.65]]) s.bar(dark, f.at(0, T1 + 1.4, 0.38), f.at(l * cos(a), T1 + 1.4 + l * sin(a), 0.38), 0.07); }
  }
  k.ledge(trim, second, [[0.1, T2 - 1], [0.25, T2 - 0.7], [0.55, T2 - 0.4], [0.55, T2 - 0.1], [0, T2]]); k.lid(trim, second, T2);
  for (const [x, n] of eight(3.35)) k.turned(trim, x, n, [[0.26, T2 - 0.2], [0.16, T2 + 0.3], [0.28, T2 + 0.7], [0.04, T2 + 1.2]], 8);
  for (const [x, n] of grow(first, 0.2)) k.turned(trim, x, n, [[0.32, T1 - 0.2], [0.2, T1 + 0.4], [0.36, T1 + 0.9], [0.05, T1 + 1.6]], 8);
  k.turned(trim, CX, CN, [[2.85, T2], [2.85, T2 + 0.5]], 16); k.turned(red, CX, CN, [...dome(2.75, T2 + 0.5, 2.7), [0.6, T2 + 3.2]], 20);
  k.turned(trim, CX, CN, [[0.95, T2 + 3], [0.95, T2 + 3.3], [0.65, T2 + 3.4], [0.65, T2 + 5.2], [0.95, T2 + 5.4], [0.9, T2 + 5.6], [0.5, T2 + 6.2], [0.12, T2 + 6.8]], 8); cross(k, iron, CX, CN, T2 + 6.7, 2, 0.12);

  // Steps down from the doors to the street, which falls toward the chapel.
  for (let i = 0; i < 9; i++) { const o = 2.4 + i * 0.42; s.skin(cut, [-5, 0.1 - 0.17 * i].map((y) => lift(box(-5.8, 13.2, 27, 29 + o), y))); }
  // The street in front lies about 4 m lower than the middle of the building, and the tower is counted from there.
  k.lower(4.3); k.turn(60.7);
  writeFileSync(`${out}/catedral.glb`, k.save());
}

// The Ateneo Fuente, kept simple on purpose: its outline, heights, taller middle, wings and plain windows. It opened in 1933 and Zeferino Domínguez, who designed it, died in 1966, so its shield, stepped blocks and other ornaments are left out. See LESSONS.md. Meters east and north of its entry on OpenStreetMap, 25.4404155, -100.991292.
{
  const k = masonry(), { s } = k, stone = "stone #ddd6c6", cream = "paint #e0d2a4", glass = "glass #3a4148", roof = "concrete #a8a59b";
  // OpenStreetMap's outline, way 180616456, clockwise from its western end.
  const outline = [[-93.1, -17.8], [-87.6, -4.9], [-85.4, -4.2], [-79.1, -6.9], [-77.8, -9.5], [-80.4, -14.7], [-48.1, -28], [-37.8, -5.9], [-36.9, 1.3], [-28.2, 22.2], [-12.5, 52.7], [-44.7, 67.8], [-47.4, 62.2], [-49.7, 61.6], [-56.5, 64.9], [-56.8, 66.8], [-50.7, 82.2], [-48.7, 83.4], [-40.8, 80.3], [-41.6, 78.7], [-11.5, 65.7], [-4.9, 61.4], [-1, 70.2], [-3.7, 72.3], [-2, 76.4], [0.5, 76.8], [7.6, 73.5], [8.2, 72.1], [6.5, 68], [3, 68.4], [-0.5, 60.2], [6.8, 56.3], [36.6, 44.8], [38, 49.3], [49.5, 44.4], [55.5, 40.3], [74.9, 33.9], [70.7, 23.7], [61, 22.1], [3.7, 47.8], [-10.8, 15], [-4.9, 11.3], [4.7, 12.1], [12.5, 7.1], [18.3, 2], [32, -5.3], [24.7, -19.5], [10.2, -12.9], [-1.1, -12.3], [-9.9, -8], [-17.5, -2.1], [-32.1, -34.7], [26.5, -59.9], [24.9, -64.2], [31.2, -66.7], [26.1, -77.4], [8, -70], [1.8, -67.2], [-9.6, -62.2], [-8.3, -57.2], [-37.1, -45.8], [-43.5, -41.2], [-47.5, -49.4], [-47.2, -56.7], [-55.8, -53.6], [-56.5, -51.7], [-51.7, -48], [-47.8, -38.8], [-84.6, -24.3], [-95.1, -22]].reverse();
  const plain = (f) => pane(k, f, glass, glass, 1);
  /** Plain walls between two heights, with one plain window for each room and floor. */
  const block = (plan, y0, y1, m = cream) => {
    for (const f of sides(plan)) {
      const from = Math.max(y0, 0), rows = Math.max(1, Math.round((y1 - from) / 3.6)), floor = (y1 - from) / rows, many = Math.floor((f.long - 1) / 4.4), step = f.long / Math.max(many, 1), holes = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < many; i++) holes.push(hole((i + 0.5) * step - f.long / 2, 2, from + j * floor + 1, from + j * floor + 2.8, { deep: 0.25, fill: plain(f) }));
      k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, 0, holes);
    }
    k.lid(roof, plan, y1);
  };
  const left = (plan) => plan.reduce((t, [x, y], i) => { const [a, b] = plan[(i + 1) % plan.length]; return t + x * b - a * y; }, 0) > 0 ? plan : [...plan].reverse();
  block(left(outline), -7, 10.3);
  // The two front wings are a floor higher, and so is the round hall behind.
  block(left([[-28.2, 22.2], [-12.5, 52.7], [3.7, 47.8], [-10.8, 15]]), 10.3, 14.5); block(left([[-37.8, -5.9], [-48.1, -28], [-32.1, -34.7], [-17.5, -2.1]]), 10.3, 14.5);
  block(left([[-36.9, 1.3], [-28.2, 22.2], [-10.8, 15], [-4.9, 11.3], [4.7, 12.1], [12.5, 7.1], [18.3, 2], [32, -5.3], [24.7, -19.5], [10.2, -12.9], [-1.1, -12.3], [-9.9, -8], [-17.5, -2.1], [-37.8, -5.9]]), 10.3, 14.2);

  // The middle, in its own frame: v runs along the front, d out of it toward the boulevard, at 291 degrees.
  const mid = [-37.1, 16.7], t = [0.361, 0.932], o = [-0.932, 0.361], p = (v, d) => [mid[0] + t[0] * v + o[0] * d, mid[1] + t[1] * v + o[1] * d], quad = (v0, v1, d0, d1) => left([p(v0, d0), p(v1, d0), p(v1, d1), p(v0, d1)]);
  const face = (plan) => sides(plan).reduce((a, b) => (b.out[0] * o[0] + b.out[1] * o[1] > a.out[0] * o[0] + a.out[1] * o[1] ? b : a)), same = (a, b) => abs(a.out[0] - b.out[0]) + abs(a.out[1] - b.out[1]) < 1e-6;
  block(quad(-14.2, -7, -16, -3.2), -2.5, 18.2); block(quad(7, 14.2, -16, -3.2), -2.5, 18.2);
  const HIGH = 26, main = quad(-7.3, 7.3, -16, -2.4), F = face(main);
  for (const f of sides(main)) k.wall(stone, f, -f.long / 2, f.long / 2, -2.5, HIGH, 0, same(f, F) ? [-4.3, 0, 4.3].map((u) => hole(u, 2.2, 14, 17.6, { fill: plain(f) })) : []);
  k.lid(roof, main, HIGH);
  // The porch: three plain openings, with a few steps in front.
  const porch = quad(-8.6, 8.6, -2.6, 1.4), P = face(porch), TOP = 11;
  for (const f of sides(porch)) k.wall(stone, f, -f.long / 2, f.long / 2, -2.5, TOP, 0, same(f, P) ? [-4.6, 0, 4.6].map((u) => hole(u, 3, 0, 8.4, { arch: true, deep: 2.6, open: true, fill: plain(f) })) : []);
  k.lid(roof, porch, TOP); k.lid(stone, porch, 0);
  for (let i = 0; i < 4; i++) { const plan = quad(-7.4, 7.4, 1, 4.6 - i * 0.8); s.skin(stone, [-2.5, 0.14 * (i + 1) - 0.5].map((y) => lift(plan, y))); }
  writeFileSync(`${out}/ateneo-fuente.glb`, k.save());
}

// The Rectoría of the Universidad Autónoma de Coahuila, kept simple on purpose: its outline, height, plain arches and open porch. It opened in 1968 and its architect isn't known, so its name, shield, bars and other details are left out. See LESSONS.md. Meters east and north of 25.439739, -100.992246.
{
  const k = masonry(), { s } = k, wall = "paint #efe7d8", panel = "paint #f3eee2", glass = "glass #39434b", floor = "stone #dcd5c8", roof = "concrete #b5afa3";
  // OpenStreetMap's outline, way 180617640, counterclockwise. The porch stands forward from the long body.
  const body = [[-9.8, -17.5], [10.1, -25.9], [30.2, 21.6], [10.5, 29.9], [0.9, 7.4], [-6.4, -9.4]], porch = [[-11.8, -7.1], [-6.4, -9.4], [0.9, 7.4], [-4.6, 9.8]], TOP = 13.4, FLOOR = 4.2;
  const [south, east, north, wing, back, side] = sides(body), [porchSouth, , porchNorth, front] = sides(porch);
  /** One side in equal parts. `part` gives the openings of each. */
  const row = (f, many, part) => { const step = f.long / many; k.wall(wall, f, -f.long / 2, f.long / 2, -3, TOP, 0, Array.from({ length: many }, (_, i) => part((i + 0.5) * step - f.long / 2, step)).flat()); };
  row(wing, 4, (u) => [hole(u, 4.7, 2.9, 11.9, { arch: true, deep: 0.35, fill: pane(k, wing, panel, panel, 1) })]);
  row(back, 3, (u) => [hole(u, 4, FLOOR, 11.2, { arch: true, open: true, deep: 0.35, fill: pane(k, back, glass, glass, 1) })]);
  row(side, 1, () => []);
  for (const [f, many] of [[north, 4], [east, 9], [south, 4]]) row(f, many, (u, step) => [0.9, 5, 9.1].map((y) => hole(u, step - 1.3, y, y + 2.3, { deep: 0.3, fill: pane(k, f, glass, glass, 1) })));
  // The porch: three arches in front and one at each end, open all the way through.
  for (const [f, many, w] of [[front, 3, 5.1], [porchSouth, 1, 4.7], [porchNorth, 1, 4.7]]) {
    const step = f.long / many, holes = Array.from({ length: many }, (_, i) => hole((i + 0.5) * step - f.long / 2, w, FLOOR, 11.95, { arch: true, open: true, deep: 0.6 }));
    k.wall(wall, f, -f.long / 2, f.long / 2, FLOOR, TOP, 0, holes); k.wall(wall, f, -f.long / 2, f.long / 2, -3, FLOOR, 0);
    // The same wall, seen from inside.
    const inside = { at: (u, y, d) => f.at(-u, y, -0.6 - d) }; k.wall(wall, inside, -f.long / 2 + 0.35, f.long / 2 - 0.35, FLOOR, 12.4, 0, holes.map((h) => ({ ...h, u0: -h.u1, u1: -h.u0, deep: 0.01 })));
  }
  k.lid(floor, porch, FLOOR); k.lid(wall, porch, 12.4, true); k.lid(roof, porch, TOP); k.lid(roof, body, TOP);
  // A plain terrace in front, level with the porch. The photo shows no stairs, so there are none.
  const F = (u, d) => { const [x, , z] = front.at(u, 0, d); return [x, -z]; }, half = front.long / 2, far = half + 8.8;
  for (const [u0, u1, d0, d1] of [[-half, half, 0, 8], [half, far, -5.8, 8]]) { const ring = [F(u0, d1), F(u1, d1), F(u1, d0), F(u0, d0)]; s.skin(wall, [-4, FLOOR - 0.02].map((v) => lift(ring, v))); k.lid(floor, ring, FLOOR); }
  writeFileSync(`${out}/rectoria.glb`, k.save());
}
