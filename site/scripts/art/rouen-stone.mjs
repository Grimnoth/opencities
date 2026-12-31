// Common details for Rouen. Plans are in metres, with the north of each
// drawing rotated onto the map only at export. See places/fr/rouen/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";
import { church, wall, trim, shade, slate, lead, glass, iron, pale } from "./rouen-gothic.mjs";
import { portable, spot } from "./rouen.mjs";

export async function publish(k, id, name, building, at, angle, notes, options = {}) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) return;
  k.turn(angle);
  mkdirSync(".cache", { recursive: true });
  const file = ".cache/" + id + ".glb";
  writeFileSync(file, portable(k.save(), name, "MNS / MNT"));
  await addLandmark(
    "places/fr/rouen",
    file,
    {
      id,
      name,
      building,
      by: "omartineau",
      at,
      source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
      credit: "IGN, LiDAR HD",
      license: "CC-BY-4.0",
      notes: notes + " See SOURCES.md.",
      ...options,
    },
    console.log,
  );
}
export function stone() {
  const tools = church(),
    { k, s, beam, arch } = tools;
  const solid = (p, h, m = wall, y = 0) => {
    for (const f of sides(p)) k.pane(m, f, -f.long / 2, f.long / 2, y, h, 0);
    k.lid(m, p, h);
    return sides(p);
  };
  function cornice(p, y, w = 0.28) {
    k.ledge(trim, p, [
      [0, y - 0.44],
      [w * 0.55, y - 0.32],
      [w * 0.55, y - 0.2],
      [w, y - 0.08],
      [w, y + 0.09],
      [0, y + 0.1],
    ]);
  }
  // Opposite eaves and two short hips. Set the inset to zero for a gabled end.
  function roof(p, y, h, across = false, inset = 0, m = slate) {
    const [[a, b], , [c, d]] = p,
      x = (a + c) / 2,
      n = (b + d) / 2;
    const cap = across ? box(x - 0.06, x + 0.06, b + inset, d - inset) : box(a + inset, c - inset, n - 0.06, n + 0.06);
    s.skin(m, [lift(grow(p, 0.14), y), lift(cap, h)]);
    beam(
      lead,
      ...(across
        ? [
            [x, h, -b - inset],
            [x, h, -d + inset],
          ]
        : [
            [a + inset, h, -n],
            [c - inset, h, -n],
          ]),
      0.18,
    );
  }
  function window(f, u, w, b, t, d = 0.04, m = glass, bar = trim) {
    const l = u - w / 2,
      r = u + w / 2,
      h = b + 0.63 * (t - b);
    k.pane(m, f, l, r, b, t, d);
    for (const x of [l, r]) k.block(bar, f, x - 0.08, x + 0.08, b, t, d - 0.055, d + 0.12);
    k.block(bar, f, l - 0.17, r + 0.17, b - 0.18, b + 0.03, d - 0.06, d + 0.22);
    k.block(bar, f, l - 0.1, r + 0.1, t, t + 0.16, d - 0.06, d + 0.13);
    k.pane(bar, f, u - 0.057, u + 0.057, b, t, d + 0.065);
    k.pane(bar, f, l, r, h - 0.065, h + 0.065, d + 0.07);
  }
  function round(f, u, w, b, t, d = 0.04, m = glass, rise = w / 2) {
    k.face(m, f, k.arched(u, w, b, t, rise), d);
    arch(trim, f, u, w, b, t - rise, rise, d + 0.17, 0.16);
    k.pane(iron, f, u - w / 2, u + w / 2, t - rise - 0.08, t - rise + 0.02, d + 0.03);
    k.pane(iron, f, u - 0.055, u + 0.055, b, t, d + 0.04);
    for (let i = 1; i < 6; i++) {
      const a = (i * Math.PI) / 6;
      beam(
        trim,
        f.at(u, t - rise, d + 0.09),
        f.at(u + (w / 2) * Math.cos(a), t - rise + rise * Math.sin(a), d + 0.09),
        0.066,
      );
    }
  }
  function pediment(f, u, w, y, h, d, m = trim) {
    const p = [
      [u - w / 2, y],
      [u + w / 2, y],
      [u, y + h],
    ];
    k.slab(m, f, p, d - 0.38, d);
    for (let i = 0; i < 3; i++)
      beam(pale, f.at(...p[i], d + 0.06), f.at(...p[(i + 1) % 3], d + 0.06), Math.min(w * 0.065, 0.36));
  }
  function attic(f, u, y, w = 1.5, h = 1.86, d = -0.65) {
    k.block(shade, f, u - w / 2, u + w / 2, y - 0.6, y + h, d - 2.7, d);
    window(f, u, w - 0.38, y + 0.06, y + h - 0.14, d + 0.04);
    pediment(f, u, w + 0.24, y + h, h * 0.41, d + 0.08);
    for (const e of [-1, 1])
      s.quad(
        slate,
        f.at(u + e * w * 0.56, y + h, d),
        f.at(u, y + h * 1.41, d),
        f.at(u, y + h * 1.41, d - 3),
        f.at(u + e * w * 0.56, y + h, d - 3),
      );
  }
  function stack(f, u, d, y, h) {
    const [x, n] = spot(f, u, d);
    s.box("brick #a27a61", x, -n, 1.05, 1.2, y, h);
    s.box(trim, x, -n, 1.21, 1.36, h - 0.24, h);
    for (const e of [-1, 1])
      k.turned(
        "brick #8e5643",
        x + e * 0.29,
        n,
        [
          [0.17, h],
          [0.14, h + 0.5],
        ],
        8,
      );
  }
  return { ...tools, solid, cornice, roof, window, round, pediment, attic, stack };
}
