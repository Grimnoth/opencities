// Bridgetown's Parliament Buildings, St Michael's Cathedral, the Nidhe Israel Synagogue, the Main Guard, George Washington House, the Barbados Museum and Kensington Oval.
// Original geometry from OpenStreetMap outlines, Google's Open Buildings 2.5D Temporal heights (2023) and written descriptions.
// Run with: node site/scripts/art/bridgetown-landmarks.mjs places/bb/bridgetown [id ...]
// Only save .glb files: GLB=/folder node site/scripts/art/bridgetown-landmarks.mjs [id ...]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inside, METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, hypot, min, max, round } = Math;
const CORAL = "ashlar #cfc2a4", TRIM = "stone #ded4bb", SHADE = "glass #3c4442", LOUVER = "paint #5f6f66", DARK = "paint #3d3a36";
const BRICK = "brick #93523f", COPPER = "copper #7c8c7e", GRAY = "metal #a3a49c", METAL = "metal #55595a", DIAL = "paint #efeadb";
const WHITE = "paint #e9e4d6", PLASTER = "stone #d6c7a3", SEAT = "concrete #8f8c8b", ROOF = "metal #e6e7e5", STAND = "paint #d9d8d2";

// The weathered stone, louvers and hoods in the photo of Parliament.
const LIMESTONE = "ashlar #958f88", PALE = "stone #bdb4a9", JALOUSIE = "paint #7f9490", FRAME = "paint #d3d4cb", HOOD = "metal #93706c", GILT = "metal #d2b469", SHADOW = "paint #6b635b";

const OUTLINES = {
  w385175774: [[13.0976306, -59.6139476], [13.0971201, -59.6137346], [13.0970734, -59.6137519], [13.0970592, -59.6137827], [13.0970539, -59.6138156], [13.0970731, -59.6138700], [13.0972722, -59.6139599], [13.0972563, -59.6140212], [13.0972722, -59.6140744], [13.0973439, -59.6141071], [13.0973837, -59.6140907], [13.0974195, -59.6140253], [13.0975629, -59.6140948], [13.0976425, -59.6140744], [13.0976624, -59.6140131]],
  w385175773: [[13.0969640, -59.6142925], [13.0969634, -59.6143269], [13.0969423, -59.6143340], [13.0969285, -59.6143463], [13.0969199, -59.6143626], [13.0969175, -59.6143853], [13.0969243, -59.6144063], [13.0969336, -59.6144182], [13.0969444, -59.6144261], [13.0969662, -59.6144323], [13.0974426, -59.6144570], [13.0974824, -59.6144079], [13.0974824, -59.6143425], [13.0974466, -59.6142894], [13.0973001, -59.6142791], [13.0973001, -59.6142583], [13.0971614, -59.6142459], [13.0971532, -59.6143047]],
  w524175845: [[13.0993650, -59.6150859], [13.0993028, -59.6152040], [13.0993948, -59.6152587], [13.0994585, -59.6151517]],
  w385178249: [[13.0980300, -59.6123827], [13.0979291, -59.6123853], [13.0979212, -59.6122478], [13.0978809, -59.6122551], [13.0978777, -59.6121291], [13.0978392, -59.6120880], [13.0978015, -59.6120883], [13.0977688, -59.6121102], [13.0977730, -59.6122649], [13.0977279, -59.6122681], [13.0977361, -59.6126283], [13.0979405, -59.6126230], [13.0979369, -59.6124778], [13.0980323, -59.6124753]],
  w729726710: [[13.0804168, -59.6070182], [13.0802666, -59.6070249], [13.0802679, -59.6070558], [13.0801398, -59.6070558], [13.0801242, -59.6068586], [13.0804089, -59.6068492]],
  w729726712: [[13.0819847, -59.6068287], [13.0819847, -59.6067724], [13.0820344, -59.6067696], [13.0820362, -59.6066580], [13.0818644, -59.6066479], [13.0818680, -59.6067272], [13.0819096, -59.6067272], [13.0819114, -59.6068305]],
  w340269759: [[13.0835832, -59.6024665], [13.0836513, -59.6022117], [13.0834541, -59.6021562], [13.0835399, -59.6018354], [13.0834993, -59.6018240], [13.0834087, -59.6021631], [13.0834649, -59.6021789], [13.0834547, -59.6022170], [13.0835492, -59.6022436], [13.0835150, -59.6023713], [13.0831134, -59.6022582], [13.0831459, -59.6021366], [13.0832356, -59.6021619], [13.0832496, -59.6021097], [13.0832965, -59.6021229], [13.0833473, -59.6019331], [13.0833333, -59.6019291], [13.0833710, -59.6017878], [13.0833253, -59.6017750], [13.0832885, -59.6019129], [13.0832985, -59.6019158], [13.0832734, -59.6020098], [13.0830928, -59.6019589], [13.0830010, -59.6023025], [13.0830364, -59.6023125], [13.0830116, -59.6024050], [13.0830719, -59.6024220], [13.0830966, -59.6023294]],
  w1271524154: [[13.1054890, -59.6229912], [13.1055639, -59.6228788], [13.1056031, -59.6227983], [13.1056365, -59.6226968], [13.1056513, -59.6226210], [13.1056584, -59.6225167], [13.1056553, -59.6224507], [13.1056417, -59.6223626], [13.1058234, -59.6223596], [13.1058341, -59.6224238], [13.1057995, -59.6224263], [13.1058020, -59.6224610], [13.1058612, -59.6224703], [13.1058601, -59.6224753], [13.1059150, -59.6224884], [13.1059133, -59.6224958], [13.1059658, -59.6225083], [13.1059621, -59.6225248], [13.1059752, -59.6225281], [13.1059826, -59.6225351], [13.1059841, -59.6225459], [13.1058534, -59.6231083], [13.1058475, -59.6231161], [13.1058377, -59.6231200], [13.1058197, -59.6231164], [13.1058176, -59.6231256], [13.1057616, -59.6231123], [13.1057603, -59.6231178], [13.1057069, -59.6231051], [13.1057052, -59.6231118]],
  w1271524129: [[13.1054647, -59.6233407], [13.1053372, -59.6234086], [13.1053464, -59.6234310], [13.1053482, -59.6234361], [13.1053481, -59.6234406], [13.1053466, -59.6234448], [13.1053430, -59.6234489], [13.1053175, -59.6234623], [13.1053113, -59.6234651], [13.1053043, -59.6234657], [13.1052988, -59.6234643], [13.1052925, -59.6234602], [13.1052202, -59.6233329], [13.1052357, -59.6233265], [13.1051714, -59.6231660], [13.1052189, -59.6231507], [13.1052642, -59.6231312], [13.1053026, -59.6231103], [13.1053480, -59.6230798], [13.1054354, -59.6232357], [13.1054543, -59.6232237], [13.1054925, -59.6232870], [13.1054500, -59.6233115]],
  w385140851: [[13.1051636, -59.6231578], [13.1052311, -59.6234018], [13.1051515, -59.6234192], [13.1050705, -59.6234285], [13.1049891, -59.6234296], [13.1049079, -59.6234225], [13.1048278, -59.6234073], [13.1047495, -59.6233842], [13.1046739, -59.6233533], [13.1046015, -59.6233149], [13.1045331, -59.6232695], [13.1044694, -59.6232174], [13.1044110, -59.6231591], [13.1043584, -59.6230953], [13.1043236, -59.6230484], [13.1045204, -59.6229112], [13.1045507, -59.6229615], [13.1045862, -59.6230080], [13.1046264, -59.6230502], [13.1046709, -59.6230877], [13.1047192, -59.6231199], [13.1047705, -59.6231466], [13.1048245, -59.6231672], [13.1048803, -59.6231817], [13.1049373, -59.6231898], [13.1049948, -59.6231914], [13.1050522, -59.6231866], [13.1051086, -59.6231753]],
  w1271524126: [[13.1044949, -59.6229110], [13.1043316, -59.6230244], [13.1042024, -59.6230743], [13.1041028, -59.6228073], [13.1041481, -59.6225657], [13.1043941, -59.6226123], [13.1043949, -59.6226567], [13.1044025, -59.6227118], [13.1044175, -59.6227661], [13.1044384, -59.6228155], [13.1044631, -59.6228581]],
  w1271524121: [[13.1044281, -59.6222350], [13.1042869, -59.6221981], [13.1042090, -59.6225124], [13.1043502, -59.6225493]],
};

