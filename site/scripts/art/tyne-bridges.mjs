// The bridges between Newcastle and Gateshead, drawn for the map: the Tyne Bridge, the High Level Bridge, the Swing Bridge, King Edward VII Bridge, the Metro bridge and the Millennium Bridge.
// Usage, from the main folder: node site/scripts/art/tyne-bridges.mjs places/gb/newcastle-and-gateshead [tyne|high-level|swing|king-edward|metro|millennium]
// Decks, arches, girders, towers and piers are measured from the Environment Agency's 1 m laser scan, and piers under a deck stand where OpenStreetMap has them.
// Panels, bracing, parapets, lamps and colors are read from open photos on Wikimedia Commons and Geograph. The two newest bridges are plain shapes on purpose.
import { between, frame, lowest, pieces, put, rect, ring } from "./tyne-kit.mjs";

const { PI, abs, cos, max, min, sign, sin, sqrt } = Math, place = process.argv[2] ?? "places/gb/newcastle-and-gateshead", LOW = lowest(place);
const TARMAC = "stone #57585a", BALLAST = "stone #776f66";
/** The line a street follows over a bridge, for the map: [lat, lon, height above the map's lowest ground]. `spots` are [u, v, height]. */
const road = (b, spots, width, [from, to], v = 0) => ({ height: +(b.zero + 0.2 - LOW).toFixed(2), width, ends: [b.spot(from, v), b.spot(to, v)], along: spots.map(([u, w, y]) => [...b.spot(u, w), +(y - LOW).toFixed(2)]) });

