// Brisbane's older public buildings. Run from the repository root:
//   node site/scripts/art/brisbane-heritage.mjs FOLDER [model names ...]
// DRAW_ONLY=1 writes only the GLBs. Run without it to put them on the map.
// Dimensions in metres, from the OpenStreetMap footprints and the Queensland
// Heritage Register. See the model notes for estimates of heights and colours.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { M, arc, around, bays, box, grow, london, mix, moved, side, within } from "./london-kit.mjs";
import { church, great, hood, rose } from "./church-kit.mjs";
import { ngon } from "./gothic.mjs";
import { bow } from "./masonry.mjs";
import { terrace } from "./brisbane-squares-terrace.mjs";

const { PI, sin, cos, round, max, min, abs } = Math;
const stone = "ashlar #cdb18d", trim = "stone #e2caa4", granite = "stone #998779";
const roof = "lead #889295", copper = "copper #639889", seam = "copper #4c776e", dark = "metal #353c3b";
const both = [-1, 1], ends = [1, 1], circle = (r, n) => arc([0, 0], r, 0, 360, n).slice(0, -1);
const centred = (x, y, a, b = a) => box(x - a, x + a, y - b, y + b);
const span = (n, a, b) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));

// A separate simple shape holds the main openings and roof lines in the distance.
function tools(far) {
  const d = london(), { k } = d;
  d.far = far;
  d.col = (f, u, e, y0, y1, r, cap, m = stone, edge = trim) => {
    if (far) d.curb(m, f, u - r, u + r, y0, y1, e - r, e + r);
    else d.column(f, u, e, y0, y1, r, { cap, m, trim: edge, n: r > 0.5 ? 16 : 10 });
  };
  d.edge = (f, y, out = 0.6, m = trim, teeth = 0) => {
    if (far) k.block(m, f, -out, f.long + out, y - 0.7, y, -0.1, out);
    else d.cornice(f, 0, f.long, y, { h: out * 1.25, out, teeth, m, ends });
  };
  d.range = (f, a, b, low, high, rows, m = stone) => {
    if (!far) d.front(f, a, b, low, high, rows, { m });
    else k.pane(m, f, a, b, low, high, 0);
  };
  d.rail = (f, a, b, y, h, every, m = trim, e = 0) => {
    if (far) k.block(m, f, a, b, y, y + h, e - 0.28, e);
    else d.balustrade(f, a, b, y, y + h, { every, gap: 0.39, m, d0: e - 0.35, d1: e });
  };
  return d;
}

// The same time on all four sides. The numerals and hands share a texture
// so that thinning the mesh for a phone does not erase the minute hand.
async function dial() {
  const numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  const letters = {
    I: "M-5 -213h10v51h-10zM-9 -215h18v4h-18zM-9 -162h18v4h-18z",
    V: "M-16 -214h11l9 39 8 -39h5l-14 55h-6z",
    X: "M-18 -214h12l23 55h-12zM11 -214h6l-28 55h-6z",
  };
  const marks = Array.from({ length: 60 }, (_, i) => {
    const big = i % 5 === 0, digits = big ? [...numerals[i / 5]] : [];
    const width = c => c === "I" ? 19 : 36;
    let left = -digits.reduce((a, c) => a + width(c), 0) / 2;
    const sign = digits.map(c => {
      const mid = left + width(c) / 2;
      left += width(c);
      return '<path transform="translate(' + mid + ' 0)" d="' + letters[c] + '"/>';
    }).join("");
    return '<g transform="rotate(' + i * 6 + ')"><path d="M0 -245v' + (big ? 19 : 10) + '" stroke="#222421" stroke-width="' + (big ? 6 : 2.7) + '"/>' + sign + '</g>';
  }).join("");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g transform="translate(256 256)" fill="#202222">' +
    '<circle r="251" fill="#f6f1df" stroke="#493d2e" stroke-width="10"/><circle r="224" fill="none" stroke="#493d2e" stroke-width="3"/>' + marks +
    '<path d="M-125 -87L-93 -84L28 11L17 26L-109 -62ZM-34 11L171 -111L194 -112L178 -98L-25 25Z"/><circle r="16"/></g></svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function clock(d, image, f, u, y, r, depth = 0) {
  const c = [u, y];
  if (d.far) d.hoop(M.lamp, f, c, [[r, depth + 0.11], [0, depth + 0.11]], 16);
  else {
    d.hoop(trim, f, c, [[r + 0.32, depth], [r + 0.27, depth + 0.22], [r + 0.08, depth + 0.22]], 48);
    d.hoop(dark, f, c, [[r + 0.1, depth + 0.22], [r, depth + 0.24], [r, depth + 0.08]], 48);
    d.picture(image, f, c, depth + 0.13, circle(r + 0.015, 48), [2 * r, 2 * r]);
  }
}

// Shallow flutes run up the shaft between a pale base and a bell-shaped
// capital. Both ends of each groove narrow with the column.
function fluted(d, f, u, out, low, high, r, shaft, trim) {
  if (d.far) return d.col(f, u, out, low, high, r, "leaf", shaft, trim);
  const { k } = d, [x, v] = f.plan(u, out), base = low + r, neck = high - 2 * r;
  const slab = (w, a, b) => d.curb(trim, f, u - w, u + w, a, b, out - w, out + w);
  slab(1.33 * r, low, low + 0.28 * r);
  k.turned(trim, x, v, [[1.27 * r, low + 0.28 * r], [1.3 * r, low + 0.56 * r], [1.1 * r, base - 0.18 * r], [1.04 * r, base]], 20);
  const profile = scale => Array.from({ length: 60 }, (_, i) => {
    const a = 2 * PI * i / 60, radius = r * scale * (i % 3 === 1 ? 0.949 : 1);
    return [x + radius * cos(a), v + radius * sin(a)];
  });
  d.slopes(shaft, profile(1), base, profile(0.86), neck);
  k.turned(trim, x, v, [[0.87 * r, neck], [0.97 * r, neck + 0.12 * r], [0.9 * r, neck + 0.3 * r],
    [1.03 * r, high - 0.78 * r], [1.3 * r, high - 0.25 * r]], 16);
  for (let i = 0; i < 12; i++) {
    const a = PI * i / 6, at = (radius, h) => [x + r * radius * cos(a), v + r * radius * sin(a), high - h * r];
    d.bar(trim, at(0.87, 1.55), at(1.36, 0.36), 0.19 * r, 0.25 * r);
  }
  slab(1.35 * r, high - 0.26 * r, high);
}

// The entrance faces King George Square. The ground rises about 2.5 m
// from the Adelaide Street corner on the left to Ann Street on the right.
function hall(d, image) {
  const stone = "ashlar #b58a6c", trim = "stone #cca17f", light = "flood #be926f";
  const { k, far } = d, low = -3.3, floor = 3.46, cap = 16.87, cornice = 20.13, head = 21.52;
  const plinth = (f, y = floor) => {
    k.pane(granite, f, 0, f.long, low, y, 0);
    d.band(f, 0, f.long, y - 0.35, y, 0.22, granite, ends);
  };
  const entablature = (f, parapet = true) => {
    k.pane(stone, f, 0, f.long, cap, cornice, 0);
    if (!far) d.band(f, 0, f.long, cap, cap + 0.46, 0.22, trim, ends);
    d.edge(f, cornice, 0.8, trim, 0.57);
    if (parapet) {
      k.block(stone, f, 0, f.long, cornice, head, -0.44, 0);
      if (!far) k.block(trim, f, -0.1, f.long + 0.1, head, head + 0.19, -0.54, 0.12);
    }
  };
  const windows = (f, n, doors = false, recessed = false) => {
    const at = bays(0, f.long, n);
    if (recessed) {
      const fill = face => d.sash(face, 3, 5, { m: "metal #51463d", glass: "glass #201f24" });
      d.range(f, 0, f.long, floor, cap, [
        { at, y: [doors ? floor : 4.13, 9.28], w: 2.28, arch: true, frame: 0.2, m: stone, fill: doors ? d.plain(M.door) : fill },
        { at, y: [10.23, 15.67], w: 2.24, frame: 0.18, m: stone, fill },
      ], far ? dark : "stone #87664f");
      return;
    }
    d.range(f, 0, f.long, floor, cap, [
      { at, y: [doors ? floor : 4.36, 9.11], w: doors ? 2.3 : 1.85, arch: true, frame: 0.25, m: trim, cols: 3, rows: 4, ...(doors && { fill: d.plain(M.door) }) },
      { at, y: [10.68, 14.89], w: 1.85, frame: 0.24, m: trim, cols: 3, rows: 4, hood: "flat" },
    ], far && doors ? dark : stone);
    if (!far) d.band(f, 0, f.long, 9.81, 10.11, 0.23, trim);
  };
  const pavilion = (p, faces, n, entry) => {
    around(p).forEach((f, i) => {
      if (!faces.includes(i)) return;
      plinth(f); entablature(f);
      if (!far && f.long > 3.1) for (const u of bays(0.38, f.long - 0.38, n)) {
        k.slab(dark, f, [[u - 0.67, 0.42], [u + 0.67, 0.42], ...arc([u, 1.89], 0.67, 0, 180, 10)], 0.01, 0.09);
        k.hoop(granite, f, [u, 1.89], [[0.84, 0], [0.84, 0.16], [0.67, 0.16]], 10, 0, 0.5);
      }
      if (f.long < 3) k.pane(stone, f, 0, f.long, floor, cap, 0);
      else {
        windows(f, n, entry && i === faces[0]);
        if (!far) for (const u of [0.7, f.long - 0.7]) d.pilaster(f, u, 1.15, floor, cap, { m: light, trim, out: 0.3, cap: "ionic" });
      }
    });
    k.lid(roof, p, cornice);
  };
  // Corner blocks and side entrances. Narrow returned walls make the
  // shadows at the ends of each recessed range.
  for (const e of both) {
    const x = (a, b) => e > 0 ? [a, b] : [-b, -a], i = e > 0 ? 1 : 3;
    pavilion(box(...x(30.7, 41.6), -38.1, -27.4), [0, i, 2, 4 - i], 3);
    pavilion(box(...x(32, 41.6), 32.5, 41.9), [2, i, 0, 4 - i], 3);
    pavilion(box(...x(39.9, 42.6), -6, 11), [i, 0, 2], 5, true);
    for (const [a, b] of [[-27.4, -6], [11, 32.5]]) {
      const f = around(box(-40, 40, a, b))[i];
      plinth(f); windows(f, 6); entablature(f);
      if (!far) for (const u of span(5, f.long / 6, f.long * 5 / 6)) d.pilaster(f, u, 1.03, floor, cap, { m: stone, trim, out: 0.34, cap: "ionic" });
    }
    // The colonnades have their own floor and soffit in front of the recessed wall.
    const [a, b] = x(11.5, 30.7), f = side([a, -36.8], [b, -36.8]), p = box(a, b, -36.8, -33.4);
    plinth(f); windows(moved(f, -3.4), 6, false, true); entablature(f);
    if (!far) for (const u of bays(0.64, f.long - 0.64, 6)) {
      const r = 0.67;
      k.slab(dark, f, [[u - r, 0.27], [u + r, 0.27], ...arc([u, 1.91], r, 0, 180, 10)], 0, 0.08);
      k.hoop(granite, f, [u, 1.91], [[0.84, 0], [0.84, 0.14], [r, 0.14]], 10, 0, 0.5);
      for (const a of [-0.25, 0, 0.25]) k.block(granite, f, u + a - 0.033, u + a + 0.033, 0.28, 2.39, 0.08, 0.12);
    }
    k.lid(granite, p, floor); k.lid(trim, p, cap, true);
    for (const u of span(7, 0.75, f.long - 0.75)) d.col(f, u, -0.76, floor, cap, 0.5, "ionic", trim, trim);
    if (!far) d.rail(f, 0, f.long, floor, 1.1, 3.6, trim, -0.6);
  }
  const rear = side([32, 41.8], [-32, 41.8]);
  plinth(rear); windows(rear, 17); entablature(rear);
  const portico = side([-11.5, -42], [11.5, -42]), porch = box(-11.5, 11.5, -42, -33.4);
  plinth(portico);
  if (!far) {
    for (const u of [5.38, 11.5, 17.62]) {
      k.block(trim, portico, u - 1.46, u + 1.46, -0.25, 3.02, 0, 0.13);
      k.pane(M.door, portico, u - 1.24, u + 1.24, -0.22, 2.82, 0.15);
      for (const e of both) {
        k.pane(M.glass, portico, u + e * 0.57 - 0.5, u + e * 0.57 + 0.5, 0.42, 2.35, 0.17);
        k.block(dark, portico, u + e * 1.78 - 0.13, u + e * 1.78 + 0.13, 1.93, 2.58, 0, 0.24);
        k.pane(M.lamp, portico, u + e * 1.78 - 0.11, u + e * 1.78 + 0.11, 1.99, 2.5, 0.26);
      }
    }
  }
  windows(moved(portico, -8.6), 5, true, true); entablature(portico, false);
  k.lid(granite, porch, floor); k.lid(trim, porch, cap, true);
  // A continuous dark sill, with six freestanding columns between square end piers.
  k.block("stone #5d4940", portico, -0.09, 23.09, 3.05, floor, -0.01, 0.53);
  for (const u of span(6, 4.02, 18.98)) fluted(d, portico, u, -1.04, floor, cap, 0.7, "stone #c39878", trim);
  if (!far) for (const u of [1.21, 21.79]) {
    d.pilaster(portico, u, 1.84, floor, cap, { cap: "leaf", m: light, trim, out: 0.18 });
  }
  for (const i of [1, 3]) {
    const f = around(porch)[i]; entablature(f, false); plinth(f);
    k.block(stone, f, 0, f.long, floor, cap, -2.42, 0);
    if (!far) for (const u of [1.16, f.long - 1.16]) d.pilaster(f, u, 1.72, floor, cap, { cap: "leaf", m: light, trim, out: 0.24 });
  }
  // A plain recessed tympanum. The sculpted group is deliberately omitted.
  d.pediment(portico, 11.5, 11.9, cornice, 5.06, -1, 0, { m: "ashlar #956b49", trim, out: 0.65, thick: 0.55, teeth: far ? 0 : 0.58 });
  d.ridged(roof, -11.6, 11.6, -41.8, -31.5, cornice, 25.11, { along: "v" });

  // Roof ranges and the four light wells around the circular auditorium.
  const court = box(-27, 27, -22, 27);
  d.deck(roof, box(-40, 40, -36.8, 41.8), [court], cornice - 0.04);
  for (const f of within(court)) {
    const at = bays(0, f.long, 14);
    d.range(f, 0, f.long, 8.8, cornice, [{ at, y: [11, 14.2], w: 1.5, cols: 2, rows: 2, frame: 0 }]);
  }
  k.lid(roof, court, 8.8);
  for (const e of both) {
    d.prism(stone, roof, centred(e * 22, 2.5, 5.1, 6), 8.7, 17.2);
    d.prism(stone, roof, centred(0, 2.5 + e * 21, 8.4, 3.7), 8.7, 17.1);
  }
  const drum = ngon([0, 2.5], 17.6, far ? 20 : 36);
  d.prism("brick #ad8068", roof, drum, 8.6, 20.8);
  if (!far) for (const f of around(drum)) {
    k.pane(dark, f, 0.48, f.long - 0.48, 17.4, 19.8, 0.04);
    d.band(f, 0, f.long, 20.35, 20.8, 0.32, trim);
  }
  d.dome(copper, 0, 2.5, 15.5, 20.8, 7.1, { ribs: far ? 0 : 32, rib: seam, n: far ? 20 : 64, steps: far ? 4 : 10, wide: 0.16 });
  k.turned(seam, 0, 2.5, [[1.72, 27.7], [1.72, 28.3], [0.24, 28.6]], 16);
  hallTower(d, image, stone, trim, light);
}