const OCHRE = "stone #c49b51", SHINGLE = "slate #615c58", GREEN = "paint #3f6152", SASH = "paint #e8e3d5", BOARD = "paint #cdbfa9", PAVED = "stone #7d756c";
const BUFF = "brick #ae9172", PINK = "brick #bd9285", STONE = "stone #cfc6b4", WOOD = "paint #86938a", RED = "metal #a8574c";
/** The outline's middle, and its corners as [east, north] in meters from there, counterclockwise. */
function plan(id, at) {
  const o = OUTLINES[id], half = (j) => (min(...o.map((p) => p[j])) + max(...o.map((p) => p[j]))) / 2;
  const mid = at ?? [half(0), half(1)], wide = METERS * cos((mid[0] * PI) / 180);
  const p = o.map(([a, b]) => [(b - mid[1]) * wide, (a - mid[0]) * METERS]);
  const area = p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0);
  return { mid, p: area > 0 ? p : p.reverse() };
}

/** An opening with a frame. `rise` above half its width makes it pointed. */
const opening = (k, f, u, y, wide, tall, rise, fill, deep = 0.3) => ({
  u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep, arch: rise > 0, rise, side: TRIM,
  fill(h, d) {
    k.pane(fill, f, h.u0, h.u1, h.y0, h.y1, d);
    if (deep < 1) k.block(TRIM, f, u - wide / 2 - 0.12, u + wide / 2 + 0.12, y - 0.16, y, 0, 0.1);
  },
});

/** Walls with evenly spaced rows of openings. A row is { y, tall, wide, rise, fill, deep }. */
function walls(k, m, p, base, top, pitch, rows, { skip = () => false, least = 2.4 } = {}) {
  for (const [i, f] of sides(p).entries()) {
    const half = f.long / 2, n = f.long < least ? 0 : max(1, round(f.long / pitch)), step = f.long / max(1, n), holes = [];
    for (const r of rows) for (let j = 0; j < n; j++) {
      const u = -half + step * (j + 0.5), wide = min(r.wide, step - 0.5);
      if (!skip(f, u, r.y, i)) holes.push(opening(k, f, u, r.y, wide, r.tall, r.rise ? (r.rise * wide) / 2 : 0, r.fill ?? SHADE, r.deep));
    }
    k.wall(m, f, -half, half, base, top, 0, holes);
  }
}
const cornice = (k, p, y, out = 0.22) => k.ledge(TRIM, p, [[0, y - 0.35], [out, y - 0.18], [out, y], [0, y + 0.04]]);

/** A low wall on top, with a back so nobody sees through it. */
function parapet(k, m, p, y, tall) {
  const q = grow(p, -0.3);
  k.s.skin(m, [lift(p, y), lift(p, y + tall)], { cap: false });
  k.s.skin(m, [lift(q, y + tall), lift(q, y)], { cap: false });
  k.s.skin(TRIM, [lift(p, y + tall), lift(q, y + tall)], { cap: false });
}

/** A roof on four corners, counterclockwise. The ridge joins the middles of sides 0-1 and 2-3, each moved in by `hip` meters. */
function roof(k, m, wall, q, y, top, hip, eave = 0) {
  const r = eave ? grow(q, eave) : q, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], a = mid(r[0], r[1]), b = mid(r[2], r[3]);
  const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], up = ([e, n], h) => [e, h, -n];
  const A = up([a[0] + d[0] * hip, a[1] + d[1] * hip], top), B = up([b[0] - d[0] * hip, b[1] - d[1] * hip], top), [c0, c1, c2, c3] = r.map((c) => up(c, y));
  k.s.tri(hip ? m : wall, c0, c1, A);
  k.s.quad(m, c1, c2, B, A);
  k.s.tri(hip ? m : wall, c2, c3, B);
  k.s.quad(m, c3, c0, A, B);
  if (eave) k.lid(TRIM, r, y, true);
}
/** A clock face with its hands at ten past ten. */
function clock(k, f, y, r) {
  k.hoop(DIAL, f, [0, y], [[r, 0.1], [0.01, 0.1]], 24);
  k.hoop(TRIM, f, [0, y], [[r + 0.22, 0], [r + 0.22, 0.18], [r, 0.18], [r, 0.1]], 24);
  for (const [a, l, w] of [[150, 0.55, 0.13], [30, 0.82, 0.09]]) { const t = (a * PI) / 180; k.s.bar(DARK, f.at(0, y, 0.15), f.at(cos(t) * r * l, y + sin(t) * r * l, 0.15), w, 0.05); }
  for (let i = 0; i < 12; i++) { const t = (i * PI) / 6; k.s.bar(DARK, f.at(cos(t) * r * 0.8, y + sin(t) * r * 0.8, 0.12), f.at(cos(t) * r * 0.94, y + sin(t) * r * 0.94, 0.12), 0.08, 0.04); }
}
const square = (x, n, w) => box(x - w / 2, x + w / 2, n - w / 2, n + w / 2);

/** Two floors of Gothic arches: an open arcade below and louvered windows above. */
const GOTHIC = [{ y: 0.35, tall: 3.5, wide: 1.9, rise: 1.35, fill: DARK, deep: 0.9 }, { y: 5.1, tall: 2.7, wide: 1.45, rise: 1.35, fill: LOUVER }];
function gothic(k, p, eave) {
  walls(k, LIMESTONE, p, 0, eave, 3.3, GOTHIC);
  k.ledge(TRIM, p, [[0, 4.3], [0.14, 4.4], [0.14, 4.6], [0, 4.7]]);
  cornice(k, p, eave);
  parapet(k, LIMESTONE, p, eave, 0.9);
  k.lid(GRAY, p, eave + 0.05);
}

function east(k) {
  const { mid, p } = plan("w385175774");
  gothic(k, p, 8.9);
  roof(k, GRAY, LIMESTONE, [[7.6, -27.2], [16.9, -23.4], [-5.2, 28.7], [-14.6, 24.8]], 9.0, 13.1, 4.6);
  return mid;
}

