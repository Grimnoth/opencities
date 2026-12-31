// The gates round Akbar's tomb at Sikandra, Agra: the great south gate with its four marble towers, and the blind gates in the west and east walls.
// Their widths are OpenStreetMap's. Heights are measured on open photos, scaled by those widths. Havell's handbook gives 70 ft for the gateways
// (https://franpritchett.com/00artlinks/agra_havell/14sikandra.html), which lies between the south gate's wings and its middle.
//   node --experimental-strip-types site/scripts/art/agra-sikandra-gates.mjs places/in/agra [name]
import { box, BUFF, CARVED, DARK, FLOOR, GREY, grow, lift, mughal, ngon, put, RED, SHADE, sides, spotAt, WHITE } from "./agra-kit.mjs";

const HOME = [27.2205, 77.9505], [, , folder, only] = process.argv, { max, round } = Math, LINE = "stone #dccbb0", MIX = ["stone #c08a68", "stone #d9c7a8", "stone #a8644a", "stone #cbb48f"];
const spot = (e, n) => [HOME[0] + n / 110900, HOME[1] + e / (111320 * Math.cos((HOME[0] * Math.PI) / 180))];
/** Panels of inlaid stone in a column or a row. */
const inlay = (m, f, u0, u1, y0, y1, nx, ny, d = 0.03) => { const w = (u1 - u0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = u0 + w * (i + 0.5), y = y0 + h * j; m.outline(LINE, f, u, w * 0.94, y + h * 0.03, y + h * 0.97, d, 0.12); m.pane(MIX[(i * 2 + j * 3) % 4], f, u - w * 0.3, u + w * 0.3, y + h * 0.18, y + h * 0.82, d - 0.005); } };
/** A flat pointed shape that closes the top of a tall arch, further in. */
const lunette = (m, name, f, r, y, rise, d) => m.slab(name, f, [[-r, y], [r, y], [r * 0.95, y + rise * 0.4], [r * 0.74, y + rise * 0.7], [r * 0.38, y + rise * 0.9], [0, y + rise], [-r * 0.38, y + rise * 0.9], [-r * 0.74, y + rise * 0.7], [-r * 0.95, y + rise * 0.4]], d - 0.05, d);