// The observation deck is 76 m above the square. The four dials are
// nearly 5 m in diameter. The weathered copper roof ends in an open ball.
function hallTower(d, image, stone, trim, light) {
  const { k, far } = d, x = -0.3, v = -31.7, sq = r => centred(x, v, r);
  const slab = (r, a, b, m = trim) => { d.prism(m, m, sq(r), a, b); k.lid(m, sq(r), a, true); };
  const metal = "copper #46635e", bronze = "metal #8d7146", r = 4.81, dialHeight = 48.7;
  slab(5.87, 18.31, 24.29, stone);
  slab(6.14, 24.28, 24.73);
  slab(5.98, 24.72, 26.09, stone);
  slab(6.18, 26.08, 26.43);
  if (!far) for (const f of around(sq(5.98))) {
    for (const u of bays(0.26, f.long - 0.26, 8)) k.block(trim, f, u - 0.23, u + 0.23, 24.78, 26.08, 0, 0.14);
  }
  // The face of the shaft is recessed from the corner piers. It has no
  // openings below the dial. The four clocks share a gilded rim.
  for (const f of around(sq(r))) {
    const panel = f.out[1] < -0.9 ? light : "stone #ba8e69";
    k.pane(panel, f, 1.23, f.long - 1.23, 26.39, 57.94, 0);
    for (const u of [0.44, 2 * r - 0.44]) k.block(stone, f, u - 0.81, u + 0.81, 26.36, 59.55, -0.39, 0.38);
    k.block(stone, f, -0.35, f.long + 0.35, 57.89, 59.55, -0.18, 0.38);
    clock(d, image, f, r, dialHeight, 2.48);
    if (!far) {
      d.hoop(bronze, f, [r, dialHeight], [[2.84, 0.11], [2.82, 0.33], [2.46, 0.33], [2.46, 0.14]], 56);
      d.hoop(M.gold, f, [r, dialHeight], [[2.77, 0.33], [2.76, 0.37], [2.68, 0.37]], 56);
      d.band(f, 1.23, f.long - 1.23, 52.44, 52.66, 0.12, trim);
    }
    d.edge(moved(f, 0.36), 59.76, 0.58, trim, 0.47);
  }
  slab(5.78, 59.67, 60.02);
  slab(5.12, 59.99, 64.36, stone);
  for (const f of around(sq(5.12))) {
    for (const y of [61.38, 63.57]) d.band(f, 0, f.long, y, y + 0.25, 0.19, trim, ends);
    if (far) continue;
    for (const u of bays(0.1, f.long - 0.1, 5)) {
      k.block("ashlar #b49674", f, u - 0.83, u + 0.83, 61.76, 63.47, 0, 0.04);
      k.block(stone, f, u - 0.69, u + 0.69, 61.89, 63.33, 0.04, 0.17);
      for (const a of [-0.46, 0, 0.46]) k.block(trim, f, u + a - 0.104, u + a + 0.104, 60.15, 61.34, 0, 0.12);
    }
  }
  slab(5.28, 64.32, 64.6);
  // Bell frame visible between the colonnades.
  slab(1.96, 64.56, 74.97, dark);
  for (const f of around(sq(3.06))) {
    if (!far) for (const h of [65.64, 69.76]) {
      k.block(dark, f, 0, f.long, h, h + 0.25, -0.24, 0.12);
      for (const e of both) d.bar(dark, [...f.plan(e > 0 ? 0 : f.long), h], [...f.plan(e > 0 ? f.long : 0), h + 4.1], 0.15);
    }
    if (!far) for (const u of [1.25, 4.87]) k.turned(bronze, ...f.plan(u, -0.21), [[0.32, 68.48], [0.77, 68.56], [0.51, 69.02], [0.42, 69.61], [0.08, 69.75]], 10);
  }
  for (const f of around(sq(4.24))) {
    for (let j = 0; j < 5; j++) d.col(f, f.long * j / 5, 0, 64.57, 74.62, 0.35, "ionic", light, trim);
    if (!far) d.band(f, 0, f.long, 73.92, 74.57, 0.41, light, ends);
    d.edge(f, 76.02, 0.86, trim, 0.4);
  }
  slab(4.71, 74.38, 75.93, light);
  slab(5.1, 75.92, 76.12, trim);
  // Keep the solid curb low. An open railing leaves the copper slopes visible from the square.
  const eave = 76.12, crown = 87.66;
  for (const f of around(sq(4.86))) {
    k.block(stone, f, 0, f.long, eave, 76.48, -0.26, 0);
    if (far) continue;
    d.bar(dark, [...f.plan(0), 77.34], [...f.plan(f.long), 77.34], 0.09);
    for (const u of span(9, 0, f.long).slice(0, -1)) {
      d.bar(dark, [...f.plan(u), 76.42], [...f.plan(u), 77.38], 0.08);
    }
  }
  d.slopes(metal, sq(4.57), eave, sq(0.76), crown);
  if (!far) for (const [i, f] of around(sq(4.58)).entries()) {
    const g = around(sq(0.77))[i];
    for (let j = 0; j < 8; j++) d.bar(j % 2 ? dark : "metal #887a5e", [...f.plan(f.long * j / 8), eave], [...g.plan(g.long * j / 8), crown], j ? 0.105 : 0.19);
    for (let j = 1; j < 10; j++) {
      const h = mix(eave, crown, j / 10), q = around(sq(mix(4.58, 0.77, j / 10)))[i];
      d.bar(dark, [...q.plan(0), h], [...q.plan(q.long), h], 0.056);
    }
  }
  slab(0.94, crown, 87.94, metal);
  slab(0.57, 87.94, 89.36, dark);
  if (!far) for (const corner of sq(0.68)) d.bar(bronze, [...corner, 87.94], [...corner, 89.36], 0.15);
  slab(0.87, 89.36, 89.51, metal);
  d.slopes(metal, sq(0.87), 89.51, sq(0.22), 90.16);
  k.turned(dark, x, v, [[0.22, 90.15], [0.12, 90.3], [0.1, 92]], 8);
  if (!far) for (let i = 0; i < 4; i++) {
    const a = i * PI / 4, ball = t => [x + 0.81 * cos(a) * cos(t), v + 0.81 * sin(a) * cos(t), 91 + 0.81 * sin(t)];
    for (let j = 0; j < 16; j++) d.bar(metal, ball(j * PI / 8), ball((j + 1) * PI / 8), 0.093);
  }
}

// The Treasury occupies a whole block. There is a basement, then three
// levels of verandas on Queen, William and George Streets. Elizabeth Street
// has windows instead. Each corner projects beyond its adjoining arcade.
function treasury(d) {
  const { k, far } = d, base = 2.3, eaves = 19.8, low = -3;
  const buff = "ashlar #ac815e", edge = "stone #cda379", recess = "ashlar #795a44", plinth = "ashlar #a58268", light = "flood #c29469";
  const floor = [base, 8.55, 14.15, eaves], outline = box(-32.5, 32.5, -43, 37), court = box(-15, 15, -23, 21);
  const band = (f, y, off = 0) => {
    if (!far) d.band(f, 0, f.long, y - 0.57, y - 0.3, 0.32, buff, ends, off);
    d.band(f, 0, f.long, y - 0.3, y, 0.5, edge, ends, off);
  };
  const foot = (f, n) => {
    const holes = far ? [] : bays(0, f.long, n).map(u => d.hole(f, u, 1.4, 0.25, 1.65, { cols: 2, rows: 1, deep: 0.34 }));
    k.wall(plinth, f, 0, f.long, low, base, 0, holes);
    if (!far) d.courses(plinth, f, 0, f.long, low, base - 0.4, { pitch: 0.54, out: 0.055, holes });
    band(f, base);
  };
  const finish = (f, high, tower = false) => {
    d.edge(f, high, 0.93, edge, 0.61);
    if (tower) return;
    d.rail(f, 0, f.long, high, 1.28, 3.95, edge);
    if (!far) for (const u of span(max(2, round(f.long / 4.02) + 1), 0.33, f.long - 0.33)) {
      k.block(buff, f, u - 0.31, u + 0.31, high, high + 1.52, -0.52, 0.11);
      k.block(edge, f, u - 0.39, u + 0.39, high + 1.49, high + 1.64, -0.62, 0.19);
      k.turned(edge, ...f.plan(u, -0.18), [[0.25, high + 1.61], [0.14, high + 1.83], [0.29, high + 1.98], [0.22, high + 2.24], [0.048, high + 2.43]], 8);
    }
  };
  const block = (p, front, n = 3, street = false) => {
    for (const [i, f] of around(p).entries()) {
      const count = f.long < 3 ? 0 : (front.includes(i) ? n : round(f.long / 3.8)), at = bays(0.3, f.long - 0.3, count);
      foot(f, count);
      d.range(f, 0, f.long, base, eaves, [
        { at, y: [3.12, 7.3], w: 1.68, arch: true, m: edge, cols: 2, rows: 3, key: 0.32 },
        { at, y: [9.48, 12.78], w: 1.74, arch: !street, m: edge, cols: 2, rows: 3, frame: 0.23 },
        { at, y: [15, 17.85], w: 1.48, m: edge, cols: 2, rows: 2 },
      ], buff);
      if (!far) {
        for (const y of floor.slice(1, 3)) band(f, y);
        if (!street) for (const u of span(count + 1, 1.01, f.long - 1.01)) {
          d.col(f, u, 0.27, floor[1], floor[2] - 0.51, 0.255, "ionic", light, edge);
          d.pilaster(f, u, 0.52, floor[2], 18.94, { m: buff, trim: edge, out: 0.19 });
        }
        for (const u of [0.38, f.long - 0.38]) {
          k.block(light, f, u - 0.38, u + 0.38, base, eaves - 0.5, 0, 0.19);
          if (!street) for (let y = base; y < eaves - 0.85; y += 0.62) k.block(edge, f, u - 0.45, u + 0.45, y, y + 0.53, 0.17, 0.25);
        }
      }
      finish(f, eaves);
    }
    k.lid(roof, p, eaves);
  };
  // Deep arches. Each opening has a soffit, a shaded wall with a door
  // at the back, and a short balustrade between the piers.
  const arcade = (f, n, central = false, entry = false) => {
    const pitch = f.long / n, at = bays(0, f.long, n);
    foot(f, n);
    if (far) {
      k.pane(recess, f, 0, f.long, base, eaves, -1.1);
      for (const u of span(n + 1, 0.38, f.long - 0.38)) d.curb(light, f, u - 0.45, u + 0.45, base, floor[2], -1.2, 0.16);
      for (const u of span((central ? n : 2 * n) + 1, 0.28, f.long - 0.28)) k.pane(light, f, u - 0.23, u + 0.23, floor[2], eaves, 0.12);
      for (const y of floor.slice(1)) k.block(edge, f, 0, f.long, y - 1.15, y, -1.25, 0.22);
    } else for (const j of [0, 1, 2]) {
      const y0 = floor[j], y1 = floor[j + 1], r = (pitch - (j ? 0.94 : 1.13)) / 2;
      if (j === 2) {
        // The top veranda has horizontal lintels and a closer colonnade.
        const count = central ? n : 2 * n;
        k.pane(recess, f, 0, f.long, y0, y1, -2.71);
        for (const u of at) k.pane(dark, f, u - 0.92, u + 0.92, y0, y1 - 1.23, -2.61);
        k.block(buff, f, 0, f.long, y0 - 0.19, y0 + 0.18, -2.8, 0.19);
        k.block(buff, f, 0, f.long, y1 - 1.21, y1, -2.81, 0.15);
        for (const u of span(count + 1, 0.27, f.long - 0.27)) {
          const r = central ? 0.36 : 0.22;
          k.block(light, f, u - r, u + r, y0 + 0.11, y1 - 1.15, -0.71, 0.08);
          for (const h of [y0 + 0.29, y1 - 1.43]) k.block(edge, f, u - r - 0.07, u + r + 0.07, h, h + 0.21, -0.8, 0.17);
        }
        continue;
      }
      const holes = at.map(u => {
        const arch = y1 - 1.05, h = { u0: u - r, u1: u + r, y0, y1: arch, deep: 2.6, arch: true };
        k.hoop(edge, f, [u, arch - r], [[r + 0.25, 0], [r + 0.22, 0.14], [r, 0.14], [r, 0]], 10, 0, 0.5);
        k.block(edge, f, u - 0.2, u + 0.2, arch - 0.15, arch + 0.36, 0.08, 0.27);
        k.pane(recess, f, u - r, u + r, y0, arch, -2.61);
        const a = min(r * 0.72, 0.92);
        k.pane(j ? M.glass : M.door, f, u - a, u + a, y0 + 0.04, arch - 0.85, -2.59);
        k.block(buff, f, u - 0.055, u + 0.055, y0, arch - 0.85, -2.58, -2.47);
        if (!entry || j) d.rail(f, u - r, u + r, y0, 0.94, 10, edge, -0.09);
        return h;
      });
      k.wall(j ? buff : light, f, 0, f.long, y0, y1, 0, holes);
      for (let i = 0; i <= n; i++) {
        const u = min(f.long - 0.23, max(0.23, pitch * i));
        if (j) d.col(f, u, 0.12, y0, y1 - 0.82 - r, 0.275, j === 1 ? "ionic" : "leaf", light, edge);
        else d.pilaster(f, u, 0.76, y0, y1 - 0.93 - r, { m: buff, trim: edge, out: 0.22 });
      }
      if (j < 2) band(f, y1);
    }
    finish(f, eaves, central);
    if (!central) return;
    const p = [f.plan(0, 0.02), f.plan(f.long, 0.02), f.plan(f.long, -9), f.plan(0, -9)];
    // Use the mapped 27 m for the top of the stonework. Leave out
    // the separate flagpoles, whose heights are unknown.
    const r = 1.47, rise = 1.72;
    if (far) {
      for (const g of around(p)) k.pane(buff, g, 0, g.long, eaves, 24.9, 0);
      for (const u of at) k.pane(recess, f, u - 1.32, u + 1.32, eaves + 0.36, 23.79, 0.1);
      d.edge(f, 24.9, 0.52, edge);
      d.pediment(f, f.long / 2, f.long / 2 + 0.3, 24.9, rise, -1, 0.17, { m: buff, trim: edge, thick: 0.37, out: 0.4 });
      k.lid(roof, p, 24.9);
      return;
    }
    k.pane(recess, f, 0, f.long, eaves, 24.87, -2.34);
    k.wall(buff, f, 0, f.long, eaves, 24.75, 0, at.map(u => ({ u0: u - r, u1: u + r, y0: eaves, y1: 23.99, arch: true, open: true, deep: 2.37 })));
    for (const u of at) {
      if (!far) k.hoop(edge, f, [u, 23.99 - r], [[r + 0.27, 0], [r + 0.27, 0.19], [r, 0.19]], 14, 0, 0.5);
      k.pane(dark, f, u - 1.08, u + 1.08, eaves + 0.1, 23.2, -2.31);
    }
    for (const u of span(4, 0.48, f.long - 0.48)) d.col(f, u, 0.23, eaves, 24.14, 0.31, "leaf", light, edge);
    d.edge(f, 24.9, 0.55, edge, 0.36);
    for (const g of around(p).slice(1)) {
      d.range(g, 0, g.long, eaves, 24.75, [{ at: bays(0.5, g.long - 0.5, 3), y: [21.35, 23.68], arch: true, w: 1.28, cols: 2, rows: 2, m: edge }], buff);
      d.edge(g, 24.9, 0.55, edge);
    }
    k.lid(roof, p, 24.9);
    d.pediment(f, f.long / 2, f.long / 2 + 0.3, 24.9, rise, -1, 0.17, { m: buff, trim: edge, thick: 0.37, out: 0.4 });
    if (!far) {
      const lowStep = entry ? 0.38 : -0.68, steps = round((base - lowStep) / 0.16);
      for (let j = 0; j < steps; j++) k.block(plinth, f, 0.25, f.long - 0.25, lowStep - 1, mix(base, lowStep, j / steps), j * 0.34, (j + 1) * 0.34);
      for (const u of [0.36, f.long - 0.36]) {
        k.block(buff, f, u - 0.36, u + 0.36, lowStep - 0.5, base + 0.92, 0.03, steps * 0.34 + 0.31);
        k.block(edge, f, u - 0.43, u + 0.43, base + 0.92, base + 1.13, 0, steps * 0.34 + 0.41);
      }
    }
  };
  for (const e of both) {
    const x = (a, b) => e < 0 ? [-b, -a] : [a, b], i = e < 0 ? 3 : 1;
    block(box(...x(22, 34.5), 32.6, 43.1), [2, i]);
    block(box(...x(22, 34.5), -43.15, -32.5), [0, i]);
    const wing = side([32.5 * e, -32.5 * e], [32.5 * e, 32.6 * e]), mid = wing.long / 2;
    for (const [a, b] of [[0, mid - 6], [mid + 6, wing.long]]) arcade(side(wing.plan(a), wing.plan(b)), 7);
    arcade(side(wing.plan(mid - 6, 1.4), wing.plan(mid + 6, 1.4)), 3, true);
    for (const u of [mid - 6, mid + 6]) {
      const f = side(wing.plan(u, u < mid ? 0 : 1.4), wing.plan(u, u < mid ? 1.4 : 0));
      k.pane(buff, f, 0, f.long, low, eaves, 0);
    }
  }
  for (const [a, b] of [[22, 6], [-6, -22]]) arcade(side([a, 37], [b, 37]), 4);
  arcade(side([6, 38.25], [-6, 38.25]), 3, true, true);
  for (const e of both) {
    const f = side([6 * e, e > 0 ? 37 : 38.25], [6 * e, e > 0 ? 38.25 : 37]);
    k.pane(buff, f, 0, f.long, low, eaves, 0);
  }
  block(box(-22, 22, -43, -35), [0], 12, true);
  d.deck(roof, outline, [court], eaves - 0.04);
  for (const f of within(court)) {
    const at = bays(0, f.long, round(f.long / 3.3));
    d.range(f, 0, f.long, base, eaves, [3.6, 9.5, 15.4].map(y => ({ at, w: 1.4, y: [y, y + 2.7], cols: 2, rows: 2, frame: 0 })), buff);
  }
  k.lid(granite, court, base);
  // The stairs have glazed roof lanterns. The register also describes
  // galleries on the courtyard side, reached from the long corridors.
  if (!far) {
    const zinc = "metal #acb2ae";
    for (const e of both) {
      const x = e * 17.32, v = -1;
      const p = centred(x, v, 1.51, 5.31);
      d.prism(edge, zinc, p, 19.74, 21.1);
      d.ridged("glass #73858a", x - 1.54, x + 1.54, v - 5.31, v + 5.31, 21.1, 21.77, { along: "v", hip: 1.45 });
      for (const y of span(8, v - 3.84, v + 3.84)) for (const t of both) d.bar(zinc, [x + t * 1.54, y, 21.14], [x, y, 21.83], 0.09);
    }
    for (const f of within(court)) for (const y of [8.56, 14.13]) {
      k.block(buff, f, 0, f.long, y - 0.25, y, 0, 1.37);
      k.block(dark, f, 0.05, f.long - 0.05, y + 0.91, y + 1.01, 1.17, 1.26);
      k.row(dark, f, 0.05, f.long - 0.05, 0.41, 0.044, y, y + 0.93, 1.17, 1.24);
    }
  }
  for (const e of both) {
    const c = 23 * e;
    d.ridged(roof, c - 6.9, c + 6.9, -40, 35, eaves + 0.02, 22.2, { along: "v", hip: 6.9 });
    const v = e > 0 ? 29 : -32.5;
    d.ridged(roof, -23, 23, v - 6.95, v + 6.95, eaves + 0.06, 22.25, { hip: 6.95 });
  }
}