/** A box window of louvers on brackets under a hood of red metal, and the louvered window below it. */
function bay(k, f, wide = 1.75) {
  const h = wide / 2, out = 0.8, y = 5.15, top = 7.4;
  k.block(FRAME, f, -h, h, y, top, -0.2, out);
  const face = sides([f.at(-h, 0, 0), f.at(-h, 0, out), f.at(h, 0, out), f.at(h, 0, 0)].map(([e, , z]) => [e, -z]));
  for (const [i, n] of [[0, 1], [1, 2], [2, 1]]) for (let c = 0; c < n; c++) for (let r = 0; r < 3; r++) {
    const g = face[i], w = g.long / n, u = -g.long / 2 + w * (c + 0.5);
    k.pane(JALOUSIE, g, u - w / 2 + 0.08, u + w / 2 - 0.08, y + 0.12 + r * 0.74, y + 0.76 + r * 0.74, 0.02);
  }
  for (const u of [-h + 0.12, h - 0.12]) k.slab(LIMESTONE, sides([f.at(u, 0, 0), f.at(u, 0, out)].concat([f.at(u + 0.01, 0, 0)]).map(([e, , z]) => [e, -z]))[0], [[-out / 2, 4.1], [out / 2 - 0.1, y], [-out / 2, y]], -0.09, 0.09);
  // The hood leans out from the wall and is open below.
  const g = h + 0.08, A = f.at(-g, 8.55, 0.02), B = f.at(g, 8.55, 0.02), C = f.at(g, top, out + 0.14), D = f.at(-g, top, out + 0.14), E = f.at(-g, top, 0), F = f.at(g, top, 0);
  k.s.quad(HOOD, D, C, B, A); k.s.tri(HOOD, E, D, A); k.s.tri(HOOD, C, F, B); k.s.quad(HOOD, E, F, C, D);
  low(k, f, wide);
}
function low(k, f, wide) {
  const h = wide / 2;
  k.block(FRAME, f, -h - 0.12, h + 0.12, 3.75, 3.95, -0.2, 0.14);
  k.block(LIMESTONE, f, -h - 0.12, h + 0.12, 1, 1.15, -0.2, 0.14);
  k.block(LIMESTONE, f, -0.09, 0.09, 1.15, 3.75, -0.2, 0.1);
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) k.pane(JALOUSIE, f, s > 0 ? 0.09 : -h, s > 0 ? h : -0.09, 1.2 + r * 0.86, 1.98 + r * 0.86, 0.07);
}
/** A black dial with gilt numerals and hands. */
function gilt(k, f, y, r) {
  k.hoop(DARK, f, [0, y], [[r, 0.08], [0.01, 0.08]], 24);
  k.hoop(GILT, f, [0, y], [[r + 0.08, 0], [r + 0.08, 0.12], [r - 0.04, 0.12]], 24);
  for (const [a, l, w] of [[92, 0.5, 0.12], [10, 0.8, 0.09]]) { const t = (a * PI) / 180; k.s.bar(GILT, f.at(0, y, 0.15), f.at(cos(t) * r * l, y + sin(t) * r * l, 0.15), w, 0.05); }
  for (let i = 0; i < 12; i++) { const t = (i * PI) / 6; k.s.bar(GILT, f.at(cos(t) * r * 0.66, y + sin(t) * r * 0.66, 0.11), f.at(cos(t) * r * 0.9, y + sin(t) * r * 0.9, 0.11), 0.11, 0.04); }
}

/** The West Wing. A photo shows its round south end, the open arcade toward the courtyard and the clock tower. */
function west(k) {
  const { mid, p: o } = plan("w385175773"), top = 10.8, deck = 9.6;
  if (o.length !== 18) throw new Error("The West Wing's outline has changed.");
  const near = (x, y) => o.reduce((a, b) => (hypot(a[0] - x, a[1] - y) < hypot(b[0] - x, b[1] - y) ? a : b));
  // The photo shows the tower standing free to the ground, so the part beside it starts behind it. The mapped corners of the south end lie on a circle.
  const M = [-3.05, -25.7], R = 5.8, ring = (a, r = R) => [M[0] + r * cos((a * PI) / 180), M[1] + r * sin((a * PI) / 180)], N = 26, FROM = 183, TO = 354;
  const south = Array.from({ length: N + 1 }, (_, i) => ring(FROM + ((TO - FROM) * i) / N));
  const p = [...south, near(6.4, -26.3), [4.8, -0.3], [10.9, -0.3], near(10.1, 11.1), near(7.8, 11), near(6.7, 27.5), near(1, 31.4), near(-6.1, 31.4), near(-11.4, 27)];
  const lancet = (f, u, y, wide, tall, fill = JALOUSIE) => opening(k, f, u, y, wide, tall, wide * 0.8, fill, 0.2), body = sides(p);
  for (const [i, f] of body.entries()) {
    const h = f.long / 2, holes = [];
    if (i === N) holes.push(...[-0.75, 0.85].map((u) => lancet(f, u, 5.7, 0.75, 1.55)));
    else if (i === N + 1) {
      // Eleven tall pointed arches on slender piers over sloping buttresses.
      const step = 1.95, from = -h + 2;
      for (let j = 0; j < 11; j++) holes.push({ u0: from + j * step + 0.18, u1: from + (j + 1) * step - 0.18, y0: 5, y1: 8.75, deep: 1.1, arch: true, rise: 1.75, side: PALE, fill: (q, d) => k.pane(SHADOW, f, q.u0, q.u1, q.y0, q.y1, d) });
      for (let j = 0; j <= 11; j++) {
        const u = from + j * step;
        k.block(PALE, f, u - 0.22, u + 0.22, 6.85, 7, 0, 0.1);
        k.slab(LIMESTONE, { ...f, at: (d, y, q) => f.at(u - q, y, d) }, [[0, 0], [0, 4.6], [0.15, 4.6], [1.5, 2.3], [1.5, 0]], -0.2, 0.2);
      }
      k.block(PALE, f, -h, h, 4.8, 5, 0, 0.14);
    } else if (i > N + 1) {
      const n = max(1, round(f.long / 3.9)), step = f.long / n;
      if (f.long > 3) for (let j = 0; j < n; j++) { const u = -h + step * (j + 0.5); holes.push(lancet(f, u, 5.4, 1.3, 2.5), { ...opening(k, f, u, 1.2, 1.4, 2.5, 0, JALOUSIE, 0.2) }); }
    }
    k.wall(LIMESTONE, f, -h, h, 0, top, 0, holes);
    // Small blocks carry the parapet.
    k.row(LIMESTONE, f, -h, h, 0.55, 0.3, 9.4, 9.8, 0, 0.16);
  }
  k.ledge(LIMESTONE, p, [[0, 4.72], [0.1, 4.8], [0.1, 4.92], [0, 5]]);
  k.ledge(LIMESTONE, p, [[0, 9.72], [0.18, 9.8], [0.18, top - 0.16], [0.28, top - 0.12], [0.28, top], [-0.3, top], [-0.3, deck]]);
  k.lid(GRAY, p, deck);
  for (const a of [218, 247, 276, 305, 334]) bay(k, sides([ring(a - 5, R * cos((5 * PI) / 180) ** -1), ring(a + 5, R * cos((5 * PI) / 180) ** -1), M])[0]);
  // The stepped buttress at the corner.
  const c = near(6.4, -26.3);
  for (let j = 0; j < 6; j++) k.s.skin(j % 2 ? PALE : LIMESTONE, [lift(box(c[0] - 1.7 + j * 0.05, c[0] + 1.5 - j * 0.26, c[1] - 0.75 + j * 0.11, c[1] + 0.5), j ? 2.4 + j * 0.36 : 0), lift(box(c[0] - 1.7 + j * 0.05, c[0] + 1.5 - j * 0.26, c[1] - 0.75 + j * 0.11, c[1] + 0.5), 2.76 + j * 0.36)]);
  roof(k, GRAY, GRAY, [[-7.4, -19.5], [3.8, -19.5], [4.8, 26], [-9.6, 26]], deck, 12.4, 5);
  tower(k, 8.9, -2.6);
  return mid;
}