if (!only || only === "akbars-tomb-south-gate") {
  const m = mughal(), W = 22.7, D = 14.9, H = 18.6, C = 9.8, T = 23.2, FR = 1.1;
  m.mass(FLOOR, grow(box(-W, W, -D, D), 3), -0.6, 0.25);
  for (const f of sides(box(-W, W, -D, D))) {
    const h = f.long / 2, front = f.long > 40, holes = [];
    if (front) for (const e of [-1, 1]) for (const [a, b] of [[1.1, 8.3], [9.6, 16.2]]) holes.push(m.niche(f, e * 15.3, 6.3, a, b, { deep: 2.6, rise: 3.4, back: RED, frame: LINE, line: 0.3, door: { w: 1.5, h: 2.4, frame: LINE } }));
    else for (const u of [-8.5, 0, 8.5]) for (const [a, b] of [[1.1, 8.3], [9.6, 16.2]]) holes.push(m.niche(f, u, 4.6, a, b, { deep: 0.5, rise: 2.6, back: CARVED, frame: LINE, line: 0.25 }));
    for (const [a, b] of front ? [[-h, -C + 0.1], [C - 0.1, h]] : [[-h, h]]) { m.wall(RED, f, a, b, -0.3, H, 0, holes); m.merlons(CARVED, f, a, b, H, { pitch: 1.1, high: 1, thick: 0.35 }); m.mould(CARVED, f, a, b, [[0, H - 0.5], [0.4, H - 0.35], [0.4, H - 0.15], [0, H]]); m.pane(LINE, f, a, b, 0.1, 0.9, 0.03); }
    if (front) for (const e of [-1, 1]) { inlay(m, f, ...(e < 0 ? [-h + 0.2, -h + 3.4] : [h - 3.4, h - 0.2]), 1.1, 16.6, 2, 7); inlay(m, f, ...(e < 0 ? [-C - 1.9, -C - 0.15] : [C + 0.15, C + 1.9]), 1.1, 16.6, 1, 7); m.outline(LINE, f, e * 15.6, 11.8, 16.9, 17.9, 0.04, 0.16); m.outline(LINE, f, e * 15.3, 7.3, 0.95, 8.9, 0.04, 0.2); m.outline(LINE, f, e * 15.3, 7.3, 9.3, 16.7, 0.04, 0.2); }
    else for (const u of [-12.9, -4.25, 4.25, 12.9]) inlay(m, f, u - 0.95, u + 0.95, 1.1, 16.6, 1, 6);
    if (!front) continue;
    // The tall middle, with a deep arch, a window over the door and flowers of white stone.
    const R = 6.7, arch = { u0: -R, u1: R, y0: 0.2, y1: 18.9, arch: true, rise: 7.8, open: true, side: BUFF };
    m.wall(RED, f, -C, C, -0.3, T, FR, [{ ...arch, deep: 4 }]);
    m.pane(LINE, f, -C, -R - 0.2, 0.1, 0.9, FR + 0.02); m.pane(LINE, f, R + 0.2, C, 0.1, 0.9, FR + 0.02);
    for (const e of [-1, 1]) inlay(m, f, ...(e < 0 ? [-C + 0.15, -R - 0.75] : [R + 0.75, C - 0.15]), 1.1, 20.4, 1, 9, FR + 0.03);
    m.wall(LINE, f, -R - 0.55, R + 0.55, 11.1, 19.9, FR + 0.04, [{ ...arch, y0: 11.1, deep: 0.04 }]);
    inlay(m, f, -C + 0.15, C - 0.15, 20.6, 22.4, 9, 1, FR + 0.03);
    m.wall(MIX[0], f, -R, R, 0.2, 11.1, FR - 4, [m.niche(f, 0, 3.3, 0.2, 5.6, { deep: 0.3, rise: 0, back: null, side: WHITE, open: true, frame: LINE, line: 0.5 }), m.niche(f, 0, 4, 8, 11.05, { deep: 1.2, rise: 0, back: SHADE, side: WHITE })]);
    lunette(m, MIX[0], f, R, 11.1, 7.85, FR - 4); lunette(m, SHADE, f, 2, 11.1, 2.6, FR - 3.9); m.outline(WHITE, f, 0, 5, 7.4, 14.6, FR - 3.88, 0.45); for (const e of [-1, 1]) inlay(m, f, ...(e < 0 ? [-R + 0.4, -2.9] : [2.9, R - 0.4]), 1, 11, 2, 5, FR - 3.95);
    m.tunnel(DARK, f, -1.65, 1.65, 0.2, 5.6, FR - 4.3, -D);
    for (const e of [-1, 1]) m.s.quad(RED, ...(e < 0 ? [f.at(-C, -0.3, -4), f.at(-C, -0.3, FR), f.at(-C, T, FR), f.at(-C, T, -4)] : [f.at(C, -0.3, FR), f.at(C, -0.3, -4), f.at(C, T, -4), f.at(C, T, FR)]));
    m.pane(RED, { at: (u, y, d) => f.at(-u, y, d) }, -C, C, H, T, -4); m.lid(FLOOR, [[-C, FR], [C, FR], [C, -4], [-C, -4]].map(([u, d]) => { const q = f.at(u, 0, d); return [q[0], -q[2]]; }), T);
    m.mould(CARVED, f, -C, C, [[FR, T - 0.5], [FR + 0.4, T - 0.35], [FR + 0.4, T - 0.15], [FR, T]]); m.merlons(CARVED, f, -C, C, T, { pitch: 1.1, high: 1, thick: 0.35, d: FR });
    for (const u of [-7.6, 7.6]) { const q = f.at(u, 0, -1.4); m.chhatri(q[0], -q[2], T, { sides: 4, r: 1.7, h: 2, rise: 1.3, stone: CARVED, dome: WHITE, eave: DARK, out: 1.1, spike: 1.1 }); }
  }
  m.lid(FLOOR, box(-W, W, -D, D), H);
  // Four white towers in three steps, each with a balcony, and an open kiosk on top.
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (W - 2.9), b * (D - 2.9)])) {
    m.mass(CARVED, ngon(2.5, 8, [x, y]), H, H + 0.6);
    const steps = [[1.95, 1.75, H + 0.5, 26.8], [1.55, 1.4, 27.2, 33], [1.3, 1.18, 33.4, 37.7]];
    for (const [a, b, y0, y1] of steps) { m.turned("ashlar #e9e3d6", x, y, [[a, y0], [b, y1]], 24); for (const f of sides(ngon(b, 12, [x, y]))) m.row(CARVED, f, -f.long / 2, f.long / 2, 0.8, 0.2, y1 - 0.75, y1, 0, 0.6); m.turned(WHITE, x, y, [[b, y1 - 0.1], [b + 0.8, y1 + 0.05], [b + 0.8, y1 + 0.4], [b, y1 + 0.42]], 24); }
    // Flutes on the lowest step.
    for (const f of sides(ngon(1.88, 16, [x, y]))) m.block(WHITE, f, -0.1, 0.1, H + 0.6, 26, -0.1, 0.05);
    m.chhatri(x, y, 38.05, { r: 1, h: 1.75, rise: 1.2, stone: WHITE, dome: WHITE, eave: GREY, tip: GREY, out: 0.75, spike: 0.8, post: 0.16, base: 0.1 });
  }
  const at = spot(-16.5, -341.6);
  await put(folder, m, { id: "akbars-tomb-south-gate", name: "South Gate of Akbar's Tomb", building: "w175509939", at, gates: [{ width: 3.2, height: 5.5, ends: [spotAt(at, [0, -17]), spotAt(at, [0, 17])] }], notes: "Outline from OpenStreetMap. The heights, 19 m for the wings, 23 m for the middle and 42 m for the white towers, are estimated from photos on Wikimedia Commons, scaled by the outline's 45.6 m. Havell's handbook gives 70 ft (21 m) for the gateways without saying where it was measured. The inlay is shown as simple panels." });
}

