// The Jardin des Plantes. Each drawing uses its own ridge direction.
// See places/fr/rouen/SOURCES.md for the plans, profiles and photographs.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, lift, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { portable } from "./rouen.mjs";
import { slate, glass, trim, lead, shade } from "./rouen-gothic.mjs";

const both = [-1, 1],
  frame = "metal #70928e",
  glazing = "glass #7e9c9b",
  sky = "glass #93adaf",
  cream = "paint #ece5d1",
  buff = "ashlar #c9b591",
  brick = "brick #884e3b";
const line = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

function draw(near) {
  const { k, s, beam, row, rod, solid, cornice, roof, attic } = stone();
  function grid(f, a, b, y, h, cols, rows, bar = cream, d = 0.1, m = glass) {
    k.pane(m, f, a, b, y, h, d);
    for (const u of line(near ? cols : 1, a, b)) rod(bar, f, u, y, h, d + 0.06, 0.07);
    for (const t of line(near ? rows : 1, y, h)) k.block(bar, f, a, b, t - 0.034, t + 0.034, d, d + 0.065);
  }
  function clockHouse() {
    const plan = box(-6.1, 6.1, -5.4, 2.95);
    solid(plan, 2.22, buff, -1.2);
    const [south] = sides(plan);
    for (const [i, f] of sides(plan).entries()) {
      const w = f.long / 2;
      grid(f, -w, w, 2.21, 9.21, i % 2 ? 25 : 42, 7, frame, 0, glazing);
      for (const x of line(i % 2 ? 2 : 3, -w, w)) {
        rod(frame, f, x, 1.35, 9.32, 0.19, 0.16);
        if (near) {
          rod(frame, f, x, 6.01, 6.83, 0.26, 0.53);
          k.block(cream, f, x - 0.105, x + 0.105, 9.05, 9.23, 0.07, 0.24);
        }
      }
      for (const y of [2.26, 6.04, 6.79, 9.24]) k.block(frame, f, -w - 0.13, w + 0.13, y - 0.07, y + 0.07, 0, 0.21);
      if (near) for (const u of line(Math.round(w * 6), -w, w)) rod(frame, f, u, 6.04, 6.79, 0.17, 0.071);
    }
    const ridge = box(-2.51, 2.51, -1.65, -1.52);
    s.skin(sky, [lift(plan, 9.3), lift(ridge, 10.17)]);
    for (let i = 0; i < 4; i++) {
      const a = sides(plan)[i],
        b = sides(ridge)[i];
      for (const t of line(near ? 16 : 1, -0.5, 0.5))
        beam(frame, a.at(t * a.long, 9.32), b.at(t * b.long, 10.18), 0.061);
      if (near) {
        beam(frame, a.at(-a.long / 2, 10.28), a.at(a.long / 2, 10.28), 0.042);
        for (const x of line(Math.round(a.long * 1.6), -a.long / 2, a.long / 2))
          rod(frame, a, x, 9.28, 10.3, 0.03, 0.038);
      }
    }
    s.box(lead, 0.45, -2.53, 0.52, 0.29, 9.35, 11.36);
    grid(south, -1.09, 1.09, 1.34, 4.49, 4, 3, frame, 0.17);
    k.block(frame, south, -1.1, 1.1, 1.32, 2.18, 0.14, 0.28);
    // The hour marks stand clear of the glass. The hands are illustrative.
    k.hoop(
      cream,
      south,
      [0, 7.91],
      [
        [0.65, 0.23],
        [0.615, 0.23],
      ],
      36,
    );
    if (near)
      for (const a of line(12, 0, Math.PI * 2).slice(1))
        beam(cream, ...[0.52, 0.7].map((r) => south.at(r * Math.sin(a), 7.91 + r * Math.cos(a), 0.24)), 0.067);
    for (const [u, y] of [
      [0.43, 8.29],
      [-0.22, 8.24],
    ])
      beam(cream, south.at(0, 7.91, 0.28), south.at(u, y, 0.28), 0.091);
    // The lean-to ranges curve back to a solid rear gallery.
    solid(box(-13.5, 13.5, 2.94, 5.37), 4.77, buff, -1.25);
    for (const e of both) {
      const cross = [
        [-3.61, 2.76],
        [-3.48, 3.54],
        [-3.19, 3.99],
        [-2.42, 4.44],
        [1.84, 6.59],
        [2.5, 6.83],
        [2.5, 4.77],
        [3.1, 4.77],
      ];
      const x = e * 9.8;
      const end = sides(box(x - 3.7, x + 3.7, -3.61, 3.1))[e > 0 ? 1 : 3];
      k.slab(
        glazing,
        end,
        [[e * (-3.61 + 0.255), 0], ...cross.map(([n, y]) => [e * (n + 0.255), y]), [e * (3.1 + 0.255), 0]],
        -0.06,
        0,
      );
      solid(box(x - 3.7, x + 3.7, -3.61, 3.1), 2.77, buff, -1.04);
      for (let j = 1; j < cross.length; j++) {
        const point = (u, i) => [u, cross[i][1], -cross[i][0]];
        s.quad(sky, point(x - 3.7, j - 1), point(x + 3.7, j - 1), point(x + 3.7, j), point(x - 3.7, j));
        if (near) {
          for (const u of line(20, x - 3.7, x + 3.7)) beam(frame, point(u, j - 1), point(u, j), 0.064);
          beam(frame, point(x - 3.7, j), point(x + 3.7, j), 0.072);
        }
      }
      s.box(frame, x, -2.42, 7.4, 0.14, 6.79, 7.26);
      s.box(buff, 3.97 * e, 7.74, 4.27, 4.66, -1.18, 1.34);
      s.box(trim, 3.97 * e, 7.74, 4.42, 4.74, 1.32, 1.46);
      for (const u of [1.84, 4.27, 5.95]) {
        s.box(buff, e * u, 9.73, 0.61, 0.6, 1.39, 2.56);
        s.box(trim, e * u, 9.73, 0.68, 0.67, 2.5, 2.61);
        k.turned(
          frame,
          e * u,
          -9.73,
          [
            [0.19, 2.61],
            [0.25, 3.16],
            [0.31, 3.22],
          ],
          10,
        );
      }
      beam(frame, [e * 1.84, 2.45, 9.73], [e * 5.95, 2.45, 9.73], 0.07);
    }
    s.box(buff, 0, 7.58, 3.76, 4.36, -1.17, 1.34);
    for (let i = 0; i < 13; i++) s.box(buff, 0, 9.91 + 0.32 * i, 3.76, 0.33, -1.1, 1.3 - i * 0.17);
  }

  // The new tropical houses are shown with plain glazed volumes only.
  function tropical() {
    const runs = [
      [-14.45, -5.56, 4.49],
      [-5.56, 5.53, 5.3],
      [5.53, 13.56, 4.48],
    ];
    for (const [a, b, y] of runs) {
      const p = box(a, b, -12.1, 3.92);
      solid(p, 0.47, buff, -0.64);
      const faces = solid(p, 2.62, glazing, 0.47);
      roof(p, 2.62, y, true, 0, sky);
      for (const [i, f] of faces.entries()) {
        const w = f.long / 2;
        if (i % 2 === 0) {
          k.face(
            glazing,
            f,
            [
              [-w, 2.62],
              [w, 2.62],
              [0, y],
            ],
            0,
          );
          for (const e of both) beam(cream, f.at(e * w, 2.62), f.at(0, y), 0.11);
          k.pane(glass, f, -1.09, 1.09, 0, 2.25, 0.04);
        }
        k.block(cream, f, -w, w, 2.56, 2.69, -0.06, 0.09);
        for (const x of line(i % 2 ? 6 : 4, -w, w)) k.pane(cream, f, x - 0.054, x + 0.054, -0.03, 2.69, 0.095);
      }
    }
    solid(box(-3, 4, 3.9, 8.48), 3.37, buff, -0.68);
    solid(box(4, 11.89, 3.9, 8.48), 2.93, shade, -0.68);
    s.box(lead, -0.49, -3.5, 0.39, 0.64, 5.01, 6.79);
  }

  function orangery() {
    const plan = box(-21.3, 21.3, -6.47, 3.91);
    const [south, east, north, west] = solid(plan, 9.02, buff, -0.61);
    cornice(plan, 9.03, 0.44);
    // The continuous lantern follows the ridge. Its glass continues around the hips.
    const bottom = box(-21.59, 21.59, -6.8, 4.23),
      mid = box(-17.9, 17.9, -4.18, -0.12),
      ridge = box(-15.74, 15.74, -2.19, -2.08);
    s.skin(slate, [lift(bottom, 9.13), lift(mid, 11.88)], { cap: false });
    s.skin(sky, [lift(mid, 11.88), lift(ridge, 13.84)]);
    for (let i = 0; i < 4; i++) {
      const f = sides(mid)[i],
        g = sides(ridge)[i];
      for (const t of line(near ? Math.ceil(f.long) : 1, -0.5, 0.5))
        beam(cream, f.at(t * f.long, 11.91), g.at(t * g.long, 13.8), 0.08);
      beam(cream, f.at(-f.long / 2, 11.91), f.at(f.long / 2, 11.91), 0.084);
    }
    for (const u of row(10, 3.79)) {
      grid(south, u - 1.77, u + 1.77, 0.76, 8.08, 8, 11, cream, 0.07, "glass #526561");
      k.block(cream, south, u - 1.85, u + 1.85, 3.9, 4.02, 0.06, 0.18);
      rod(cream, south, u, 0.77, 8.13, 0.16, 0.12);
      k.block(brick, south, u - 1.83, u + 1.83, -0.41, 0.74, 0, 0.13);
      rod(cream, south, u - 1.89, -0.41, 8.94, 0.24, 0.29);
      if (near)
        for (const y of row(12, 0.61, 4.39)) k.block(trim, south, u - 1.99, u - 1.79, y - 0.19, y + 0.19, 0.19, 0.29);
    }
    rod(cream, south, 18.95, -0.41, 8.94, 0.24, 0.29);
    for (const f of [west, east]) {
      grid(f, -1.99, 1.99, 0.23, 8.13, 9, 10);
      k.block(trim, f, -1.98, 1.98, 0, 1.06, 0, 0.19);
      for (const u of row(2, 7.02))
        for (const y of row(7, 0.89, 4.22)) k.pane(brick, f, u - 1.5, u + 1.5, y, y + 0.106, 0.05);
    }
    for (const u of row(10, 3.8)) grid(north, u - 0.94, u + 0.94, 3.78, 7.87, 4, 6);
    for (const e of both) solid(box(e * 12.57 - 6.2, e * 12.57 + 6.2, 3.9, 7.03), 3.44, buff, -0.55);
  }

  function pavilion() {
    const plan = box(-15.84, 15.84, -2.5, 7.49);
    const [front, east, back, west] = solid(plan, 5.43, buff, -0.57);
    roof(plan, 5.41, 10.55, false, 4.48);
    cornice(plan, 5.42, 0.19);
    function sash(f, u, door = false) {
      const w = door ? 0.97 : 0.72;
      grid(f, u - w, u + w, door ? 0.68 : 1.28, 4.81, 4, 8);
      k.block(trim, f, u - w - 0.12, u + w + 0.12, door ? 0.53 : 1.09, door ? 0.68 : 1.27, 0, 0.2);
      k.block(cream, f, u - w, u + w, 3.89, 4.01, 0.03, 0.21);
      if (door) rod(cream, f, u, 0.7, 4.8, 0.25, 0.09);
    }
    for (const u of row(7, 3.06)) sash(front, u, u === 0);
    for (const u of row(10, 3.08)) sash(back, u);
    for (const e of both) {
      const x = e * 13.21,
        wing = box(x - 2.67, x + 2.67, -8.05, -2.48);
      const faces = solid(wing, 5.52, buff, -0.6);
      cornice(wing, 5.48, 0.22);
      roof(wing, 5.55, 8.04, true, 2.55);
      sash(faces[0], 0);
      for (const f of [faces[1], faces[3]]) sash(f, 0);
      attic(faces[0], 0, 5.61, 1.16, 1.13, -0.35);
      for (const f of [front, back]) attic(f, e * 8.46, 5.61, 1.26, 1.63, -0.63);
      const annex = box(e * 17.09 - 1.26, e * 17.09 + 1.26, e * -1.4 - 5.25, e * -1.4 - 0.93);
      const timber = "paint #594036";
      const shed = solid(annex, 3.54, cream, -0.61);
      roof(annex, 3.54, 4.19, true, 1.05);
      for (const f of shed) {
        const w = f.long / 2;
        for (const y of [0.74, 3.28]) k.block(timber, f, -w, w, y, y + 0.16, 0, 0.096);
        for (const u of line(4, -w, w)) rod(timber, f, u, -0.61, 3.48, 0.13, 0.15);
        for (const j of both) beam(timber, f.at(0, 0.85, 0.072), f.at(j * w, 3.39, 0.072), 0.11);
      }
      s.box(brick, e * 15.46, 4.41, 0.53, 0.65, 5.43, 8.07);
    }
    for (const x of [-10.36, -4.46, 10.64]) {
      s.box(brick, x, -3.2, 0.6, 0.94, 8.06, 11.47);
      s.box(brick, x, -3.2, 0.74, 1.07, 11.44, 11.7);
    }
    for (let i = 0; i < 5; i++) s.box(trim, 0, 2.69 + 0.33 * i, 3.23, 0.35, -0.62, 0.67 - i * 0.145);
    for (const f of [east, west]) for (const u of row(2, 4.5)) sash(f, u);
  }
  return { k, clockHouse, tropical, orangery, pavilion };
}
mkdirSync(".cache", { recursive: true });
for (const [part, id, name, osm, at, angle, notes] of [
  [
    "clockHouse",
    "rouen-serre-centrale",
    "Serre centrale",
    "w65044253",
    [49.422898, 1.076823],
    14.09,
    "Terrace, clock, hands and metalwork estimated.",
  ],
  [
    "tropical",
    "rouen-serres-tropicales",
    "Serres tropicales",
    "w65037790",
    [49.422014, 1.07498],
    4.07,
    "Plain volumes of the three rebuilt glazed ranges.",
  ],
  [
    "orangery",
    "rouen-orangerie",
    "Orangerie du Jardin des Plantes",
    "w65039881",
    [49.422845, 1.077954],
    9.6,
    "Lantern follows the scan. Bay spacing and rear sheds approximate.",
  ],
  [
    "pavilion",
    "rouen-pavillon",
    "Pavillon du Jardin des Plantes",
    "w65037916",
    [49.421847, 1.078375],
    61.85,
    "Dormers, windows, side annexes and trim estimated.",
  ],
]) {
  const build = (near) => {
    const tools = draw(near);
    tools[part]();
    return tools.k;
  };
  const plain = ".cache/" + id + "-far.glb",
    far = build(false);
  far.turn(angle);
  writeFileSync(plain, portable(far.save(), name, "0560-6927"));
  await publish(
    build(true),
    id,
    name,
    osm,
    at,
    angle,
    "Exterior drawn in site/scripts/art/rouen-jardin.mjs. " + notes,
    { plain, houses: true },
  );
}