// St John's. Here u runs down the nave towards the river. The chevet
// needs a much deeper base than the two towers along Ann Street.
function john(d) {
  const { k, far } = d, wall = "ashlar #866f68", dress = "stone #d6b998", tiles = "slate #904f3e", spire = "metal #586869";
  const style = { wall, trim: dress, roof: tiles }, where = { at: [0, 0], turn: 0, z: 0 };
  const parts = [], win = (w, y, h, lights = 2) => far ? null : { w, y, h, lights };
  const aisle = win(2.22, 2, 5.9), high = win(2.8, 12.3, 5.4, 3);
  const nave = (u, bays) => parts.push({ u, v: [-5.1, 5.1], h: [0, 18.75], ridge: 25.7, bays, win: high, top: "eaves", skip: "ew" });
  nave([-35.3, 3.4], 7); nave([12.3, 27.6], 3);
  for (const e of both) {
    const v = (a, b) => e < 0 ? [-b, -a] : [a, b], n = e < 0 ? "s" : "n", inside = e < 0 ? "n" : "s";
    for (const [a, b, count, width] of [[-26.4, 3.1, 5, 10.55], [12.45, 27.6, 3, 9.35]]) {
      parts.push({ u: [a, b], v: v(5, width), h: [0, 9.1], roof: "lean", high: inside, ridge: 11.8, skip: inside + "ew", bays: count, win: { [n]: aisle }, buttress: far ? 0 : 1.24, pin: 2.55 });
      if (!far) for (const u of span(count + 1, a + 0.3, b - 0.3)) {
        const f = side([u, e * 5.1], [u, e * width]), profile = [[0, 13.4], [1.2, 13], [2.5, 12.25], [width - 5.1, 9], [width - 5.1, 10.8], [0, 15.2]];
        k.slab(wall, f, profile, -0.29, 0.29);
        d.bar(dress, [u, e * 5, 15.32], [u, e * width, 10.86], 0.7, 0.19);
      }
    }
    parts.push({ u: [2.75, 12.75], v: v(4.8, 18.8), along: "v", h: [0, 18.7], ridge: 25.65, skip: inside, bays: 3,
      win: { e: high, w: high }, ends: far ? {} : { [n]: { y: 6.5, h: 13.2, w: 5.45, lights: 4, transom: 1 } }, buttress: far ? 0 : 1 });
    for (const u of [3.5, 12]) {
      const c = [u, e * 18.35];
      k.turned(wall, ...c, [[1.04, -2], [1.04, 20.6]], 8);
      k.turned(dress, ...c, [[1.13, 20.4], [1.13, 20.85], [0.96, 21.1]], 8);
      k.turned(spire, ...c, [[1.12, 21.1], [0.05, 25.8]], 8);
    }
  }
  for (const [r, h, ridge, w] of [[9.35, [0, 9.1], 12.1, aisle], [5.1, [9.1, 18.75], 25.7, win(1.75, 12, 5.2)]]) {
    parts.push({ apse: [27.6, 0], r, h, ridge, sides: 7, win: w, top: "eaves", buttress: far ? 0 : 0.72 });
  }
  // Carry the outer corners and each of the buttresses down to the
  // river side of the hill. The apse kit gives its radius to a face.
  const curve = arc([27.6, 0], 9.35 / cos(PI / 14), -90, 90, 7);
  curve[0] = [27.6, -9.35];
  curve[7] = [27.6, 9.35];
  const foot = grow([[12.3, -9.35], ...curve, [12.3, 9.35]], 0.1);
  d.prism(wall, wall, foot, -11, 0.3);
  k.ledge(dress, foot, [[0.06, -0.08], [0.2, 0], [0.2, 0.31], [0, 0.45]]);
  if (!far) {
    for (let i = 1; i < 7; i++) {
      const f = side(curve[i], curve[i + 1]);
      k.block(wall, f, -0.32, 0.52, -10.5, -1.47, -0.11, 0.79);
      k.block(dress, f, -0.37, 0.57, -1.74, -1.46, -0.15, 0.87);
    }
    for (const e of both) {
      const a = [12.45, e * 9.35], b = [27.6, e * 9.35];
      const f = e < 0 ? side(a, b) : side(b, a);
      for (const u of [0.36, 5.05, 10.1, 14.79]) k.block(wall, f, u - 0.39, u + 0.39, -6.75, -1.48, -0.1, 1.27);
    }
  }
  const g = church(d, where, style, parts);
  const west = side([-35.38, 5.15], [-35.38, -5.15]);
  // A single large recess over the three doors. The pale stone screen
  // carries three narrow lancets and two tiers of empty niches.
  const doorways = [2.01, 5.15, 8.29], recess = moved(west, -1.31);
  k.pane("ashlar #bd9f7b", recess, 0, 10.3, -2.23, 21, 0);
  k.wall(wall, west, 0, west.long, -2.38, 20.7, 0, [
    ...doorways.map(u => ({ u0: u - 1.33, u1: u + 1.33, y0: 0.52, y1: 5.47, arch: true, rise: 1.79, deep: 1.31, open: true })),
    { u0: 0.65, u1: 9.65, y0: 9.69, y1: 20.1, arch: true, rise: 4.5, deep: 1.31, side: dress },
  ]);
  k.slab(wall, west, [[0, 20.69], [10.3, 20.69], [5.15, 26.4]], -0.6, 0);
  if (!far) {
    const lace = { ...style, trim: "stone #e4cfaf" };
    for (const u of [0.09, 10.21]) d.bar(dress, [...west.plan(u), 20.76], [...west.plan(5.15), 26.5], 0.65, 0.32);
    d.steps(west, -0.48, 10.78, -1.66, 0.53, 0, 0.33, granite);
    k.block(dress, west, 0, 10.3, 9.18, 9.68, -0.13, 0.55);
    d.band(west, 0, 10.3, 6.91, 7.22, 0.31, dress, ends);
    k.hoop(dress, west, [5.15, 15.6], [[4.94, 0], [4.94, 0.22], [4.71, 0.39], [4.51, 0.18], [4.24, -0.55], [4.24, -0.76], [4.02, -1.23]], 36, 0, 0.5);
    for (const u of [1.02, 9.28]) k.block(dress, west, u - 0.36, u + 0.36, 9.64, 15.65, -1.27, -0.6);
    for (const u of doorways) {
      k.pane(M.door, recess, u - 1.32, u + 1.32, 0.54, 5.52, 0.04);
      hood(d, west, u, 5.47, 1.32, 1.79, dress, 0.23, 0.31);
      for (const e of both) d.bar(dress, [...west.plan(u + e * 1.52, 0.18), 4.38], [...west.plan(u, 0.18), 6.59], 0.25);
      const x = mix(5.15, u, 0.67), h = u === 5.15 ? 8.15 : 7.08;
      great(d, recess, x, { y: 9.81, w: 1.04, h, lights: 1, wheel: false }, 0, lace);
    }
    for (const u of [0.44, 3.58, 6.72, 9.86]) {
      d.col(west, u, 0.16, 0.52, 3.71, 0.21, "leaf", dress, dress);
      k.hoop(dress, west, [u, 6.01], [[0.67, 0.02], [0.67, 0.17], [0.51, 0.17], [0.51, 0.02]], 14);
    }
    for (const u of bays(0.45, 9.85, 10)) {
      k.slab("ashlar #9e846a", west, [[u - 0.34, 7.48], [u + 0.34, 7.48], [u + 0.34, 8.39], [u, 8.93], [u - 0.34, 8.39]], 0, 0.05);
      hood(d, west, u, 8.93, 0.31, 0.55, dress, 0.12, 0.14);
    }
    for (const u of [3.89, 5.15, 6.41]) great(d, west, u, { y: 21.29, w: 0.6, h: u === 5.15 ? 2.78 : 1.91, lights: 1, wheel: false }, 0, lace);
    for (const u of [0, 10.3]) {
      const c = west.plan(u, 0.96);
      for (const [a, b, depth] of [[-2, 6.4, 1.9], [6.4, 12.52, 1.58], [12.52, 19.41, 1.33]]) {
        k.block(wall, west, u - 0.62, u + 0.62, a, b, -0.84, depth);
        k.block(dress, west, u - 0.71, u + 0.71, b - 0.26, b + 0.12, -0.93, depth + 0.1);
      }
      k.turned(wall, ...c, [[0.83, 19.31], [0.83, 21.5], [0.94, 21.7]], 8);
      k.turned(dress, ...c, [[0.94, 21.7], [0.97, 21.94], [0.04, 24.7]], 8);
    }
  }
  // Two slender turrets at the outer angles of the chevet.
  for (const e of both) {
    const c = [34.75, 5.37 * e];
    k.turned(wall, ...c, [[1.08, -9], [1.08, 14.3], [0.94, 14.62], [0.94, 17.1]], 8);
    k.turned(dress, ...c, [[1, 16.83], [1, 17.17]], 8);
    k.turned(spire, ...c, [[1.06, 17.12], [0.05, 22.35]], 8);
    if (!far) for (const f of around(ngon(c, 0.89, 8))) k.pane(dark, f, 0.21, f.long - 0.21, 14.71, 16.57, 0.09);
  }
  function steeple(c, w, shoulder, tip) {
    const a = w / 2;
    g.tower(c, { w, z0: -1.92, z1: shoulder, top: far ? "none" : "open", corners: far ? 0 : 1.16, pins: far ? 0 : 5.19,
      lines: far ? [] : [7.8, 17.7, shoulder - 9.1],
      stages: far ? [] : [
        { y: 3.2, h: 3.77, w: 1.22, sides: [1, 3] }, { y: 10.14, h: 6.56, w: 2.42, lights: 2, sides: [1, 3] },
        { y: shoulder - 8.15, h: 6.97, w: 1.45, kind: "bell", n: 3, edge: 0.16, lights: 1, wheel: false },
      ] });
    const f = side([c[0] - a, c[1] + a], [c[0] - a, c[1] - a]);
    if (!far) {
      for (const u of [1.19, f.long - 1.19]) {
        for (const [y, h, depth] of [[-1.75, 8.31, 1.47], [8.31, 17.02, 1.04], [17.02, 21.04, 0.71]]) {
          k.block(wall, f, u - 0.61, u + 0.61, y, h, -0.11, depth);
          k.block(dress, f, u - 0.65, u + 0.65, h - 0.24, h + 0.09, 0, depth + 0.11);
        }
      }
      for (const u of [a - 1.11, a + 1.11]) great(d, f, u, { w: 0.96, h: 4.92, y: 14.7, lights: 1, wheel: false }, 0, style);
    }

    const ring = ngon(c, a - 0.17, 8), crown = ngon(c, 0.08, 8);
    d.slopes(spire, ring, shoulder, crown, tip - 1.65);
    if (!far) for (const [i, f] of around(ring).entries()) {
      d.bar(dark, [...ring[i], shoulder], [...crown[i], tip - 1.65], 0.14);
      if (i % 2) continue;
      const u = f.long / 2;
      k.slab(wall, f, [[0, shoulder], [2 * u, shoulder], [u, shoulder + 4.9]], -1.6, 0);
      k.slab(dress, f, [[u - 1.13, shoulder + 0.36], [u + 1.13, shoulder + 0.36], [u, shoulder + 3.97]], 0, 0.09);
      k.slab(dark, f, [[u - 0.72, shoulder + 0.5], [u + 0.72, shoulder + 0.5], [u, shoulder + 3.12]], 0.09, 0.13);
    }
    k.turned(M.gold, ...c, [[0.13, tip - 1.85], [0.09, tip]], 6);
    if (!far) d.bar(M.gold, [c[0], c[1] - 0.54, tip - 0.6], [c[0], c[1] + 0.54, tip - 0.6], 0.13);
  }
  for (const e of both) steeple([-30.7, e * 9.35], 8.75, 30.7, 49);
  const centre = [7.75, 0], eaves = 29.94;
  g.tower(centre, { w: 10.24, z0: 17.54, z1: eaves, top: "none", m: "ashlar #b08d6a", corners: far ? 0 : 0.78,
    lines: far ? [] : [24.3, 29.1], stages: far ? [] : [{ y: 24.89, h: 3.91, w: 1.46, kind: "bell", n: 4, edge: 0.09, lights: 2 }] });
  const crown = centred(...centre, 5.48);
  d.slopes("slate #495056", crown, eaves, centred(...centre, 0.09), 39.42);
  if (!far) {
    for (const f of around(crown)) {
      d.bar(dark, [...f.plan(0), eaves], [...centre, 39.47], 0.18);
      for (let j = 1; j < 14; j++) {
        const t = j / 14, z = mix(eaves, 39.42, t);
        d.bar("slate #60666b", [...f.plan(f.long * t / 2, -5.48 * t + 0.03), z], [...f.plan(f.long * (1 - t / 2), -5.48 * t + 0.03), z], 0.066);
      }
    }
    k.turned(M.gold, ...centre, [[0.069, 39.31], [0.069, 40.66]], 6);
  }
}

// Customs House sits between two levels. The Queen Street sill is high
// above the river terrace. Its long room ends in a curved colonnade.
function customs(d) {
  const { k, far } = d, wall = "paint #ebc897", edge = "stone #efd6b3", light = "stone #dfb988", podium = "ashlar #b38e6e", floor = 1.88, high = 13.6;
  const win = (at, w = 1.48, arch = false) => [
    { at, w, y: [2.47, 6.85], arch, cols: 2, rows: 3, m: edge, key: 0.28 },
    { at, w, y: [8.53, 11.9], cols: 2, rows: 3, frame: 0.21, m: edge, hood: "flat" },
  ];
  const foot = (f, n) => {
    const holes = far ? [] : bays(0, f.long, n).map(u => d.hole(f, u, 1.28, -2.85, 1.18, { arch: true, cols: 2, rows: 2 }));
    k.wall(podium, f, 0, f.long, -5.5, floor, 0, holes);
    if (!far) d.courses(podium, f, 0, f.long, -3.7, floor - 0.5, { holes, out: 0.04, pitch: 0.65 });
    d.band(f, 0, f.long, floor - 0.35, floor, 0.28, edge, ends);
  };
  const finish = (f, rail = true) => {
    k.pane(wall, f, 0, f.long, high, 15.3, 0);
    d.edge(f, 15.3, 0.58, edge, far ? 0 : 0.48);
    if (rail) d.rail(f, 0, f.long, 15.3, 1.07, 3.1, edge);
  };
  const main = box(-22.15, 15.85, -10.1, 10.1), c = [13.75, 0];
  for (const e of both) {
    const i = e > 0 ? 2 : 0;
    const back = around(box(-9.55, 3.12, -10.1, 10.1))[i];
    foot(back, 4);
    if (e > 0 && !far) {
      const u = back.long / 2, door = d.hole(back, u, 2.41, floor, 6.94, { arch: true, deep: 0.39, fill: d.plain("paint #433324") });
      d.front(back, 0, back.long, floor, high, win([2.71, u, back.long - 2.71], 1.57).map((row, j) => j ? row : { ...row, skip: [1] }), { m: wall, extra: [door] });
      k.hoop(edge, back, [u, 5.735], [[1.43, 0], [1.43, 0.14], [1.21, 0.14]], 16, 0, 0.5);
      k.block(dark, back, u - 0.04, u + 0.04, floor, 5.72, -0.39, -0.32);
    } else d.range(back, 0, back.long, floor, high, win(bays(0, back.long, 4), 1.48, e < 0), wall);
    finish(back, e < 0);
    if (e > 0) {
      for (const u of span(4, 1.09, back.long - 1.09)) fluted(d, back, u, 1.72, floor, high, 0.54, light, edge);
      k.block(wall, back, 0, back.long, high, 15.27, -0.08, 2.4);
      k.block(edge, back, 0, back.long, 15.1, 15.36, 0, 2.78);
      d.curb(wall, back, 0, back.long, 15.36, 16.34, 1.96, 2.43);
      d.curb(edge, back, -0.05, back.long + 0.05, 16.34, 16.52, 1.87, 2.57);
      if (!far) {
        k.row(edge, back, 0, back.long, 0.41, 0.19, 15.84, 16.33, 2.41, 2.56);
        k.row(edge, back, 0, back.long, 0.48, 0.21, 14.83, 15.13, 2.38, 2.66);
        for (const u of span(6, 0.41, back.long - 0.41)) {
          d.curb(edge, back, u - 0.4, u + 0.4, 16.5, 16.67, 1.99, 2.63);
          d.ball(...back.plan(u, 2.44), 16.66, 0.33, edge, 8);
        }
      }
      k.block(podium, back, 0, back.long, -2, floor, 0, 2.31);
      if (!far) {
        d.steps(back, 0.4, back.long - 0.4, 1.18, floor, 2.26, 0.35, podium);
        for (const u of [5.02, 7.65]) {
          d.bar("gold #ad8e56", [...back.plan(u, 2.08), 2.75], [...back.plan(u, 3.82), 2.09], 0.061);
          for (const v of [2.08, 3.82]) d.bar("gold #ad8e56", [...back.plan(u, v), 1.18], [...back.plan(u, v), v < 3 ? 2.75 : 2.09], 0.052);
        }
      }
    }
    if (!far) {
      k.block(edge, back, 0, back.long, 7.51, 7.86, -0.15, 1.65);
      if (e < 0) d.rail(back, 0, back.long, 7.86, 1.05, 3.17, dark, 1.6);
      else {
        k.block(dark, back, 0, back.long, 8.86, 8.98, 1.32, 1.51);
        k.block(dark, back, 0, back.long, 7.86, 7.98, 1.35, 1.48);
        k.row(dark, back, 0, back.long, 0.19, 0.054, 7.95, 8.88, 1.37, 1.45);
      }
    }
    for (const [a, b] of [[-22.15, -9.55], [3.12, 15.85]]) {
      const p = box(a, b, ...e > 0 ? [9.92, 12.35] : [-12.35, -9.92]), f = around(p)[i], u = f.long / 2;
      foot(f, 3);
      const depth = e > 0 ? 0.67 : 2.55;
      d.range(moved(f, -depth), 0, f.long, floor, high, win(bays(1, f.long - 1, 3), 1.66, e < 0), far ? granite : wall);
      if (e > 0) k.block(edge, f, 0, f.long, 7.39, 7.83, -0.7, -0.41);
      for (const v of span(4, 1, f.long - 1)) d.col(f, v, -0.48, floor, high, 0.53, "leaf", light, edge);
      k.lid(podium, p, floor); k.lid(edge, p, high, true); k.lid(roof, p, 15.3);
      finish(f, false);
      for (const j of [1, 3]) {
        const g = around(p)[j]; foot(g, 0); finish(g, false);
        if (e > 0) k.pane(wall, g, 0, g.long, floor, high, 0);
      }
      d.pediment(f, u, u + 0.24, 15.3, 2.6, -2.55, 0, { m: wall, trim: edge, out: 0.42, thick: 0.41, teeth: far ? 0 : 0.48 });
      if (!far && e < 0) d.rail(f, 0, f.long, floor, 0.92, 3.6, edge, -0.67);
    }
  }
  const rear = around(main)[3];
  foot(rear, 6); d.range(rear, 0, rear.long, floor, high, win(bays(0, rear.long, 6)), wall); finish(rear);
  d.band(rear, 0, rear.long, 7.48, 7.83, 0.23, edge);
  const curve = arc([15.85, 0], 6.52, -90, 90, 8);
  const front = [[15.85, -10.1], ...curve, [15.85, 10.1]];
  around(front).slice(0, -1).forEach((f, i) => {
    foot(f, 0); finish(f, false);
    if (i > 0 && i < 9) {
      d.col(f, 0, -0.25, floor, high, 0.4, "leaf", light, edge);
      d.rail(f, 0, f.long, floor, 1.07, 4, edge);
      d.rail(f, 0, f.long, 15.3, 1.1, 3, edge);
    } else k.pane(wall, f, 0, f.long, floor, high, 0);
  });
  k.lid(podium, curve, floor); k.lid(edge, curve, high, true); k.lid(roof, curve, 15.3);
  const core = arc([15.85, 0], 5.67, -90, 90, 8);
  for (const f of around(core).slice(0, -1)) d.range(f, 0, f.long, floor, high, win([f.long / 2], 1.24), wall);
  k.lid(roof, main, 15.28);
  d.ridged(roof, -21.8, 10.2, -9.7, 9.7, 15.29, 18.27, { hip: 8 });
  // The dome has circular lights, a shallow metal crown and a flagstaff.
  const drum = ngon(c, 6.7, far ? 16 : 32);
  const mint = "copper #91bbaa", patina = "copper #668f80";
  d.prism(wall, edge, drum, 14.7, 17.7);
  k.turned(patina, ...c, [[6.77, 17.25], [7.05, 17.54], [7.05, 17.92]], 32);
  d.dome(mint, ...c, 6.96, 17.9, 6.97, { n: far ? 16 : 48, steps: far ? 4 : 12, ribs: far ? 0 : 16, rib: patina, wide: 0.15, stop: 0.91 });
  if (!far) for (const f of around(ngon(c, 6.35, 8, 11.25))) {
    const u = f.long / 2;
    k.hoop(patina, f, [u, 20.74], [[0.83, -0.48], [0.8, 0.33], [0.63, 0.43], [0.57, 0.23]], 16);
    k.hoop(mint, f, [u, 20.74], [[0.59, 0.27], [0, 0.27]], 16);
  }
  k.turned(patina, ...c, [[1.41, 24.68], [1.47, 24.94], [1.27, 25.13]], 16);
  k.turned(M.lamp, ...c, [[1.06, 25.11], [1.06, 25.36]], 12);
  k.turned(dark, ...c, [[1.29, 25.34], [1.49, 25.63], [0.08, 25.86]], 16);
  if (!far) d.pole(...c, 25.76, 32.1);
}

