// The European Solidarity Centre in Gdańsk, drawn by gdansk.mjs: four long volumes side by side, in plates of rusted steel.
// u is meters along the building toward the east-southeast, v across it toward the shipyard in the north, and y above the square.
// The plan, roofs and wall tops are measured from GUGiK's open surface model. Plates, slits, louvers, the undersides and how far the west ends lean are drawn by eye from openly licensed photos.
import { mix, shape } from "./tools.mjs";

const { PI, cos, hypot, max, min, round, sin } = Math;
const SEAM = "metal #41241b", RED = ["concrete #6f3626", "concrete #733a29", "concrete #6b3324", "concrete #773d2b", "concrete #673123"], ORANGE = ["concrete #8f543b", "concrete #93583f", "concrete #8b5038", "concrete #975c42", "concrete #864c35"], DARKER = ["concrete #552f27", "concrete #51332d", "concrete #5c3429"], INSIDE = "concrete #74402e";
const DARK = "metal #26282a", GLASS = "glass #6f858c", BLUE = "glass #54738c", CLEAR = "glass #42535a", STEEL = "metal #8f9492", LOUVER = "metal #8d9da3", RIB = "metal #3b4043", DUCT = "metal #a9adab", SOLAR = "metal #2b3340", ROOF = "stone #8a877f", GREEN = "paint #6f7f49", STRAW = "paint #98905c", WATER = "metal #6f8580", FOOT = -1, BEAR = (117.23 * PI) / 180;

