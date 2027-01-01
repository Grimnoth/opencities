// Two repairs to the finished map of Buenos Aires, which change nothing the second time. buenos-aires.mjs runs them last.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { insideOf } from "../../../packages/opencities/src/builder/geo.mjs";

const { min, max, floor } = Math, STEP = 4, UNDER = 0.3;
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);

/** Buildings with ground above their roof, and the places where it comes through. A roof is as far above the middle of the ground at its corners as the building is tall, like on the map. Over 7 m, the map puts the roof a meter under the top of the walls. */
export function pierced({ hills, buildings }) {
  const ground = groundFrom(hills, true), found = [];
  buildings.forEach(([id, tall, ...flat], i) => {
    const ring = pairs(flat), within = insideOf(ring), xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y), at = [];
    const under = ring.map(ground), top = under.reduce((t, v) => t + v, 0) / ring.length + tall / 2, roof = top - (top - min(...under) > 7 ? 1 : 0);
    for (let x = min(...xs) + STEP / 2; x < max(...xs); x += STEP) for (let y = min(...ys) + STEP / 2; y < max(...ys); y += STEP) if (ground([x, y]) > roof && within([x, y])) at.push([x, y]);
    if (at.length) found.push({ id: id || i, roof, at });
  });
  return found;
}

/** The satellite heights kept part of some wide, low roofs in the ground, so it came through them. Only the corners of the ground that do it go down, to just under the roof. */
export function underRoofs(scene) {
  const { half, across } = scene.hills, cell = (2 * half) / (across - 1);
  let now = scene;
  for (let turn = 0; turn < 40; turn++) {
    const found = pierced(now);
    if (!found.length) return now;
    let sum = 0, before = 0;
    const up = now.hills.steps.map((s) => (sum += s));
    for (const { roof, at } of found) for (const [x, y] of at) {
      const c = (x / 2 + half) / cell, r = (half - y / 2) / cell, i = floor(c), j = floor(r), k = j * across + i;
      for (const n of c - i + r - j <= 1 ? [k, k + 1, k + across] : [k + 1, k + across, k + across + 1]) up[n] = min(up[n], floor((roof - UNDER) * 10));
    }
    now = { ...now, hills: { ...now.hills, steps: up.map((v) => { const s = v - before; before = v; return s; }) } };
  }
  throw new Error("The ground still comes through a roof");
}

/** OpenStreetMap gives the glass body of Madero Office 120 m, but its part only 9 m, which left an empty gap between the two sides and under the top. */
export function fillMadero(scene) {
  return { ...scene, parts: scene.parts.map((p) => (p[9] === "w123416487" && p[0] === 18 && p[6] === "#839eb5" ? [240, ...p.slice(1)] : p)) };
}

export function fixBuenosAires(folder) {
  const file = join(folder, "scene.json");
  writeFileSync(file, JSON.stringify(underRoofs(fillMadero(JSON.parse(readFileSync(file, "utf8"))))));
}