// George Street is on the right of this plan. Alice Street turns the corner
// along the top. The roofs over the four pavilions have two different profiles.
function parliament(d) {
  const { k, far } = d, floor = 0.62, ledge = 15.7, sandstone = "ashlar #ccaf8b", edge = "stone #e6cfab", zinc = "metal #939899", iron = "metal #505b60";
  const rows = (f, n) => {
    const at = bays(0.5, f.long - 0.5, n);
    return [
      { at, y: [1.12, 5.35], arch: true, w: 1.75, cols: 2, rows: 4, key: 0.24, m: edge },
      { at, y: [6.9, 10.34], w: 1.66, cols: 2, rows: 3, hood: "tri", m: edge },
      { at, y: [12.45, 14.45], w: 1.45, cols: 2, rows: 2, m: edge },
    ];
  };
  const cornice = f => {
    d.edge(f, ledge, 0.7, edge, 0.61);
    if (!far) d.parapet(f, 0, f.long, ledge, ledge + 0.85, { m: sandstone, cap: edge });
  };
  const pavilion = (p, centre = false) => {
    for (const f of around(p)) {
      d.range(f, 0, f.long, -3.5, ledge, rows(f, f.long > 20 ? 5 : 3), sandstone);
      cornice(f);
      if (!far) {
        for (const y of [floor, 6.1, 12]) d.band(f, 0, f.long, y - 0.35, y, 0.3, edge, ends);
        for (const u of [0.63, f.long - 0.63]) for (let y = floor; y < 14.8; y += 0.66) {
          const a = (y - floor) % 1.32 > 0.4 ? 0.51 : 0.67;
          k.block(edge, f, u - a, u + a, y, y + 0.61, 0, 0.21);
        }
      }
    }
    k.lid(zinc, p, ledge);
    // Allow 80 cm for the iron cresting within the mapped 24 m.
    const base = grow(p, -0.83), crown = centre ? 23.2 : 21.9, inset = centre ? 4.15 : 4.69;
    if (centre) {
      const profile = [[0, ledge], [0.32, 18.35], [1.05, 20.72], [2.35, 22.28], [inset, crown]];
      for (let j = 1; j < profile.length; j++) {
        const [a, z] = profile[j - 1], [b, h] = profile[j], q = grow(base, -a), r = grow(base, -b);
        d.slopes(zinc, q, z, r, h);
        if (!far) for (let i = 0; i < 4; i++) {
          const f = around(q)[i], g = around(r)[i];
          for (const t of span(15, 0, 1)) d.bar(iron, [...f.plan(t * f.long), z + 0.05], [...g.plan(t * g.long), h + 0.05], 0.065);
        }
      }
      k.lid(zinc, grow(base, -inset), crown);
    } else d.mansard(zinc, zinc, base, ledge, crown, inset);
    if (!far) {
      for (const f of around(base)) {
        if (centre) d.dormer(f, f.long / 2, 3.2, 16.65, 20.35, -0.1, -1.86, { m: zinc, wall: sandstone, trim: edge, rise: 0.78 });
      }
      for (const f of around(grow(base, -inset))) {
        k.row(iron, f, 0, f.long, 0.37, 0.07, crown, crown + 0.8, -0.05, 0.04);
        k.block(iron, f, 0, f.long, crown + 0.54, crown + 0.66, -0.07, 0.07);
      }
    }
  };
  const wing = (p, index, n) => {
    const f = around(p)[index], back = around(p)[(index + 2) % 4], at = bays(0, f.long, n);
    d.range(moved(f, -3.6), 0, f.long, -3.5, ledge, rows(f, n), far ? granite : sandstone);
    d.range(back, 0, back.long, -3.5, ledge, rows(back, n), sandstone);
    cornice(moved(f, -3.6)); cornice(back);
    k.block(granite, f, 0, f.long, -3.5, floor, -3.65, 0);
    for (const [a, b] of [[floor, 6.2], [6.2, 11.8]]) {
      const w = f.long / n - 0.8;
      if (far) {
        for (const u of span(n + 1, 0.32, f.long - 0.32)) d.curb(sandstone, f, u - 0.36, u + 0.36, a, b, -0.76, 0);
      } else {
        const holes = at.map(u => ({ u0: u - w / 2, u1: u + w / 2, y0: a, y1: b - 0.94, arch: true, rise: w * 0.48, open: true, deep: 0.71 }));
        k.wall(sandstone, f, 0, f.long, a, b, 0, holes);
        for (const u of at) {
          k.hoop(edge, f, [u, b - 0.94 - w * 0.48], [[w / 2 + 0.23, 0], [w / 2 + 0.23, 0.13], [w / 2, 0.13]], 10, 0, 0.5);
          if (a > 2) d.rail(f, u - w / 2, u + w / 2, a, 0.9, 5, edge, -0.24);
        }
        for (const u of span(n + 1, 0.28, f.long - 0.28)) d.pilaster(f, u, 0.56, a, b - 0.94 - w * 0.48, { m: sandstone, trim: edge, out: 0.2 });
      }
      k.block(edge, f, 0, f.long, b - 0.52, b, -3.7, 0.29);
    }
    d.rail(f, 0, f.long, 11.8, 1.06, f.long / n, edge);
    const [[x, v], , [u, y]] = p;
    d.ridged(zinc, x, u - (index === 1 ? 3.5 : 0), v, y - (index === 2 ? 3.5 : 0), ledge, 20, { along: index === 2 ? "u" : "v", hip: 3.5 });
    const c = f.plan(f.long / 2, 0.5 * (index === 2 ? v - y : x - u) - 1.73);
    k.turned(iron, ...c, [[0.85, 19.25], [0.85, 21.15], [1.23, 21.3], [0.13, 24]], 8);
  };
  pavilion(box(18.85, 35.65, -48.5, -32.5));
  pavilion(box(15.25, 35.4, -12.1, 4.65), true);
  pavilion(box(18.9, 35.45, 31.1, 47.9));
  pavilion(box(-38.5, -15.98, 21.1, 48.4));
  wing(box(15.4, 34.2, -32.5, -12.1), 1, 5);
  wing(box(15.4, 34.2, 4.65, 31.1), 1, 6);
  wing(box(-15.98, 18.9, 21.9, 47.2), 2, 8);
  // Covered drive on George Street.
  const porch = box(35.36, 39.2, -10.3, 2.86);
  for (const [i, f] of around(porch).entries()) {
    if (i === 3) continue;
    const n = i === 1 ? 3 : 1, r = (f.long / n - 1.07) / 2;
    const holes = bays(0, f.long, n).map(u => ({ u0: u - r, u1: u + r, y0: -2, y1: 5.22, arch: true, rise: r, open: true, deep: 0.85 }));
    k.wall(sandstone, f, 0, f.long, -2, 5.87, 0, holes);
    if (!far) {
      for (const o of holes) k.hoop(edge, f, [o.u0 + r, 5.22 - r], [[r + 0.29, 0], [r + 0.29, 0.2], [r, 0.2]], 12, 0, 0.5);
      for (const u of span(n + 1, 0.39, f.long - 0.39)) d.pilaster(f, u, 0.72, -1.27, 5.24 - r, { m: sandstone, trim: edge, out: 0.21 });
    }
    d.edge(f, 6.2, 0.57, edge);
    d.rail(f, 0, f.long, 6.2, 1.1, 4, edge);
  }
  d.prism(sandstone, edge, porch, 5.61, 6.16);
  k.lid(edge, porch, 5.61, true);
}

// The church kit shares the roof, tracery and buttress profiles.
// For each church the nave runs from left to right in the local plan.
function churchTools(d, wall, trim, roof) {
  const style = { wall, trim, roof }, { k, far } = d;
  const build = parts => church(d, { at: [0, 0], turn: 0, z: 0 }, style, parts);
  const win = (w, y, h, lights = 2) => far ? null : { w, y, h, lights };
  const entry = (f, u, w, y0, h, m = M.door) => {
    const r = w / 2, y = y0 + h - r * 1.45;
    k.slab(m, f, [[u - r, y0], [u + r, y0], ...arc([u, y], r, 0, 180, 12, h + y0 - y)], 0, 0.07);
    hood(d, f, u, h + y0, r, h + y0 - y, trim, 0.21, 0.24);
    for (const e of both) k.block(trim, f, u + e * (r + 0.18) - 0.13, u + e * (r + 0.18) + 0.13, y0, y, 0, 0.26);
  };
  const cross = (x, v, y, m = trim) => {
    d.bar(m, [x, v, y - 0.2], [x, v, y + 1.44], 0.15);
    d.bar(m, [x, v - 0.41, y + 0.87], [x, v + 0.41, y + 0.87], 0.15);
  };
  return { style, build, win, entry, cross };
}

// Seven narrow lights with a large eight-lobed rose and six smaller
// roundels above them. Use a single pane behind the stonework.
function westWindow(d, f, trim, dress) {
  const { k, s } = d, u = f.long / 2, sill = 8.75, spring = 14.5, r = 2.97, rise = 5.71;
  // A single reflective surface keeps the tracery clear of the room lights at night.
  const glass = "metal #414457", head = span(17, 1, 0).map(t => {
    const [x, y] = bow(r, rise, t);
    return [u + x, spring + y];
  });
  k.slab(glass, f, [[u - r, sill], [u + r, sill], ...head], 0, 0.055);
  for (const [w, depth, m] of [[r, 0.24, trim], [r + 0.31, 0.41, dress]]) {
    hood(d, f, u, spring + rise + w - r, w, rise + w - r, m, 0.21, depth);
    for (const e of both) {
      const x = u + e * (w + 0.15);
      k.block(m, f, x - 0.16, x + 0.16, sill, spring + 0.04, 0, depth);
    }
  }
  k.block(trim, f, u - 3.62, u + 3.62, sill - 0.23, sill, 0, 0.43);
  const step = 2 * r / 7;
  for (const x of span(8, u - r, u + r).slice(1, -1)) k.block(trim, f, x - 0.071, x + 0.071, sill, spring + 0.1, 0.05, 0.21);
  for (const x of bays(u - r, u + r, 7)) hood(d, f, x, spring + 0.55, step / 2 - 0.1, 0.62, trim, 0.115, 0.19);
  function foil(x, y, size, lobes) {
    const count = lobes * 4;
    for (let j = 0; j < count; j++) {
      const points = [j, j + 1].map(i => {
        const a = 2 * PI * i / count, inside = size * (0.79 + 0.125 * cos(a * lobes));
        const at = (radius, depth) => f.at(x + radius * cos(a), y + radius * sin(a), depth);
        return [at(size, 0.05), at(inside, 0.17)];
      });
      const [a, b] = points;
      s.quad(trim, a[0], b[0], b[1], a[1]);
    }
  }
  foil(u, 17.43, 1.39, 8);
  for (const e of both) {
    foil(u + e * 1.71, 16.61, 0.75, 6);
    for (const dx of [1.19, 2.25]) k.hoop(trim, f, [u + e * dx, 15.57], [[0.53, 0.05], [0.4, 0.17]], 10);
  }
  k.hoop(trim, f, [u, 22.52], [[0.71, 0], [0.62, 0.21], [0.5, 0.15]], 14);
  k.hoop(dark, f, [u, 22.52], [[0.51, 0.15], [0, 0.15]], 14);
}