const BRIDGES = {
  /** The steel arch of 1928. Its two trusses rise through the deck, between two pairs of granite towers. */
  tyne() {
    const GREEN = "paint #35796b", DEEP = "paint #2a6257", GRANITE = "ashlar #b9ab90", TRIM = "stone #c3b69d", DARK = "stone #8f836d", LAMP = "lamp #f3ead2", DOOR = "paint #3a3a36";
    const deck = between([[-130, 28.6], [-80, 29.3], [-60, 29.6], [-30, 30.05], [0, 30.5], [30, 30.9], [90, 31.05], [150, 30.9], [180, 30.6], [210, 30.25], [240, 29.9], [272, 29.4]]), b = frame({ from: [54.968664, -1.606757], facing: -59.557, middle: 90.6, zero: deck(90.6) - 0.2 }), { box, long, rod, bar, stack, flat } = b;
    // The arch, from the scan: two curves, 24 panels and a truss on each side of the road.
    const MID = 90.6, STEP = 6.742, N = 24, SIDES = [6.75, -7.65], at = (i) => MID + (i - N / 2) * STEP, top = (u) => 61.6 - 0.0081 * (u - MID) ** 2, low = (u) => 54.6 - 0.0076 * (u - MID) ** 2, H = 0.78;
    for (const v of SIDES) {
      const w = sign(v), nodes = Array.from({ length: N + 1 }, (_, i) => at(i));
      for (let i = 0; i < N; i++) {
        const [p, q] = [nodes[i], nodes[i + 1]], left = i < N / 2;
        rod(GREEN, [p, v, top(p)], [q, v, top(q)], H, 0.85); rod(GREEN, [p, v, low(p)], [q, v, low(q)], H, 0.85);
        // Plates that stick out along both chords
        for (const y of [top, low]) rod(DEEP, [p, v, y(p) + 0.46], [q, v, y(q) + 0.46], H + 0.22, 0.09);
        // One diagonal in each panel, down toward the middle of the river
        rod(GREEN, left ? [p, v, top(p)] : [q, v, top(q)], left ? [q, v, low(q)] : [p, v, low(p)], 0.46, 0.5);
      }
      nodes.forEach((u, i) => {
        // Posts stand square to the curve, so the feet lean inward a little.
        rod(GREEN, [u, v, low(u)], [u, v, top(u)], 0.5, 0.55);
        const y = deck(u); if (i === 0 || i === N) return;
        if (low(u) > y + 1) rod(GREEN, [u, v, y - 1], [u, v, low(u)], 0.2, 0.3); else if (top(u) < y - 2) rod(GREEN, [u, v, top(u)], [u, v, y - 1.4], 0.42, 0.5);
        for (const yy of [top(u), low(u)]) box(DEEP, u - 0.75, u + 0.75, v - 0.44, v + 0.44, yy - 0.7, yy + 0.6);
      });
      // The feet: both curves meet on a steel shoe over a granite block.
      for (const [u, k] of [[at(0), -1], [at(N), 1]]) { stack(DEEP, [[rect(u - 1.6, u + 1.6, v - 0.7, v + 0.7), 4.6], [rect(u - 0.9, u + 0.9, v - 0.6, v + 0.6), 8.9]]); stack(GRANITE, [[rect(u - 3.2, u + 3.2, v - 2, v + 2), 0], [rect(u - 2.6, u + 2.6, v - 1.7, v + 1.7), 4.8]]); }
    }
    // Bracing between the trusses, left open where the road comes through.
    const [L, R] = [SIDES[0], SIDES[1]], blocked = (y, u) => y > deck(u) - 2.2 && y < deck(u) + 6.2;
    for (let i = 1; i < N; i++) { const u = at(i); for (const [y, k] of [[top, 0.5], [low, 0.44]]) if (!blocked(y(u), u)) { rod(GREEN, [u, L, y(u)], [u, R, y(u)], k, k); if (y === top && top(u) - low(u) > 4 && !blocked(low(u), u)) for (const [v, z] of [[L, R], [R, L]]) rod(GREEN, [u, v, top(u)], [u, z, low(u)], 0.2, 0.24); } }
    for (let i = 0; i < N; i++) { const [p, q] = [at(i), at(i + 1)]; for (const y of [top, low]) if (!blocked(y(p), p) && !blocked(y(q), q)) for (const [v, z] of [[L, R], [R, L]]) rod(DEEP, [p, v, y(p) - 0.1], [q, z, y(q) - 0.1], 0.3, 0.26); }
    // The deck: a deep girder on each edge, a dark underside with cross beams, footways outside the trusses and a panelled parapet.
    const [E, W] = [8.7, -9.7], FROM = -128, TO = 270, soffit = (u) => deck(u) - 1.55;
    long(DEEP, FROM, TO, W + 0.3, E - 0.3, (u) => deck(u) - 1.65, (u) => deck(u) - 0.35, 15);
    for (const [a, c] of pieces(FROM, TO, 6.742)) box(DEEP, a - 0.2, a + 0.2, W + 0.4, E - 0.4, (u) => deck(u) - 2.5, soffit, { ends: true });
    for (const v of [-5.6, -2, 1.6, 5.2]) long(DEEP, FROM, TO, v - 0.15, v + 0.15, (u) => deck(u) - 2.2, soffit, 15);
    for (const [v, w] of [[E, 1], [W, -1]]) {
      const [p, q] = [v - w * 0.35, v].sort((x, y) => x - y), edge = (o, i) => [v + w * o, v - w * i].sort((x, y) => x - y);
      long(GREEN, FROM, TO, p, q, (u) => deck(u) - 2.45, (u) => deck(u) + 0.1, 15); long(DEEP, FROM, TO, ...edge(0.22, 0.4), (u) => deck(u) - 0.05, (u) => deck(u) + 0.17, 15); long(DEEP, FROM, TO, ...edge(0.16, 0.3), (u) => deck(u) - 2.55, (u) => deck(u) - 2.4, 15);
      // Footways, a hand higher than the road
      long("stone #8d8b86", FROM, TO, ...[v - w * 0.3, (w > 0 ? SIDES[0] : SIDES[1]) - w * 0.55].sort((x, y) => x - y), (u) => deck(u) - 0.4, (u) => deck(u) + 0.1, 15);
      long(GREEN, FROM, TO, ...edge(0.1, 0.12), (u) => deck(u) + 1.22, (u) => deck(u) + 1.36, 15);
      long(GREEN, FROM, TO, ...edge(0.02, 0.05), (u) => deck(u) + 0.15, (u) => deck(u) + 0.42, 15); long(GREEN, FROM, TO, ...edge(0.02, 0.05), (u) => deck(u) + 1, (u) => deck(u) + 1.24, 15);
      for (const [a, c] of pieces(FROM, TO, STEP / 2)) {
        box(GREEN, a - 0.24, a + 0.24, ...edge(0.1, 0.12), (u) => deck(u) + 0.1, (u) => deck(u) + 1.3);
        for (const [m, n] of pieces(a + 0.5, c - 0.5, 0.42)) box(GREEN, m + 0.1, n - 0.1, ...edge(0, 0.03), (u) => deck(u) + 0.4, (u) => deck(u) + 1.02, { under: false });
      }
      // Lamps with three lanterns on the parapet
      for (const u of [-112, -85, -58, -31, 23.2, 56.9, 90.6, 124.3, 158, 212, 240, 266]) {
        const y = deck(u) + 1.3, c = v - w * 0.05; stack(DEEP, [[rect(u - 0.3, u + 0.3, c - 0.24, c + 0.24), y - 1.3], [rect(u - 0.26, u + 0.26, c - 0.2, c + 0.2), y + 0.35]]); stack(DEEP, [[ring(u, c, 0.13, 6), y + 0.3], [ring(u, c, 0.07, 6), y + 4.6]]);
        bar(DEEP, [u - 0.75, c, y + 3.1], [u + 0.75, c, y + 3.1], 0.08); for (const [o, h] of [[-0.75, 3.1], [0.75, 3.1], [0, 4.5]]) { stack(LAMP, [[ring(u + o, c, 0.12, 6), y + h], [ring(u + o, c, 0.2, 6), y + h + 0.5]]); stack(DEEP, [[ring(u + o, c, 0.24, 6), y + h + 0.5], [ring(u + o, c, 0.03, 6), y + h + 0.8]]); }
      }
    }
    // Low walls between the road and the trusses
    for (const v of SIDES) long(GREEN, -6, 187, v - sign(v) * 0.75 - 0.08, v - sign(v) * 0.75 + 0.08, (u) => deck(u), (u) => deck(u) + 0.55, 15);
    // Columns under the approaches: pairs of steel posts with a beam across. The hill rises to the deck in Gateshead.
    for (const [u, foot] of [[-29, 4.6], [-52, 5], [-75, 6], [-98, 7.5], [208, 13.5], [229, 16.8], [250, 19]]) { for (const v of [6.2, -7.2]) { rod(GREEN, [u, v, foot - 1.5], [u, v, deck(u) - 2.2], 0.9, 0.9); box(TRIM, u - 1.1, u + 1.1, v - 1.1, v + 1.1, foot - 2, foot + 0.7); } box(GREEN, u - 0.4, u + 0.4, W + 0.5, E - 0.5, deck(u) - 3.4, deck(u) - 2); for (const [p, q] of [[6.2, -7.2], [-7.2, 6.2]]) rod(DEEP, [u, p, foot + 1], [u, q, deck(u) - 3.6], 0.28); }
    // The granite towers: a block under the road and a tower on each side of it.
    for (const [a, c, foot] of [[-6, 5, 1], [175.6, 186.6, 1]]) {
      const y = deck((a + c) / 2);
      box(GRANITE, a + 0.7, c - 0.7, W + 0.2, E - 0.2, foot, y - 2.4); box(TRIM, a + 0.4, c - 0.4, W + 0.1, E - 0.1, y - 3.5, y - 2.5);
      for (const [p, q, w] of [[E, 14.4, 1], [-15.5, W, -1]]) {
        const r = (o) => rect(a, c, p, q, o), H1 = 42.5;
        stack(GRANITE, [[r(1.1), foot], [r(1), 8.4], [r(0.55), 9]], false); stack(TRIM, [[r(0.6), 8.8], [r(0.6), 9.6], [r(0.25), 10]], false);
        stack(GRANITE, [[r(0.25), 9.8], [r(0.15), y - 2.8]], false); stack(TRIM, [[r(0.15), y - 2.8], [r(0.55), y - 2.2], [r(0.55), y - 1.3], [r(0.1), y - 0.9]], false);
        stack(GRANITE, [[r(0.05), y - 1], [r(-0.1), H1 - 3.6]], false); stack(TRIM, [[r(-0.1), H1 - 3.6], [r(0.22), H1 - 3.3], [r(0.22), H1 - 2.9], [r(-0.05), H1 - 2.7]], false);
        stack(GRANITE, [[r(-0.12), H1 - 2.8], [r(-0.12), H1 - 0.9]], false); stack(TRIM, [[r(-0.12), H1 - 0.9], [r(0.2), H1 - 0.7], [r(0.2), H1 - 0.35], [r(-0.3), H1 - 0.2]], false); stack(GRANITE, [[r(-0.9), H1 - 0.3], [r(-0.9), H1]], true); b.lid(DARK, r(-0.3), H1 - 0.2);
        // Narrow windows high up, in threes, and slits below
        const face = (u, v, y0, y1, half, dir) => (dir[0] ? flat(DOOR, [[u, v - half, y0], [u, v + half, y0], [u, v + half, y1], [u, v - half, y1]], dir) : flat(DOOR, [[u - half, v, y0], [u + half, v, y0], [u + half, v, y1], [u - half, v, y1]], dir));
        const [mu, mv] = [(a + c) / 2, (p + q) / 2], out = w > 0 ? q : p, inn = w > 0 ? p : q;
        for (const o of [-1.5, 0, 1.5]) { for (const [u, d] of [[a, -1], [c, 1]]) face(u + d * 0.02, mv + o, H1 - 6, H1 - 4.2, 0.35, [d, 0, 0]); face(mu + o * 1.3, out + w * 0.02, H1 - 6, H1 - 4.2, 0.4, [0, w, 0]); face(mu + o * 1.3, inn - w * 0.02, H1 - 6, H1 - 4.2, 0.4, [0, -w, 0]); }
        for (const z of [13, 17.5, 22]) { face(mu, out + w * 0.27, z, z + 2.2, 0.45, [0, w, 0]); for (const [u, d] of [[a, -1], [c, 1]]) face(u + d * 0.27, mv, z, z + 2.2, 0.4, [d, 0, 0]); }
        face(mu, inn - w * 0.09, y + 0.1, y + 3.1, 0.9, [0, -w, 0]);
      }
    }
    return [b, { id: "tyne-bridge", name: "Tyne Bridge", building: "w444370393", replaces: ["w184492600", "w444370394"], road: road(b, [-135, -128, -100, -80, -60, -30, 0, 30, 90, 150, 180, 210, 240, 272, 280].map((u) => [u, -0.5, deck(u)]), 19, [-128, 270], -0.5), notes: "The arch, the deck, the towers and their heights are measured from the scan. The 24 panels, the bracing, the parapet, the lamps, the windows in the towers and the columns under the approaches are read from open photos, and their sizes are estimated." }];
  },
  /** Robert Stephenson's two decks of 1849: trains above, and a road between iron ribs below. */
  "high-level"() {
    const IRON = "paint #c2b496", SHADE = "paint #8d8269", STONE = "ashlar #a48c67", TRIM = "stone #b59d77", DARK = "ashlar #7b6a50", LAMP = "lamp #f6efda";
    const b = frame({ from: [54.968482, -1.610633], facing: -53.16, middle: 206.4, zero: 28.7 }), { box, long, rod, stack, flat, lid } = b, ROAD = 28.9, TOP = 36;
    const PIERS = [79.5, 122.2, 164.5, 206.4, 249.7, 291.9, 334.2], [W, E] = [-2.5, 9.2], RIBS = [W + 0.35, 0, 6.6, E - 0.35];
    const ground = between([[-10, 28.2], [0, 27.9], [20, 24.4], [40, 21.9], [60, 6.7], [80, 4.4], [120, 4], [135, 0], [300, 0], [320, 4.9], [340, 12.2], [360, 21.1], [380, 25.8], [400, 28.2], [420, 29]]);
    // The upper deck. It splits in two at both ends, as the scan shows it.
    const deck = [[-39, -41], [-33, -38.5], [-27, -37], [-21, -32.5], [-15, -27.8], [-9, -24], [-3, -20.6], [3, -17], [9, -14.6], [15, -12.3], [21, -10], [27, -8.2], [33, -6.5], [39, -5], [48, -3.6], [60, W], [336, W], [348, -3.6], [354, -4.3], [360, -5.5], [366, -7.5], [372, -8.6], [378, -10], [384, -12], [390, -15], [396, -17.5], [402, -20], [408, -23], [408, -7], [403, -5], [411, -5], [411, 6.5], [403, 6.5], [408, 10], [408, 21.2], [402, 19.2], [396, 17], [390, 15.5], [384, 14], [378, 13], [372, 11.7], [366, 11], [360, 9.8], [348, E], [60, E], [45, 10.3], [3, 10.5], [3, -1.2], [6, -3.2], [3, -5.4], [-3, -7.2], [-9, -10.4], [-15, -14.8], [-21, -18], [-27, -21], [-33, -22.6], [-39, -25.5]];
    lid(BALLAST, deck, TOP - 0.04); lid(SHADE, deck, TOP - 1.7, -1);
    const n = deck.length; deck.forEach((p, i) => {
      if ([-39, 408].includes(p[0]) && deck[(i + 1) % n][0] === p[0]) return; // Open where the tracks leave the bridge
      const q = deck[(i + 1) % n], d = [q[0] - p[0], q[1] - p[1]], l = sqrt(d[0] ** 2 + d[1] ** 2), out = [d[1] / l, -d[0] / l, 0], off = (c, o) => [c[0] + out[0] * o, c[1] + out[1] * o];
      flat(IRON, [[...p, TOP - 1.75], [...q, TOP - 1.75], [...q, TOP], [...p, TOP]], out);
      for (const [y, w, h] of [[TOP - 1.65, 0.35, 0.22], [TOP - 0.55, 0.4, 0.3], [TOP + 0.05, 0.4, 0.2], [TOP + 0.98, 0.34, 0.2]]) rod(IRON, [...off(p, 0), y], [...off(q, 0), y], w, h);
      for (const [a, c] of pieces(0, l, 0.5)) { const t = (a + c) / 2 / l, at = [p[0] + d[0] * t, p[1] + d[1] * t]; rod(IRON, [...at, TOP + 0.1], [...at, TOP + 0.95], 0.17); }
      for (const [a] of pieces(0, l, 4.4)) { const at = [p[0] + (d[0] * a) / l, p[1] + (d[1] * a) / l]; stack(IRON, [[rect(at[0] - 0.2, at[0] + 0.2, at[1] - 0.2, at[1] + 0.2), TOP - 0.1], [rect(at[0] - 0.2, at[0] + 0.2, at[1] - 0.2, at[1] + 0.2), TOP + 1.22]]); }
    });
    // The lower deck, from bank to bank, with a girder on each side
    const A = 47, Z = 362, y = () => ROAD;
    box(SHADE, A, Z, W + 0.2, E - 0.2, ROAD - 1.3, ROAD - 0.35); for (const [v, w] of [[W, -1], [E, 1]]) { const s = (o, i) => [v + w * o, v - w * i].sort((a, c) => a - c); box(IRON, A, Z, ...s(0, 0.4), ROAD - 1.75, ROAD + 0.15); box(IRON, A, Z, ...s(0.18, 0.4), ROAD - 0.05, ROAD + 0.2); box(IRON, A, Z, ...s(0.15, 0.4), ROAD - 1.85, ROAD - 1.65); }
    for (const [v0, v1] of [[W + 0.4, -0.2], [6.8, E - 0.4]]) box("stone #8a857b", A, Z, v0, v1, ROAD - 0.4, ROAD + 0.12); for (const [a] of pieces(A, Z, 2.9)) box(SHADE, a - 0.15, a + 0.15, W + 0.3, E - 0.3, ROAD - 1.7, ROAD - 1.2);
    for (const v of [0.35, 6.25]) for (const h of [0.45, 0.8]) rod("metal #8f9296", [A, v, ROAD + h], [Z, v, ROAD + h], 0.07, 0.13);
    const rail = (u0, u1) => { for (const [v, w] of [[W, 1], [E, -1]]) { for (const h of [0.55, 1.15]) rod(IRON, [u0, v + w * 0.12, ROAD + h], [u1, v + w * 0.12, ROAD + h], 0.09, 0.1); for (const [m, o] of pieces(u0, u1, 0.9)) rod(IRON, [(m + o) / 2, v + w * 0.12, ROAD + 0.1], [(m + o) / 2, v + w * 0.12, ROAD + 1.15], 0.05); } };
    // Six spans with four iron ribs each. Every rib is an arch from pier to pier that rises over the road, and square posts pass through it up to the railway.
    const posts = (u, list = RIBS) => { for (const v of list) { box(IRON, u - 0.17, u + 0.17, v - 0.2, v + 0.2, ROAD, TOP - 1.6, { under: false }); box(IRON, u - 0.27, u + 0.27, v - 0.28, v + 0.28, TOP - 2.55, TOP - 2.25); } };
    for (let i = 0; i + 1 < PIERS.length; i++) {
      const p = PIERS[i] + 2.7, q = PIERS[i + 1] - 2.7, mid = (p + q) / 2, half = (q - p) / 2, rise = (u) => ROAD - 0.55 + 5.9 * (1 - ((u - mid) / half) ** 2), N = 14;
      rail(p, q);
      for (const v of RIBS) for (let j = 0; j < N; j++) { const [a, c] = [j, j + 1].map((k) => p + ((q - p) * k) / N); rod(IRON, [a, v, rise(a)], [c, v, rise(c)], 0.22, 1.05); for (const o of [-0.52, 0.52]) rod(IRON, [a, v, rise(a) + o], [c, v, rise(c) + o], 0.46, 0.1); }
      for (const [a, c] of pieces(p, q, 2.9)) { if (a > p + 1) posts(a); for (const [v, z] of [[RIBS[0], RIBS[1]], [RIBS[2], RIBS[3]]]) { let last; for (let k = 0; k <= 6; k++) { const t = PI * (1 - k / 6), at = [a, (v + z) / 2 + ((z - v) / 2) * cos(t), TOP - 3.2 + 1.4 * sin(t)]; if (last && a > p + 1) rod(IRON, last, at, 0.16, 0.2); last = at; } } }
      for (const [a, c] of pieces(p, q, 5.8)) for (const [v, z] of [[1, 5.6], [5.6, 1]]) rod(SHADE, [a, v, TOP - 1.75], [c, z, TOP - 1.75], 0.16);
      for (const u of [mid - half / 2, mid + half / 2]) for (const v of [0.6, 6]) { rod(IRON, [u, v, ROAD], [u, v, ROAD + 2.9], 0.12); stack(LAMP, [[ring(u, v, 0.1, 8), ROAD + 2.9], [ring(u, v, 0.24, 8), ROAD + 3.15], [ring(u, v, 0.1, 8), ROAD + 3.4]]); }
    }
    // The piers: two shafts of sandstone, joined by an arch under the road and again between the decks, with a small turret on each corner of the bridge.
    for (const [i, u] of PIERS.entries()) {
      const foot = min(ground(u), 5) - 3, k = i === PIERS.length - 1 ? 3.6 : 2.7;
      for (const [v0, v1, w] of [[-4.6, 0.4, -1], [6.2, 11.3, 1]]) {
        const r = (o) => rect(u - k, u + k, v0, v1, o), outer = w > 0 ? [E - 0.2, v1] : [v0, W + 0.2];
        stack(DARK, [[r(1), foot], [r(1), 3.2]], true); stack(STONE, [[r(0.7), 3], [r(0.6), 6.4]], true); stack(TRIM, [[r(0.75), 6.4], [r(0.75), 6.9], [r(0.3), 7.3]], true); stack(STONE, [[r(0.25), 7], [r(0), ROAD - 3.2]], true); stack(TRIM, [[r(0), ROAD - 3.3], [r(0.45), ROAD - 2.7], [r(0.45), ROAD - 2.1], [r(0), ROAD - 1.8]], true);
        // Beside the footway only the outer part goes on up, past the railway's parapet.
        const t = (o) => rect(u - k + 0.3, u + k - 0.3, outer[0], outer[1], o); stack(STONE, [[t(0), ROAD - 2], [t(0), TOP - 1.4]], true); stack(TRIM, [[t(0), TOP - 1.6], [t(0.35), TOP - 1.2], [t(0.35), TOP - 0.7], [t(0.05), TOP - 0.4]], true); stack(STONE, [[t(0), TOP - 0.6], [t(0), TOP + 1.7]], true); stack(TRIM, [[t(0), TOP + 1.6], [t(0.2), TOP + 1.7], [t(0.2), TOP + 2.05]], true);
        for (const x of [u - k + 0.75, u, u + k - 0.75]) stack(STONE, [[rect(x - 0.42, x + 0.42, outer[0] + 0.1, outer[1] - 0.1), TOP + 2], [rect(x - 0.42, x + 0.42, outer[0] + 0.1, outer[1] - 0.1), TOP + 2.55]], true);
        // A long recess in the outer face
        const face = w > 0 ? v1 : v0; for (const o of [-1.15, 1.15]) flat(DARK, [[u + o - 0.45, face + w * 0.27, 8.5], [u + o + 0.45, face + w * 0.27, 8.5], [u + o + 0.45, face + w * 0.06, ROAD - 4.5], [u + o - 0.45, face + w * 0.06, ROAD - 4.5]], [0, w, 0]);
      }
      const arch = []; for (let j = 0; j <= 10; j++) { const t = PI * (1 - j / 10); arch.push([3.3 + 2.9 * cos(t), ROAD - 7 + 2.9 * sin(t)]); } for (let j = 0; j < 10; j++) { const [a, c] = [arch[j], arch[j + 1]]; for (const [x, w] of [[u - k + 0.4, -1], [u + k - 0.4, 1]]) flat(STONE, [[x, ...a], [x, ...c], [x, c[0], ROAD - 1.9], [x, a[0], ROAD - 1.9]], [w, 0, 0]); flat(DARK, [[u - k + 0.4, ...a], [u + k - 0.4, ...a], [u + k - 0.4, ...c], [u - k + 0.4, ...c]], [0, 3.3 - (a[0] + c[0]) / 2, -1.5]); }
      if (i) for (const o of [-9, 9]) if (foot < 0) { for (const v of [-6.4, 13]) for (let x = -7; x <= 7; x += 1.75) if (o < 0) rod("wood #4b4238", [u + x, v, -4], [u + x, v, 2.4], 0.34); if (o < 0) for (const v of [-6.4, 13]) rod("wood #57493c", [u - 7.4, v, 1.9], [u + 7.4, v, 1.9], 0.3, 0.4); }
    }
    // Over both banks: iron columns between the decks, and stone arches under the lower one.
    for (const [u0, u1] of [[6, 76], [338.5, 404]]) {
      const lo = between(deck.slice(0, 28).filter(([, v]) => v < 0)), hi = between([[3, 10.5], [45, 10.3], [60, E], [348, E], [360, 9.8], [366, 11], [372, 11.7], [378, 13], [384, 14], [390, 15.5], [396, 17], [402, 19.2]]);
      for (const [a] of pieces(u0, u1, 2.9)) { const l = lo(a) + 0.5, h = hi(a) - 0.5, f = max(ground(a) - 0.5, 0); for (const v of [...new Set([l, 0.1, 6.9, h])]) { const y0 = a > A && a < Z && v > W && v < E ? ROAD : v > 0 && v < 7 ? min(ROAD, f) : f; if (y0 < TOP - 3) { box(IRON, a - 0.17, a + 0.17, v - 0.2, v + 0.2, y0, TOP - 1.6, { under: false }); box(IRON, a - 0.27, a + 0.27, v - 0.28, v + 0.28, TOP - 2.55, TOP - 2.25); } } }
    }
    rail(47, 76); rail(338, 362);
    for (const [u0, u1, count, f] of [[45, 77, 3, 0], [337.5, 364, 2, 8]]) {
      const w = (u1 - u0) / count, r = w / 2 - 0.9, spring = ROAD - 2.4 - r;
      for (let i = 0; i < count; i++) { const c = u0 + w * (i + 0.5), pts = Array.from({ length: 11 }, (_, j) => { const t = PI * (1 - j / 10); return [c + r * cos(t), spring + r * sin(t)]; }); for (const [v, s] of [[W + 0.15, -1], [E - 0.15, 1]]) { flat(STONE, [[c - w / 2, v, f], [c - r, v, f], [c - r, v, spring], [c - w / 2, v, spring]], [0, s, 0]); flat(STONE, [[c + w / 2, v, f], [c + r, v, f], [c + r, v, spring], [c + w / 2, v, spring]], [0, s, 0]); for (const x of [-1, 1]) flat(STONE, [[c + x * w / 2, v, spring], [c + x * r, v, spring], [c + x * r, v, ROAD - 1.7], [c + x * w / 2, v, ROAD - 1.7]], [0, s, 0]); for (let j = 0; j < 10; j++) flat(STONE, [[pts[j][0], v, pts[j][1]], [pts[j + 1][0], v, pts[j + 1][1]], [pts[j + 1][0], v, ROAD - 1.7], [pts[j][0], v, ROAD - 1.7]], [0, s, 0]); }
        for (let j = 0; j < 10; j++) flat(DARK, [[pts[j][0], W + 0.15, pts[j][1]], [pts[j + 1][0], W + 0.15, pts[j + 1][1]], [pts[j + 1][0], E - 0.15, pts[j + 1][1]], [pts[j][0], E - 0.15, pts[j][1]]], [c - (pts[j][0] + pts[j + 1][0]) / 2, 0, -2]); for (const x of [-1, 1]) flat(DARK, [[c + x * r, W + 0.15, f], [c + x * r, E - 0.15, f], [c + x * r, E - 0.15, spring], [c + x * r, W + 0.15, spring]], [-x, 0, 0]); }
      for (const [u, s] of [[u0, -1], [u1, 1]]) flat(STONE, [[u, W + 0.15, f], [u, E - 0.15, f], [u, E - 0.15, ROAD - 1.7], [u, W + 0.15, ROAD - 1.7]], [s, 0, 0]);
    }
    // West of the castle both viaducts run onto the high ground of the station. The map's ground only slopes up to it, so a stone block carries the tracks there, as the scan shows it. Its spots are meters east and north of the castle's side of the tracks.
    const yard = ([x, y]) => { const e = x - 29.84, n = y + 24.27, t = (-53.16 * PI) / 180; return [e * cos(t) + n * sin(t), n * cos(t) - e * sin(t)]; };
    const edge = [[2, 9], [4, 20], [-4, 24], [-14, 20], [-27, 15], [-39, 11], [-51, 8.5], [-67, 5], [-95, 0], [-126, -5], [-122, -22.5], [-88, -18], [-59, -17], [-41, -18], [-27, -20], [-20, -21.5], [-16, -9], [-15, 1], [-9, 4], [-5, 7]], block = edge.map(yard);
    lid(BALLAST, block, TOP - 0.05); edge.forEach((p, i) => {
      const j = (i + 1) % edge.length, [a, c] = [block[i], block[j]], out = [a[1] - c[1], c[0] - a[0], 0];
      flat(STONE, [[...a, 25], [...c, 25], [...c, TOP - 0.05], [...a, TOP - 0.05]], out); flat(TRIM, [[...a, TOP - 0.9], [...c, TOP - 0.9], [...c, TOP - 0.5], [...a, TOP - 0.5]].map((q) => { const l = sqrt(out[0] ** 2 + out[1] ** 2); return [q[0] + (out[0] / l) * 0.06, q[1] + (out[1] / l) * 0.06, q[2]]; }), out);
      if (i >= 16 || (i >= 10 && i < 15)) { rod(TRIM, [...a, TOP + 0.45], [...c, TOP + 0.45], 0.4, 0.9); rod(TRIM, [...a, TOP + 0.95], [...c, TOP + 0.95], 0.55, 0.16); }
    });
    for (const u of PIERS) for (const v of [-3.6, 10.3]) if (v > 0) { rod("metal #7f8684", [u + 1.4, v, TOP + 2], [u + 1.4, v, TOP + 8.2], 0.24); rod("metal #7f8684", [u + 1.4, v, TOP + 7.2], [u + 1.4, 1.2, TOP + 7.2], 0.12); }
    return [b, { id: "high-level-bridge", name: "High Level Bridge", building: "w560206595", replaces: ["w11624384", "w163835898", "w30118214", "w820965028", "w163835919", "w810025204", "w163835908", "w163751278", "w163835945", "w522138544", "w163835938", "w163835944", "w242987529"], road: road(b, [[-12, 4.2, 28.3], [0, 4.2, 28.5], [20, 4.1, 28.8], [47, 3.6, ROAD], [80, 3.4, ROAD], [200, 3.4, ROAD], [334, 3.4, ROAD], [362, 3.2, ROAD], [390, 3, 28.9], [409, 2.8, 29]], 6.4, [6, 404], 3.4), notes: "The two decks, the parapets' height, the spans and the shape of both ends are measured from the scan, and the piers stand where OpenStreetMap has them. The ribs, the columns, the stones and the arches on the banks are read from open photos, and their sizes are estimated." }];
  },
  /** The hydraulic bridge of 1876, which turns on the round pier in the middle of the river. */
  swing() {
    const RED = "paint #b3262c", WHITE = "paint #e8e6df", DARK = "paint #7d1f24", BLUE = "paint #274a86", STONE = "ashlar #9a8565", TRIM = "stone #b09a78", WOOD = "wood #51463a", GLASS = "glass #3a4650", LAMP = "lamp #f6efda";
    const deck = between([[-20, 6.9], [0, 7.4], [20, 8], [50, 8.6], [80, 9.2], [90, 9.2], [110, 8.8], [130, 8.5], [150, 7.8], [175, 7]]), crest = between([[0, 8.9], [20, 9.3], [35, 9.4], [42, 9.7], [47, 10.3], [55, 12.1], [60, 13.1], [70, 14.4], [80, 15.1], [85.8, 15.4], [92, 15.2], [100, 14.4], [110, 13.1], [118, 11.7], [125, 10.3], [130, 9.7], [138, 9.4], [155, 8.9]]);
    const b = frame({ from: [54.968043, -1.608397], facing: -53.24, middle: 85.8, zero: deck(85.8) - 0.2 }), { box, long, rod, bar, stack, flat } = b, [W, E] = [-7.4, 6.4], [L, R] = [3.6, -4.6], MID = 85.8;
    long("paint #5b2a2c", 0, 155, W + 0.2, E - 0.2, (u) => deck(u) - 1.1, (u) => deck(u) - 0.35, 8);
    for (const [a] of pieces(0, 155, 3.1)) box(DARK, a - 0.12, a + 0.12, W + 0.1, E - 0.1, (u) => deck(u) - 1.5, (u) => deck(u) - 0.9);
    for (const [v, w] of [[L, 1], [R, -1]]) {
      // The girders: a red plate with ribs, and a white flange that follows the curve. The tall part is open between crossed bars.
      const s = (o) => [v - o, v + o], body = (u) => crest(u) - 0.25;
      for (const [a, c] of pieces(0, 155, 2.42)) {
        const m = (a + c) / 2, tall = crest(m) - deck(m) > 3.4;
        if (!tall) box(RED, a, c, ...s(0.22), (u) => deck(u) - 1.3, body, { ends: false });
        else { box(RED, a, c, ...s(0.22), (u) => deck(u) - 1.3, (u) => deck(u) + 1.3, { ends: false }); box(RED, a, c, ...s(0.2), (u) => crest(u) - 0.95, body, { ends: false }); for (const o of [-0.5, 0.5]) { rod(RED, [a, v + o * 0.5, deck(a) + 1.2], [c, v + o * 0.5, crest(c) - 0.7], 0.14, 0.4); rod(RED, [c, v + o * 0.5, deck(c) + 1.2], [a, v + o * 0.5, crest(a) - 0.7], 0.14, 0.4); } }
        box(RED, a - 0.09, a + 0.09, ...s(0.5), (u) => deck(u) - 1.2, body, { under: false });
      }
      long(WHITE, 0, 155, ...s(0.62), (u) => crest(u) - 0.27, crest, 2.42); long(WHITE, 0, 155, ...s(0.55), (u) => deck(u) - 1.55, (u) => deck(u) - 1.3, 8);
      // The outer edge: a white lattice railing on a footway
      const out = w > 0 ? E : W, e = (o, i) => [out + w * o, out - w * i].sort((x, y) => x - y);
      long(RED, 0, 155, ...e(0, 0.3), (u) => deck(u) - 1.1, (u) => deck(u) + 0.02, 8); long(WHITE, 0, 155, ...e(0.08, 0.3), (u) => deck(u) - 0.05, (u) => deck(u) + 0.18, 8); long("stone #8b8781", 0, 155, ...[out - w * 0.3, v + w * 0.5].sort((x, y) => x - y), (u) => deck(u) - 0.4, (u) => deck(u) + 0.1, 8);
      long(WHITE, 0, 155, ...e(0.02, 0.14), (u) => deck(u) + 1.14, (u) => deck(u) + 1.24, 8);
      for (const [a, c] of pieces(0, 155, 0.95)) { const o = out - w * 0.06; for (const [p, q] of [[0.18, 1.16], [1.16, 0.18]]) rod(WHITE, [a, o, deck(a) + p], [c, o, deck(c) + q], 0.045); }
      for (const [a] of pieces(0, 155, 3.8)) box(WHITE, a - 0.08, a + 0.08, ...e(0.05, 0.18), (u) => deck(u), (u) => deck(u) + 1.3, { under: false });
      // Signal posts where the bridge parts
      for (const u of [40, 131]) { stack(RED, [[rect(u - 0.3, u + 0.3, v + w * 1 - 0.3, v + w * 1 + 0.3), deck(u)], [rect(u - 0.22, u + 0.22, v + w - 0.22, v + w + 0.22), deck(u) + 1.4]]); rod(DARK, [u, v + w, deck(u) + 1.3], [u, v + w, deck(u) + 4], 0.14); stack(LAMP, [[ring(u, v + w, 0.14, 6), deck(u) + 4], [ring(u, v + w, 0.24, 6), deck(u) + 4.5]]); stack(DARK, [[ring(u, v + w, 0.3, 6), deck(u) + 4.5], [ring(u, v + w, 0.04, 6), deck(u) + 4.9]]); }
    }
    // White beams across between the tallest parts, and the cabin over the road with its blue cupola
    for (const u of [70, 78, 94, 102]) rod(WHITE, [u, L, crest(u) - 0.4], [u, R, crest(u) - 0.4], 0.4, 0.5);
    const mid = (L + R) / 2, y = 15.4, c8 = (r, z) => [ring(MID, mid, r, 8, r, 0.5), z];
    for (const u of [MID - 3.6, MID + 3.6]) { let last; for (let i = 0; i <= 10; i++) { const t = PI * (1 - i / 10), at = [u, mid + ((L - R) / 2) * cos(t), 13.4 + 1.9 * sin(t)]; if (last) rod(WHITE, last, at, 0.3, 0.6); last = at; } }
    box(WHITE, MID - 4.6, MID + 4.6, R - 0.3, L + 0.3, y - 0.1, y + 0.3); for (const [u0, v0, u1, v1] of [[-4.5, R - 0.2, 4.5, R - 0.2], [-4.5, L + 0.2, 4.5, L + 0.2], [-4.5, R - 0.2, -4.5, L + 0.2], [4.5, R - 0.2, 4.5, L + 0.2]]) for (const h of [0.75, 1.25]) rod(WHITE, [MID + u0, v0, y + h], [MID + u1, v1, y + h], 0.07);
    for (const u of [-4.5, -2.25, 0, 2.25, 4.5]) for (const v of [R - 0.2, L + 0.2]) rod(WHITE, [MID + u, v, y + 0.2], [MID + u, v, y + 1.3], 0.07);
    stack(WHITE, [c8(2.7, y + 0.2), c8(2.7, y + 1.2)]); stack(GLASS, [c8(2.6, y + 1.2), c8(2.6, y + 2.7)]); for (const [u, v] of ring(MID, mid, 2.68, 8, 2.68, 0.5)) rod(WHITE, [u, v, y + 1.1], [u, v, y + 2.8], 0.24); stack(WHITE, [c8(2.7, y + 2.65), c8(3.1, y + 2.8), c8(3.1, y + 3.05), c8(1.3, y + 4)]);
    stack(BLUE, [c8(1.05, y + 3.8), c8(1, y + 4.5)]); stack(GLASS, [c8(0.9, y + 4.5), c8(0.9, y + 5.9)]); for (const [u, v] of ring(MID, mid, 0.95, 8, 0.95, 0.5)) rod(WHITE, [u, v, y + 4.4], [u, v, y + 6], 0.12); stack(BLUE, [c8(1, y + 5.9), c8(1.25, y + 6), c8(1.2, y + 6.35), c8(1, y + 6.85), c8(0.6, y + 7.25), c8(0.12, y + 7.45), c8(0.08, y + 8.4)]);
    // Stone piers, and the round one that the bridge turns on
    for (const [a, c, k] of [[41.8, 46.2, 1], [125.6, 130.1, 1]]) { const m = (a + c) / 2, p = (o) => [[a - o, W + 0.6], [m, W - 2.6 - o], [c + o, W + 0.6], [c + o, E - 0.6], [m, E + 2.6 + o], [a - o, E - 0.6]]; stack(STONE, [[p(0.7 * k), -4], [p(0.4), 3.6]], true); stack(TRIM, [[p(0.4), 3.4], [p(0.6), 3.7], [p(0.6), 4.2], [p(0.1), 4.5]], true); stack(STONE, [[p(0), 4.3], [p(-0.1), deck(m) - 1.5]], true); }
    { const c = (r, z) => [ring(MID, mid, r, 28), z]; stack(STONE, [c(8.2, -4), c(7.9, 3.4)], true); stack(TRIM, [c(7.9, 3.3), c(8.2, 3.6), c(8.2, 4.2), c(7.7, 4.5)], true); stack(STONE, [c(7.4, 4.4), c(7.3, 5.7)], true); stack(DARK, [c(6.6, 5.6), c(6.6, deck(MID) - 1.4)], true); }
    for (const [u0, u1, f] of [[-1, 5, 1], [150, 156, 1]]) { box(STONE, u0, u1, W + 0.1, E - 0.1, f, (u) => deck(u) - 1.5); for (const v of [W - 0.3, E - 0.7]) box(TRIM, u0, u1, v, v + 1, f, (u) => deck(u) + 1.5); }
    return [b, { id: "swing-bridge", name: "Swing Bridge", building: "w560206594", road: road(b, [-12, 0, 20, 41, 60, 80, 90, 110, 128, 150, 155, 168].map((u) => [u, 0, deck(u)]), 7, [0, 155]), notes: "The deck, the curve of the girders, the cabin's height and the piers are measured from the scan and OpenStreetMap. The girders' plates and bars, the railings and the cabin are read from open photos, and their sizes are estimated." }];
  },
  /** The four railway tracks of 1906: lattice girders on tall granite piers, and a stone fan where the lines part in Gateshead. */
  "king-edward"() {
    const IRON = "paint #5c6466", DARK = "paint #434a4c", STONE = "ashlar #8f8069", TRIM = "stone #a29279", WET = "ashlar #6f6350", BRICK = "brick #7d5142", GREY = "metal #8b9293", TOP = 36;
    // The middle line in the scan is turned a little against the outline on the map.
    const line = (u) => -18.2 + 0.0668 * u, b = frame({ from: [54.964622, -1.617559], facing: -59.93, middle: 180, zero: TOP - 0.2, bend: (u) => line(u) }), { box, long, rod, stack, flat, lid } = b, H = 6.9, UNDER = 25.6;
    const spans = [[6, 74], [84.6, 172.7], [183.3, 270.9], [281.6, 311]], shift = (v, u) => v - line(u), G = [-H + 0.35, -2.4, 2.4, H - 0.35];
    for (const [i, [a, c]] of spans.entries()) {
      const wide = i === 3 ? between([[281.6, 1], [311, 1.75]]) : () => 1, n = Math.round((c - a) / 6.3), low = i === 3 ? 30.2 : UNDER;
      long(BALLAST, a, c, -H * (i === 3 ? 1.3 : 1) + 0.2, H * (i === 3 ? 1.45 : 1) - 0.2, TOP - 1.1, TOP - 0.05, 12);
      for (const [j, g] of G.entries()) {
        const edge = j === 0 || j === 3, v = (u) => g * wide(u), K = edge ? IRON : DARK;
        for (const [y, h] of [[TOP - 0.8, 1.1], [low + 0.5, 1]]) rod(K, [a, v(a), y], [c, v(c), y], 0.62, h);
        // Two sets of crossed bars, so four cross in each panel
        for (let k = 0; k < n * 2 - 1; k++) { const w = (c - a) / n / 2, [p, q] = [a + k * w, a + (k + 2) * w]; if (q > c + 0.01) continue; if (!edge && k % 2) continue; rod(K, [p, v(p) + 0.12, low + 0.7], [q, v(q) + 0.12, TOP - 1], 0.2, 0.52); rod(K, [q, v(q) - 0.12, low + 0.7], [p, v(p) - 0.12, TOP - 1], 0.2, 0.52); }
        if (edge) for (const [p] of pieces(a, c, 6.3)) rod(K, [p, v(p), low + 0.6], [p, v(p), TOP - 1], 0.34, 0.4);
      }
      for (const [p, q] of pieces(a, c, 3.2)) { rod(DARK, [p, G[0] * wide(p), low + 0.4], [p, G[3] * wide(p), low + 0.4], 0.34, 0.4); rod(DARK, [p, G[0] * wide(p), low + 0.3], [q, G[3] * wide(q), low + 0.3], 0.18); }
      for (const w of [-1, 1]) for (const y of [0.55, 1.1, 1.5]) rod(IRON, [a, w * (H + 0.1) * wide(a), TOP + y], [c, w * (H + 0.1) * wide(c), TOP + y], 0.1); for (const w of [-1, 1]) { for (const [p] of pieces(a, c, 1.6)) rod(IRON, [p, w * (H + 0.1) * wide(p), TOP - 0.5], [p, w * (H + 0.1) * wide(p), TOP + 1.5], 0.09); rod(IRON, [a, w * (H + 0.05) * wide(a), TOP + 0.05], [c, w * (H + 0.05) * wide(c), TOP + 0.05], 0.5, 0.24); }
    }
    // The piers: three shafts with arches between them, and a tall block beyond the girders on each side
    for (const [a, c, foot] of [[74.4, 84.2, 1], [173.1, 182.9, -4], [271.3, 281.1, -4]]) {
      const shafts = [[-8.6, -4], [-1.7, 1.7], [4, 8.6]], cap = UNDER - 0.3, mid = (a + c) / 2, k = 3.6;
      for (const [v0, v1] of shafts) { const r = (o) => rect(mid - k, mid + k, v0, v1, o); stack(WET, [[r(1.1), foot], [r(0.9), 4]], true); stack(TRIM, [[r(0.95), 3.9], [r(0.95), 4.4], [r(0.5), 4.8]], true); stack(STONE, [[r(0.45), 4.6], [r(0.1), 22]], true); }
      for (const [v0, v1] of [[-4, -1.7], [1.7, 4]]) for (let j = 0; j < 8; j++) { const at = (n) => { const t = PI * (1 - n / 8); return [(v0 + v1) / 2 + ((v1 - v0) / 2) * cos(t), 19 + 1.2 * sin(t)]; }, [p, q] = [at(j), at(j + 1)]; for (const w of [-1, 1]) flat(STONE, [[mid + w * k, ...p], [mid + w * k, ...q], [mid + w * k, q[0], cap - 1.5], [mid + w * k, p[0], cap - 1.5]], [w, 0, 0]); flat(WET, [[mid - k, ...p], [mid + k, ...p], [mid + k, ...q], [mid - k, ...q]], [0, 0, -1]); }
      const all = (o) => rect(mid - k, mid + k, -8.6, 8.6, o); stack(STONE, [[all(0.1), 21.5], [all(0.1), cap - 1.4]], false); stack(TRIM, [[all(0.1), cap - 1.5], [all(0.8), cap - 0.8], [all(0.8), cap - 0.1], [all(0.2), cap + 0.1]], true);
      for (const [v0, v1] of [[-9.2, -H + 0.1], [H - 0.1, 9.2]]) { const r = (o) => rect(mid - 3.9, mid + 3.9, v0, v1, o); stack(STONE, [[r(0), cap - 0.2], [r(-0.1), TOP + 0.2]], true); stack(TRIM, [[r(-0.1), TOP], [r(0.35), TOP + 0.4], [r(0.35), TOP + 1], [r(0), TOP + 1.3]], true); stack(STONE, [[r(-0.15), TOP + 1.2], [r(-0.15), TOP + 2.7]], true); stack(TRIM, [[r(-0.15), TOP + 2.6], [r(0.15), TOP + 2.8], [r(0.15), TOP + 3.1], [r(-0.6), TOP + 3.6]], true); }
      box(BALLAST, a - 0.4, c + 0.5, -H, H, cap, TOP - 0.05);
      if (foot < 0) for (const w of [-1, 1]) for (let u = -6; u <= 6; u += 1.5) rod("wood #51463a", [mid + u, w * 11.3, -4], [mid + u, w * 11.3, 1.9], 0.4);
      if (foot < 0) for (const w of [-1, 1]) { rod("wood #5f5344", [mid + w * 6.4, -11.3, 1.4], [mid + w * 6.4, 11.3, 1.4], 0.4, 0.5); rod("wood #5f5344", [mid - 6.4, w * 11.3, 1.4], [mid + 6.4, w * 11.3, 1.4], 0.4, 0.5); }
    }
    // The abutment in Newcastle, and the two stone viaducts in Gateshead with the pit between them
    box(STONE, -4, 6.4, -9.6, 9.6, 12, TOP - 0.05); for (const w of [-1, 1]) { const r = (o) => rect(-3.6, 5.8, ...[w * 6.9, w * 9.9].sort((x, y) => x - y), o); stack(STONE, [[r(0), 12], [r(0), TOP + 1.2]], true); stack(TRIM, [[r(0), TOP + 1.1], [r(0.3), TOP + 1.3], [r(0.3), TOP + 1.7], [r(0), TOP + 1.9]], true); }
    const outer = [[310, -10.6], [320, -11.8], [330, -13.6], [343, -15.6], [352, -19], [362, -22.6], [378, -28.6], [390, -34.5], [400, -41], [410, -49], [416, -34], [403, -26.4], [395, -19.6], [385, -15], [375, -10.4], [366, -7.6], [356, -3], [347, 1], [344, 5], [342, 15], [343, 20], [350, 26], [362, 35], [370, 43.5], [362, 47.5], [354, 40], [345, 32], [330, 24.6], [320, 20.4], [310, 17]].map(([u, v]) => [u, shift(v, u)]);
    const ground = between([[300, 1.5], [310, 6], [320, 10], [340, 13], [360, 16], [380, 22], [400, 26], [420, 30]]), size = outer.length;
    lid(BALLAST, outer, TOP - 0.05); outer.forEach((p, i) => {
      const q = outer[(i + 1) % size], open = i === 9 || i === 23, d = [q[0] - p[0], q[1] - p[1]], l = sqrt(d[0] ** 2 + d[1] ** 2), out = [d[1] / l, -d[0] / l, 0], at = (t, y, o = 0) => [p[0] + (d[0] * t) / l + out[0] * o, p[1] + (d[1] * t) / l + out[1] * o, y];
      if (open) return;
      flat(STONE, [at(0, ground(p[0]) - 3), at(l, ground(q[0]) - 3), at(l, TOP), at(0, TOP)], out);
      if (i === size - 1) return;
      rod(TRIM, at(0, TOP - 0.7), at(l, TOP - 0.7), 0.7, 0.5); rod(STONE, at(0, TOP + 0.5, -0.2), at(l, TOP + 0.5, -0.2), 0.5, 1.2); rod(TRIM, at(0, TOP + 1.15, -0.2), at(l, TOP + 1.15, -0.2), 0.7, 0.2);
      // Arches, as dark brick hollows in the wall
      const g = ground((p[0] + q[0]) / 2) + 0.3, r = Math.min(3.4, l / 2 - 0.8), spring = Math.min(TOP - 5.2 - r, g + 14); if (spring > g + 1) { const pts = [[l / 2 - r, g - 3]]; for (let j = 0; j <= 10; j++) { const t = PI * (1 - j / 10); pts.push([l / 2 + r * cos(t), spring + r * sin(t)]); } pts.push([l / 2 + r, g - 3]); flat(BRICK, pts.map(([t, y]) => at(t, y, 0.05)), out); for (let j = 1; j < 11; j++) rod(TRIM, at(...pts[j], 0.06), at(...pts[j + 1], 0.06), 0.3, 0.55); }
    });
    for (const u of [20, 50, 79.3, 106, 128, 150, 178, 206, 228, 250, 276.2, 300]) { const w = u > 290 ? 1.35 : 1, h = u === 178 ? 9 : 7; for (const s of [-1, 1]) rod(GREY, [u, s * (H + 0.6) * w, TOP], [u, s * (H + 0.6) * w, TOP + h], 0.3); for (const o of [0, 0.7]) rod(GREY, [u, -(H + 0.6) * w, TOP + h - o], [u, (H + 0.6) * w, TOP + h - o], 0.14); }
    return [b, { id: "king-edward-vii-bridge", name: "King Edward VII Bridge", building: "w560206601", replaces: ["w41129060", "w239586739", "w239586709", "w248923425", "w222403477", "w239586712", "w222403479", "w239586706"], road: { ...road(b, [[-3, 0, TOP], [180, 0, TOP], [300, 0, TOP]], 4, [-3, 300]) }, notes: "The deck's line, its height and the fan in Gateshead are measured from the scan, and the piers stand where OpenStreetMap has them. The lattice, the arches in the piers and the masts are read from open photos, and their sizes are estimated." }];
  },
  /** The Metro's bridge of 1980, as a plain shape. */
  metro() {
    const STEEL = "paint #c2d0d3", GREY = "stone #a9a8a2", TOP = between([[0, 26.8], [80, 28.5], [120, 29.6], [200, 30.6], [270, 29.8], [355, 27.9]]), crest = between([[8, 33.5], [30, 35.9], [64, 37], [88, 39.6], [119, 44.2], [150, 40.6], [200, 38.8], [245, 40.4], [281, 44.6], [298, 41], [322, 37], [348, 34]]);
    const b = frame({ from: [54.965875, -1.615768], facing: -51.61, middle: 199, zero: TOP(199) - 0.2 }), { box, long, rod } = b, N = 28, at = (i) => 8 + (340 * i) / N;
    long(GREY, 0, 356, -4.7, 4.7, (u) => TOP(u) - 1.1, (u) => TOP(u) - 0.1, 14);
    for (const v of [-4.9, 4.9]) {
      long(STEEL, 0, 356, v - 0.35, v + 0.35, (u) => TOP(u) - 1.5, (u) => TOP(u) + 0.3, 14);
      for (let i = 0; i < N; i++) { const [p, q] = [at(i), at(i + 1)], m = (p + q) / 2; rod(STEEL, [p, v, crest(p)], [q, v, crest(q)], 0.6, 0.6); rod(STEEL, [p, v, crest(p)], [m, v, TOP(m)], 0.4); rod(STEEL, [m, v, TOP(m)], [q, v, crest(q)], 0.4); }
      for (const u of [at(0), at(N)]) rod(STEEL, [u, v, TOP(u)], [u, v, crest(u)], 0.6);
      for (const u of [117, 282]) box(GREY, u - 2.4, u + 2.4, v - 1.5, v + 1.5, -4, TOP(u) - 1.5);
    }
    for (let i = 0; i <= N; i += 1) rod(STEEL, [at(i), -4.9, crest(at(i))], [at(i), 4.9, crest(at(i))], 0.4);
    for (const u of [40, 78, 316]) for (const v of [-3.4, 3.4]) box(GREY, u - 1, u + 1, v - 1, v + 1, 3, TOP(u) - 1.4);
    return [b, { id: "queen-elizabeth-ii-metro-bridge", name: "Queen Elizabeth II Metro Bridge", building: "w560206596", road: road(b, [0, 80, 199, 270, 356].map((u) => [u, 0, TOP(u)]), 4, [0, 356]), notes: "A plain shape on purpose. The height of the track, the curve of the trusses and the two piers in the river are measured from the scan. The panels are estimated." }];
  },
  /** The tilting footbridge of 2001, as a plain shape: a steel arch that leans over the river, and a curved deck that hangs from it. */
  millennium() {
    const WHITE = "paint #eef0ef", ARCH = "lamp #eef0ef", GREY = "stone #b4b3ad", WIRE = "metal #d5d9da", arch = [[9.5, 4.6, -5.4], [14, 11.6, -8], [24, 25.6, -12.2], [34, 35.9, -14.8], [44, 43.6, -16.9], [54, 48.3, -18.3], [64, 49.8, -18.6], [74, 48.2, -18], [84, 43.5, -16.3], [94, 35.7, -14], [104, 24.7, -11.4], [114, 9.8, -8], [117.5, 4.6, -6.4]];
    const deck = between([[0, 5.6], [12, 6], [18, 6.6], [30, 7.8], [42, 8.7], [60, 9], [78, 8.8], [90, 8.2], [102, 7.2], [114, 6], [127, 5.6]]), inner = between([[6, 0], [12, 6], [18, 11.5], [30, 20], [42, 27], [60, 31.8], [78, 29.8], [90, 24], [102, 15], [114, 2.5], [121, -5]]), wide = 7.6;
    const b = frame({ from: [54.970209, -1.600081], facing: -68.15, middle: 64, zero: deck(64) - 0.2 }), { rod, flat, box } = b;
    // A smooth curve through the measured spots, thinner toward the top
    const curve = arch.slice(1).flatMap((c, i) => { const [a, b, d] = [arch[max(0, i - 1)], arch[i], arch[min(arch.length - 1, i + 2)]]; return [0, 0.25, 0.5, 0.75].map((t) => b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }).concat([arch.at(-1)]);
    for (let i = 1; i < curve.length; i++) { const [[u, y, v], [p, z, q]] = [curve[i - 1], curve[i]], size = 1.6 + 1.3 * (abs((u + p) / 2 - 64) / 55); rod(ARCH, [u, v, y - 0.9], [p, q, z - 0.9], size, size); }
    const spots = Array.from({ length: 31 }, (_, i) => 6 + (115 * i) / 30);
    for (let i = 1; i < spots.length; i++) {
      const [u, p] = [spots[i - 1], spots[i]], c = [[u, inner(u), deck(u)], [p, inner(p), deck(p)], [p, inner(p) + wide, deck(p)], [u, inner(u) + wide, deck(u)]], down = (q, d) => [q[0], q[1], q[2] - d];
      flat("stone #c9ccca", c.map((q) => down(q, 0.35)), [0, 0, 1]); flat(WHITE, [down(c[0], 0.5), down(c[1], 0.5), down(c[2], 1.5), down(c[3], 1.5)], [0, 0, -1]); flat(WHITE, [c[0], c[1], down(c[1], 0.5), down(c[0], 0.5)], [0, -1, 0]); flat(WHITE, [c[3], c[2], down(c[2], 1.5), down(c[3], 1.5)], [0, 1, 0]);
      for (const [a, d] of [[c[0], c[1]], [c[3], c[2]]]) { rod(WHITE, [a[0], a[1], a[2] + 1.2], [d[0], d[1], d[2] + 1.2], 0.1); rod(WHITE, a, [a[0], a[1], a[2] + 1.2], 0.09); }
    }
    const top = between(arch.map(([u, y]) => [u, y])), lean = between(arch.map(([u, , v]) => [u, v])); for (let i = 0; i < 18; i++) { const u = 23 + (82 * i) / 17, m = 64 + (u - 64) * 0.86; rod(WIRE, [u, inner(u) + 0.2, deck(u)], [m, lean(m), top(m) - 1.4], 0.09); }
    for (const [u0, u1, v0, v1] of [[2, 13, -12, 8], [112, 123, -14, 8]]) box(GREY, u0, u1, v0, v1, -4, 4.9);
    return [b, { id: "gateshead-millennium-bridge", name: "Gateshead Millennium Bridge", building: "w560206588", replaces: ["w831360975"], road: road(b, spots.map((u) => [u, inner(u) + wide / 2, deck(u)]), wide, [spots[3], spots[27]]), notes: "A plain shape on purpose. The arch, the way it leans, the deck's curve and their heights are measured from the scan. The cables and the piers are estimated. The arch glows after dark, because it is floodlit." }];
  },
};
for (const name of process.argv[3] ? [process.argv[3]] : Object.keys(BRIDGES)) {
  const [b, o] = BRIDGES[name](); console.log(name, b.count(), b.at);
  await put(b.s, place, { at: b.at, ...o, notes: `Drawn in code by site/scripts/art/tyne-bridges.mjs. ${o.notes}` });
}