/** The clock tower: four stages, three louvered lancets under a pointed hood, battlements and four pinnacles. */
function tower(k, x, n) {
  const at = (w) => square(x, n, w), base = at(4.75), mid = at(4.45), shaft = at(4.15), head = at(4.4);
  const slit = (f, u, y, wide, tall) => opening(k, f, u, y, wide, tall, wide * 0.7, LOUVER, 0.25);
  const stage = (p, y0, y1, holes) => sides(p).forEach((f) => k.wall(LIMESTONE, f, -f.long / 2, f.long / 2, y0, y1, 0, holes(f)));
  stage(base, 0, 5.2, (f) => [slit(f, 0.3, 1.6, 0.55, 1.9)]);
  stage(mid, 5.2, 13.7, (f) => [-0.45, 0.45].flatMap((u) => [slit(f, u, 7.7, 0.5, 1.5), slit(f, u, 11.6, 0.5, 1.7)]));
  stage(shaft, 13.7, 20.2, (f) => [slit(f, -0.75, 14.1, 0.5, 2), slit(f, 0, 14.1, 0.5, 2.6), slit(f, 0.75, 14.1, 0.5, 2)]);
  k.ledge(PALE, base, [[0, 5], [0.1, 5.08], [0.1, 5.2], [-0.15, 5.4]]);
  k.ledge(LIMESTONE, mid, [[0, 13.45], [0.12, 13.55], [0.12, 13.7], [-0.15, 13.9]]);
  for (const f of sides(shaft)) {
    gilt(k, f, 18.9, 2.134 / 2);
    for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((j) => { const t = (j / 8) * 2 - 1; return f.at(t * 1.4, 15.8 + 1.5 * (1 - Math.abs(t) ** 1.7), 0.06); }); k.s.bar(LIMESTONE, a, b, 0.16, 0.14); }
  }
  k.ledge(LIMESTONE, shaft, [[0, 20], [0.125, 20.2], [0.125, 21.2], [-0.2, 21.2], [-0.2, 20.4]]);
  k.lid(GRAY, shaft, 20.4);
  for (const f of sides(head)) for (const u of [-1.15, 0, 1.15]) k.block(LIMESTONE, f, u - 0.33, u + 0.33, 21.2, u ? 21.65 : 21.9, -0.33, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.square(LIMESTONE, x + a * 1.98, n + b * 1.98, [[0.3, 20.1], [0.3, 22.5], [0.36, 22.55], [0.36, 22.7], [0.2, 22.75], [0.02, 23.9]]);
  k.turned(WHITE, x, n, [[0.09, 20.4], [0.05, 27.9]], 6);
}

function cathedral(k) {
  const { mid, p } = plan("w385178249");
  const ROWS = [{ y: 1.6, tall: 3.4, wide: 1.7, rise: 1, fill: LOUVER }, { y: 7, tall: 3.2, wide: 1.7, rise: 1, fill: LOUVER }];
  // The nave, the chancel with its cut corners, and the square part on the north side.
  const nave = [[-29.2, -15.9], [9.8, -16.7], [11.6, 4.6], [-28.7, 6.7]], choir = [[9.9, -11.8], [26.9, -12.3], [29.3, -8.7], [29.3, -4.5], [24.8, -0.3], [11.2, 0.1]], north = [[-12.9, 5.2], [-2.8, 5], [-2.7, 16.6], [-12.7, 16.8]];
  if (p.length !== 14) throw new Error("The cathedral's outline has changed.");
  const clear = (f, u, y) => { const [x, , z] = f.at(u, y, 0.3); return (f.out[1] > 0.8 && x > -14 && x < -1.6 && z < 0) || (f.out[0] > 0.8 && -z < 1.3 && -z > -13); };
  walls(k, CORAL, nave, 0, 12.4, 5, ROWS, { skip: clear });
  cornice(k, nave, 12.4);
  roof(k, GRAY, CORAL, [nave[3], nave[0], nave[1], nave[2]], 12.4, 18.9, 0, 0.25);
  for (const f of sides(nave)) {
    const n = round(f.long / 5), step = f.long / n;
    for (let i = 0; i <= n; i++) { const u = max(0.5, min(f.long - 0.5, i * step)) - f.long / 2; if (clear(f, u, 1)) continue; k.block(CORAL, f, u - 0.5, u + 0.5, 0, 7.4, 0, 1.1); k.block(CORAL, f, u - 0.42, u + 0.42, 7.4, 11, 0, 0.55); }
  }
  walls(k, CORAL, choir, 0, 8.4, 4.2, [{ y: 1.8, tall: 4.6, wide: 1.6, rise: 1, fill: LOUVER }], { skip: (f) => f.out[0] < -0.8 });
  cornice(k, choir, 8.4);
  roof(k, GRAY, CORAL, [[28.6, -10.9], [28.6, -1.6], [9.9, -0.9], [9.9, -11.4]], 8.4, 12.8, 0.01);
  k.lid(GRAY, choir, 8.45);
  walls(k, CORAL, north, 0, 12.4, 5, ROWS, { skip: (f) => f.out[1] < -0.8 });
  cornice(k, north, 12.4);
  k.lid(GRAY, north, 12.45);
  return mid;
}

function synagogue(k) {
  const { mid, p } = plan("w524175845");
  walls(k, PLASTER, p, 0, 8.6, 3.6, [{ y: 1.1, tall: 2.5, wide: 1.3, rise: 1.3, fill: LOUVER }, { y: 5, tall: 2.4, wide: 1.3, rise: 1.3, fill: LOUVER }]);
  cornice(k, p, 8.6);
  parapet(k, PLASTER, p, 8.6, 0.9);
  k.lid(GRAY, p, 8.65);
  // The shorter sides come first, so the ridge runs along the building.
  const q = grow(p, -0.7), long = (i) => hypot(q[(i + 1) % 4][0] - q[i][0], q[(i + 1) % 4][1] - q[i][1]);
  roof(k, COPPER, COPPER, long(0) < long(1) ? q : [...q.slice(1), q[0]], 8.7, 10.6, 4);
  return mid;
}