function stephen(d) {
  const { k, far } = d, wall = "ashlar #a4775f", ivory = "stone #c5a485", slate = "slate #827f7a", spire = "stone #aaa399";
  const { build, win, entry, cross } = churchTools(d, wall, ivory, slate);
  const parts = [
    { u: [-24.9, 11.5], v: [-6.3, 6.3], h: [0, 15.6], ridge: 27.13, bays: 7, win: win(2.3, 10.35, 4.4), skip: "e", top: "eaves" },
    { u: [11, 21.8], v: [-14.3, 14.3], h: [0, 15.65], along: "v", ridge: 23.45, top: "eaves", ends: far ? {} : Object.fromEntries(["n", "s"].map(end => [end, { w: 5.2, h: 10, y: 4.8, lights: 4 }])) },
    { u: [21.7, 27.5], v: [-5.3, 5.3], h: [0, 14.6], ridge: 20.5, skip: "w", top: "eaves" },
  ];
  for (const e of both) {
    const inside = e < 0 ? "n" : "s";
    parts.push({ u: [-23.5, 11.1], v: e < 0 ? [-9.6, -6.2] : [6.2, 9.6], h: [0, 7.4], roof: "lean", high: inside, ridge: 9.46, skip: inside + "ew", bays: 7, win: win(1.74, 1.96, 4.4), buttress: far ? 0 : 0.84, pin: 1.1 });
  }
  build(parts);
  const f = side([-24.9, 6.3], [-24.9, -6.3]);
  // Close the higher nave above the transept and the aisle ends beside the towers.
  k.slab(wall, side([11.5, -6.3], [11.5, 6.3]), [[0, 15.6], [12.6, 15.6], [6.3, 27.19]], -0.31, 0);
  for (const e of both) {
    const v = e * 8.44;
    const end = side([-23.5, v + 1.16], [-23.5, v - 1.16]);
    k.pane(wall, end, 0, end.long, -1.5, 7.4, 0);
    k.slab(wall, end, [[0, 7.4], [end.long, 7.4], [e > 0 ? end.long : 0, 8.81]], -0.17, 0);
  }
  if (!far) {
    // Three long lights and two shorter ones on the returns of the transept.
    for (const e of both) {
      const v = e * 11.88, front = side([11, v + 2.48], [11, v - 2.48]);
      for (const [count, base, height, w, gap] of [[3, 8.22, 4.29, 0.78, 1.01], [2, 2.55, 2.14, 0.64, 1.06]]) {
        for (let i = 0; i < count; i++) {
          const u = 2.48 + (i - (count - 1) / 2) * gap, r = w / 2;
          const y = base + height + (count === 3 && i === 1 ? 0.53 : 0);
          const profile = [[-1, base], [1, base], [1, y - 0.82], [0.68, y - 0.35], [0, y], [-0.68, y - 0.35], [-1, y - 0.82]];
          k.slab("glass #222126", front, profile.map(([x, z]) => [u + x * r, z]), 0, 0.087);
          hood(d, front, u, y, r, 0.82, ivory, 0.105, 0.19);
          for (const a of both) {
            const x = u + a * (r + 0.05);
            k.block(ivory, front, x - 0.063, x + 0.063, base - 0.05, y - 0.76, 0, 0.14);
          }
        }
        const half = count * gap * 0.53;
        k.block(ivory, front, 2.48 - half, 2.48 + half, base - 0.18, base, 0, 0.22);
      }
      const end = v + e * 1.99;
      k.block(wall, front, 2.48 + v - end - 0.31, 2.48 + v - end + 0.31, -0.21, 14.65, 0, 0.46);
      for (const z of [1.23, 7.92, 13.52]) {
        k.block(ivory, front, 2.48 + v - end - 0.4, 2.48 + v - end + 0.4, z, z + 0.19, 0, 0.53);
      }
    }
    // Just the short flight from the forecourt to the door. The long
    // flight at the pavement belongs to the grounds and spans the front.
    const dress = "stone #af846c", wood = "paint #4b3229", recess = "stone #815d3c";
    entry(f, 6.3, 2.85, 0.51, 4.75, wood);
    k.block("paint #332b26", f, 6.27, 6.33, 0.54, 5.21, 0.06, 0.097);
    // Successive mouldings project from the door to the outer order.
    for (const [r, depth, m] of [[1.66, 0.36, dress], [1.88, 0.51, ivory], [2.09, 0.69, dress]]) {
      for (const e of both) {
        const u = 6.3 + (r + 0.16) * e;
        k.block(m, f, u - 0.14, u + 0.14, 0.51, 3.25, 0, depth);
        k.block(ivory, f, u - 0.16, u + 0.16, 3.08, 3.24, 0, depth + 0.08);
      }
      hood(d, f, 6.3, 3.19 + r * 1.4, r, r * 1.4, m, 0.22, depth);
    }
    // A blind arcade under the seven lights of the west window.
    const heads = bays(2.26, 10.34, 11);
    k.wall(ivory, f, 2.1, 10.5, 6.66, 8.35, 0.33, heads.map(u =>
      d.hole(f, u, 0.54, 6.78, 8.19, { arch: true, rise: 0.52, deep: 0.2, fill: d.plain(recess) })));
    for (const y of [6.53, 8.31]) k.block(dress, f, 1.94, 10.66, y, y + 0.22, 0, 0.47);
    westWindow(d, f, ivory, dress);
    const paving = "stone #ac7958";
    d.steps(f, 3.16, 9.44, 0.04, 0.51, 0, 0.39, paving);
    for (const u of [3.34, 9.26]) {
      d.bar(dark, [...f.plan(u, 0.15), 1.42], [...f.plan(u, 1.18), 0.98], 0.049);
      for (const v of [0.15, 1.18]) d.bar(dark, [...f.plan(u, v), -0.68], [...f.plan(u, v), v < 1 ? 1.42 : 0.98], 0.046);
    }
    for (const u of [0, 12.6]) {
      const point = t => [...f.plan(mix(u, 6.3, t), 0.16), mix(15.65, 27.36, t)];
      d.bar(ivory, point(0), point(1), 0.52);
      for (let i = 1; i < 11; i++) {
        const [x, v, y] = point(i / 11);
        d.bar(dress, [x, v, y + 0.12], [x, v, y + 0.61], 0.23);
      }
    }
    for (const e of both) {
      // Small sandstone plinths under the flanking buttresses.
      const u = 6.3 + 4.21 * e;
      k.block(recess, f, u - 1.34, u + 1.34, -0.91, 1.06, 0, 0.29);
      k.block(dress, f, u - 1.42, u + 1.42, 1.06, 1.26, 0, 0.35);
    }
  }
  for (const e of both) {
    const c = [-24.8, e * 6.57], ring = ngon(c, 1.49, 8);
    d.prism(wall, ivory, ring, -1.65, 21.06);
    for (const y of [5.6, 13, 20.91]) k.ledge(ivory, ring, [[0, y - 0.4], [0.18, y - 0.1], [0.18, y + 0.12], [0, y + 0.22]]);
    k.turned(dark, ...c, [[0.78, 21.02], [0.78, 24.55]], 8);
    for (const [i, p] of ring.entries()) {
      k.turned(spire, ...p, [[0.23, 21.02], [0.18, 24.53], [0.25, 24.84], [0.02, 27.28]], far ? 4 : 8);
      if (far) continue;
      const front = around(ring)[i];
      if (!(i % 2)) entry(front, front.long / 2, 0.54, 15.52, 3.64, dark);
      k.slab(spire, front, [[0, 24.12], [front.long, 24.12], [front.long / 2, 25.9]], -0.63, 0.1);
    }
    k.turned(spire, ...c, [[1.6, 24.22], [1.65, 24.57], [0.06, 32.2]], 8);
    if (!far) cross(...c, 32.1);
  }
}

// Red brick and pale limestone. The corner tower stands to the right of the
// entry when seen from Albert Street, clear of the ridge behind it.
function albert(d) {
  const { k, far } = d, brick = "brick #964c39", white = "stone #e7dcc3", roof = "slate #687078";
  const { build, win, entry, cross, style } = churchTools(d, brick, white, roof);
  const g = build([
    { u: [-15.15, 15.9], v: [-6.64, 6.64], h: [0, 13.9], ridge: 20.1, top: "eaves", bays: 6, win: win(1.65, 8.5, 4.6), ends: far ? {} : { w: { y: 6.45, h: 10.15, w: 6.26, lights: 5, transom: 1 } } },
    { u: [2.1, 13.05], v: [-9.75, 10.23], along: "v", h: [0, 12.7], ridge: 18.75, top: "eaves", buttress: far ? 0 : 0.65 },
    { u: [-16.1, -10.74], v: [5.25, 10.62], h: [0, 10.8], ridge: 14.1, top: "eaves", win: win(2.38, 6, 3.52) },
  ]);
  const porch = (f, count, depth) => {
    const step = f.long / count, mid = bays(0, f.long, count), w = step - 0.9;
    k.block(brick, f, 0, f.long, -2.45, 0.88, -depth, 0);
    k.block(white, f, 0, f.long, 0.78, 1, -depth, 0.13);
    if (!far) {
      const holes = mid.map(u => ({ u0: u - w / 2, u1: u + w / 2, y0: 1, y1: 5.35, arch: true, rise: 1.95, deep: 0.62, open: true }));
      k.wall(brick, f, 0, f.long, 1, 6, 0, holes);
      for (const u of mid) {
        hood(d, f, u, 5.36, w / 2, 1.95, white, 0.21, 0.18);
        entry(moved(f, -depth + 0.1), u, 1.68, 1.01, 3.32);
      }
    }
    for (const u of span(count + 1, 0.28, f.long - 0.28)) {
      k.block(brick, f, u - 0.32, u + 0.32, -1.7, 6.48, -0.6, 0.39);
      if (!far) {
        for (const y of [1.1, 3.3, 5.8]) k.block(white, f, u - 0.38, u + 0.38, y, y + 0.26, -0.68, 0.46);
        k.slab(white, f, [[u - 0.36, 6.41], [u + 0.36, 6.41], [u, 7.81]], -0.62, 0.45);
      }
    }
    k.block(white, f, 0, f.long, 5.89, 6.1, -depth, 0.2);
    k.block(roof, f, 0, f.long, 6.1, 6.29, -depth, 0);
  };
  const front = side([-16.23, 5.4], [-16.23, -5.4]);
  porch(front, 3, 1.18);
  for (const e of both) {
    const v = e * 9.43, a = [-10.85, v], b = [2.11, v];
    porch(e < 0 ? side(a, b) : side(b, a), 4, 2.97);
    const u = [2.1, 13.05], y = e < 0 ? -9.75 : 10.23, end = side([u[e > 0 ? 1 : 0], y], [u[e > 0 ? 0 : 1], y]);
    if (!far) {
      for (const x of [3.32, 7.63]) great(d, end, x, { w: 2.45, y: 4.4, h: 7.46, lights: 2 }, 0, style);
      rose(d, end, end.long / 2, 13.89, 1.03, style);
      for (const z of [1, 3.85, 12.26]) k.block(white, end, 0, end.long, z, z + 0.27, 0, 0.14);
    }
  }
  // The square tower changes to eight short faces below the pale spire.
  const c = [-13.43, -8.03], ring = ngon(c, 2.29, 8);
  const gold = "stone #d9af62", louver = "metal #766c5d";
  g.tower(c, { w: 5.52, z0: -2, z1: 16.05, lines: [1.14, 6.21, 13.47], top: "none", corners: far ? 0 : 0.68,
    stages: far ? [] : [{ y: 7, h: 5.37, w: 1.7 }] });
  d.slopes(white, ngon(c, 2.59, 8), 15.96, ring, 16.49);
  for (const f of around(ring)) {
    const u = f.long / 2;
    const slit = far ? [] : [d.hole(f, u, 0.79, 17.13, 21.06, { arch: true, rise: 0.78, deep: 0.22, fill: d.plain(louver) })];
    k.wall(brick, f, 0, f.long, 16.49, 21.9, 0, slit);
    if (!far) {
      hood(d, f, u, 21.05, 0.39, 0.78, white, 0.14, 0.17);
      for (const e of both) k.block(white, f, u + e * 0.48 - 0.09, u + e * 0.48 + 0.09, 17.03, 20.29, 0, 0.16);
      for (const y of span(8, 17.24, 20.12)) k.pane("stone #b6a998", f, u - 0.4, u + 0.4, y, y + 0.074, -0.2);
    }
  }
  k.ledge(white, ring, [[0, 21.74], [0.16, 22.04], [0.16, 22.28], [-0.18, 22.42]]);
  d.slopes(white, ngon(c, 2.11, 8), 22.42, ngon(c, 0.08, 8), 41.5);
  if (!far) {
    for (const p of ring) {
      k.turned(white, ...p, [[0.22, 16.38], [0.16, 21.81], [0.24, 22.2], [0.19, 23.04], [0.018, 24.81]], 6);
    }
    // Gold coping over the white stone along the gables.
    const gable = (f, eave, ridge) => {
      for (const u of [0, f.long]) d.bar(gold, [...f.plan(u, 0.08), eave + 0.3], [...f.plan(f.long / 2, 0.08), ridge + 0.65], 0.32, 0.29);
    };
    gable(side([-15.15, 6.64], [-15.15, -6.64]), 13.9, 20.1);
    gable(side([-16.1, 10.62], [-16.1, 5.25]), 10.8, 14.1);
    gable(side([2.1, -9.75], [13.05, -9.75]), 12.7, 18.75);
    gable(side([13.05, 10.23], [2.1, 10.23]), 12.7, 18.75);
    d.steps(front, 0.2, 10.6, -1.87, 1, 0, 0.27, granite);
    cross(...c, 41.42, dark);
  }
}

function saints(d) {
  const roof = "metal #baa66d", wall = "stone #a38670", trim = "stone #dac8a2", { k, far } = d;
  const { build, win, style, entry, cross } = churchTools(d, wall, trim, roof);
  const parts = [
    { u: [-16.5, 10.78], v: [-4.6, 4.6], h: [0, 8.65], ridge: 13.55, top: "eaves", bays: 6, win: win(1.4, 6.13, 1.95) },
    { u: [10.7, 16.33], v: [-3.62, 3.62], h: [0, 6.78], ridge: 10.65, skip: "w", top: "eaves" },
    { u: [0.5, 7.41], v: [-7.74, 7.74], h: [0, 7.19], ridge: 10.68, along: "v", top: "eaves" },
  ];
  for (const e of both) parts.push({ u: [-16.53, 10.68], v: e < 0 ? [-7.54, -4.45] : [4.45, 7.54], h: [0, 4.4], roof: "lean", high: e < 0 ? "n" : "s", ridge: 5.94, bays: 7, win: win(0.89, 1.65, 2.07, 1), buttress: far ? 0 : 0.66 });
  build(parts);
  d.prism(wall, wall, box(10.62, 16.39, -3.69, 3.69), -2.89, 0.11);
  d.prism(wall, wall, box(-16.56, 10.84, -7.62, -4.41), -2.89, 0.09);
  const east = side([16.33, -3.62], [16.33, 3.62]), west = side([-16.5, 4.6], [-16.5, -4.6]);
  if (!far) {
    for (const f of [east, west]) {
      for (const e of [-1, 0, 1]) great(d, f, f.long / 2 + 1.68 * e, { y: 2, h: 4.2 - abs(e) * 0.69, w: 1, lights: 1, wheel: false }, 0, style);
      rose(d, f, f.long / 2, f === east ? 7.54 : 9.15, 0.78, style);
    }
    for (const e of both) {
      const v = e * 7.74;
      rose(d, side([e > 0 ? 7.41 : 0.5, v], [e > 0 ? 0.5 : 7.41, v]), 3.455, 7.4, 0.86, style);
      entry(west, 4.6 + e * 5.95, 1.65, 0.2, 3.48);
    }
    cross(-16.48, 0, 13.56);
  }
  const cote = side([11.19, -1.23], [11.19, 1.23]);
  k.wall(wall, cote, 0, 2.46, 11.8, 15.36, 0, far ? [] : [{ u0: 0.52, u1: 1.94, y0: 13.27, y1: 15.09, arch: true, rise: 0.81, deep: 0.8, open: true }]);
  k.slab(wall, cote, [[0, 15.32], [2.46, 15.32], [1.23, 17.38]], -0.83, 0);
  if (!far) cross(10.8, 0, 17.34);
}

// The columned verandas wrap around both sides of Old Government House.
// The service court is an open space between much lower ranges.
function government(d) {
  const { k, far } = d, warm = "ashlar #c7aa80", buff = "stone #dbc39c", iron = "metal #848889", white = "paint #ded7bf";
  const range = (p, eaves, top, hip, along = "u") => {
    const [[a, c], , [b, e]] = p;
    for (const f of around(p)) {
      const at = bays(0, f.long, max(1, round(f.long / 3.06)));
      d.range(f, 0, f.long, -0.9, eaves, [
        { at, w: 1.5, y: [0.56, 4.23], arch: true, frame: 0.17, cols: 2, rows: 3, m: buff },
        ...(eaves < 6 ? [] : [{ at, w: 1.4, y: [5.47, 8.36], frame: 0.16, m: buff, cols: 2, rows: 3 }]),
      ], warm);
      d.edge(f, eaves, 0.37, buff);
    }
    d.ridged(iron, a - 0.15, b + 0.15, c - 0.15, e + 0.15, eaves, top, { along, hip, wall: warm });
  };
  range(box(-12.24, 12.24, -20.37, -0.18), 9.92, 13.82, 8.95);
  range(box(-4.12, 4.12, -23.25, -16), 10.37, 13.12, 0, "v");
  const front = side([-4.12, -23.25], [4.12, -23.25]);
  d.pediment(front, 4.12, 4.36, 10.35, 2.74, -0.44, 0, { m: warm, trim: buff, thick: 0.31 });
  const porch = box(-3.89, 3.89, -27.6, -23.24);
  for (const p of grow(porch, -0.48)) {
    d.prism(warm, warm, centred(...p, 0.34), -0.6, 4.82);
    for (const y of [0, 4.34]) d.prism(buff, buff, centred(...p, 0.46), y, y + 0.54);
  }
  d.prism(buff, iron, porch, 4.77, 5.24);
  d.ridged(iron, -3.95, 3.95, -27.69, -23.19, 5.23, 5.91, { hip: 1.25 });
  const balcony = (f, deep, n, curve = false) => {
    k.block(warm, f, 0, f.long, -0.8, 0.54, -deep, 0);
    k.block(buff, f, 0, f.long, 4.86, 5.27, -deep, 0.12);
    k.block(iron, f, 0, f.long, 9.33, 9.53, -deep, 0.21);
    if (!far && !curve) {
      const w = f.long / n - 0.23;
      k.wall(warm, f, 0, f.long, 0.54, 4.91, 0, bays(0, f.long, n).map(u => ({ u0: u - w / 2, u1: u + w / 2, y0: 0.54, y1: 4.64, arch: true, rise: w * 0.45, deep: 0.38, open: true })));
    }
    for (const u of span(n + 1, 0.13, f.long - 0.13)) {
      if (!curve || u < 0.2) d.col(f, u, -0.2, 0.52, curve ? 4.92 : 3.64, curve ? 0.25 : 0.17, "ionic", warm, buff);
      k.block(white, f, u - 0.085, u + 0.085, 5.23, 9.36, -0.18, 0);
    }
    if (!far) {
      k.row(dark, f, 0, f.long, 0.22, 0.038, 5.24, 6.21, -0.07, -0.01);
      k.block(white, f, 0, f.long, 6.21, 6.3, -0.14, 0.05);
    }
  };
  for (const e of both) {
    const a = e > 0 ? 4.12 : -14.65, x = e * 14.65;
    balcony(side([a, -22.95], [a + 10.53, -22.95]), 2.64, 4);
    balcony(e > 0 ? side([x, -22.93], [x, -8.03]) : side([x, -8.03], [x, -22.93]), 2.5, 5);
    const c = [e * 15.79, -4.16], ring = arc(c, 4.16, e < 0 ? 90 : -90, e < 0 ? 270 : 90, 6);
    range(e < 0 ? box(-15.8, -12.23, -8.32, 0) : box(12.23, 15.8, -8.32, 0), 9.92, 10.94, 1.5, "v");
    for (let i = 0; i < 6; i++) balcony(side(ring[i], ring[i + 1]), 1.04, 1, true);
    for (const y of [0.54, 5.26, 9.5]) k.lid(y > 9 ? iron : warm, ring, y + 0.012);
    if (!far) for (const v of [-13, -7]) {
      const q = centred(7 * e, v, 0.76, 0.44);
      d.prism(warm, warm, q, 11, 14.47);
      d.prism(buff, granite, grow(q, 0.18), 14.47, 14.86);
    }
  }
  range(box(8.24, 15.53, -0.17, 25.73), 5.24, 7.32, 3.54, "v");
  range(box(-12.63, -6.48, 0, 21.5), 5.24, 7.11, 3, "v");
  range(box(-8.94, 8.23, 19.41, 25.8), 5.72, 7.52, 3);
  if (!far) d.pole(0, -15, 13.1, 19.57);
}

