// The big #CALPE letters on Calpe's beach promenades, for people to take their picture with.
//   node site/scripts/art/calpe-signs.mjs places/es/calpe
// Run it again after `npm run new` or a change of the ground. Meters: along the wall, up, and out toward the sea.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math;
const arc = (cx, cy, rx, ry, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [cx + rx * cos(a), cy + ry * sin(a)]; });

/** Each letter in a box 1 high: how wide it is, its outline counterclockwise, and the holes in it. `n` is how round the curves are. */
const LETTERS = {
  "#": () => [0.8, [[0.12, 0], [0.32, 0], [0.32, 0.22], [0.48, 0.22], [0.48, 0], [0.68, 0], [0.68, 0.22], [0.8, 0.22], [0.8, 0.41], [0.68, 0.41], [0.68, 0.59], [0.8, 0.59], [0.8, 0.78], [0.68, 0.78], [0.68, 1], [0.48, 1], [0.48, 0.78], [0.32, 0.78], [0.32, 1], [0.12, 1], [0.12, 0.78], [0, 0.78], [0, 0.59], [0.12, 0.59], [0.12, 0.41], [0, 0.41], [0, 0.22], [0.12, 0.22]], [[0.32, 0.41], [0.32, 0.59], [0.48, 0.59], [0.48, 0.41]]],
  C: (n) => [0.74, [[0.74, 0.35], [0.5, 0.35], ...arc(0.37, 0.33, 0.13, 0.13, 0, -180, n), ...arc(0.37, 0.67, 0.13, 0.13, 180, 0, n), [0.5, 0.65], [0.74, 0.65], ...arc(0.37, 0.65, 0.37, 0.35, 0, 180, n), ...arc(0.37, 0.35, 0.37, 0.35, 180, 360, n).slice(0, -1)]],
  A: () => [0.86, [[0, 0], [0.24, 0], [0.29, 0.2], [0.57, 0.2], [0.62, 0], [0.86, 0], [0.57, 1], [0.29, 1]], [[0.34, 0.38], [0.43, 0.74], [0.52, 0.38]]],
  L: () => [0.62, [[0, 0], [0.62, 0], [0.62, 0.21], [0.25, 0.21], [0.25, 1], [0, 1]]],
  P: (n) => [0.76, [[0, 0], [0.25, 0], [0.25, 0.33], ...arc(0.43, 0.665, 0.33, 0.335, -90, 90, n), [0, 1]], [[0.25, 0.52], [0.25, 0.81], ...arc(0.4, 0.665, 0.12, 0.145, 90, -90, n)]],
  E: () => [0.66, [[0, 0], [0.66, 0], [0.66, 0.21], [0.25, 0.21], [0.25, 0.4], [0.6, 0.4], [0.6, 0.6], [0.25, 0.6], [0.25, 0.79], [0.66, 0.79], [0.66, 1], [0, 1]]],
};
const area = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0);
const wound = (r, way) => (area(r) * way > 0 ? r : [...r].reverse());

/** One letter as a thick slab whose front looks toward -out, where people stand. `at` turns [along, up, out] into a spot. */
function letter(g, m, outline, holes, deep, at) {
  const rings = [wound(outline, 1), ...holes.map((h) => wound(h, -1))], all = rings.flat();
  for (const [a, b, c] of ShapeUtils.triangulateShape(...[rings[0], rings.slice(1)].map((v, i) => (i ? v.map((r) => r.map((p) => new Vector2(...p))) : v.map((p) => new Vector2(...p)))))) {
    const flat = [a, b, c].map((i) => all[i]), [p, q, r] = area(flat) > 0 ? flat : [...flat].reverse();
    g.tri(m, at(...p, 0), at(...q, 0), at(...r, 0));
    g.tri(m, at(...p, deep), at(...r, deep), at(...q, deep));
  }
  for (const r of rings) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; g.quad(m, at(...p, 0), at(...p, deep), at(...q, deep), at(...q, 0)); });
}

// The dark flakes in the pale letters, which are pressed from shredded plastic. The numbers repeat, so every run draws the same ones.
const chance = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const inside = ([x, y], r) => { let is = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) is = !is; return is; };