function guard(k) {
  const { mid } = plan("w729726710");
  // The main block, the lower rooms behind it, and the gallery that was added toward the Savannah.
  const main = [[-7.8, -14.8], [7.4, -15.9], [8.2, 15.4], [-7.1, 16.2]], back = [[-11.2, -14.5], [-7.8, -14.8], [-7.6, -0.4], [-11.2, -0.3]];
  const floor = [[7.4, -15.9], [10.2, -16.2], [11.2, 15.3], [8.2, 15.4]];
  walls(k, PLASTER, main, 0, 6.2, 3.6, [{ y: 0.7, tall: 2.6, wide: 1.4, rise: 0, fill: LOUVER }], {});
  cornice(k, main, 6.2);
  roof(k, GRAY, GRAY, main, 6.2, 8.6, 6, 0.3);
  walls(k, PLASTER, back, 0, 4.2, 3.6, [{ y: 1, tall: 1.8, wide: 1.1, rise: 0, fill: LOUVER }], { skip: (f) => f.out[0] > 0.8 });
  k.lid(GRAY, back, 4.2);
  k.s.skin(TRIM, [lift(floor, 0), lift(floor, 0.35)]);
  const front = sides(floor)[1], n = 10;
  for (let i = 0; i <= n; i++) { const [x, , z] = front.at(-front.long / 2 + 0.3 + (i * (front.long - 0.6)) / n, 0, -0.3); k.s.box(WHITE, x, z, 0.24, 0.24, 0.35, 3.7); }
  k.block(WHITE, front, -front.long / 2, front.long / 2, 3.5, 3.85, -0.5, 0);
  const deep = 2.95, h = front.long / 2 + 0.15;
  k.s.quad(GRAY, front.at(-h, 3.85, 0.2), front.at(h, 3.85, 0.2), front.at(h, 4.7, -deep), front.at(-h, 4.7, -deep));
  k.s.quad(DARK, front.at(h, 3.84, 0.2), front.at(-h, 3.84, 0.2), front.at(-h, 4.69, -deep), front.at(h, 4.69, -deep));
  // The pediment that held the arms of George III, kept plain, with the clock tower behind it.
  const face = sides(main)[1];
  k.block(PLASTER, face, -4, 4, 4.7, 6.6, -1.5, 0.25);
  k.slab(PLASTER, face, [[-4, 6.6], [4, 6.6], [0, 8.8]], -4.5, 0.25);
  for (const s of [-1, 1]) k.s.bar(TRIM, face.at(4.2 * s, 6.6, 0.3), face.at(0, 8.95, 0.3), 0.35, 0.25);
  k.block(TRIM, face, -4.2, 4.2, 6.45, 6.7, 0, 0.45);
  k.block(TRIM, face, -0.8, 0.8, 6.95, 7.9, 0.2, 0.36);
  const t = square(3.4, 0, 4), high = 13.4;
  k.s.skin(BRICK, [lift(t, 5), lift(t, high)], { cap: false });
  for (const f of sides(t)) clock(k, f, 11.6, 0.75);
  cornice(k, t, high);
  k.lid(GRAY, t, high + 0.04);
  return mid;
}

/** Five plain stands: a slope of seats under a flat roof. The design is recent, so nothing more is drawn. */
const STANDS = [["w1271524154", 19.3], ["w1271524129", 14.5], ["w385140851", 10.8], ["w1271524126", 9.5], ["w1271524121", 14.5]];
const OVAL = [13.1053071, -59.6226221], PITCH = [10, -30];
function oval(k) {
  for (const [id, tall] of STANDS) {
    const { p } = plan(id, OVAL), far = p.map(([x, y]) => hypot(x - PITCH[0], y - PITCH[1])), near = min(...far), wide = max(...far) - near;
    const seat = (i) => 1.4 + ((far[i] - near) / wide) * (tall * 0.62 - 1.4), up = p.map(([x, y], i) => [x, seat(i), -y]);
    k.s.skin(SEAT, [lift(p, 0), up], { cap: false });
    // The seats rise with the distance from the pitch, on the same triangles as a flat lid.
    const flat = masonry();
    flat.lid(SEAT, p, 0);
    const list = flat.s.sets.get(SEAT), at = (x, z) => up[p.findIndex((q) => hypot(q[0] - x, q[1] + z) < 1e-6)];
    for (let i = 0; i < list.length; i += 9) k.s.tri(SEAT, at(list[i], list[i + 2]), at(list[i + 3], list[i + 5]), at(list[i + 6], list[i + 8]));
    const slab = grow(p, -0.05);
    k.s.skin(ROOF, [lift(slab, tall - 0.6), lift(slab, tall)], { cap: false });
    k.lid(ROOF, slab, tall);
    k.lid(ROOF, slab, tall - 0.6, true);
    // Plain white walls along the outer half, where the sides face away from the pitch. The photo shows no daylight behind the seats.
    for (const f of sides(p)) {
      if (f.out[0] * (f.mid[0] - PITCH[0]) + f.out[1] * (f.mid[1] - PITCH[1]) < 0) continue;
      for (const d of [0.04, -0.3]) k.pane(STAND, d < 0 ? { ...f, at: (u, y, e) => f.at(-u, y, e) } : f, -f.long / 2, f.long / 2, 0, tall - 0.6, d);
    }
  }
  return OVAL;
}