function windmill(d) {
  const { k, far } = d, render = "stone #e1daca", red = "metal #793d34", frame = "paint #faf0d5", shaft = far ? 16 : 36;
  k.turned(render, 0, 0, [[4.26, -0.56], [4.2, 0.43], [4.11, 0.58], [3.56, 4.06], [3.66, 4.08], [3.66, 4.29], [3.53, 4.36], [2.25, 13.11]], shaft);
  k.turned(granite, 0, 0, [[2.24, 12.91], [3.19, 13.17], [3.19, 13.38], [0, 13.38]], shaft);
  const cabin = ngon([0, -0.35], 1.41, 6, 30);
  for (const f of around(cabin)) {
    d.range(f, 0, f.long, 13.38, 15.44, [{ at: [f.long / 2], y: [14.1, 15.25], w: 1.39, cols: 2, rows: 1, frame: 0.06, m: frame }], far ? dark : frame);
    if (!far) for (const y of [14, 15.32]) k.block(red, f, 0, f.long, y, y + 0.07, 0.01, 0.1);
  }
  d.slopes(roof, grow(cabin, 0.25), 15.43, ngon([0, -0.35], 0.13, 6, 30), 16);
  k.turned(red, 0, 0, [[0.11, 15.8], [0.1, 19.5]], 8);
  k.turned("copper #767862", 0, 0, span(11, -PI / 2, PI / 2).map(a => [0.74 * cos(a), 16.88 + 0.74 * sin(a)]), far ? 8 : 18);
  if (far) return;
  for (const f of around(ngon([0, 0], 3.08, 24))) {
    k.block(red, f, 0, f.long, 14.3, 14.38, -0.05, 0.05);
    k.row(red, f, 0, f.long, 0.21, 0.043, 13.36, 14.32, -0.035, 0.035);
  }
  const window = (i, y, w, h, door = false) => {
    const f = around(ngon([0, 0], 4.22 - y * 0.15, 12))[i], u = f.long / 2;
    k.block(frame, f, u - w / 2 - 0.13, u + w / 2 + 0.13, y - 0.1, y + h + 0.17, -0.46, 0.11);
    k.pane(door ? M.door : dark, f, u - w / 2, u + w / 2, y, y + h, 0.12);
    if (!door) k.block(frame, f, u - 0.031, u + 0.031, y, y + h, 0.12, 0.16);
  };
  window(9, 0.02, 1.18, 2.32, true);
  window(3, 1.36, 0.78, 1.5);
  for (const i of [3, 9]) for (const y of [5.63, 8.49]) window(i, y, 0.75, 1.47);
  for (let i = 0; i < 6; i++) window(i * 2 + 1, 11.36, 0.47, 1.07);
}

// The middle of the booking hall is nearly twenty metres west of the
// midpoint of the Ann Street range. The clock looks down Anzac Square.
function central(d, image) {
  const { k, far } = d, wall = "ashlar #c79969", edge = "stone #dcb98b", brick = "brick #a65f47", zinc = "metal #78828b", tile = "metal #9c5845";
  const z = -1.15, head = 12.3, c = [0, -2.12];
  const face = side([-12.54, -5.73], [12.54, -5.73]);
  const wing = (x, u, count) => {
    const p = box(x, u, -5.38, 5.27);
    for (const [i, f] of around(p).entries()) {
      const n = i % 2 ? 3 : count, at = bays(0, f.long, n);
      d.range(f, 0, f.long, -3.39, 9.89, [
        { at, y: [-0.84, 3.54], w: 2.02, arch: true, m: edge, frame: 0.26, cols: 2, rows: 4 },
        { at, y: [5.55, 8.95], w: 1.53, arch: true, m: edge, frame: 0.2, cols: 2, rows: 3 },
      ], brick);
      if (!far) for (const h of [2.53, 4.72, 8.16]) d.band(f, 0, f.long, h, h + 0.24, 0.16, edge);
      d.edge(f, 10, 0.39, edge);
    }
    d.ridged(tile, x, u, -5.41, 5.31, 10, 11.75, { hip: 3.73 });
  };
  wing(-37.9, -12.53, 7); wing(12.53, 38.04, 7);
  wing(38.06, 78.13, 11);
  for (const [i, f] of around(box(-12.54, 12.54, -5.73, 5.44)).entries()) {
    const at = i % 2 ? bays(0, f.long, 3) : [1.84, 5.14, 8.29, 10.99, 14.09, 16.79, 19.94, 23.24];
    d.range(f, 0, f.long, -2.39, head, [
      { at: i ? at : [2.03, 5.37, 8.71, 16.37, 19.71, 23.05], w: 2.24, y: [z, 3.99], arch: true, frame: 0.2, m: edge, fill: d.plain(dark) },
      ...(!i ? [{ at: [12.54], w: 4.34, y: [z, 4.35], arch: true, frame: 0.25, m: edge, fill: d.plain(dark) }] : []),
      { at, w: 1.75, y: [6.1, 10.71], arch: true, frame: 0.24, m: edge, cols: 2, rows: 3 },
    ], wall);
    if (!far) {
      d.band(f, 0, f.long, 5.18, 5.58, 0.49, edge);
      for (const u of !i ? [0.42, 3.53, 9.64, 15.44, 21.55, 24.66] : [0.42, f.long - 0.42]) d.pilaster(f, u, 0.72, 5.56, 11.74, { m: wall, trim: edge, out: 0.26 });
    }
    d.edge(f, head, 0.7, edge, 0.46);
    d.rail(f, 0, f.long, head, 1.27, 3.15, wall);
  }
  d.ridged(tile, -12.42, 12.42, -5.47, 5.24, head, 14.27, { hip: 4.35 });
  const canopy = box(-12.58, 12.58, -9.14, -5.65);
  d.prism("metal #47615e", zinc, canopy, 4.47, 4.91);
  if (!far) for (const u of [0.46, 6.4, 18.68, 24.62]) {
    d.col(face, u, 3.08, -3.16, 4.5, 0.12, "plain", dark, dark);
    for (const e of both) d.bar(dark, [...face.plan(u, 3.08), 3.3], [...face.plan(u + e * 1.1, 3.08), 4.45], 0.095);
  }
  const square = a => centred(...c, a);
  d.prism(wall, wall, square(3.25), 11.83, 15.31);
  for (const f of around(square(3.26))) {
    d.edge(f, 15.45, 0.3, edge);
    d.pediment(f, 3.26, 2.46, 15.4, 1.13, -0.43, 0.22, { m: wall, trim: edge, thick: 0.27, out: 0.26 });
  }
  for (const f of around(square(2.7))) {
    d.range(f, 0, f.long, 15.41, 26.5, [
      { at: [1.72, 3.68], y: [16.56, 19.97], w: 1.12, arch: true, m: edge, frame: 0.2, cols: 1, rows: 3 },
    ], wall);
    d.edge(f, 20.68, 0.42, edge);
    d.rail(f, 0, f.long, 20.67, 0.97, 3, wall, 0.4);
    clock(d, image, f, 2.7, 23.77, 1.46);
    d.edge(f, 26.25, 0.48, edge);
    if (!far) d.pediment(f, 2.7, 2.87, 26.17, 1.25, -0.55, 0.32, { m: wall, trim: edge, thick: 0.28, out: 0.31 });
  }
  k.lid(zinc, square(2.72), 26.49);
  d.dome(zinc, ...c, 2.86, 26.48, 2.79, { ribs: far ? 0 : 16, rib: dark, wide: 0.062, n: far ? 12 : 32, steps: far ? 4 : 9 });
  k.turned(M.lamp, ...c, [[0.62, 29.02], [0.62, 30.21]], 8);
  k.turned(zinc, ...c, [[0.81, 30.19], [0.83, 30.32], [0.55, 30.82], [0.1, 30.96], [0.06, 32.41]], 12);
  if (!far) for (const p of ngon(c, 0.59, 8)) k.turned(dark, ...p, [[0.071, 29], [0.071, 30.26]], 6);
}

// There are two matching ranges along Queen Street. The taller entrance
// between them faces the axis through Post Office Square to Central.
function post(d, image) {
  const { k, far } = d, warm = "ashlar #d6b17d", edge = "stone #ecd1a3", tile = "metal #b2513d", brick = "brick #96644e";
  const street = side([28.57, 42], [-28.57, 42]);
  const porch = (a, b, n, centre) => {
    const f = side(street.plan(a, centre ? 0.89 : 0), street.plan(b, centre ? 0.89 : 0));
    const at = bays(0, f.long, n), w = f.long / n - 0.74;
    k.block(granite, f, 0, f.long, -1.9, 0.45, -4.2, 0.12);
    if (!far) {
      k.wall(warm, f, 0, f.long, 0.45, 5.85, 0, at.map(u => ({ u0: u - w / 2, u1: u + w / 2, y0: 0.45, y1: 4.88, arch: true, rise: w / 2, open: true, deep: 0.78 })));
      for (const u of at) {
        k.hoop(edge, f, [u, 4.88 - w / 2], [[w / 2 + 0.29, 0], [w / 2 + 0.29, 0.16], [w / 2, 0.16]], 12, 0, 0.5);
        k.block(edge, f, u - 0.18, u + 0.18, 4.75, 5.32, 0, 0.25);
      }
    }
    for (const u of span(n + 1, 0.14, f.long - 0.14)) {
      k.block(warm, f, u - 0.32, u + 0.32, 0.42, far ? 5.9 : 3.82, -0.79, 0.13);
      d.col(f, u, -0.34, 6.04, 10.94, 0.27, "leaf", warm, edge);
      if (!far) {
        k.block(edge, f, u - 0.44, u + 0.44, 3.34, 3.57, -0.84, 0.23);
        k.block(edge, f, u - 0.43, u + 0.43, 5.9, 6.57, -0.78, 0.13);
      }
    }
    if (!far) {
      k.row(dark, f, 0, f.long, 0.23, 0.046, 6.07, 7.06, -0.25, -0.16);
      k.block(edge, f, 0, f.long, 7.02, 7.14, -0.31, -0.09);
    }
    k.block(edge, f, -0.2, f.long + 0.2, 5.64, 6.1, -4.32, 0.32);
    k.block(warm, f, -0.16, f.long + 0.16, 10.81, 11.62, -4.31, 0.2);
    d.edge(f, 11.91, 0.56, edge, 0.4);
    if (centre) {
      d.pediment(f, f.long / 2, f.long / 2 + 0.44, 11.88, 3.28, -3.8, 0.14, { m: warm, trim: edge, thick: 0.32, out: 0.46 });
      d.steps(f, 0.26, f.long - 0.26, -0.97, 0.48, 0, 0.36, granite);
      if (a < 28) clock(d, image, f, f.long / 2, 13.27, 0.83, 0.14);
      else if (!far) k.hoop(edge, f, [f.long / 2, 13.27], [[0.94, 0.14], [0.89, 0.29], [0, 0.29]], 24);
    }
  };
  // The passage is about three metres off the middle of the block.
  // Keep seven arches on each side of the entrance.
  const axis = -2.99, half = 2.86, mid = 28.57 - axis;
  for (const [a, b] of [[0, mid - half], [mid + half, 57.14]]) {
    const bay = (b - a) / 7, left = a + 2 * bay + 1.04, right = b - 2 * bay + 1.04;
    porch(a, left, 2); porch(left, right, 3, true); porch(right, b, 2);
    const x = 28.57 - b, u = 28.57 - a;
    for (const [i, f] of around(box(x, u, 17.4, 38.78)).entries()) {
      const at = bays(0, f.long, i % 2 ? 6 : 7);
      d.range(f, 0, f.long, -1.51, 11.75, [0.64, 6.37].map(y => ({ at, w: 1.83, arch: true, y: [y, y + 4.08], m: edge, frame: 0.18, cols: 2, rows: 3 })), warm);
      if (i !== 2) d.edge(f, 11.87, 0.44, edge);
    }
    d.ridged(tile, x, u, 17.36, 41.95, 11.77, 16.15, { hip: 7.08 });
  }
  // The masonry over the passage is just wider than its arch. A much
  // smaller opening sits between two pairs of flat pilasters upstairs.
  const plan = box(axis - half, axis + half, 33.7, 42.83), tower = around(plan)[2];
  const width = 2 * half;
  for (const [i, f] of around(plan).entries()) {
    const holes = i % 2 ? [] : [
      { u0: half - 2.12, u1: half + 2.12, y0: -1.4, y1: 6.4, arch: true, rise: 2.12, open: true, deep: 1.12 },
      { u0: half - 0.86, u1: half + 0.86, y0: 7.34, y1: 11.65, arch: true, rise: 0.86, deep: 0.48 },
    ];
    if (!(i % 2)) holes[1].fill = d.sash(f, 2, 3, { m: dark, glass: "glass #29272a" });
    if (!far && i === 2) {
      for (const u of bays(half - 1.91, half + 1.91, 5)) {
        holes.push(d.hole(f, u, 0.49, 13.51, 14.87, { arch: true, deep: 0.28, fill: d.plain("stone #987855") }));
      }
    }
    k.wall(warm, f, 0, f.long, -1.4, 15.79, 0, holes);
    if (!far && i === 2) {
      d.rail(f, half - 1.21, half + 1.21, 7.34, 0.91, 2.42, edge);
      for (const o of holes.slice(0, 2)) k.hoop(edge, f, [half, o.y1 - o.rise], [[o.rise + 0.23, 0], [o.rise + 0.23, 0.17], [o.rise, 0.17]], 14, 0, 0.5);
      for (const e of both) {
        for (const dx of [1.72, 2.53]) d.pilaster(f, half + e * dx, 0.62, 7.27, 12.66, { m: edge, trim: edge, out: 0.3 });
        k.block(edge, f, half + e * 2.1 - 0.89, half + e * 2.1 + 0.89, 12.61, 13.28, 0, 0.49);
      }
    }
    d.edge(f, 15.95, 0.48, edge, 0.37);
    d.edge(f, 7.34, 0.44, edge);
    if (!far) d.band(f, 0, f.long, 13.04, 13.37, 0.34, edge, ends);
  }
  d.curb(warm, tower, 0, width, 6.54, 7.27, -9.13, 0);
  k.lid(tile, plan, 15.77);
  if (!far) for (const u of [0.8, half, width - 0.8]) d.pole(...tower.plan(u, -0.78), 15.76, 23.1);
  const cream = "stone #f0d4a4", red = "brick #875339";
  const offices = (p, floors, base, h, n, m = brick, gateway = false) => {
    const [[x, v], , [u, y]] = p, rise = (h - base) / floors;
    for (const [i, f] of around(p).entries()) {
      const at = bays(0, f.long, i % 2 ? round(f.long / 3.8) : n);
      const front = gateway && i === 0;
      const streetEnd = !i && v === -42.4, side = i === 1 && x < -5 ? "stone #ffd28a" : m;
      const rows = Array.from({ length: floors }, (_, j) => ({
        at, w: 1.54, y: [base + j * rise + 0.71, base + (j + 1) * rise - 1.19],
        arch: !gateway && (streetEnd ? !j : j === floors - 1), cols: 2, rows: 2, frame: 0.12, m: edge,
        skip: front && !j ? [3, 4] : [],
      }));
      if (!far && front) {
        const c = f.long / 2, reveal = d.hole(f, c, 4.7, -2.45, 1.86,
          { arch: true, rise: 1.26, deep: 1.6, fill: d.plain("paint #483b34") });
        d.front(f, 0, f.long, -3, h, rows, { m, extra: [reveal] });
        d.band(f, c - 3.1, c + 3.1, 2, 2.34, 0.54, edge);
      } else d.range(f, 0, f.long, -3, h, rows, side);
      if (!far && streetEnd) {
        const piers = front ? [0.21, 0.25 * f.long, 0.75 * f.long, f.long - 0.21] : span(4, 0.21, f.long - 0.21);
        for (const u of piers) {
          k.block(m, f, u - 0.21, u + 0.21, base - 0.19, h - 0.35, 0, 0.19);
          k.block(edge, f, u - 0.26, u + 0.26, h - 0.91, h - 0.65, 0, 0.27);
        }
        if (!front) {
          k.block(brick, f, 0, f.long, h, h + 0.92, -0.51, 0);
          d.band(f, 0, f.long, h + 0.91, h + 1.13, 0.19, edge);
          k.row(edge, f, 0.1, f.long - 0.1, 0.84, 0.22, h - 0.74, h - 0.36, 0, 0.29);
        }
      }
      d.edge(f, h, 0.41, edge);
      if (!far) for (let j = 1; j < floors; j++) d.band(f, 0, f.long, base + j * rise - 0.24, base + j * rise, 0.23, edge);
    }
    d.ridged(gateway ? "metal #a85943" : tile, x, u, v, y, h, h + (gateway ? 1.92 : 3.01), { hip: 4.55, along: u - x > y - v ? "u" : "v" });
  };
  offices(box(-28.78, -5.65, -42.4, -26.8), 3, -2.14, 10.01, 8, cream, true);
  offices(box(0.31, 28.74, -42.4, -26.8), 4, -2.13, 16.32, 9, red);
  offices(box(-28.7, -5.61, -26.77, 17.34), 2, -0.42, 10.2, 6);
  offices(box(-0.52, 10.74, -26.77, 17.34), 3, 0.68, 13.87, 3, red);
  offices(box(17.4, 28.67, -26.77, 17.34), 2, -0.47, 9.41, 3);

  // The enclosed link over the Elizabeth Street mouth is one storey
  // deep. The broad arch to its left belongs to the cream building.
  const link = box(-5.65, 0.31, -42.02, -36.87);
  for (const i of [0, 2]) {
    const f = around(link)[i];
    d.range(f, 0, f.long, 5.84, 9.78, [{ at: [2.98], w: 2.15, y: [6.79, 8.85], cols: 3, rows: 2, frame: 0.13 }], cream);
    d.edge(f, 9.84, 0.28, edge);
  }
  k.lid(tile, link, 9.78);
  k.lid(cream, link, 5.84, true);
  // The open steel footbridge further up the lane.
  d.box(dark, -5.66, -0.46, -9.4, -7.14, 4.35, 4.58);
  if (far) return;
  const green = "metal #354c44";
  for (const v of [-9.4, -7.14]) {
    for (const z of [3.83, 4.28]) d.box(edge, -5.65, -0.48, v - 0.09, v + 0.09, z, z + 0.091);
    for (let i = 0; i < 6; i++) {
      const u = -5.61 + 0.85 * i;
      d.bar(edge, [u, v, i % 2 ? 4.3 : 3.9], [u + 0.85, v, i % 2 ? 3.9 : 4.3], 0.097);
    }
    for (const z of [4.68, 5.73]) d.box(green, -5.64, -0.48, v - 0.05, v + 0.05, z, z + 0.08);
    for (const u of span(32, -5.57, -0.54)) d.bar(green, [u, v, 4.54], [u, v, 5.77], 0.04);
  }

  // The map's 25 m terrain grid drops two metres towards Elizabeth
  // Street. Keep the paving just above it, even under both arches.
  const levels = [[-43, -1.89], [-33, -1.56], [-27, -1.31], [-17, -0.58], [-6, 0.07], [4, 0.12], [18, 0.29], [32, 0.52], [40, 0.2], [43, 0.02], [46, -0.18]];
  const ramp = v => {
    const i = levels.findIndex(q => q[0] >= v);
    if (i < 1) return levels[0][1];
    const [a, z] = levels[i - 1], [b, h] = levels[i];
    return mix(z, h, (v - a) / (b - a));
  };
  for (let i = 1; i < levels.length; i++) {
    const [a, z] = levels[i - 1], [b, h] = levels[i];
    const low = a < -27 ? -5.67 : -5.63, high = a < -27 ? 0.36 : -0.46;
    d.roof("stone #c0b19e", [low, a, z], [high, a, z], [high, b, h], [low, b, h]);
    const count = round((b - a) / 1.5);
    for (let j = 0; j < count; j++) {
      const t = j / count, v = mix(a, b, t), top = mix(z, h, t);
      d.bar(granite, [low, v, top], [high, v, top], 0.032, 0.018);
      const line = j % 2 ? -3.44 : -2.93;
      d.bar(granite, [line, v, top], [line, v + (b - a) / count, top + (h - z) / count], 0.026, 0.017);
    }
  }
  // A short stair takes the raised side path up beside the brick wall.
  d.box(warm, -1.34, -0.45, -26.9, 13.3, -1.68, 0.77);
  d.steps(side([-1.34, -26.9], [0.31, -26.9]), 0, 1.65, -1.59, 0.77, 0, 0.28, warm);
  d.steps(side([-0.49, 13.3], [-1.34, 13.3]), 0, 0.85, 0.21, 0.77, 0, 0.32, warm);
  for (const z of [1.14, 1.46, 1.79]) {
    d.bar(green, [-1.31, -26.9, z], [-1.31, 13.27, z], 0.068);
    d.bar(green, [-1.31, -26.9, z], [-1.31, -30.79, z - 2.36], 0.068);
  }
  for (const v of span(18, -26.88, 13.25)) d.bar(green, [-1.31, v, 0.74], [-1.31, v, 1.8], 0.078);
  for (const t of [0.5, 1]) {
    const v = mix(-26.9, -30.79, t), z = 0.77 - t * 2.36;
    d.bar(green, [-1.31, v, z - 0.08], [-1.31, v, z + 1.06], 0.079);
  }
  // Shepherd's crooks and opal globes, all beyond the clear path.
  for (const [u, v, e, base] of [[-0.01, -33, -1, -1.64], [-1.27, -20.9, -1, 0.77],
    [-5.42, -19.8, 1], [-5.42, -11.54, 1], [-5.42, -3.28, 1], [-5.42, 4.98, 1], [-5.42, 13.24, 1]]) {
    const low = base ?? ramp(v), top = low + 3.97, c = u + e * 0.56;
    d.bar(green, [u, v, low - 0.32], [u, v, top], 0.069);
    const bend = arc([c, top], 0.56, 0, 180, 12, 0.64);
    for (let j = 1; j < bend.length; j++) {
      const [a, y] = bend[j - 1], [b, h] = bend[j];
      d.bar(green, [a, v, y], [b, v, h], 0.069);
    }
    const x = c + e * 0.56;
    k.turned(green, x, v, [[0.13, top - 0.14], [0.043, top - 0.06], [0.043, top + 0.02]], 8);
    k.turned("lamp #fff1cd", x, v, [[0.04, top - 0.62], [0.19, top - 0.55], [0.25, top - 0.37], [0.19, top - 0.2], [0.09, top - 0.13]], 10);
  }
}