export function solidarity() {
  const s = shape(), P = ([u, v, y]) => [u * sin(BEAR) - v * cos(BEAR), y, -u * cos(BEAR) - v * sin(BEAR)], line = ([v0, u0], [v1, u1]) => (v) => mix(u0, u1, (v - v0) / (v1 - v0));
  const block = (m, ring, y0, y1) => s.skin(m, [y0, y1].map((y) => ring.map(([u, v]) => P([u, v, y]))), { base: true }), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], bar = (m, a, b, w, h) => s.bar(m, P(a), P(b), w, h);
  let seed = 7; const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** A flat wall between four corners, seen from outside: bottom left, bottom right, top right, top left. `at(x, y, d)` is x meters along its foot, y the height and d meters out. */
  const wall = (bl, br, tr, tl) => {
    const a = P(bl), b = P(br), c = P(tl), e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...n), long = hypot(br[0] - bl[0], br[1] - bl[1]);
    const spot = (t, y, d = 0) => { const L = P([0, 1, 2].map((i) => mix(bl[i], tl[i], (y - bl[2]) / (tl[2] - bl[2])))), R = P([0, 1, 2].map((i) => mix(br[i], tr[i], (y - br[2]) / (tr[2] - br[2])))); return L.map((v, i) => mix(v, R[i], t) + (n[i] / l) * d); };
    return { long, top: tl[2], foot: (t) => mix(bl[2], br[2], t), at: (x, y, d) => spot(x / long, y, d), plain: (m) => s.quad(m, P(bl), P(br), P(tr), P(tl)) };
  };
  const pane = (m, w, x0, x1, y0, y1, d) => s.quad(m, w.at(x0, y0, d), w.at(x1, y0, d), w.at(x1, y1, d), w.at(x0, y1, d));
  /** Rows of steel plates of many lengths, with dark seams between them. Some are darker, and stained below the seams. */
  const plates = (w, tones, { from = 0, to = w.long, dark = 0.1 } = {}) => {
    w.plain(SEAM); const low = min(w.foot(0), w.foot(1)), rows = max(3, round((w.top - low) / 1.72)), high = (w.top - low) / rows;
    for (let j = 0; j < rows; j++) {
      let x = from, group = 0;
      while (x < to - 0.05) {
        let wide = 2.6 + next() * 5.2; if (to - x - wide < 1.6) wide = to - x;
        const y0 = low + j * high, y1 = y0 + high, k = next(); if (k < dark) group = 1 + round(next()); const m = group-- > 0 ? DARKER[round(next() * 2)] : tones[round(next() * 4)];
        const a = x + 0.035, b = x + wide - 0.035, fa = max(y0 + 0.03, w.foot(a / w.long) + 0.03), fb = max(y0 + 0.03, w.foot(b / w.long) + 0.03), t = y1 - 0.03;
        if (t > min(fa, fb) + 0.05) {
          const ca = min(fa, t), cb = min(fb, t); s.quad(m, w.at(a, ca, 0.05), w.at(b, cb, 0.05), w.at(b, t, 0.05), w.at(a, t, 0.05));
          // Stains: short dark streaks that run down from the upper edge of a plate.
          if (next() < 0.25) for (let i = 0; i < 4; i++) { const q = mix(a, b - 0.3, next()), r = 0.06 + next() * 0.14, h = min(t - max(fa, fb), 0.25 + next() * 0.8); if (h > 0.1) s.tri(DARKER[i % 3], w.at(q, t, 0.065), w.at(q + r * 0.5, t - h, 0.065), w.at(q + r, t, 0.065)); }
        }
        x += wide;
      }
    }
  };
  /** Long narrow openings: [from, length, height, tall]. `lit` ones are glazed, and the others are dark cuts with a deep edge. */
  const slits = (w, list, lit) => { for (const [x, long, y, h = 0.5] of list) { pane(lit ? STEEL : SEAM, w, x - 0.07, x + long + 0.07, y - 0.07, y + h + 0.07, 0.075); if (lit) { const n = max(1, round(long / 1.4)); for (let i = 0; i < n; i++) pane(GLASS, w, x + (long / n) * i + 0.05, x + (long / n) * (i + 1) - 0.05, y + 0.04, y + h - 0.04, 0.09); } else pane(DARK, w, x, x + long, y, y + h, 0.09); } };

  const right = line([-34, 44], [11, 53.8]), rear = line([28, -48.3], [11.8, -58.3]), second = line([10.3, -59.2], [-3, -66.9]), third = line([-4.6, -64], [-19, -51.6]), front = line([-20.4, -50.9], [-35, -39]);
  /** One volume. Its west end leans out by `lean` meters over a foot that slopes from y1 on the north side to y0 on the south side. */
  const volume = (left, v0, v1, roof, top, { lean, y0, y1, tones, cuts, lit = true, south = 14, north = 0 }) => {
    const a = left(v0), b = left(v1), c = right(v0), d = right(v1), west = wall([b + lean, v1, y1], [a + lean, v0, y0], [a, v0, top], [b, v1, top]); plates(west, tones); slits(west, cuts, lit);
    // The long sides. Only their western ends can be seen, beside the next volume, so the rest is plain.
    for (const [g, v, l, r, y, seen] of [[-1, v0, a, c, y0, south], [1, v1, b, d, y1, north]]) {
      const k = l + lean + seen, one = g < 0 ? wall([l + lean, v, y], [k, v, y], [k, v, top], [l, v, top]) : wall([k, v, y], [l + lean, v, y], [l, v, top], [k, v, top]), two = g < 0 ? wall([k, v, FOOT], [r, v, FOOT], [r, v, top], [k, v, top]) : wall([r, v, FOOT], [k, v, FOOT], [k, v, top], [r, v, top]);
      seen > 0 ? plates(one, tones) : one.plain(INSIDE); two.plain(INSIDE);
    }
    s.quad(DARK, P([b + lean, v1, y1]), P([b + lean + 13, v1, y1]), P([a + lean + 13, v0, y0]), P([a + lean, v0, y0]));
    s.quad(ROOF, P([a, v0, roof]), P([c - 1, v0, roof]), P([d - 1, v1, roof]), P([b, v1, roof]));
    // The edge of the roof: thick steel along the west and both sides.
    for (const v of [v0, v1 - 0.45]) block(INSIDE, [[left(v), v], [right(v), v], [right(v + 0.45), v + 0.45], [left(v + 0.45), v + 0.45]], roof - 0.2, top - 0.01); block(INSIDE, [[a, v0], [a + 0.6, v0], [b + 0.6, v1], [b, v1]], roof - 0.2, top - 0.01);
  };
  /** The east end of a volume: glass behind a screen of louvers, between two steel walls that stick out. */
  const screen = (v0, v1, top) => {
    for (const v of [v0, v1 - 0.55]) block(ORANGE[2], [[right(v) - 3, v], [right(v) + 0.6, v], [right(v) + 0.6, v + 0.55], [right(v) - 3, v + 0.55]], 1.3, top);
    const a = v0 + 0.6, b = v1 - 0.6, w = wall([right(a) - 1.3, a, FOOT], [right(b) - 1.3, b, FOOT], [right(b) - 1.3, b, top - 0.6], [right(a) - 1.3, a, top - 0.6]); w.plain(GLASS); const n = round(w.long / 1.65), step = w.long / n;
    for (let i = 0; i <= n; i++) { const x = i * step; s.bar(RIB, w.at(x, 4.1, 0.75), w.at(x, top - 0.3, 0.75), 0.13, 0.34); s.bar(RIB, w.at(x, FOOT, 0.05), w.at(x, 4.4, 0.05), 0.1); }
    for (let y = 4.3; y < top - 0.4; y += 0.44) s.bar(LOUVER, w.at(0, y, 1.02), w.at(w.long, y, 1.02), 0.07, 0.27);
    for (const y of [4.2, 9.3, 14.3, top - 0.9]) pane(DARK, w, 0, w.long, y - 0.35, y + 0.35, 0.04); for (const y of [0.4, 2.3]) s.bar(RIB, w.at(0, y, 0.05), w.at(w.long, y, 0.05), 0.09);
  };
  volume(rear, 13.8, 28, 28, 30.1, { lean: 0, y0: 0, y1: 0, tones: DARKER.concat(RED.slice(0, 2)), cuts: [[2, 5, 26.4, 0.7], [9, 6, 25.2, 0.7], [3.5, 4, 21.6, 0.9], [11, 5, 20.2, 0.9], [1.6, 5, 17, 0.9], [9, 4, 15.4, 0.9], [4, 6, 12, 0.9], [12, 4, 10.4, 0.9], [2.4, 4, 7, 0.9], [9.4, 6, 5.6, 0.9]], south: 0, north: 3 });
  volume(second, -3, 11.2, 18.9, 19.8, { lean: 0, y0: 4.8, y1: 0.6, tones: DARKER.concat(RED.slice(0, 2)), cuts: [[2, 4, 16.2, 0.8], [8.6, 4.4, 14.6, 1.1], [3, 5, 11.6, 0.8], [9.4, 4, 9.6, 1.1], [2.4, 4, 6.4, 0.8]], south: 9 });
  volume(third, -18.2, -4.6, 18.9, 19.8, { lean: 4, y0: 1.3, y1: 4.6, tones: RED, cuts: [[4.4, 4.8, 15.3, 0.65], [4.8, 5, 11, 0.7], [8.8, 5.4, 9.3, 0.65]], south: 8 });
  volume(front, -34.2, -20.2, 18.9, 19.8, { lean: 4, y0: 2.7, y1: 2.7, tones: RED, cuts: [[7.4, 9.6, 4.6, 0.75]], south: 6 });
  // Three small vents near the top of the two leaning ends, and lamps under the sloping one.
  for (const [l, v0, v1] of [[third, -18.2, -4.6], [front, -34.2, -20.2]]) { const w = wall([l(v1) + 4, v1, 2], [l(v0) + 4, v0, 2], [l(v0), v0, 19.8], [l(v1), v1, 19.8]); for (const x of [4.8, 6.5, 8.2]) pane(DARK, w, x, x + 0.6, 18.4, 18.65, 0.09); }
  for (let i = 0; i < 8; i++) { const v = mix(-6, -17, i / 7), u = third(v) + 5; block("lamp #ffd9a0", rect(u, u + 0.3, v, v + 0.3), mix(4.1, 1.35, i / 7) - 0.1, mix(4.1, 1.35, i / 7)); }
  // Below the west ends: a dark set-back wall with the way to the parking, and the glazed entrance.
  block(DARKER[1], [[third(-17.8) + 8.5, -17.8], [20, -17.8], [20, 11], [second(11) + 6, 11], [second(-3) + 7, -3]], FOOT, 4.5);
  { const a = -21, b = -33.6, w = wall([front(a) + 6, a, FOOT], [front(b) + 6, b, FOOT], [front(b) + 6, b, 2.75], [front(a) + 6, a, 2.75]); w.plain(CLEAR); const n = 11; for (let i = 0; i <= n; i++) s.bar(RIB, w.at((w.long / n) * i, FOOT, 0.04), w.at((w.long / n) * i, 2.7, 0.04), 0.12); s.bar(RIB, w.at(0, 2.15, 0.04), w.at(w.long, 2.15, 0.04), 0.12); for (const x of [0.4, w.long - 1.6]) { const z = wall([front(a) + 5, a, FOOT], [front(b) + 5, b, FOOT], [front(b) + 5, b, 2.75], [front(a) + 5, a, 2.75]); pane(RED[1], z, x, x + 1.2, FOOT, 2.7, 0); } }
  screen(13.8, 28, 30.1); screen(-3, 11.2, 19.8); screen(-18.2, -4.6, 19.8); screen(-34.2, -20.2, 19.8);
  // The dark joints between the volumes. Their east ends are glazed, with thin lines across.
  for (const [left, v0, v1, y] of [[rear, 11.1, 13.9, 28], [third, -4.7, -2.9, 18.8], [front, -20.3, -18.1, 18.8]]) {
    block(DARK, [[left(v0) + 8, v0], [right(v0) - 1.6, v0], [right(v1) - 1.6, v1], [left(v1) + 8, v1]], FOOT, y); const w = wall([right(v0) - 1.5, v0, FOOT], [right(v1) - 1.5, v1, FOOT], [right(v1) - 1.5, v1, y], [right(v0) - 1.5, v0, y]); w.plain(BLUE); for (let q = 1; q < y; q += 1.05) s.bar(RIB, w.at(0, q, 0.03), w.at(w.long, q, 0.03), 0.06);
  }

  // The front toward the square, in two parts. The western one is darker, and its west edge leans like the ends behind it.
  const f0 = wall([-31, -39.4, 2.6], [-3, -39.4, 2.6], [-4, -39.4, 19.8], [-34.6, -39.4, 19.8]); plates(f0, RED, { dark: 0.13 }); slits(f0, [[2.4, 3, 16.6], [5.6, 6.6, 9.4], [15.4, 3.7, 16.2], [17.7, 4.8, 15.5], [16, 4.3, 6.4, 0.6], [21.4, 4.4, 6.1, 0.6]], true);
  wall([-3, -39.4, 2.6], [-3, -34.1, 2.6], [-4, -34.1, 19.8], [-4, -39.4, 19.8]).plain(RED[0]); s.quad(DARK, P([-31, -39.4, 2.6]), P([-31, -34.1, 2.6]), P([-3, -34.1, 2.6]), P([-3, -39.4, 2.6])); block(INSIDE, rect(-34.6, -4, -39.4, -38.9), 18.7, 19.79);
  // Its west end is closed by dark louvers.
  { const w = wall([-32, -34.2, 2.6], [-31.6, -39, 2.6], [-35.2, -39, 19.6], [-35.6, -34.2, 19.6]); w.plain(CLEAR); for (let y = 2.9; y < 19.5; y += 0.42) s.bar(DARK, w.at(0, y, 0.2), w.at(w.long, y, 0.2), 0.08, 0.24); for (const x of [0.1, w.long / 2, w.long - 0.1]) s.bar(RIB, w.at(x, 2.6, 0.1), w.at(x, 19.5, 0.1), 0.14); }
  { const w = wall([-30, -38.2, FOOT], [-4, -38.2, FOOT], [-4, -38.2, 2.6], [-30, -38.2, 2.6]); w.plain(CLEAR); for (let x = 0; x <= 26; x += 1.3) s.bar(RIB, w.at(x, FOOT, 0.04), w.at(x, 2.6, 0.04), 0.1); for (const x of [10, 11.4, 19, 20.4]) pane(DARK, w, x, x + 0.9, FOOT, 1.6, 0.05); }
  // The eastern one is paler. It leans back and hangs over the water, with a lower step beside the joint.
  const lean = (y) => -39.1 + ((y - 1.6) * 2.2) / 18.2, slab = (u0, u1, top) => { const w = wall([u0, lean(1.6), 1.6], [u1, lean(1.6), 1.6], [u1, lean(top), top], [u0, lean(top), top]); plates(w, ORANGE, { dark: 0.09 }); wall([u1, lean(1.6), 1.6], [u1, -34.1, 1.6], [u1, -34.1, top], [u1, lean(top), top]).plain(ORANGE[2]); wall([u0, -34.1, 1.6], [u0, lean(1.6), 1.6], [u0, lean(top), top], [u0, -34.1, top]).plain(ORANGE[4]); block(INSIDE, rect(u0, u1, lean(top), lean(top) + 0.5), top - 1.1, top - 0.01); s.quad(DARK, P([u0, lean(1.6), 1.6]), P([u0, -34.1, 1.6]), P([u1, -34.1, 1.6]), P([u1, lean(1.6), 1.6])); return w; };
  const f1 = slab(8.3, 43.6, 19.8), f2 = slab(-0.3, 8.3, 11.1); s.quad(ROOF, P([-0.3, lean(11.1), 10.9]), P([8.3, lean(11.1), 10.9]), P([8.3, -34.1, 10.9]), P([-0.3, -34.1, 10.9]));
  slits(f1, [[13.4, 4.2, 16.5], [17.7, 3.5, 15.1], [27, 5.5, 17, 0.6], [33.1, 5.7, 17.3, 0.6], [35.9, 3.5, 15.8], [9.8, 5.5, 13.1, 0.6], [22, 5.6, 9.4], [31, 5.4, 10], [10.6, 4.3, 7.7], [20.9, 2.8, 5, 0.42], [31.3, 2.9, 5.4, 0.42], [21.6, 2.2, 1.7, 2.9], [35.6, 3.2, 1.7, 3.2]].map(([u, ...r]) => [u - 8.3, ...r])); slits(f2, [[5.8 + 0.3, 2.2, 7.7]]);
  // Between the two parts: a big window in a dark frame, over the step.
  block(BLUE, rect(-3.6, 8.3, -35.2, -34.1), 2, 16); { const w = wall([-3.6, -35.2, 2], [8.3, -35.2, 2], [8.3, -35.2, 16], [-3.6, -35.2, 16]); for (let x = 0; x <= 11.9; x += 1.98) s.bar(RIB, w.at(x, 2, 0.03), w.at(x, 16, 0.03), 0.12); for (const y of [4.5, 7, 9.5, 12, 14]) s.bar(RIB, w.at(0, y, 0.03), w.at(w.long, y, 0.03), 0.1); plates(wall([-4, -35.25, 16], [8.3, -35.25, 16], [8.3, -35.25, 19.8], [-4, -35.25, 19.8]), RED); }
  // The shallow water under it, stone feet, and the footbridges to the two doors.
  block("stone #9a9b95", rect(-2, 47, -46.5, -33), FOOT - 1, 0.02); block(WATER, rect(-1.4, 46.4, -46, -33.4), 0, 0.08); for (let u = 1; u < 43; u += 4.6) block("stone #6e6f6b", rect(u, u + 0.5, -38, -34.1), FOOT, 1.65); block(DARK, rect(0.5, 42.5, -36.4, -34.1), FOOT, 1.62);
  for (const u of [22.7, 37.2]) { block(STEEL, rect(u - 1.2, u + 1.2, -41, -39), 1.4, 1.6); for (let i = 0; i < 8; i++) block(STEEL, rect(u - 1.2, u + 1.2, -41.4 - i * 0.42, -41 - i * 0.42), 1.2 - i * 0.18, 1.42 - i * 0.18); for (const g of [-1.2, 1.2]) { bar(RIB, [u + g, -39.2, 2.6], [u + g, -41, 2.6], 0.06); bar(RIB, [u + g, -41, 2.6], [u + g, -44.4, 1.1], 0.06); for (let i = 0; i < 6; i++) { const v = -39.3 - i, y = v > -41 ? 1.5 : 1.5 + (v + 41) * 0.43; bar(RIB, [u + g, v, y], [u + g, v, y + 1.05], 0.05); } } }

  block(INSIDE, [[-59.3, 10.6], [54.4, 10.6], [54.6, 11.2], [-58.9, 11.2]], FOOT, 30.09);
  // The high wall that looks over the front roofs, with its windows.
  const back = wall([-57.5, 10.55, 18.9], [54.4, 10.55, 18.9], [54.4, 10.55, 30.1], [-57.5, 10.55, 30.1]); plates(back, RED, { dark: 0.13 }); const on = (list) => list.map(([u, ...r]) => [u + 57.5, ...r]); slits(back, on([[-46, 4, 28, 0.6], [-41, 4, 27.4, 0.6], [2, 5, 26.6, 0.6], [-13, 5, 27.6, 1], [20, 9, 26.8, 0.8], [33, 6, 26.8, 0.8]]), true);
  for (const [u0, u1, y0, y1] of [[-37, -28, 19.2, 22.2], [-26, -17, 19.2, 22.2], [-15, -4, 19.2, 22], [0, 8, 19.2, 26], [37, 47, 19.2, 22.2]]) { const a = u0 + 57.5, b = u1 + 57.5; pane(RIB, back, a, b, y0, y1, 0.08); const n = round((b - a) / 2), m = round((y1 - y0) / 1.5); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) pane(BLUE, back, a + ((b - a) / n) * i + 0.06, a + ((b - a) / n) * (i + 1) - 0.06, y0 + ((y1 - y0) / m) * j + 0.06, y0 + ((y1 - y0) / m) * (j + 1) - 0.06, 0.1); }

  // The side toward the shipyard: three towers, and low terraces with grass between them.
  const north = (u0, u1, v, y0, y1) => wall([u1, v, y0], [u0, v, y0], [u0, v, y1], [u1, v, y1]);
  for (const [u0, u1, top] of [[-46, -34.6, 30.4], [-5.5, 6.4, 29.2], [35, 47, 30.4]]) { block(INSIDE, rect(u0, u1, 27.9, 31.9), FOOT, top); plates(north(u0, u1, 31.95, FOOT, top), RED); plates(wall([u0 - 0.03, 31.9, FOOT], [u0 - 0.03, 28, FOOT], [u0 - 0.03, 28, top], [u0 - 0.03, 31.9, top]), RED); plates(wall([u1 + 0.03, 28, FOOT], [u1 + 0.03, 31.9, FOOT], [u1 + 0.03, 31.9, top], [u1 + 0.03, 28, top]), RED); }
  for (const [u0, u1] of [[-34.6, -5.5], [6.4, 35], [47, 56]]) {
    const w = north(u0, u1, 28.03, 6, 30.1); plates(w, RED, { dark: 0.13 }); if (u1 > 50) continue;
    block(INSIDE, rect(u0, u1, 27.9, 31.9), FOOT, 6.6); plates(north(u0, u1, 31.95, FOOT, 6.6), RED); block(GREEN, rect(u0 + 0.8, u1 - 0.8, 28.5, 31.2), 6.5, 6.9); slits(w, [[1.4, w.long - 3, 22.6, 1.5], [2, w.long - 6, 9.6, 1.4]], true);
    for (const k of [0.14, 0.42, 0.72]) { const a = mix(u0, u1, k), b = a + 5; block(RED[1], rect(a, b, 27.9, 29.4), 14.6, 19.2); const z = north(a, b, 29.42, 14.6, 19.2); pane(RIB, z, 0.4, 4.6, 15, 18.8, 0.03); for (const x of [0.5, 2.55]) pane(BLUE, z, x, x + 1.95, 15.1, 18.7, 0.05); }
  }
  for (const u of [-39.5, 38.5]) for (const k of [0, 2.2]) block(DARK, rect(u + k, u + k + 1.6, 29, 30.8), 30.4, 32.2);

  // On the roofs: the plant room, the wall between the two terraces, steel frames over the machines, ducts, solar panels and grass.
  block(DARK, rect(-3.2, 4, 11.4, 26), 28, 31.2); block(DARK, rect(-3.2, 4, 11.4, 18.4), 31.2, 33.1); block(INSIDE, rect(-21.4, -20.8, 11.2, 27.4), 28, 30.1);
  for (const [u0, u1] of [[-19, -5], [6, 52]]) for (let u = u0; u < u1; u += 6.6) block(INSIDE, rect(u, u + 0.7, 26.6, 27.6), 28, 30.1);
  for (const [u0, u1, v0, v1] of [[-52, -37, -0.8, 9.6], [-51, -37, -16.6, -5.6], [16.4, 34.6, -0.8, 9.6], [16.4, 34.6, -16.6, -5.2], [16.4, 34.8, -32.2, -21.4]]) {
    for (let u = u0; u <= u1 + 0.1; u += (u1 - u0) / 6) { bar(RIB, [u, v0, 23.3], [u, v1, 23.3], 0.2); for (const v of [v0, v1]) bar(RIB, [u, v, 18.9], [u, v, 23.3], 0.18); }
    for (let v = v0; v <= v1 + 0.1; v += (v1 - v0) / 12) bar(STEEL, [u0, v, 23.45], [u1, v, 23.45], 0.07);
    for (const [k, h] of [[0.12, 21.6], [0.55, 20.9]]) { const v = mix(v0, v1, k), z = v + (v1 - v0) * 0.33; block(DUCT, rect(u0 + 2, u1 - 2, v, z), 18.9, h); for (let u = u0 + 3.6; u < u1 - 2; u += 1.8) block(STEEL, rect(u, u + 0.12, v - 0.06, z + 0.06), 18.9, h + 0.06); }
  }
  for (const u of [11.4, 13.6]) { block(DUCT, rect(u, u + 1.8, -29, 9), 19.9, 22.1); for (let v = -28; v < 9; v += 1.8) block(STEEL, rect(u - 0.06, u + 1.86, v, v + 0.12), 19.85, 22.16); }
  for (const [u0, u1, v0, v1] of [[-46, 9, -1, 0.6], [-34, 9, -17.4, -15.4], [18, 42, -19.9, -18.4], [-32, 8, -33.4, -31.6], [-34.4, -4.6, -38.8, -34.6], [10, 42, -36.6, -34.4], [-14, -5, -31, -22], [-10, 0, -15, -6]]) { block(SOLAR, rect(u0, u1, v0, v1), 18.7, 20.02); for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / round((u1 - u0) / 2.2)) block(STEEL, rect(u - 0.06, u + 0.06, v0, v1), 20, 20.1); for (let v = v0 + 0.3; v < v1; v += 0.42) block("metal #1c222b", rect(u0, u1, v, v + 0.14), 20, 20.06); }
  for (const [u0, u1, v0, v1, y] of [[-36, -16, -30, -22, 18.9], [-4, 8, -30, -22, 18.9], [-34, -13, -14, -6, 18.9], [-34, -6, 2, 9, 18.9], [36.5, 43, -14, -6, 18.9], [36.5, 46, 2, 9, 18.9], [7, 20, 17.5, 25.5, 28], [22, 34, 17.5, 25.5, 28], [36, 49, 17.5, 25.5, 28], [-19, -5, 17.5, 25.5, 28]]) { block(GREEN, rect(u0, u1, v0, v1), y - 0.1, y + 0.25); for (let i = 0; i < 4; i++) { const u = mix(u0, u1 - 3, next()), v = mix(v0, v1 - 2, next()); block(STRAW, rect(u, u + 2 + next() * (u1 - u - 2) * 0.5, v, v + 1.6), y + 0.2, y + 0.45); } }
  return s;
}