/** George Washington House: a long hipped block facing east with a porch along its front, a lower wing behind and a small one behind that. */
function washington(k) {
  const { mid } = plan("w729726712");
  const main = [[-1.7, -9.35], [4.2, -9.6], [4.2, 9.5], [-1.7, 9.35]], rear = [[-6.8, -4.4], [-1.7, -4.5], [-1.7, 9.35], [-6.5, 9.25]], wing = [[-13.1, -4.2], [-6.8, -4.4], [-6.7, 3.9], [-12.9, 3.9]];
  const eave = 5.6, X = 6.35, high = [-7.4, -4.9, -1.6, 1.6, 4.9, 7.4], low = [-7.7, -4.8, -2, 2, 4.8, 7.7];
  /** A white sash window with green shutters at its sides, and the hinged one over an upper window. */
  const sash = (f, u, y, wide, tall, hood) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep: 0.12, side: SASH, fill(h, d) {
    k.pane(SHADE, f, h.u0, h.u1, h.y0, h.y1, d);
    for (const t of [0, 1 / 3, 2 / 3, 1]) k.pane(SASH, f, h.u0 + (wide - 0.05) * t, h.u0 + (wide - 0.05) * t + 0.05, h.y0, h.y1, d + 0.02);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) k.pane(SASH, f, h.u0, h.u1, h.y0 + (tall - 0.06) * t, h.y0 + (tall - 0.06) * t + 0.06, d + 0.02);
    const w = hood ? 0.42 : 0.5, down = hood ? h.y0 + tall * 0.42 : h.y1;
    for (const a of [h.u0 - w - 0.04, h.u1 + 0.04]) k.block(GREEN, f, a, a + w, h.y0 - 0.04, down, 0, 0.06);
    if (!hood) return;
    const l = h.u0 - 0.1, r = h.u1 + 0.1, A = [l, h.y1 + 0.12, 0.05], B = [r, h.y1 + 0.12, 0.05], C = [r, h.y1 - 0.5, 0.62], D = [l, h.y1 - 0.5, 0.62];
    k.s.quad(GREEN, f.at(...D), f.at(...C), f.at(...B), f.at(...A));
    k.s.quad(GREEN, f.at(...A), f.at(...B), f.at(...C), f.at(...D));
  } });
  const face = (p, i, top, holes) => { const f = sides(p)[i]; k.wall(OCHRE, f, -f.long / 2, f.long / 2, 0, top, 0, holes(f)); };
  // The front has six windows above, and three on each side of the white door below.
  face(main, 1, eave, (f) => [...high.map((u) => sash(f, u, 3.95, 1, 1.25, true)), ...low.map((u) => sash(f, u, 0.75, 1.1, 1.75)),
    { u0: -0.55, u1: 0.55, y0: 0.2, y1: 2.55, deep: 0.1, side: SASH, fill: (h, d) => { k.pane(SASH, f, h.u0, h.u1, h.y0, h.y1, d); for (const s of [-0.27, 0.27]) k.pane(LOUVER, f, s - 0.16, s + 0.16, 1.3, 2.3, d + 0.02); } }]);
  face(main, 2, eave, (f) => [-1.5, 1.3].flatMap((u) => [sash(f, u, 3.95, 0.9, 1.25, true), sash(f, u, 0.9, 0.9, 1.4, true)]));
  for (const i of [0, 3]) face(main, i, eave, (f) => (i ? [-7.2] : [-1.5, 1.3]).flatMap((u) => [sash(f, u, 3.95, 0.9, 1.25, true), sash(f, u, 0.9, 0.9, 1.4, true)]));
  for (const i of [0, 2, 3]) face(rear, i, eave - 0.3, (f) => (i === 3 ? [-5] : [0]).flatMap((u) => [sash(f, u, 3.8, 0.9, 1.2, true), sash(f, u, 0.9, 0.9, 1.4, true)]));
  for (const i of [0, 2, 3]) face(wing, i, 4.7, (f) => [-1.6, 1.6].flatMap((u) => [sash(f, u, 3.15, 0.8, 1.1, true), sash(f, u, 0.9, 0.8, 1.3, true)]));
  roof(k, SHINGLE, SHINGLE, main, eave, 7.8, 3, 0.3);
  roof(k, SHINGLE, OCHRE, [rear[2], rear[3], rear[0], rear[1]], eave - 0.3, 7.1, 0, 0.2);
  roof(k, SHINGLE, SHINGLE, [wing[3], wing[0], wing[1], wing[2]], 4.7, 6.6, 0, 0.2);
  for (const u of [-9.5, 9.4]) k.s.box(SASH, 4.27, -u * 0.99, 0.12, 0.12, 0.1, eave);
  // The porch: a paved floor, eight round posts, a shingled roof hipped at both ends, and a low pediment over the door.
  const y = 2.75, up = 3.7, S = -9.45, N = 9.45;
  k.s.skin(PAVED, [lift(box(4.2, X + 0.2, S, N), 0), lift(box(4.2, X + 0.2, S, N), 0.18)]);
  for (const n of [-9.25, -6.15, -3.05, -1.02, 1.02, 3.05, 6.15, 9.25]) k.turned(SASH, X - 0.15, n, [[0.17, 0.18], [0.17, 0.3], [0.1, 0.36], [0.09, y - 0.34], [0.16, y - 0.24], [0.16, y - 0.18]], 8);
  for (const [a, b, c, d] of [[X - 0.27, X - 0.03, S + 0.1, N - 0.1], [4.2, X - 0.03, S + 0.1, S + 0.3], [4.2, X - 0.03, N - 0.3, N - 0.1]]) k.s.skin(SASH, [lift(box(a, b, c, d), y - 0.2), lift(box(a, b, c, d), y)]);
  const a = [X + 0.2, y, -S + 0.15], b = [X + 0.2, y, -N - 0.15], c = [4.2, up, -N + 1.9], d = [4.2, up, -S - 1.9], e = [4.2, y, -S + 0.15], g = [4.2, y, -N - 0.15];
  k.s.quad(SHINGLE, a, b, c, d); k.s.tri(SHINGLE, e, a, d); k.s.tri(SHINGLE, b, g, c);
  k.s.quad(SASH, e, g, b, a);
  const f = sides([[X + 0.2, -3], [X + 0.2, 3], [0, 3], [0, -3]])[0], peak = y + 1.15;
  k.slab(BOARD, f, [[-2.9, y], [2.9, y], [0, peak]], -0.3, 0.02);
  k.block(SASH, f, -3.15, 3.15, y - 0.12, y + 0.08, -0.25, 0.14);
  for (const s of [-1, 1]) {
    k.s.bar(SASH, f.at(3.1 * s, y + 0.06, 0.05), f.at(0, peak + 0.06, 0.05), 0.2, 0.2);
    const l = f.at(3.15 * s, y + 0.06, 0.12), t = f.at(0, peak + 0.14, 0.12), v = f.at(0, peak + 0.14, -2.3), w = f.at(3.15 * s, y + 0.06, -0.1);
    s > 0 ? k.s.quad(SHINGLE, l, w, v, t) : k.s.quad(SHINGLE, w, l, t, v);
  }
  return mid;
}

