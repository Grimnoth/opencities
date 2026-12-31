// The Old Exe Bridge, the arches of a medieval bridge that now stand on a lawn: node site/scripts/art/exeter-old-bridge.mjs places/gb/exeter
// The outline is from OpenStreetMap. The deck, the tower of St Edmund's Church and the places of the piers are from the Environment Agency's laser scan. u runs over the bridge toward the city, v to the left. Heights are meters above the sea, less the map's ground at the middle.
import { readFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { box, side } from "./london-kit.mjs";
import { RED, run } from "./exeter.mjs";

const at = [-1618.5, 229.5], land = groundFrom(JSON.parse(readFileSync(new URL("../../../places/gb/exeter/scene.json", import.meta.url), "utf8")).hills), zero = land([at[0] * 2, at[1] * 2]);
const STONES = ["ashlar #8b6a5c", "ashlar #87665a", "ashlar #8f7364"], PAVING = "stone #9b8b7c", PIERS = [-41, -38, -29, -18, -8, 1, 11.4, 21, 31, 38], V0 = -4.8, V1 = -0.3, FOOT = 4.5 - zero;
/** The deck falls gently from the river to the city. */
const deck = (u) => 11.4 - (u + 41) * 0.0225 - zero;

function draw(d) {
  const { k } = d;
  for (let i = 0; i + 1 < PIERS.length; i++) {
    const [a, b] = [PIERS[i], PIERS[i + 1]], top = deck((a + b) / 2), stone = STONES[i % 3], half = i === 0 ? 0 : 1.5, long = b - a, arch = i === 0 || i === PIERS.length - 2 ? [] : [{ u0: half, u1: long - half, y0: FOOT, y1: top - 0.9, deep: (V1 - V0) / 2, arch: true, rise: Math.min(2.6, (long - 2 * half) * 0.42), open: true }];
    for (const f of [side([a, V0], [b, V0]), side([b, V1], [a, V1])]) { k.wall(stone, f, 0, long, FOOT, top, 0, arch); k.block(RED.trim, f, 0, long, top - 0.16, top + 0.28, -0.4, 0.06); }
    d.roof(PAVING, [a, V0, top], [b, V0, top], [b, V1, top], [a, V1, top]);
    if (i) d.prism(PAVING, PAVING, box(a - 0.03, a + 0.03, V0, V1), top - 0.1, deck((PIERS[i - 1] + a) / 2));
    // Pointed cutwaters stand in front of each pier.
    if (i) for (const g of [-1, 1]) { const v = g < 0 ? V0 : V1, ring = g < 0 ? [[a - 1.3, v], [a, v - 1.9], [a + 1.3, v]] : [[a + 1.3, v], [a, v + 1.9], [a - 1.3, v]]; if (g > 0 && a > 9 && a < 14) continue; d.prism(stone, PAVING, ring, FOOT, top - 1.2); }
  }
  for (const [u, v, w] of [[PIERS[0], V1, V0], [PIERS.at(-1), V0, V1]]) k.pane(STONES[0], side([u, v], [u, w]), 0, V1 - V0, FOOT, deck(u), 0);
  // The tower of St Edmund's Church, open to the sky, with an arch toward the bridge and another behind.
  const [T0, T1] = [[9.5, 13.7], [-0.4, 4.1]], floor = deck(11.4), top = 18.9 - zero, ledge = 16.7 - zero, faces = [side([T0[0], T1[0]], [T0[1], T1[0]]), side([T0[1], T1[1]], [T0[0], T1[1]]), side([T0[1], T1[0]], [T0[1], T1[1]]), side([T0[0], T1[1]], [T0[0], T1[0]])];
  faces.forEach((f, i) => {
    const m = f.long / 2, holes = i < 2 ? [{ u0: m - 0.95, u1: m + 0.95, y0: floor - 0.4, y1: floor + 3.5, deep: 0.7, arch: true, rise: 1.5, open: true }, { u0: m - 0.6, u1: m + 0.6, y0: floor + 4.3, y1: floor + 6.6, deep: 0.7, arch: true, rise: 0.85, open: true }] : [];
    k.wall("ashlar #86604f", f, 0, f.long, FOOT, top - (i === 2 ? 0.7 : 0), 0, holes); k.pane("stone #6f5448", { ...f, at: (u, y, e = 0) => f.at(f.long - u, y, -0.7 - e) }, 0.7, f.long - 0.7, floor + 6.8, top - 0.7, 0);
    d.band(f, 0, f.long, ledge - 0.2, ledge, 0.14, RED.trim, [1, 1]); if (i < 2) d.band(f, 0, f.long, floor + 3.75, floor + 3.95, 0.03, RED.trim, [1, 1]);
  });
  for (const r of [box(T0[0], T0[1], T1[0], T1[0] + 0.7), box(T0[0], T0[1], T1[1] - 0.7, T1[1]), box(T0[0], T0[0] + 0.7, T1[0], T1[1])]) k.lid("stone #7f6a5c", r, top); k.lid("stone #7f6a5c", box(T0[1] - 0.7, T0[1], T1[0] + 0.7, T1[1] - 0.7), top - 0.7); k.lid(PAVING, box(T0[0] + 0.1, T0[1] - 0.1, T1[0] + 0.1, T1[1] - 0.1), floor);
}

run({ "old-bridge": { building: "w1023106911", id: "old-exe-bridge", name: "Old Exe Bridge", at, turn: 36.96, replaces: ["w744750232"], open: true, draw, notes: "The outline is from OpenStreetMap. The heights of the deck and the church tower, and the places of the piers, are from the Environment Agency's laser scan. The arches between the piers are drawn at likely sizes. The map's ground is smoother than the hollow that the bridge stands in, so less of each pier shows. The tower's openings follow an openly licensed photo on Geograph." } });