for (const [id, name, building, at, w, d, turn] of [["akbars-tomb-west-gate", "West Gate of Akbar's Tomb", "w175509940", spot(-352.5, -3.4), 27.8, 16.8, 90], ["akbars-tomb-east-gate", "East Gate of Akbar's Tomb", "w175511258", spot(322.9, -14.4), 28.4, 18.6, -90]]) {
  if (only && only !== id) continue;
  // Drawn as if the garden lay to the south, then turned to face it.
  const m = mughal(), W = w / 2, D = d / 2, H = 11.8, C = 9.1, T = 21.3, R = 6.2;
  m.mass(FLOOR, grow(box(-W, W, -D, D), 1.5), -0.6, 0.25);
  for (const f of sides(box(-W, W, -D, D))) {
    const h = f.long / 2, front = f.out[1] < -0.9, holes = [];
    if (front) for (const e of [-1, 1]) for (const [a, b] of [[0.6, 3.6], [6, 9.4]]) holes.push(m.niche(f, e * (C + W) / 2, 2.1, a, b, { deep: 0.8, back: SHADE, frame: LINE, line: 0.15 }));
    else { const n = round(f.long / 4.6); for (let i = 0; i < n; i++) for (const [a, b] of [[0.8, 5], [6.2, 10]]) holes.push(m.niche(f, -h + (f.long / n) * (i + 0.5), 2.6, a, b, { deep: 0.35, back: CARVED, frame: LINE, line: 0.12 })); }
    for (const [a, b] of front ? [[-h, -C + 0.05], [C - 0.05, h]] : [[-h, h]]) { m.wall(RED, f, a, b, -0.3, H, 0, holes); m.merlons(CARVED, f, a, b, H, { pitch: 0.9, high: 0.8, thick: 0.3 }); m.mould(CARVED, f, a, b, [[0, H - 0.4], [0.35, H - 0.3], [0.35, H - 0.1], [0, H]]); }
    if (front) for (const e of [-1, 1]) for (const [a, b] of [[4.3, 5.4], [10, 11]]) { m.outline(LINE, f, e * (C + W) / 2, 2.9, a, b, 0.04, 0.12); m.pane(MIX[1], f, e * (C + W) / 2 - 1.1, e * (C + W) / 2 + 1.1, a + 0.25, b - 0.25, 0.03); }
  }
  m.lid(FLOOR, box(-W, W, -D, D), H);
  const mid = box(-C, C, -D - 0.7, 2);
  for (const f of sides(mid)) {
    const h = f.long / 2, front = f.out[1] < -0.9, hole = { u0: -R, u1: R, y0: 0.2, y1: 16, arch: true, rise: 7, open: true, side: BUFF };
    if (front) {
      m.wall(RED, f, -h, h, -0.3, T, 0, [{ ...hole, deep: 5 }]); m.wall(LINE, f, -R - 0.5, R + 0.5, 9, 17, 0.04, [{ ...hole, y0: 9, deep: 0.04 }]);
      for (const e of [-1, 1]) inlay(m, f, ...(e < 0 ? [-C + 0.1, -R - 0.65] : [R + 0.65, C - 0.1]), 0.4, 17.1, 2, 11, 0.03);
      inlay(m, f, -C + 0.1, C - 0.1, 17.3, 20.5, 12, 2, 0.03);
      m.wall("stone #c99068", f, -R, R, 0.2, 9, -5, [m.niche(f, 0, 2.3, 6.2, 8.9, { deep: 0.6, rise: 1.3, back: SHADE, frame: LINE }), ...[-2.8, 2.8].map((u) => m.niche(f, u, 0.9, 6.4, 7.6, { deep: 0.4, rise: 0, back: SHADE }))]); lunette(m, "stone #c99068", f, R, 9, 7.05, -5);
      inlay(m, f, -R + 0.3, R - 0.3, 0.6, 5.8, 9, 4, -4.95); inlay(m, f, -R + 0.9, R - 0.9, 9.2, 11.8, 8, 2, -4.92);
    } else m.wall(RED, f, -h, h, H - 0.2, T, 0);
    m.mould(CARVED, f, -h, h, [[0, T - 0.4], [0.35, T - 0.3], [0.35, T - 0.1], [0, T]]); m.merlons(CARVED, f, -h, h, T, { pitch: 0.95, high: 1.1, thick: 0.3 });
  }
  m.lid(FLOOR, mid, T);
  for (const x of [-C + 0.6, C - 0.6]) { m.mass(RED, box(x - 0.55, x + 0.55, -D - 0.6, -D + 0.5), T, T + 1.3); m.chhatri(x, -D - 0.05, T + 1.3, { sides: 4, r: 0.42, h: 1.2, rise: 0.6, stone: CARVED, dome: CARVED, eave: DARK, out: 0.5, spike: 0.4, post: 0.13 }); }
  for (const e of [-1, 1]) m.chhatri(e * (C + W) / 2, -D + 2.4, H, { sides: 4, r: 1.6, h: 2.6, rise: 1.2, stone: CARVED, dome: RED, eave: CARVED, out: 0.7, spike: 0.8 });
  m.turn(turn);
  await put(folder, m, { id, name, building, at, notes: "Outline from OpenStreetMap. The middle is drawn at the 70 ft (21 m) that Havell's handbook gives for the gateways (https://franpritchett.com/00artlinks/agra_havell/14sikandra.html). The rest is estimated from photos on Wikimedia Commons. The two gates are drawn alike, and the inlay is shown as simple panels." });
}