/** The museum's lower ranges, as [height, outline]. */
const RANGES = [
  [6.6, [[13.0836028, -59.6023918], [13.0835151, -59.6023716], [13.0835494, -59.6022434], [13.0836362, -59.6022683]]],
  [5.6, [[13.0836362, -59.6022683], [13.0835494, -59.6022434], [13.0834545, -59.6022166], [13.0834644, -59.6021788], [13.0834545, -59.6021557], [13.0836516, -59.6022120]]],
  [3.2, [[13.0834644, -59.6021788], [13.0834084, -59.6021631], [13.0834997, -59.6018237], [13.0835395, -59.6018357], [13.0834545, -59.6021557]]],
  [5.4, [[13.0830964, -59.6023291], [13.0830720, -59.6024223], [13.0830115, -59.6024048], [13.0830368, -59.6023125], [13.0830006, -59.6023024], [13.0830928, -59.6019593], [13.0831823, -59.6019842], [13.0831462, -59.6021364], [13.0831136, -59.6022581]]],
  [5.0, [[13.0831462, -59.6021364], [13.0831823, -59.6019842], [13.0832737, -59.6020100], [13.0832492, -59.6021096], [13.0832357, -59.6021622]]],
  [4.0, [[13.0832963, -59.6021225], [13.0832492, -59.6021096], [13.0832737, -59.6020100], [13.0832981, -59.6019160], [13.0832881, -59.6019132], [13.0833252, -59.6017749], [13.0833713, -59.6017878], [13.0833333, -59.6019289], [13.0833469, -59.6019335]]],
];
/** Barbados Museum: the west wing of the old military prison, with a brick gatehouse between two floors of wooden galleries. The other ranges are plain. */
function museum(k) {
  const { mid } = plan("w340269759"), wide = METERS * cos((mid[0] * PI) / 180), local = ([a, b]) => [(b - mid[1]) * wide, (a - mid[0]) * METERS];
  const S = local([13.0830964, -59.6023291]), N = local([13.0835829, -59.6024665]), long = hypot(N[0] - S[0], N[1] - S[1]), t = [(N[0] - S[0]) / long, (N[1] - S[1]) / long];
  /** A rectangle `u` meters north along the west front and `v` meters in from it. Its sides are south, east, north and west. */
  const at = (u, v) => [S[0] + t[0] * u + t[1] * v, S[1] + t[1] * u - t[0] * v], rect = (a, b, v0, v1) => [at(a, v0), at(a, v1), at(b, v1), at(b, v0)];
  const C = 21.8, G = 2.8, E = 7.9, A = 9.6, Z = C + G + 10, wallAt = 2.3, eave = 7, deck = 4.55;
  const louver = (f, m, u, y, wide, tall, deep = 0.12) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, deep, side: m, fill(h, d) { k.pane(m, f, h.u0, h.u1, h.y0, h.y1, d); for (const s of [-1, 1]) k.pane(LOUVER, f, u + (s * wide) / 4 - wide * 0.17, u + (s * wide) / 4 + wide * 0.17, y + 0.15, y + tall - 0.15, d + 0.02); } });
  // The gatehouse: a carriage arch right through it, stone corners, a wide louvered window and a pediment.
  const gate = rect(C - G, C + G, -0.15, E), [south, east, north, west] = sides(gate), arch = { u0: -1.75, u1: 1.75, y0: 0, y1: 4.2, deep: 0.5, arch: true, rise: 1, open: true, side: STONE };
  for (const f of [west, east]) {
    k.wall(BUFF, f, -G, G, 0, 7.6, 0, [arch, { u0: -0.88, u1: 0.88, y0: 5.65, y1: 7.25, deep: 0.15, arch: true, rise: 0.25, side: SASH, fill(h, d) { k.pane(SASH, f, h.u0, h.u1, h.y0, h.y1, d); for (const u of [-0.63, -0.21, 0.21, 0.63]) for (const y of [5.75, 6.5]) k.pane(LOUVER, f, u - 0.15, u + 0.15, y, y + 0.62, d + 0.02); } }]);
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) { const w = i < 9 ? 1 : i % 2 ? 0.55 : 0.4, a = s * G, b = s * (G - w); k.block(STONE, f, min(a, b), max(a, b), i * 0.446 + 0.02, (i + 1) * 0.446, 0, i < 9 ? 0.12 : 0.07); }
    for (let i = 0; i < 12; i++) { const [p, q] = [i, i + 1].map((j) => { const a = PI - (PI * j) / 12; return [cos(a), sin(a)]; }); k.slab(STONE, f, [[p[0] * 1.75, 3.2 + p[1]], [q[0] * 1.75, 3.2 + q[1]], [q[0] * 2.2, 3.2 + q[1] * 1.42], [p[0] * 2.2, 3.2 + p[1] * 1.42]].reverse(), 0, 0.1); }
    k.block(STONE, f, -G, G, 4.65, 4.95, 0, 0.13);
    k.block(STONE, f, -1.05, 1.05, 5.5, 5.65, 0, 0.12);
    k.block(STONE, f, -G - 0.2, G + 0.2, 7.45, 7.9, 0, 0.25);
    k.slab(BUFF, f, [[-G, 7.9], [G, 7.9], [0, 9.2]], -0.3, 0);
    for (const s of [-1, 1]) k.s.bar(STONE, f.at((G + 0.2) * s, 7.95, 0.1), f.at(0, 9.27, 0.1), 0.24, 0.3);
    k.hoop(STONE, f, [0, 8.4], [[0.32, 0], [0.32, 0.08], [0.22, 0.08]], 16);
    k.hoop(LOUVER, f, [0, 8.4], [[0.22, 0.05], [0.01, 0.05]], 16);
  }
  for (const f of [south, north]) k.wall(BUFF, f, -f.long / 2, f.long / 2, 0, 7.6, 0);
  // Inside the passage.
  for (const [a, b] of [[C - 1.75, C - 1.95], [C + 1.95, C + 1.75]]) k.s.skin(BUFF, [lift(rect(b, a, 0.3, E - 0.45), 0), lift(rect(b, a, 0.3, E - 0.45), 4.3)], { cap: false });
  k.lid(DARK, rect(C - 1.9, C + 1.9, 0.3, E - 0.45), 4.25, true);
  roof(k, RED, BUFF, rect(C - G - 0.25, C + G + 0.25, -0.35, E + 0.2).map((_, i, q) => q[(i + 1) % 4]), 7.9, 9.4, 0);
  for (const [a, b, s] of [[A, C - G, -1], [C + G, Z, 1]]) {
    // The pink walls behind the galleries, and the wooden galleries themselves.
    const p = rect(a, b, wallAt, E), f = sides(p), mids = (n) => Array.from({ length: n }, (_, i) => -f[3].long / 2 + (f[3].long * (i + 0.5)) / n), near = (u) => -u * s < -f[3].long / 2 + 2.2;
    k.wall(PINK, f[3], -f[3].long / 2, f[3].long / 2, 0, 8, 0, [...mids(4).map((u) => louver(f[3], SASH, u, deck + 0.1, 1, 2)), ...mids(4).flatMap((u, i) => (s > 0 ? i === 3 : i === 0) ? [louver(f[3], SASH, u, 0.8, 1.1, 1.9)] : [{ ...opening(k, f[3], u, 2.75, 0.8, 0.35, 0, DARK, 0.12), side: SASH }, ...(i % 2 ? [] : [louver(f[3], SASH, u, 0.1, 1, 2)])])]);
    k.wall(PINK, f[1], -f[1].long / 2, f[1].long / 2, 0, eave, 0, mids(4).flatMap((u) => [louver(f[1], SASH, u, 1, 1, 1.8), louver(f[1], SASH, u, deck + 0.4, 1, 1.6)]));
    for (const i of [0, 2]) k.wall(PINK, f[i], -f[i].long / 2, f[i].long / 2, 0, eave, 0);
    const g = rect(a, b, 0, wallAt), front = sides(g)[3], h = front.long / 2, n = 5;
    k.s.skin(WOOD, [lift(g, deck - 0.3), lift(g, deck)]); k.lid(WOOD, g, deck - 0.3, true);
    for (let i = 0; i <= n; i++) { const u = -h + 0.1 + ((2 * h - 0.2) * i) / n; k.block(WOOD, front, u - 0.07, u + 0.07, 0, eave, -0.2, -0.04); }
    k.block(WOOD, front, -h, h, eave - 0.2, eave, -0.22, -0.02);
    for (const y of [deck + 0.15, deck + 0.95]) k.block(WOOD, front, -h, h, y, y + 0.08, -0.16, -0.06);
    k.row(WOOD, front, -h, h, 0.22, 0.05, deck + 0.2, deck + 0.97, -0.13, -0.09);
    k.block(WOOD, front, -h, h, 0.85, 0.92, -0.16, -0.08);
    k.s.quad(RED, front.at(-h, eave, 0.25), front.at(h, eave, 0.25), front.at(h, 7.55, -wallAt), front.at(-h, 7.55, -wallAt));
    k.s.quad(WOOD, front.at(h, eave - 0.02, 0.25), front.at(-h, eave - 0.02, 0.25), front.at(-h, 7.53, -wallAt), front.at(h, 7.53, -wallAt));
    // The main roof stands on the wall behind the gallery, which is a little higher than the wall to the yard.
    roof(k, RED, PINK, rect(a, b, wallAt, E + 0.2), 7.55, 8.5, 0);
    k.s.skin(PINK, [lift(p, eave), lift(p, 7.56)], { cap: false });
    const q = rect(C + s * 4 - 0.35, C + s * 4 + 0.35, wallAt + 0.9, wallAt + 1.6); k.s.skin(PLASTER, [lift(q, 7.5), lift(q, 9.4)]);
  }
  // The lower ends of the wing, in the same brick.
  for (const [a, b] of [[0, A], [Z, long]]) { const p = rect(a, b, 0, E); walls(k, BUFF, p, 0, 5, 3.2, [{ y: 1.5, tall: 1.3, wide: 0.9, rise: 0, fill: LOUVER, deep: 0.15 }]); roof(k, RED, BUFF, p, 5, 6.8, 0, 0.2); }
  for (const [tall, o] of RANGES) {
    let p = o.map(local); if (p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) < 0) p = p.reverse();
    walls(k, PLASTER, p, 0, tall, 3.4, [{ y: 1, tall: 1.4, wide: 0.9, rise: 0, fill: LOUVER, deep: 0.15 }]);
    k.lid(GRAY, p, tall);
  }
  return mid;
}