// The hotel turns the corner between Coronation Drive and Sylvan Road.
// The posts stand in pairs, with white ironwork between them at each level.
function regatta(d) {
  const { k, far } = d, white = "paint #eee8db", shade = "paint #b2ac98", iron = "metal #9c9c94";
  const front = r => [[16.1 + r, 6.9], ...arc([16.1, 20.36], r, 0, 90, 5), [-12.74, 20.36 + r]];
  const core = [[-12.74, 6.9], ...front(1.71)], plan = [[-12.74, 6.9], ...front(4.48)];
  for (const [i, f] of around(core).entries()) {
    if (f.long < 2) k.pane(shade, f, 0, f.long, -1.46, 12.92, 0);
    else {
      const at = bays(0, f.long, max(1, round(f.long / 3.53)));
      d.range(f, 0, f.long, -1.46, 12.92, [0.64, 4.91, 8.9].map(y => ({ at, w: 1.84, y: [y, y + 2.86], arch: i === 1, cols: 2, rows: 3, m: white, frame: 0.1 })), shade);
    }
    k.block(white, f, -0.05, f.long + 0.05, 12.86, 14.25, -0.32, 0);
    d.edge(f, 14.33, 0.23, white);
    if (!far && f.long > 3) {
      k.block(iron, f, 0, f.long, 13.1, 13.19, 0, 0.11);
      for (const u of bays(0, f.long, round(f.long / 5))) k.turned(white, ...f.plan(u, -0.17), [[0.22, 14.22], [0.12, 14.57], [0.18, 14.62], [0.04, 14.91]], 6);
    }
  }
  k.lid(iron, core, 13.11);
  d.ridged(iron, -12.65, 17.28, 7, 21.79, 12.9, 15.34, { hip: 7.07 });
  d.prism(granite, granite, plan, -1.12, 0.37);
  const f = front(4.36);
  for (let i = 1; i < f.length; i++) {
    const s = side(f[i - 1], f[i]), n = i === 1 ? 4 : i === f.length - 1 ? 8 : 1;
    for (const y of [0.4, 4.67, 8.66]) {
      const top = y === 0.4 ? 4.67 : y + 3.99;
      k.block(white, s, -0.08, s.long + 0.08, top - 0.26, top, -3.05, 0.23);
      if (y > 1 || i > 1) {
        if (far) k.block(white, s, 0, s.long, y, y + 0.83, -0.16, 0.02);
        else {
          for (const h of [0.04, 0.94]) k.block(white, s, 0, s.long, y + h, y + h + 0.093, -0.096, 0.06);
          const steps = round(s.long / 0.38);
          for (let j = 0; j < steps; j++) {
            const x = j * s.long / steps, u = (j + 1) * s.long / steps;
            for (const e of both) d.bar(white, [...s.plan(x), y + (e > 0 ? 0.12 : 0.96)], [...s.plan(u), y + (e > 0 ? 0.96 : 0.12)], 0.055);
          }
        }
      }
      if (!far) k.row(white, s, 0, s.long, 0.157, 0.061, top - 0.64, top - 0.25, -0.08, 0);
      for (let j = 0; j <= n; j++) {
        if (i > 1 && !j) continue;
        const u = s.long * j / n;
        if (far) k.block(white, s, u - 0.1, u + 0.1, y - 0.06, top, -0.15, 0.04);
        else for (const e of both) {
          const x = u + e * 0.113;
          k.turned(white, ...s.plan(x, -0.06), [[0.078, y - 0.04], [0.078, y + 1.03], [0.053, y + 1.13], [0.049, top - 0.56], [0.14, top - 0.35]], 6);
          d.bar(white, [...s.plan(x, -0.06), top - 1.04], [...s.plan(x + e * 0.56, -0.06), top - 0.45], 0.078);
        }
      }
    }
  }
  for (const [p, h] of [[box(-18.01, 14.84, -11.83, 6.92), 5.9], [box(-18.77, 12.27, -22.97, -11.82), 5.28]]) {
    const [[x, v], , [u, y]] = p;
    d.prism(shade, iron, p, -1.45, h);
    d.ridged(iron, x, u, v, y, h, h + 1.88, { hip: 4.84 });
  }
}

// Six houses share an arcade on the George and Margaret Street corner.
// Five bays face George Street and the corner house returns along Margaret.
function mansions(d) {
  const { k, far } = d, brick = "brick #964f3c", buff = "stone #dfc39d", zinc = "metal #88605b";
  const gallery = (f, count) => {
    const at = bays(0, f.long, count), step = f.long / count;
    d.range(moved(f, -2.71), 0, f.long, -1.4, 11.56, [0.64, 4.97, 9.23].map((y, i) => ({ at, w: 1.13, y: [y, y + (i === 2 ? 1.92 : 3.07)], arch: true, frame: 0.14, cols: 2, rows: 2, m: buff })), brick);
    k.block(brick, f, 0, f.long, -1.39, 0.54, -2.77, 0);
    for (const y of [0.54, 4.86]) {
      const h = y + 4.32, r = step / 2 - 0.17;
      if (!far) {
        k.wall(brick, f, 0, f.long, y, h, 0, at.map(u => ({ u0: u - r, u1: u + r, y0: y, y1: h - 0.71, arch: true, rise: r, deep: 0.38, open: true })));
        for (const u of at) {
          k.hoop(buff, f, [u, h - 0.71 - r], [[r + 0.25, 0.01], [r + 0.25, 0.17], [r, 0.17]], 12, 0, 0.5);
          if (y > 1 || at.indexOf(u) % 3 !== 1) d.rail(f, u - r, u + r, y, 0.85, step, buff, -0.13);
        }
      }
      for (let i = 0; i <= count; i++) {
        const u = step * i;
        if (far) k.block(buff, f, u - 0.16, u + 0.16, y, h, -0.34, 0);
        else d.col(f, u, 0, y, h - 0.68 - r, 0.141, "ionic", buff, buff);
      }
      k.block(buff, f, 0, f.long, h - 0.36, h, -2.8, 0.22);
    }
    d.rail(f, 0, f.long, 9.16, 0.8, step * 2, brick);
    k.block(brick, f, 0, f.long, 11.54, 11.91, -3.1, -2.43);
  };
  const main = side([11.44, -21.71], [11.44, 21.46]), end = side([11.44, 21.46], [-10.99, 21.46]);
  gallery(main, 18);
  gallery(end, 9);
  const bay = (f, u) => {
    const c = f.plan(u, -1.52), p = ngon(c, 1.87, 8);
    for (const y of [9.14, 11.81]) k.ledge(buff, p, [[0.1, y - 0.11], [0.24, y], [0.24, y + 0.21], [0, y + 0.28]]);
    for (const s of around(p)) d.range(s, 0, s.long, 9.16, 12.08, [{ at: [s.long / 2], w: 1.03, y: [9.48, 11.45], arch: true, m: buff, frame: 0.16, rows: 2, cols: 2 }], brick);
    d.slopes(zinc, grow(p, 0.32), 12.04, ngon(c, 0.06, 8), 14.53);
    if (far) return;
    for (const y of [4.71, 9.06]) d.pediment(f, u, 2.33, y, 0.89, -0.1, 0.33, { m: brick, trim: buff, thick: 0.17, out: 0.25 });
    k.turned(dark, ...c, [[0.072, 14.45], [0.05, 15.12]], 6);
  };
  for (const u of bays(0.1, 36.08, 5)) bay(main, u);
  bay(end, 10.18);
  const south = side([-1.43, -21.72], [11.43, -21.72]);
  for (const f of [south, side([-4.37, 18.75], [-4.37, -21.69])]) d.range(f, 0, f.long, -1.64, 11.79,
    [1.06, 5.31, 9.52].map(y => ({ at: bays(0, f.long, round(f.long / 3.5)), w: 1.27, y: [y, min(11.3, y + 2.61)], arch: true, m: buff })), brick);
  d.ridged(zinc, -4.4, 8.92, -21.77, 18.92, 11.72, 14.49, { along: "v", hip: 5.11 });
  for (const [a, b] of [[-19.48, -8.68], [-4.66, 5.56], [9.65, 18.78]]) {
    const p = box(-11.49, -4.29, a, b);
    for (const f of around(p)) d.range(f, 0, f.long, -1.76, 10.32, [1.13, 5.27].map(y => ({ at: bays(0, f.long, 3), w: 1.05, y: [y, y + 2.27], m: buff, frame: 0.12 })), brick);
    d.ridged(zinc, -11.58, -4.19, a, b, 10.26, 12.71, { hip: 3.41, along: "v" });
    for (const y of [a + 0.42, b - 0.42]) {
      const q = centred(-0.26, y, 0.68, 0.4);
      d.prism(brick, buff, q, 12.26, 15.65);
      if (!far) d.prism(buff, dark, grow(q, 0.15), 15.64, 15.97);
    }
  }
}

// The concert hall and exhibition hall form a T. The towers occur in pairs,
// one pair facing the drive and one at the end facing Gregory Terrace.
function museum(d) {
  const { k, far } = d, red = "brick #ad604a", pale = "brick #dfb785", base = "brick #754d44", iron = "metal #8295a0", cap = "metal #596166";
  const turret = (c, h, r, big = false) => {
    const ring = ngon(c, r, 8);
    d.prism(red, red, ring, -4.36, h);
    if (!far) {
      for (let z = 3.3; z < h - 0.91; z += 1.04) k.ledge(pale, ring, [[0, z], [0.04, z], [0.04, z + 0.39], [0, z + 0.39]]);
      if (big) for (const f of around(grow(ring, 0.05))) {
        const u = f.long / 2;
        k.slab(red, f, [[0, h - 5.72], [f.long, h - 5.72], [f.long, h - 0.12], [0, h - 0.12]], -0.1, 0.06);
        for (const y of [h - 5.29, h - 2.62]) {
          k.slab(dark, f, [[u - 0.31, y], [u + 0.31, y], ...arc([u, y + 1.57], 0.31, 0, 180, 8)], 0.07, 0.12);
          k.hoop(pale, f, [u, y + 1.57], [[0.45, 0.13], [0.45, 0.16], [0.3, 0.16]], 8, 0, 0.5);
        }
      }
    }
    k.ledge(base, ring, [[0, h - 0.27], [0.14, h - 0.15], [0.14, h]]);
    d.dome(cap, ...c, r * 1.17, h, r * 1.26, { ribs: big && !far ? 8 : 0, n: far ? 8 : 16, steps: far ? 3 : 6, rib: iron, wide: 0.09 });
    k.turned(dark, ...c, [[0.12, h + 1.1 * r], [0.17, h + 1.37 * r], [0.05, h + 1.4 * r + (big ? 1.6 : 0.31)]], 6);
  };
  const stripedArch = (f, u, y, r, width) => {
    for (let i = 0; i < 17; i += 2) {
      const p = (j, a) => [u + a * cos(j * PI / 17), y + a * sin(j * PI / 17)];
      k.slab(pale, f, [p(i, r), p(i, r + width), p(i + 1, r + width), p(i + 1, r)], 0.01, 0.14);
    }
  };
  const range = (f, n, h, important) => {
    const pitch = f.long / n, at = bays(0, f.long, n), w = min(2.67, pitch * 0.66);
    k.pane(base, f, 0, f.long, -4.4, 1.6, 0);
    d.range(f, 0, f.long, 1.6, h, [2.16, 7.9].map(y => ({ at, w, y: [y, y + 4.16], arch: true, m: red, frame: 0.16, cols: 3, rows: 2 })), red);
    for (const y of [1.6, 7.29, h - 0.25]) k.block(base, f, 0, f.long, y - 0.24, y + 0.1, -0.09, 0.21);
    if (!far) {
      for (const u of at) {
        for (const y of [6.32, 12.06]) stripedArch(f, u, y - w / 2, w / 2, 0.42);
        for (const e of both) k.block(pale, f, u + e * 0.41 - 0.093, u + e * 0.41 + 0.093, 7.91, 10.9, -0.12, 0.09);
      }
      for (let i = 1; i < n; i++) {
        const u = i * pitch;
        k.block(red, f, u - 0.38, u + 0.38, -4.31, h, 0, 0.53);
        if (important || i % 2 === 0) turret(f.plan(u, 0.11), h + 0.54, 0.53);
      }
    }
  };
  const end = (f, h, top, towers) => {
    const p = f.long / 2, w = min(8.34, p - 1.5);
    range(f, 7, h, false);
    k.slab(red, f, [[0, h], [f.long, h], [p, top + 0.15]], -0.56, 0.16);
    for (const u of [0, f.long]) d.bar(base, [...f.plan(u, 0.11), h + 0.1], [...f.plan(p, 0.11), top + 0.31], 0.47, 0.31);
    if (!towers) return;
    for (const e of both) turret(f.plan(p + e * w, 0.11), top + 0.88, 1.58, true);
    const porch = side(f.plan(p - w, 5.12), f.plan(p + w, 5.12)), z = 1.57;
    const openings = [[0.8, w - 2.71], [w - 2.19, w + 2.19], [w + 2.71, 2 * w - 0.8]].map(([u0, u1]) => ({ u0, u1, y0: z, y1: 6.91, arch: true, rise: (u1 - u0) / 2, deep: 0.78, open: true }));
    k.block(base, porch, 0, w * 2, -3, z, -5.26, 0);
    k.wall(red, porch, 0, w * 2, z, 7.8, 0, openings);
    if (!far) for (const o of openings) stripedArch(porch, (o.u1 + o.u0) / 2, o.y1 - o.rise, o.rise, 0.46);
    k.block(base, porch, -0.21, w * 2 + 0.21, 7.76, 8.14, -5.29, 0.13);
    for (const u of [0, w * 2]) turret(porch.plan(u, -0.28), 9.07, 0.58);
    if (!far) {
      d.steps(porch, 0.65, w * 2 - 0.65, -0.38, z, 0, 0.34, base);
      for (const y of [h + 0.7, h + 1.81, h + 2.92]) {
        const a = p * (y - h) / (top - h);
        k.block(pale, f, a + 0.44, f.long - a - 0.44, y, y + 0.27, 0.14, 0.21);
      }
    }
  };
  const large = box(-33.89, 32.51, 0.87, 33.69), small = box(-18.55, 11.98, -29.37, 1.08);
  const [a, b, c, e] = around(large), [s, t, , w] = around(small);
  end(s, 14.66, 21.52, true); end(b, 14.71, 21.78, true); end(e, 14.71, 21.78, false);
  range(c, 16, 14.71, false); range(t, 7, 14.66, true); range(w, 7, 14.66, true);
  range(side(a.plan(0), [-18.55, 0.87]), 4, 14.71, true);
  range(side([11.98, 0.87], a.plan(a.long)), 5, 14.71, true);
  d.ridged(iron, -34.11, 32.54, 0.59, 33.98, 14.65, 21.84, { wall: red });
  d.ridged(iron, -18.84, 12.24, -29.35, 16.52, 14.62, 21.56, { along: "v", wall: red });
}