const GREEN = "paint #2f9b72", PALE = "paint #b9d6c0", FLAKE = "paint #5b9a7e", TOP = "stone #e0cfb6", SIDE = "stone #c39a78";

/** A sign on a low beach wall. `reads` is the compass direction in which the word runs, with the sea to its left. */
function sign(far, reads) {
  const g = shape(), high = 1.2, deep = 0.24, gap = 0.2, sill = 0.42, n = far ? 4 : 12, list = [...("#CALPE")].map((c) => LETTERS[c](n));
  const long = list.reduce((t, l) => t + l[0] * high + gap, -gap), turn = (reads * PI) / 180, ex = sin(turn), ez = -cos(turn);
  // Out to the sea is to the left of the reading direction, seen from above.
  const at = (u, up, out) => [ex * u + ez * out, up, ez * u - ex * out];
  const block = (m, u0, u1, y0, y1, o0, o1) => { const k = [[u0, o0], [u1, o0], [u1, o1], [u0, o1]]; g.skin(m, [y0, y1].map((y) => k.map(([u, o]) => at(u, y, o))), { base: true }); };
  // The wall under the letters was lowered for them, and goes on higher at both ends.
  const half = long / 2 + 0.35;
  block(SIDE, -half, half, -1.2, sill - 0.1, -0.12, deep + 0.18); block(TOP, -half - 0.05, half + 0.05, sill - 0.1, sill, -0.18, deep + 0.24);
  let u = -long / 2;
  list.forEach(([wide, outline, ...holes], i) => {
    const m = i === 0 || i === list.length - 1 ? GREEN : PALE, from = u, spot = (x, y, o) => at(from + x * high, sill + y * high, o);
    letter(g, m, outline, holes, deep, spot);
    if (!far && m === PALE) {
      const next = chance(91 + i * 7);
      for (let k = 0; k < 90; k++) {
        const x = next() * wide, y = next(), r = 0.006 + next() * 0.013, a = next() * PI, tri = [0, 2.2, 4.1].map((b) => [x + r * cos(a + b), y + r * sin(a + b)]), side = next() < 0.5;
        if (![...tri, [x, y]].every((p) => inside(p, outline) && !holes.some((h) => inside(p, h)))) continue;
        const o = side ? -0.004 : deep + 0.004, [p, q, s] = tri;
        if (side) g.tri(FLAKE, spot(...p, o), spot(...q, o), spot(...s, o)); else g.tri(FLAKE, spot(...p, o), spot(...s, o), spot(...q, o));
      }
    }
    u += wide * high + gap;
  });
  return g;
}

const folder = process.argv[2] ?? "places/es/calpe", dir = mkdtempSync(join(tmpdir(), "calpe-signs-"));
try {
  const plain = join(dir, "plain.glb"), detail = join(dir, "detail.glb");
  for (const [reads, id, building, at, notes] of [
    [238, "calpe-sign-arenal", "w1056716435", [38.641953, 0.056633],
      "The letters are 1.20 m high, says https://alicanteplaza.es/calp-instala-el-nombre-del-municipio-en-letras-gigantes-realizadas-con-plasticos-reciclados (read 2026-12-29). Their shapes and colors follow a photo by journeysbyjoke. The spot and direction were worked out from the same photo, from where the Peñón stands behind them. The thickness, the wall's height and the pattern of the flakes are estimates."],
    [256, "calpe-sign-fossa", "w93129844", [38.648816, 0.075384],
      "A copy of the sign on the Arenal-Bol promenade, because journeysbyjoke, who knows both, says that they look the same. The news puts it on the promenade of La Fossa beach near Carrer de Ponent, with the Peñón behind it: https://alicanteplaza.es/calp-instala-el-nombre-del-municipio-en-letras-gigantes-realizadas-con-plasticos-reciclados (read 2026-12-29). Its exact spot, size and colors are estimates."],
  ]) {
    writeFileSync(plain, glb(sign(true, reads)));
    writeFileSync(detail, glb(sign(false, reads)));
    await addLandmark(folder, detail, { building, id, name: "#CALPE", at, plain, terrainFit: true, by: "journeysbyjoke", source: "https://github.com/journeysbyjoke/opencities", license: "MIT", notes }, console.log);
  }
} finally { rmSync(dir, { recursive: true, force: true }); }