const HEIGHTS = "Google Open Buildings 2.5D Temporal (2023, CC BY 4.0)";
const UNSEEN = "No openly licensed photo could be opened, so windows, trim and colors are estimated.";
const LANDMARKS = [
  { id: "parliament-east-wing", name: "Parliament Buildings", building: "w385175774", draw: east, notes: `Coral limestone in a neo-Gothic style with verandas and louvered windows, as the Barbados National Trust describes it. Roof heights follow ${HEIGHTS}. The stone's color follows a photo of the West Wing. No openly licensed photo shows this wing, so the arches, windows and roof's shape are estimated.` },
  { id: "parliament-west-wing", name: "Parliament Buildings, West Wing", building: "w385175773", draw: west, notes: `A photo by regani (public domain, Wikimedia Commons) shows the round south end with hooded louver windows, the tall arcade toward the courtyard and the clock tower. The Barbados National Trust gives the dials as 7 feet wide. The roof's 12.4 m follows ${HEIGHTS}. No source gives the tower's height: 22 m to the battlements and 28 m with the flagpole are judged from the dials, and the wall's 10.8 m from the photo. The west side, the north end and the part north of the tower are estimated.` },
  { id: "st-michaels-cathedral", name: "Cathedral Church of Saint Michael and All Angels", building: "w385178249", draw: cathedral, notes: `Roof heights follow ${HEIGHTS}. Written sources give it a stout square tower without saying where it stands or how tall it is, so the tower is left out. ${UNSEEN}` },
  { id: "nidhe-israel-synagogue", name: "Nidhe Israel Synagogue", building: "w524175845", draw: synagogue, notes: `Two floors under a copper roof, as the American Jewish Historical Society describes it. The roof's height follows ${HEIGHTS}. ${UNSEEN}` },
  { id: "main-guard", name: "Main Guard", building: "w729726710", draw: guard, notes: `Roof heights follow ${HEIGHTS}, which misses the clock tower. The red brick clock tower and the later gallery are named in written sources. No source gives the tower's height: 13 m is an estimate, as is its place, so it is a plain shaft. The pediment is estimated. The royal arms are a plain block. ${UNSEEN}` },
  { id: "george-washington-house", name: "George Washington House", building: "w729726712", draw: washington, notes: `Two floors on OpenStreetMap's outline. The front was compared with a photo by Jerrye and Roy Klotz (CC BY-SA 3.0, Wikimedia Commons), which shows ochre walls, a hipped shingle roof, six upper windows with hinged green shutters, and a porch on eight posts with a pediment. It faces east, because the outline and the mapped paths fit only that. The roof's height of 7.8 m follows ${HEIGHTS}. The south, west and rear sides are estimated.` },
  { id: "barbados-museum", name: "Barbados Museum", building: "w340269759", draw: museum, notes: `OpenStreetMap's outline of the former military prison. The gatehouse, its arch, the two galleries and the red metal roofs were compared with a photo by Sachiko Haraguchi (CC BY-SA 3.0 IGO, Wikimedia Commons). The front faces west to the car park, and ${HEIGHTS} puts the tallest part, the gatehouse, just south of the wing's middle. Heights follow the same source. UNESCO's document dates the western part to 1853 and the eastern part to 1818. How far the galleries reach, both ends of the wing and all other ranges are estimated.` },
  { id: "kensington-oval", name: "Kensington Oval", building: "w1271524154", replaces: STANDS.slice(1).map(([id]) => id), draw: oval, notes: `Five plain stands on OpenStreetMap's outlines, because the design is recent. Each roof is flat at the height that ${HEIGHTS} gives. A photo by subzi73 (CC BY 2.0, Wikimedia Commons) shows the three southern stands: white roofs, mixed seat colors that look gray from afar, and closed backs. The slope of the seats is estimated. OpenStreetMap maps solar panels on the roofs of all five, which aren't drawn.` },
];

/** The lawn before George Washington House, inside the paths of OpenStreetMap ways 1273957485 and 1273957486. The photo shows it open, while the satellite's greenness put trees on it. */
const LAWN = [[13.081825, -59.606652], [13.082040, -59.606652], [13.082040, -59.606410], [13.081825, -59.606398]];
function clearLawn(folder) {
  const file = join(folder, "trees.bin"), b = readFileSync(file), rows = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), placeFile = join(folder, "place.json"), place = JSON.parse(readFileSync(placeFile, "utf8"));
  const p = project(place.center), ring = LAWN.map(([lat, lon]) => p.to({ lat, lon })), left = [];
  for (let i = 0; i < rows.length; i += 3) if (!inside([rows[i], rows[i + 1]], ring)) left.push(...rows.subarray(i, i + 3));
  const gone = (rows.length - left.length) / 3;
  if (!gone) return;
  writeFileSync(file, Buffer.from(new Int16Array(left).buffer));
  if (place.counts?.trees) { place.counts.trees -= gone; writeFileSync(placeFile, `${JSON.stringify(place, null, 2)}\n`); }
  console.log(`${gone} trees left the lawn of George Washington House.`);
}

const args = process.argv.slice(2), only = process.env.GLB ? args : args.slice(1), folder = process.env.GLB ? undefined : args[0];
if (!process.env.GLB && !folder) throw new Error("Give a place folder, or set GLB to a folder for the .glb files.");
const wrong = only.filter((id) => !LANDMARKS.some((l) => l.id === id));
if (wrong.length) throw new Error(`No landmark is called ${wrong.join(", ")}.`);
const target = process.env.GLB ?? mkdtempSync(join(tmpdir(), "bridgetown-"));
try {
  for (const { draw, ...o } of LANDMARKS) {
    if (only.length && !only.includes(o.id)) continue;
    const k = masonry(), at = draw(k), file = join(target, `${o.id}.glb`);
    writeFileSync(file, k.save());
    if (folder) await addLandmark(folder, file, { ...o, at, by: "gdilla", source: `https://www.openstreetmap.org/way/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "© OpenStreetMap contributors" }, console.log);
    else console.log(file);
    if (folder && o.id === "george-washington-house") clearLawn(folder);
  }
} finally {
  if (!process.env.GLB) rmSync(target, { recursive: true });
}