// Naldham House. The Mary Street frontage is the long north-west side.
// Give the octagonal lantern and the outline of the bell roof to both views.
function naldham(d) {
  const { k, far } = d, wall = "paint #f1eee5", dress = "paint #fffaf0", lead = "metal #b6c1bc";
  const sheet = "copper #5f8376", ridge = "copper #36564e";
  const plan = [[-17.8,-7.2],[-5.9,-7.2],[-5.9,-9.6],[6.7,-9.6],[6.7,-7.2],[18,-7.2],[18,7.5],[-17.8,7.5]];
  const window = (f, count, wide, low = -2, high = 13.7) => {
    const at = bays(0, f.long, count), style = { at, w: wide, cols: 2, rows: 2, m: dress, frame: 0.13 };
    if (far) {
      k.pane(wall, f, 0, f.long, low, high, 0);
      for (const u of at) for (const h of [1.36,5.61,9.77]) k.pane(M.glass, f, u-wide/2,u+wide/2,h,h+2.38,0.04);
      return;
    }
    d.front(f, 0, f.long, low, high, [
      { ...style, y: [1.25,3.98] }, { ...style, y: [5.58,8.06] },
      { ...style, y: [9.67,12.44], arch: true, key: 0.25, frame: 0.2, rows: 1 },
    ], { m: wall });
    for (const y of [0.72,4.61,8.81]) k.block(dress,f,0,f.long,y-0.19,y,0,0.21);
    for (let j=0; j<=count; j++) {
      const u = f.long * j / count;
      k.block(dress,f,u-0.19,u+0.19,4.68,12.9,-0.08,0.21);
      k.block(dress,f,u-0.31,u+0.31,12.58,12.98,0,0.29);
    }
  };
  for (const [i,f] of around(plan).entries()) {
    if (i === 6) {
      const mid = f.long / 2;
      for (const u of [0,mid+5]) window(side(f.plan(u), f.plan(u+mid-5)),3,2.1);
      const front = side(f.plan(mid-5),f.plan(mid+5));
      if (far) k.pane(wall,front,0,10,-2,13.7,0);
      else {
        const at = [1.83,5,8.17];
        d.front(front,0,10,-2,13.7,[
          { at, w:2.31, y:[0.16,4.13], arch:true, cols:2, rows:2, deep:1.26, m:dress },
          { at, w:1.91, y:[5.4,8.16], cols:2, rows:2, m:dress },
          { at, w:2.08, y:[9.62,12.43], arch:true, cols:2, rows:1, m:dress },
        ], { m: wall });
        for (const u of [0.35,3.42,6.58,9.65]) d.col(front,u,0.1,0.15,4.58,0.28,"square",wall,dress);
        for (const [y,deep] of [[4.59,1.12],[8.98,0.81]]) {
          k.block(dress,front,0,10,y-0.35,y,-0.1,deep);
          d.rail(front,0,10,y,0.99,2.5,dress,deep);
        }
      }
    } else if (i===1 || i===3) k.pane(wall,f,0,f.long,-2,13.7,0);
    else window(f, i===5 || i===7 ? 4 : 3, 1.95);
    d.edge(f,13.7,0.44,dress,0.4);
    if (f.long>3) d.rail(f,0,f.long,13.7,0.93,3.8,dress,0.15);
  }
  k.lid(lead,plan,13.7);
  d.ridged(lead,-17.38,17.53,-5.21,5.31,13.77,15.23,{ hip:2.6 });
  d.ridged(lead,-4.49,4.97,-9.22,-0.36,13.81,15.45,{ along:"v",wall });
  const x=19.53, y=-0.4, base=centred(x,y,2.5,2.68);
  for (const [i,f] of around(base).entries()) if (i!==3) window(f,1,1.61,-2,14.22);
  k.ledge(dress,base,[[0,13.56],[0.36,13.86],[0.41,14.17],[0.03,14.27],[0.03,14.81]]);
  k.lid(dress,grow(base,0.03),14.81);
  const drum = arc([x,y],2.37,22.5,382.5,8).slice(0,-1);
  for (const f of around(drum)) {
    if (far) {
      k.pane(dress,f,0,f.long,14.8,18.75,0);
      k.pane(M.glass,f,0.45,f.long-0.45,15.47,17.99,0.03);
    } else {
      d.front(f,0,f.long,14.8,18.75,[{ at:[f.long/2],w:0.92,y:[15.36,18.06],arch:true,fill:d.plain(M.glass),frame:0.13,m:dress }],{m:wall});
      d.col(f,0,0.04,15.09,18.42,0.13,"square",wall,dress);
      d.edge(f,18.76,0.23,dress,0.23);
    }
  }
  k.ledge(dress,drum,[[0,18.69],[0.18,18.93],[0.18,19.12]]);
  const levels = [[2.64,19.12],[2.22,19.61],[2.02,20.66],[1.77,21.45],[1.23,22.06],[0.56,22.38],[0.16,22.44]];
  k.turned(sheet,x,y,levels,far?12:32);
  if (!far) for (let i=0; i<12; i++) {
    const a=i*PI/6, p=([r,h])=>[x+(r+0.04)*cos(a),y+(r+0.04)*sin(a),h];
    for (let j=1;j<levels.length;j++) d.bar(ridge,p(levels[j-1]),p(levels[j]),0.079);
  }
  k.turned(ridge,x,y,[[0.19,22.37],[0.27,22.75],[0.08,22.96],[0.05,23.83]],8);
}

// Colonial Mutual Chambers. The front of the projecting bay has four lights,
// with one more on each return. The small shop entrance is to its left.
function chambers(d) {
  const { far,k } = d, wall = "paint #f2dfbb", stone = "stone #ffeccd", pane = "glass #25303a";
  const plan = [[-4.9,-20.7],[4.4,-20.7],[3.9,20.8],[-3.9,20.8]];
  const [front,right,back,left] = around(plan);
  for (const f of [right,left]) k.pane(wall,f,0,f.long,-2,18.65,0);
  d.range(back,0,back.long,-2,18.65,[5,11.74].map(y=>({at:bays(0,back.long,4),w:1.22,y:[y,y+3.58],arch:true,m:stone,cols:2,rows:3})),wall);
  k.lid(roof,plan,18.65);
  k.pane(wall,front,0,front.long,3.6,19.32,0);
  d.front(front,0,front.long,-2,3.6,[
    { at:[1.32], w:1.55,y:[-0.35,3.02],deep:1.32,fill:d.plain(M.door),frame:0 },
    { at:[5.52], w:6.06,y:[-0.28,3.12],deep:0.55,frame:0,cols:5,rows:1 },
  ],{m:dark});
  k.block(dark,front,-0.08,9.36,3.29,3.52,0,2.31);
  if (!far) for (const u of [0.59,3.3,5.99,8.71]) d.bar(dark,[...front.plan(u,0.04),4.03],[...front.plan(u,2.21),3.51],0.054);
  const bay = [[-3.02,-20.68],[-2.25,-21.44],[1.75,-21.44],[2.52,-20.68]];
  for (const [i,f] of around(bay).slice(0,3).entries()) {
    const at = bays(0,f.long,i===1?4:1);
    const ys = [[4.54,7.48],[7.62,10.04],[11.89,14.5],[14.62,17.12]];
    if (far) {
      k.pane(stone,f,0,f.long,4.01,19.21,0);
      for (const u of at) for (const y of [4.51,11.9]) k.pane(pane,f,u-0.37,u+0.37,y,y+5.28,0.02);
    } else {
      d.front(f,0,f.long,4.01,19.21,ys.map(y=>({ at,w:0.76,y,arch:true,rise:0.63,fill:d.plain(pane),frame:0,sill:false })),{m:wall});
      for (const u of at) {
        for (const [,h] of ys) for (const e of both) {
          const p=(q,t)=>[...f.plan(u+e*q,0.047),h+t];
          d.bar(stone,p(0.43,-0.52),p(0.17,-0.26),0.084);
          d.bar(stone,p(0.17,-0.26),p(0,-0.02),0.087);
          d.bar(stone,p(0,-0.02),p(0,0.12),0.086);
        }
        for (const e of both) d.bar(stone,[...f.plan(u+0.32*e,0.046),10.62],[...f.plan(u,0.046),11.34],0.09);
      }
      for (const u of [0,f.long]) k.block(stone,f,u-0.085,u+0.085,4.1,18.98,-0.04,0.11);
    }
    for (const h of [4.34,10.44,11.68,17.49,19.18]) d.edge(f,h,0.125,stone);
    if (!far) k.row(stone,f,0,f.long,0.56,0.32,19.18,19.54,-0.21,0.12);
  }
  k.lid(stone,bay,19.21);
  for (const u of [0.41,8.89]) {
    const [x,y]=front.plan(u,0.06);
    k.turned(stone,x,y,[[0.5,3.54],[0.5,19.4],[0.38,19.6],[0.36,20.6],[0.26,20.83],[0.23,21.32],[0.04,22.16]],8);
    if (!far) {
      for (const h of [4.4,7.64,10.43,13.91,17.55,19.26,20.53]) k.turned(stone,x,y,[[0.46,h-0.18],[0.58,h],[0.56,h+0.11]],8);
      for (const dx of [-0.35,0,0.35]) k.turned(stone,x+dx,y-(dx?0.37:0.5),[[0.063,4.15],[0.063,19.19]],6);
    }
  }
  if (!far) for (const u of [1.43,7.87]) {
    for (const h of [10.02,16.54]) {
      for (const e of both) d.bar(stone,[...front.plan(u+e*0.52,0.1),h-0.79],[...front.plan(u,0.1),h],0.12);
      k.block(stone,front,u-0.06,u+0.06,h,h+0.36,0,0.12);
    }
    k.row(stone,front,u-0.52,u+0.52,0.47,0.31,19.3,19.63,-0.27,0.08);
  }
}

const models = {
  "naldham-house": { building: "w23892825", name: "Naldham House", at: [-27.470087, 153.0300935], turn: 41, draw: naldham,
    notes: "The footprint follows OpenStreetMap. The arched upper windows and octagonal tower follow the heritage register, with the height, dome and colours estimated from photos." },
  "colonial-mutual-chambers": { building: "w130996364", name: "Colonial Mutual Chambers", at: [-27.4703942, 153.0237869], turn: 41, draw: chambers,
    notes: "The footprint follows OpenStreetMap. The projecting bay and pinnacles follow the heritage register, with heights, window spacing, street openings and colours estimated from photos." },
  "old-museum": { building: "w27150587", name: "Old Museum", at: [-27.45185, 153.0295], turn: -22, draw: museum,
    notes: "The two halls, porches and wings follow OpenStreetMap. The striped brickwork, towers, roofs and colours are estimated from photos and the heritage register." },
  "the-mansions": { building: "w140792955", name: "The Mansions", at: [-27.474354, 153.026545], turn: 40.5, draw: mansions,
    notes: "The street edges and rear wings follow OpenStreetMap. The six houses, two levels of arches and polygonal bays follow the heritage register, with heights and colours estimated from photos." },
  "regatta-hotel": { building: "w509519154", name: "Regatta Hotel", at: [-27.482633, 152.996205], turn: -19, draw: regatta,
    notes: "The street frontages follow OpenStreetMap. The curved verandas and parapet follow the heritage register, with heights, colours and the low rear wings estimated from photos." },
  "general-post-office": { building: "r17252786", name: "General Post Office", at: [-27.468076, 153.028188], turn: 40.8, draw: post, clock: true,
    // The two overlapping gates follow the bend at the Elizabeth Street end.
    gates: [
      { width: 4, height: 4, ends: [[-27.4684029, 153.0284739], [-27.4682648, 153.0283289]] },
      { width: 4, height: 4, ends: [[-27.468277, 153.0283408], [-27.4677468, 153.0278276]] },
    ],
    notes: "The outline and passage follow OpenStreetMap. The arcades, clock pediment and tower follow the council description, with heights, the footbridge, lamps and colours estimated from photos." },
  "central-station": { building: "w26253134", name: "Central Station", at: [-27.4660317, 153.0261842], turn: 40.35, draw: central, clock: true,
    notes: "The Ann Street frontage follows OpenStreetMap, with the clock aligned with the shrine as described by the heritage register. Heights, openings and colours are estimated from photos." },
  "old-government-house": { building: "w361550693", name: "Old Government House", at: [-27.477346, 153.029099], turn: 41.2, draw: government,
    notes: "The house, side porches and service court follow OpenStreetMap. The heights, colonnades, verandas and colours are estimated from photos and the heritage register." },
  "old-windmill": { building: "w1384456307", name: "The Old Windmill", at: [-27.465746, 153.023067], turn: 23.2, draw: windmill,
    notes: "The heritage register gives about 16 m to the cabin roof and diameters of about 8.4 and 4.5 m. The centre follows OpenStreetMap and the time ball, mast and colours are estimated from photos." },
  "st-stephens-cathedral": { building: "w148276861", name: "Cathedral of Saint Stephen", at: [-27.468664, 153.02894], turn: -48.8, draw: stephen,
    notes: "The nave and transept follow OpenStreetMap. The west gable, spires and entrance steps are estimated from photos and the heritage register, with the later work shown as plain walls." },
  "albert-street-uniting-church": { building: "w146577878", name: "Albert Street Uniting Church", at: [-27.467723, 153.023831], turn: 40.5, draw: albert,
    notes: "The footprint follows OpenStreetMap. The red brick arcades and white spire follow the heritage register, with heights, spacing and colours estimated from photos." },
  "all-saints-wickham-terrace": { building: "w185930981", name: "All Saints' Wickham Terrace", at: [-27.46448, 153.028034], turn: 17.1, draw: saints,
    notes: "The plan follows OpenStreetMap. The position of the bellcote follows the heritage register, with roof shapes, heights and colours estimated from photos." },
  "parliament-house": { building: "w8040447", name: "Parliament House", at: [-27.475573, 153.027192], turn: 41.5, draw: parliament,
    notes: "The two wings and 24 m height follow OpenStreetMap. The roof profile, arcades and colours are estimated from the heritage register and photos." },
  "customs-house": { building: "w26253545", name: "Customs House", at: [-27.465419, 153.031112], turn: 41.5, draw: customs,
    notes: "The plan and the curve at the river end follow OpenStreetMap. The terrace levels, colonnade, balcony, dome height and colours are estimated from photos." },
  "st-johns-cathedral": { building: "w26384715", name: "Saint Johns Cathedral", at: [-27.463945, 153.030055], turn: -48.7, draw: john,
    notes: "The plan follows OpenStreetMap, with the sanctuary carried down the slope. Tower heights, spires, windows and colours are estimated from photos." },
  "treasury-building": { building: "r7772386", name: "Treasury Building", at: [-27.471634, 153.023592], turn: 41.5, draw: treasury,
    notes: "The plan and 27 m height follow OpenStreetMap and the three street arcades follow the heritage register. The courtyard, window spacing and colours are estimated from photos." },
  "brisbane-city-hall": { building: "w10836280", replaces: ["w243893440"], name: "Brisbane City Hall", at: [-27.468954, 153.023496], turn: 131.5, draw: hall, clock: true,
    notes: "The tower is 92 m high and the dome spans 31 m. The plan follows OpenStreetMap, the other sizes and colours are estimated from photos, and the clocks show 10.10." },
};

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Name a folder for the GLBs");
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-heritage.mjs";
if (!only.length || only.includes("anzac-square-terrace")) await terrace(folder, source);
for (const id of only.length ? only : Object.keys(models)) {
  if (id === "anzac-square-terrace") continue;
  const { draw, turn, clock: hasClock, ...item } = models[id];
  const file = join(folder, id + ".glb"), plain = join(folder, id + "-far.glb");
  for (const far of [false, true]) {
    const d = tools(far);
    draw(d, hasClock && !far ? d.addPicture(await dial(), "lamp") : null);
    d.turn(turn);
    writeFileSync(far ? plain : file, d.save());
  }
  if (!process.env.DRAW_ONLY) {
    const model = await addLandmark("places/au/brisbane", file, { ...item, plain, id, by: "jernejk", source, license: "MIT", terrainFit: true }, console.log);
    // Long walls are split for shading after simplification. Leave room
    // for those triangles in the phone version of the clock tower.
    if (id === "brisbane-city-hall") {
      const { soup, ...pictures } = await readGlb(readFileSync(file));
      const { small, smallFaces } = await packNear(soup, { ...pictures, most: 39000 });
      writeFileSync(join("places/au/brisbane/near", id + "-small.bin"), small);
      console.log(id, smallFaces, "triangles on a phone,", Math.round(small.length / 1024), "KB");
    }
    console.log(id, Math.round(JSON.stringify(model).length / 1024), "KB at a distance");
  }
}
