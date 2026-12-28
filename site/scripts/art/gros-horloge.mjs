// node site/scripts/art/gros-horloge.mjs .cache/gros-horloge.glb
// +x follows the street towards the cathedral, +n runs across it. Origin under the arch.
// See places/fr/rouen/SOURCES.md for the point cloud, dimensions and photographs.
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, sides, lift, masonry, bow } from "./masonry.mjs";
import { beamFor, portable, spot, times } from "./rouen.mjs";

const { PI, sin, cos, abs } = Math,
  both = [-1, 1],
  k = masonry(),
  { s } = k;
const wall = "ashlar #c9bca5",
  pale = "stone #e0d1b6",
  trim = "stone #caba9e",
  shade = "stone #978671";
const lead = "lead #727e89",
  seam = "lead #929ca4",
  iron = "metal #3c444c",
  dark = "paint #242832";
const gold = "gold #efbb55",
  bronze = "gold #aa7330",
  blue = "paint #18253b",
  red = "paint #733833",
  glass = "glass #394956";
const beam = beamFor(s);
function grate(f, u, w, y, h, d, m, nx, ny) {
  k.pane(glass, f, u - w / 2, u + w / 2, y, y + h, d);
  for (let i = 0; i <= nx; i++) {
    const x = u - w / 2 + (i * w) / nx;
    k.block(m, f, x - 0.022, x + 0.022, y, y + h, d, d + 0.045);
  }
  for (let i = 0; i <= ny; i++) {
    const z = y + (i * h) / ny;
    k.block(m, f, u - w / 2, u + w / 2, z - 0.02, z + 0.02, d, d + 0.04);
  }
}

// Draw at the City's dimensions in millimetres. The fine lettering, cloud wreath,
// scrollwork and the little chariot share one picture across the two faces.
async function face() {
  const repeat = (n, fn) => times(n, fn).join("");
  const around = (n, fn) => repeat(n, (i) => `<g transform="rotate(${(i * 360) / n})">${fn(i)}</g>`);
  const ring = (r, color, width) => `<circle r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  const letters = {
    I: [60, "M0 0H60V7H42V209H60V216H0V209H18V7H0Z"],
    V: [130, "M0 0H64V7H42L79 167L118 7H98V0H130V7H127L72 216H62L9 7H0Z"],
    X: [136, "M0 0H65V7H45L76 84L118 7H97V0H136V7H129L81 96L129 209H136V216H71V209H94L60 126L18 209H37V216H0V209H6L55 114L10 7H0Z"],
  };
  const hours = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  const numerals = around(12, (i) => {
    const glyphs = [...hours[i]].map((c) => letters[c]);
    let x = -glyphs.reduce((sum, [w]) => sum + w + 9, -9) / 2;
    return (
      glyphs
        .map(([w, path]) => {
          const left = x;
          x += w + 9;
          return `<path transform="translate(${left} -1120)" d="${path}" fill="url(#g)" stroke="#ffdf92" stroke-width="3"/>`;
        })
        .join("") + '<path transform="rotate(15)" d="M0 -1055L44 -1010L0 -965L-44 -1010Z" fill="url(#g)"/>'
    );
  });
  const vine = `<path d="M-208 0Q-143 -87 -58 -16C43 72 102 26 86 -23S5 -56 28 -7Q46 10 54 -11M207 0Q138 79 66 23M-136 -33Q-97 39 -56 23Q-86 10 -90 -30M142 32Q100 -37 152 -54Q127 -18 174 16" stroke="url(#g)" stroke-width="15" fill="none"/>`;
  const panel = `<svg xmlns="http://www.w3.org/2000/svg" width="846" height="1024" viewBox="-1900 -2300 3800 4600">
  <defs>
    <linearGradient id="g" x2="0.35" y2="1"><stop stop-color="#fff5bb"/><stop offset=".45" stop-color="#f8ce6e"/><stop offset="1" stop-color="#b07c34"/></linearGradient>
    <radialGradient id="cloud" cx=".35" cy=".25" r=".7"><stop stop-color="#4d596b"/><stop offset=".65" stop-color="#223044"/><stop offset="1" stop-color="#101829"/></radialGradient>
    <radialGradient id="sun"><stop stop-color="#a44c29"/><stop offset="1" stop-color="#642d24"/></radialGradient>
  </defs>
  <rect x="-1900" y="-2300" width="3800" height="4600" fill="#162137"/>
  ${both
    .map(
      (e) => `<g transform="translate(${e * 1770} 0) rotate(90)">${repeat(9, (i) => `<g transform="translate(${(i - 4) * 404} 0)">${vine}</g>`)}</g>
    <g transform="translate(0 ${e * 2075})">${repeat(8, (i) => `<g transform="translate(${(i - 3.5) * 405} 0) scale(1 1.5)">${vine}</g>`)}</g>`,
    )
    .join("")}
  ${[1510, 1370, 1240].map((r, j) => around(53 - j * 5, (i) => `<ellipse cx="0" cy="-${r + 28 * sin(i * 25)}" rx="157" ry="127" fill="url(#cloud)"/>`)).join("")}
  ${around(37, (i) => `<path transform="translate(0 -${1380 + 115 * sin(3 * i)})" fill="#ffdb83" d="M0 -26L7 -7L27 0L7 6L0 27L-7 6L-27 0L-7 -7Z"/>`)}
  <circle r="1240" fill="#13223d"/>${ring(1210, "url(#g)", 72)}${ring(1150, "#e2b457", 14)}${numerals}
  <circle r="836" fill="url(#sun)"/>${ring(850, "url(#g)", 54)}${ring(794, "#f7d789", 14)}
  ${around(
    24,
    (i) =>
      `<path fill="url(#g)" stroke="#6b411a" stroke-width="5" d="${
        i % 2
          ? "M-58 -100Q-78 -235 0 -343T1 -544Q-39 -605 6 -666T-23 -754Q72 -738 39 -655T53 -547Q100 -431 50 -342T58 -100Z"
          : "M-60 -90L-21 -476L0 -755L21 -476L60 -90Z"
      }"/>`,
  )}
  <circle r="190" fill="url(#g)"/>${ring(155, "#b37f33", 9)}
  <path d="M-534 1125Q0 1378 534 1125L760 1575Q0 1934 -760 1575Z" fill="#84613c" stroke="url(#g)" stroke-width="40"/>
  <g fill="#302324" stroke="#d3a656" stroke-width="6">
    <path d="M-158 1440H158L122 1576H-122Z"/>
    <path d="M-59 1510L-39 1401Q0 1351 39 1401L59 1510Z"/>
    <circle cy="1349" r="37"/>
    ${both.map(e=>`<g transform="scale(${e} 1)">
      <path d="M0 1416L122 1361L156 1373L122 1402L0 1454Z"/>
      <circle cx="92" cy="1590" r="80" stroke-width="12"/>
      <path d="M92 1510V1670M12 1590H172M35 1533L149 1647M35 1647L149 1533" stroke-width="9"/>
      <path d="M135 1412L523 1384M112 1461L528 1403" fill="none" stroke="#291f21" stroke-width="10"/>
      <path d="M285 1432Q348 1417 392 1428Q448 1279 517 1332L518 1297L578 1380L566 1402L514 1388L493 1421L475 1488L565 1503L602 1576L567 1576L539 1535L441 1533L507 1584L463 1591L381 1516L332 1519L267 1603L220 1605L265 1525L224 1555L187 1551L249 1487Q229 1421 189 1467Q188 1373 285 1432Z"/>
      <path d="M274 1434Q359 1492 431 1411L498 1358M381 1427L420 1519" fill="none" stroke-width="11"/>
    </g>`).join("")}
  </g></svg>`;
  return k.addPicture(await sharp(Buffer.from(panel)).png().toBuffer(), "paint");
}
const dial = await face();
function finial(x, n, y, h, m) {
  k.turned(
    m,
    x,
    n,
    [[0.09, 0], [0.1, 0.09], [0.05, 0.14], [0.04, 0.42], [0.08, 0.46], [0.03, 0.54], [0.055, 0.66], [0.03, 0.74], [0.06, 0.82], [0, 1]].map(([r, t]) => [r * h, y + t * h]),
    8,
  );
}
function clock(f) {
  const y = 9.38;
  k.block(blue, f, -1.9, 1.9, y - 2.3, y + 2.3, 0, 0.17);
  k.picture(dial, f, [0, y], 0.19, box(-1.9, 1.9, -2.3, 2.3), [3.8, 4.6]);
  k.hoop(gold, f, [0, y], [[1.27, 0.18], [1.245, 0.254], [1.212, 0.26], [1.19, 0.2]], 80);
  k.hoop(gold, f, [0, y], [[0.86, 0.19], [0.835, 0.24], [0.81, 0.19]], 64);
  for (const e of both) {
    for (const x of [1.65, 1.883]) k.block(gold, f, e * x - 0.024, e * x + 0.024, y - 1.94, y + 1.94, 0.17, 0.245);
    for (const a of both) {
      const c = [e * 1.41, y + a * 1.47];
      k.hoop(gold, f, c, [[0.237, 0.19], [0.221, 0.275], [0.171, 0.28], [0.142, 0.2]], 26);
      k.hoop(dark, f, c, [[0.148, 0.201], [0, 0.201]], 24);
      k.block(gold, f, e * 1.77 - 0.135, e * 1.77 + 0.135, y + a * 2.08 - 0.135, y + a * 2.08 + 0.135, 0.18, 0.27);
      k.slab(blue, f, [[0, -0.11], [0.11, 0], [0, 0.11], [-0.11, 0]].map(([u, v]) => [e * 1.77 + u, y + a * 2.08 + v]), 0.265, 0.28);
    }
    for (const a of [1.9, 2.23]) {
      const h = y + e * a;
      k.block(bronze, f, -2, 2, h - 0.045, h + 0.045, 0.14, 0.32);
      k.block(gold, f, -2.035, 2.035, h, h + 0.04, 0.29, 0.36);
    }
    finial(...spot(f, e * 1.56, 0.19), y + 2.28, 1.01, gold);
    k.hoop(gold, f, [e * 0.48, y + 2.49], [[0.225, 0.17], [0.194, 0.24], [0.17, 0.16]], 20, -0.06, 0.55);
  }
  k.row(gold, f, -1.9, 1.9, 0.088, 0.05, y + 2.14, y + 2.2, 0.18, 0.25);
  // Lunar globe, rim and crest.
  k.hoop(red, f, [0, y + 2.59], [[0.337, 0.01], [0.326, 0.23], [0, 0.23]], 32);
  k.hoop(gold, f, [0, y + 2.59], [[0.32, 0.23], [0.28, 0.302], [0.226, 0.23]], 32);
  k.hoop(iron, f, [0, y + 2.59], [[0.21, 0.23], [0.17, 0.31], [0, 0.32]], 32);
  k.hoop(seam, f, [0, y + 2.59], [[0.15, 0.32], [0.125, 0.403], [0.081, 0.446], [0, 0.47]], 32);
  finial(...spot(f, 0, 0.18), y + 2.88, 0.78, gold);
  // One hand, with its counterweight and a lamb at the tip, at half past ten.
  const a = -PI / 4,
    hand = (p) => p.map(([u, v]) => [u * cos(a) + v * sin(a), y + v * cos(a) - u * sin(a)]);
  k.slab(iron, f, hand([[-0.036, -0.19], [0.036, -0.19], [0.022, 1.03], [-0.022, 1.03]]), 0.27, 0.32);
  k.slab(gold, f, hand([[-0.034, 0.87], [0.032, 0.87], [0.068, 0.99], [0.052, 1.08], [0.098, 1.13], [0.064, 1.18], [-0.025, 1.12], [-0.065, 1.04]]), 0.29, 0.369);
  for (const [v, r] of [[0, 0.106], [-0.19, 0.057]])
    k.hoop(gold, f, hand([[0, v]])[0], [ [r, 0.288], [r, 0.364], [r * 0.67, 0.407], [0, 0.424], ], 18);
}

// A flattened barrel vault. Each face supplies half the soffit, with two recessed
// bands framing the carved fields. The wider upper storey sits against the tower.
const pavilion = box(-2, 2, -3.65, 3.35);
function arcade(f) {
  const point = (a, lift, depth) => f.at(-2.51 * cos(a), 4.05 + 1.4 * sin(a) + lift, depth);
  const profile = [
    [0, -2],
    [0, -1.69],
    [-0.07, -1.63],
    [-0.07, -1.51],
    [0, -1.45],
    [0, -0.52],
    [-0.08, -0.45],
    [-0.08, -0.38],
    [0, -0.33],
    [0, 0.055],
    [0.14, 0.11],
    [0.19, 0.055],
    [0.4, 0.08],
    [0.48, 0.142],
    [0.55, 0.09],
    [0.79, 0.02],
    [0.84, 0.105],
    [0.93, 0],
  ];
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 32,
      b = (PI * (i + 1)) / 32;
    for (let j = 1; j < profile.length; j++) {
      const p = profile[j - 1],
        q = profile[j];
      s.quad(j === 7 || j === 14 ? pale : j === 1 || j === 5 ? shade : trim, point(a, ...p), point(b, ...p), point(b, ...q), point(a, ...q));
    }
    const top = (t) => f.at(-2.51 * cos(t), 6.74, 0);
    s.quad(wall, point(a, 0.93, 0), point(b, 0.93, 0), top(b), top(a));
    const u = -2.51 * cos((a + b) / 2),
      h = 4.05 + 1.4 * sin((a + b) / 2);
    if (i % 2 && abs(u) < 2.45)
      k.hoop(pale, f, [u, h + 0.315], [[0.091, 0.066], [0.057, 0.126], [0.03, 0.095]], 8);
  }
  for (const e of both) {
    const u = e * 2.88;
    k.block(wall, f, u - 0.37, u + 0.37, -0.65, 6.74, -2, 0);
    for (const [y, w, h] of [[0.32, 0.42, 0.3], [3.86, 0.45, 0.16], [4.05, 0.48, 0.12]])
      k.block(trim, f, u - w, u + w, y - h, y, -2, 0.105);
    k.hoop(trim, f, [e * 2.71, 6.02], [[0.395, 0], [0.34, 0.097], [0.306, 0.107], [0.265, 0.042], [0, 0.02]], 24);
    k.hoop(pale, f, [e * 2.71, 6.02], [[0.162, 0.035], [0.12, 0.112], [0, 0.148]], 12);
  }
  // Shield and the scrolls either side of the keystone.
  const shield = [[0, 5.31], [0.29, 5.56], [0.34, 6.12], [0, 6.24], [-0.34, 6.12], [-0.29, 5.56]];
  k.slab(pale, f, shield, 0, 0.24);
  k.slab(shade, f, shield.map(([x, y]) => [0.8 * x, 5.8 + 0.77 * (y - 5.8)]), 0.23, 0.26);
  for (const e of both) {
    k.hoop(trim, f, [e * 0.48, 5.98], [[0.215, 0.06], [0.176, 0.224], [0.091, 0.15], [0, 0.105]], 12);
    beam(pale, f.at(0.26 * e, 5.56, 0.18), f.at(0.63 * e, 6.19, 0.17), 0.09);
  }
  k.slab(trim, f, [[-0.19, 5.71], [0.14, 5.71], [0.21, 5.88], [0.12, 5.93], [0.07, 5.85], [-0.17, 5.84]], 0.25, 0.305);
}
// Wrap the medallion and the two flocks around the soffit of the arch.
// u runs along the street. v follows the ellipse towards the north springing.
function vault() {
  const f = {
    at(u, v, d = 0) {
      const t = v / 2.5;
      return [u, 4.05 + (1.4 - d) * cos(t), (2.51 - d) * sin(t)];
    },
  };
  const carving = (m, points, h) => k.slab(m, f, points, 0.002, h);
  const relief = (u, v, r, h, depth, m = trim) => {
    const ellipse = { at: (x, y, d) => f.at(u + r * x, v + h * y, d) };
    k.hoop(m, ellipse, [0, 0], [ [1, 0.004], [0.94, depth * 0.64], [0.72, depth * 0.94], [0, depth], ], 12);
  };
  function sheep(x, y, e, scale) {
    const p = (u, v) => [x + u * e * scale, y + v * scale];
    for (const a of [-0.21, -0.135, 0.145, 0.215]) {
      const dx = a < 0 ? -0.056 : 0.025;
      beam(trim, f.at(...p(a, -0.08), 0.076), f.at(...p(a + dx, -0.31), 0.068), 0.042 * scale);
    }
    relief(x, y, 0.294 * scale, 0.154 * scale, 0.115);
    relief(...p(0.21, 0.103), 0.089 * scale, 0.133 * scale, 0.123);
    relief(...p(0.29, 0.169), 0.108 * scale, 0.07 * scale, 0.152, pale);
    relief(...p(0.183, 0.211), 0.059 * scale, 0.027 * scale, 0.14);
  }
  for (const e of both) {
    for (const x of [-0.92, 0, 0.92]) sheep(x, e * 3.13, -e, 1.08);
    for (const x of [-0.56, 0.56]) sheep(x, e * 2.35, e, 0.78);
    for (const x of [-1.23, 1.23]) {
      beam(trim, f.at(x, e * 3.52, 0.05), f.at(x, e * 2.36, 0.06), 0.056);
      for (let j = 0; j < 4; j++) relief(x + 0.084 * sin(4 * j), e * (2.61 - j * 0.121), 0.113, 0.092, 0.102);
    }
    sheep(0.84 * e, -0.22, -e, 0.83);
    sheep(0.77 * e, 0.468, -e, 0.69);
  }
  k.hoop(pale, f, [0, 0], [[1.64, 0.01], [1.6, 0.078], [1.48, 0.093], [1.46, 0.133], [1.38, 0.118], [1.34, 0.005]], 56);
  for (let i = 0; i < 32; i++) relief(1.534 * cos((i * PI) / 16), 1.534 * sin((i * PI) / 16), 0.042, 0.042, 0.122, pale);
  // Shepherd, staff and folds of the tunic.
  relief(-0.08, 0.85, 0.18, 0.219, 0.19);
  k.hoop(trim, f, [-0.08, 0.85], [[0.288, 0.018], [0.253, 0.075], [0.221, 0.015]], 20);
  carving(
    pale,
    [[-0.38, -0.54], [-0.13, 0.53], [0.18, 0.59], [0.33, -0.47], [0.16, -0.64], [-0.14, -0.44]],
    0.135,
  );
  for (const e of both) {
    beam(trim, f.at(0.13 * e, -0.33, 0.092), f.at(0.26 * e, -1.052, 0.085), 0.134);
    beam(trim, f.at(0.071 * e, 0.485, 0.08), f.at(0.524 * e, 0.119, 0.1), 0.115);
    beam(trim, f.at(0.058 * e, 0.297, 0.147), f.at(0.226 * e, -0.439, 0.144), 0.041);
  }
  beam(pale, f.at(0.151, -1.29, 0.168), f.at(0.525, 1.21, 0.183), 0.067);
}

function facade(f) {
  const w = f.long / 2;
  k.wall(wall, f, -w, w, 6.65, 14.96, 0, [
    {
      u0: -0.7,
      u1: 0.7,
      y0: 12.03,
      y1: 13.63,
      deep: 0.15,
      fill: (_, d) => {
        grate(f, 0, 1.4, 12.03, 1.6, d, iron, 4, 5);
        k.block(iron, f, -0.048, 0.048, 12, 13.63, d, 0);
        k.block(iron, f, -0.7, 0.7, 13.08, 13.16, d, 0);
      },
    },
  ]);
  for (const u of [-2.98, -1, 1, 2.98]) {
    const low = abs(u) > 2 ? 6.79 : 11.61;
    k.block(trim, f, u - 0.112, u + 0.112, low, 14.73, 0, 0.064);
    for (let y = low + 0.26; y < 13.7; y += 0.66) {
      k.block(pale, f, u - 0.067, u + 0.067, y - 0.185, y + 0.185, 0.06, 0.114);
      k.hoop(pale, f, [u, y + 0.22], [[0.083, 0.062], [0.051, 0.142], [0, 0.151]], 8);
    }
    for (const y of [11.36, 13.83]) k.block(pale, f, u - 0.19, u + 0.19, y - 0.18, y, 0.048, 0.154);
  }
  for (const y of [7.71, 11.44, 13.9])
    k.mould(pale, f, -w, w, [
      [0, y - 0.12],
      [0.07, y - 0.09],
      [0.107, y],
      [0.09, y + 0.091],
      [0, y + 0.142],
    ]);
  k.row(trim, f, -w, w, 0.21, 0.115, 14.35, 14.54, 0, 0.21);
  clock(f);
}
function roof() {
  const levels = [[2.48, 3.89, 14.96], [1.98, 3.43, 15.46], [0.13, 1.63, 20.13]];
  const roofRing = ([x, n, h]) => lift(box(-x, x, -0.15 - n, n - 0.15), h);
  s.skin(seam, levels.map(roofRing), { base: true });
  for (const e of both) {
    const at = ([x, n, h], t) => [e * x, h, 0.15 + t * n];
    for (let i = -5; i <= 5; i++) for (let j = 1; j < levels.length; j++) beam(lead, at(levels[j - 1], i / 5), at(levels[j], i / 5), 0.041);
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const line = levels[1].map((v, i) => v + (levels[2][i] - v) * t);
      beam(lead, at(line, -1), at(line, 1), 0.024);
    }
    const n = -0.15 + 1.59 * e;
    finial(0, n, 20.07, 2.4, iron);
    k.turned(gold, 0, n, [[0, 22.37], [0.122, 22.52], [0.108, 22.64], [0, 22.69]]);
  }
  for (let i = -2; i <= 2; i++) {
    const n = -0.15 + i * 0.54;
    finial(0, n, 20.1, i === 0 ? 1.95 : 1.04, lead);
    if (i < 2)
      k.hoop(iron, sides(pavilion)[1], [n + 0.42, 20.48], [[0.26, -2], [0.214, -1.96], [0.192, -2]], 16);
  }
  s.box("brick #99664b", 0, -2.61, 1.39, 0.47, 16.9, 20.12);
  s.box(trim, 0, -2.61, 1.5, 0.57, 20.11, 20.23);
  for (const f of [sides(pavilion)[1], sides(pavilion)[3]]) {
    k.block(lead, f, -0.64, 0.64, 15.05, 16.93, -1, 0.043);
    grate(f, 0, 0.86, 15.28, 1.18, 0.06, iron, 3, 4);
    for (const u of [-0.54, 0.54]) k.block(iron, f, u - 0.07, u + 0.07, 15.18, 16.7, 0.02, 0.17);
    k.block(iron, f, -0.74, 0.74, 16.56, 16.79, -0.08, 0.235);
    k.slab(lead, f, [[-0.63, 16.78], [0.63, 16.78], [0, 17.42]], -0.85, 0.128);
    for (const e of both) beam(seam, f.at(e * 0.66, 16.78, 0.17), f.at(0, 17.42, 0.17), 0.082);
    finial(...spot(f, 0, 0.1), 17.36, 0.42, iron);
  }
}
function bridge() {
  const [south, east, north, west] = sides(pavilion);
  for (const f of [east, west]) {
    arcade({ at: (u, h, d) => f.at(u + (f === east ? 0.15 : -0.15), h, d) });
    facade(f);
  }
  for (const f of [south, north]) k.pane(wall, f, -2, 2, 6.66, 14.96, 0);
  k.ledge(trim, pavilion, [[0, 6.42], [0.105, 6.5], [0.13, 6.61], [0.255, 6.68], [0.255, 6.82], [0, 6.91]]);
  k.lid(trim, pavilion, 6.7, true);
  k.ledge(pale, pavilion, [[0, 14.13], [0.12, 14.27], [0.12, 14.49], [0.3, 14.68], [0.34, 14.93]]);
  k.ledge(lead, pavilion, [[0.31, 14.76], [0.5, 14.83], [0.5, 15], [0.3, 15.02]]);
  vault();
  roof();
}

// Two lights in each lower pointed opening, three with louvres at bell level.
function arch(f, u, y, r, h, depth, width, m) {
  const edge = (i, w, d) => {
    const [x, z] = bow(r + w, h + w, i / 16);
    return f.at(u + x, y + z, d);
  };
  for (let i = 0; i < 16; i++) {
    s.quad(m, edge(i, 0, depth), edge(i + 1, 0, depth), edge(i + 1, width, depth), edge(i, width, depth));
    s.quad(shade, edge(i, 0, depth - 0.12), edge(i + 1, 0, depth - 0.12), edge(i + 1, 0, depth), edge(i, 0, depth));
  }
}
function windowBay(f, y, top, bells) {
  const r = bells ? 1.39 : 1.13,
    rise = bells ? 2.16 : 1.77,
    count = bells ? 3 : 2,
    start = top - rise;
  const fill = (_, d) => {
    k.pane(dark, f, -r, r, y, top, d);
    const span = (2 * r) / count;
    for (let i = 0; i < count; i++) {
      const u = -r + (i + 0.5) * span,
        upper = start + (bells && i === 1 ? 0.39 : 0);
      if (bells) {
        for (let z = y + 0.09; z < upper; z += 0.235)
          k.mould(iron, f, u - span / 2, u + span / 2, [
            [d + 0.16, z],
            [d + 0.06, z + 0.105],
          ]);
      } else {
        grate(f, u, span - 0.1, y, start - y, d + 0.04, red, 3, 7);
        k.block(trim, f, u - span / 2, u + span / 2, y + 2.25, y + 2.38, d + 0.1, -0.015);
      }
      arch(f, u, upper, span / 2 - 0.078, 0.63, -0.044, 0.092, pale);
      if (i) k.block(pale, f, u - span / 2 - 0.062, u - span / 2 + 0.062, y, upper, d + 0.01, -0.032);
    }
    const tracery = bells
      ? [[0, 1.43, 0.422], [-0.65, 0.855, 0.281], [0.65, 0.855, 0.281]]
      : [[0, 0.999, 0.394]];
    for (const [u, z, a] of tracery) {
      k.hoop(pale, f, [u, start + z], [ [a, -0.25], [a, -0.06], [a - 0.063, -0.06], [a - 0.063, -0.234], ], 18);
      for (let j = 0; j < 3; j++) {
        const angle = (j / 3 + 0.25) * PI * 2;
        k.hoop(trim, f, [u + 0.42 * a * cos(angle), start + z + 0.42 * a * sin(angle)], [ [a * 0.45, -0.08], [a * 0.34, -0.08], ], 10);
      }
    }
  };
  arch(f, 0, start, r, rise, 0.048, 0.161, trim);
  for (const u of [-r - 0.08, r + 0.08]) k.block(trim, f, u - 0.08, u + 0.08, y, start, 0, 0.048);
  k.block(trim, f, -r - 0.19, r + 0.19, y - 0.14, y, 0, 0.125);
  return { u0: -r, u1: r, y0: y, y1: top, deep: 0.37, side: shade, arch: true, rise, fill };
}
const cx = -3.19,
  cn = -6.93,
  tower = box(cx - 3.08, cx + 3.08, cn - 3.08, cn + 3.08);
function belfry() {
  for (const [i, f] of sides(tower).entries()) {
    const holes = [windowBay(f, 15.77, 21.14, false), windowBay(f, 22.69, 28.86, true)];
    if (i === 2 || i === 3)
      holes.push({
        u0: -1.06,
        u1: 1.06,
        y0: 9.66,
        y1: 14.31,
        deep: 0.32,
        fill: (_, d) => {
          grate(f, 0, 2.12, 9.66, 4.65, d, red, 6, 9);
          k.block(pale, f, -0.095, 0.095, 9.66, 14.31, d, 0.022);
          k.block(pale, f, -1.06, 1.06, 12.42, 12.56, d, 0);
        },
      });
    k.wall(wall, f, -3.08, 3.08, -0.75, 30.52, 0, holes);
    // Paired stepped buttresses turn each corner.
    for (const u of [-2.54, 2.54]) {
      const steps = [
        [0, -0.8],
        [0.8, -0.8],
        [0.8, 8.96],
        [0.73, 9.13],
        [0.73, 14.92],
        [0.66, 15.12],
        [0.66, 21.86],
        [0.57, 22.03],
        [0.57, 26.37],
        [0.49, 26.52],
        [0.49, 30.38],
        [0, 30.38],
      ];
      for (let j = 1; j < steps.length; j++) {
        const [p, y] = steps[j - 1],
          [q, z] = steps[j];
        if (z === y) continue;
        const ring = (d, h) => [-0.51, 0.51].flatMap((a, i) => (i ? [d, 0] : [0, d]).map((b) => f.at(u + a, h, b)));
        s.skin(q === p ? wall : trim, [ring(p, y), ring(q, z)], { cap: false });
      }
      for (const [d, y] of steps.slice(2, -1).filter((_, j) => j % 2 === 0)) k.block(trim, f, u - 0.56, u + 0.56, y - 0.106, y, 0.02, d + 0.075);
    }
  }
  for (const y of [9, 15, 21.9])
    k.ledge(trim, tower, [
      [0, y - 0.19],
      [0.12, y - 0.1],
      [0.12, y],
      [0, y + 0.085],
    ]);
  const terrace = box(cx - 3.98, cx + 3.98, cn - 3.66, cn + 3.66);
  k.ledge(trim, tower, [[0, 29.52], [0.21, 29.7], [0.34, 29.76], [0.41, 29.98], [0.62, 30.08], [0.64, 30.28], [0.8, 30.46]]);
  s.skin(
    lead,
    [30.4, 30.74].map((y) => lift(terrace, y)),
    { base: true },
  );
  for (const f of sides(terrace)) {
    const w = f.long / 2;
    k.block(iron, f, -w, w, 31.89, 32.01, -0.097, 0.02);
    k.block(iron, f, -w, w, 31.62, 31.66, -0.067, 0);
    k.row(iron, f, -w, w, 0.168, 0.03, 30.74, 31.9, -0.053, -0.02);
  }
  // Round stair turret at the back, beside the terrace.
  const x = -0.66,
    n = -10.26;
  k.turned(wall, x, n, [[1.31, -0.6], [1.31, 30.32], [1.43, 30.56], [1.43, 31.03]], 20);
  for (const h of [9, 15, 21.9, 30.32])
    k.turned(trim, x, n, [ [1.302, h - 0.16], [1.395, h - 0.1], [1.4, h], [1.301, h + 0.071], ], 20);
  k.turned(lead, x, n, [[1.53, 30.99], [1.51, 31.25], [1.4, 31.35], [1.24, 32.22], [0.95, 32.72], [0.58, 33.01], [0, 33.18]], 20);
  for (let y = 13; y < 30; y += 3.4) s.box(dark, x, -n + 1.303, 0.239, 0.04, y, y + 0.72);
}
function cupola() {
  const drum = (steps) => k.turned(lead, cx, cn, steps, 40);
  const profile = [
    [2.68, 30.68],
    [2.68, 33.44],
    [2.76, 33.52],
    [2.76, 33.72],
    [2.63, 33.82],
    [2.52, 34.71],
    [2.27, 35.28],
    [1.9, 35.83],
    [1.44, 36.34],
    [1.07, 36.56],
    [1.02, 37.46],
  ];
  drum(profile);
  const radial = (a, [r, y]) => [cx + r * cos(a), y, -cn - r * sin(a)];
  for (let j = 0; j < 20; j++) {
    const a = (PI * j) / 10;
    for (let i = 5; i < profile.length; i++) beam(seam, radial(a, profile[i - 1]), radial(a, profile[i]), 0.066);
    if (j % 5 === 0) {
      const f = { at: (u, h, d) => [cx + d * cos(a) - u * sin(a), h, -cn - d * sin(a) - u * cos(a)] };
      k.hoop(iron, f, [0, 34.19], [[0.281, 2.7], [0, 2.7]], 12, 0, 0.5);
      k.hoop(lead, f, [0, 34.19], [[0.31, 2.32], [0.31, 2.74], [0.264, 2.74], [0.264, 2.689]], 12, 0, 0.5);
    }
  }
  drum([[1.03, 37.39], [1.17, 37.51], [1.17, 37.67], [1, 37.77]]);
  // An open lantern with a suspended bell. The raster ends below the lantern.
  const octagon = times(8, (i) => [cx + 1.065 * cos((i * PI) / 4), cn + 1.065 * sin((i * PI) / 4)]);
  for (const f of sides(octagon)) {
    k.wall(lead, f, -f.long / 2, f.long / 2, 37.66, 40.86, 0, [
      { u0: -0.309, u1: 0.309, y0: 37.66, y1: 40.67, deep: 0.17, arch: true, open: true, rise: 0.389 },
    ]);
    for (const e of both) k.pane(lead, f, e * 0.357 + 0.05, e * 0.357 - 0.05, 37.66, 40.23, -0.16);
  }
  k.turned(iron, cx, cn, [[0.645, 38.38], [0.65, 38.48], [0.5, 38.63], [0.39, 39.16], [0.27, 39.29], [0.08, 39.36], [0.08, 40.92]], 24);
  k.turned(bronze, cx, cn, [[0.65, 38.42], [0.653, 38.46], [0.643, 38.5]], 24);
  drum([[1.12, 40.78], [1.22, 40.91], [1.22, 41.02], [1.075, 41.18], [0.91, 41.59], [0.62, 41.88], [0.3, 42.07], [0.1, 42.16]]);
  k.turned(iron, cx, cn, [[0.082, 42.08], [0.039, 43.49]], 8);
  const f = sides(tower)[2];
  for (const e of both) {
    beam(iron, f.at(0, 42.82, -3.08), f.at(0.77 * e, 43.12, -3.08), 0.049);
    k.hoop(iron, f, [0.71 * e, 43.16], [[0.139, -3.08], [0.107, -3.08]], 12);
  }
}

// Loggia and fountain on the west approach. Leave the two neighbouring houses
// in the map. Only the projecting bay on the north side belongs to this shape.
function approaches() {
  s.box(wall, 0.86, 6.87, 2.1, 7.23, -0.8, 12.42);
  s.box(lead, 0.89, 6.87, 1.98, 7.36, 12.4, 12.55);
  const gallery = box(-7.24, -1.99, -5.24, -2.83);
  const walls = sides(gallery),
    [, , street, end] = walls;
  for (const f of walls) {
    const w = f.long / 2;
    k.pane(wall, f, -w, w, -0.8, 8.74, 0);
    if (f !== street && f !== end) continue;
    const us = f === street ? [-1.28, 1.28] : [0];
    for (const u of us) {
      for (const [y, h] of [[4.13, 1.68], [6.79, 1.35]]) {
        grate(f, u, 1.91, y, h, 0.04, iron, 6, 4);
        for (const e of both) {
          const a = u + e * 0.49;
          k.hoop(glass, f, [a, y + h], [[0.466, 0.04], [0, 0.04]], 14, 0, 0.5);
          k.hoop(trim, f, [a, y + h], [[0.54, 0.13], [0.459, 0.14], [0.459, 0.045]], 14, 0, 0.5);
        }
        k.block(trim, f, u - 0.057, u + 0.057, y, y + h, 0.01, 0.142);
        k.block(trim, f, u - 1.03, u + 1.03, y - 0.12, y, 0, 0.16);
      }
      k.pane(dark, f, u - 0.79, u + 0.79, 0, 2.52, 0.045);
      k.hoop(dark, f, [u, 2.52], [[0.79, 0.042], [0, 0.042]], 20, 0, 0.5);
      k.hoop(pale, f, [u, 2.52], [[0.91, 0.127], [0.79, 0.127], [0.79, 0.039]], 20, 0, 0.5);
      for (const e of both) k.block(pale, f, u + e * 0.85 - 0.06, u + e * 0.85 + 0.06, 0, 2.53, 0, 0.127);
    }
    for (const u of [-w + 0.1, w - 0.1, ...(f === street ? [0] : [])])
      k.turned(pale, ...spot(f, u, 0.03), [[0.153, -0.5], [0.153, 0.4], [0.104, 0.55], [0.104, 8.46], [0.15, 8.61]], 8);
  }
  for (const y of [3.51, 6.43, 8.63])
    k.ledge(trim, gallery, [
      [0, y - 0.16],
      [0.172, y],
      [0.19, y + 0.105],
      [0, y + 0.151],
    ]);
  s.box(lead, -4.615, 4.035, 5.62, 2.76, 8.74, 8.85);
  const fountain = sides(box(-10.68, -7.12, -6.5, -5.82))[2];
  k.block(trim, fountain, -1.78, 1.78, -0.63, 6.55, -0.61, 0);
  k.pane(shade, fountain, -1.3, 1.3, 1.64, 6.55, 0.026);
  for (const e of both) {
    const u = e * 1.52;
    k.block(pale, fountain, u - 0.2, u + 0.2, 0.08, 6.55, 0, 0.22);
    k.block(trim, fountain, u - 0.32, u + 0.32, 6.33, 6.65, 0, 0.37);
    k.hoop(pale, fountain, [u, 6.84], [[0.32, 0.19], [0.24, 0.29], [0.16, 0.22]], 18);
  }
  k.hoop(trim, fountain, [0, 6.51], [[1.33, -0.5], [1.33, 0.16], [1.17, 0.23], [0, 0.026]], 28, 0, 0.5);
  k.hoop(pale, fountain, [0, 7.86], [[0.35, 0.04], [0.29, 0.25], [0, 0.16]], 20);
  k.turned(trim, -8.9, -5.86, [[0.68, 0], [0.55, 0.47], [0.94, 0.83], [1, 0.98], [0.94, 1.08]], 20);
  k.turned("paint #648989", -8.9, -5.86, [[0.83, 1.08], [0.83, 1.09]], 20);
  k.hoop(trim, fountain, [0, 1.85], [[0.41, 0.03], [0.32, 0.36], [0.14, 0.47], [0, 0.32]], 18);
  // The arched recess and paired groups of the fountain are low relief here.
  for (const e of both) {
    for (let i = 0; i < 4; i++)
      k.hoop(trim, fountain, [e * (0.71 + 0.216 * sin(i * 2)), 2.49 + 0.31 * i], [[0.39, 0.028], [0.315, 0.17], [0, 0.265]], 13);
    k.hoop(pale, fountain, [e * 0.716, 3.892], [[0.177, 0.036], [0.147, 0.204], [0, 0.24]], 12);
    beam(trim, fountain.at(0.61 * e, 3.58, 0.15), fountain.at(0.217 * e, 3.123, 0.176), 0.13);
    k.hoop(trim, fountain, [e * 0.26, 5.63], [[0.255, 0.031], [0.23, 0.112], [0, 0.196]], 12);
  }
  const bay = box(-5.96, -1.92, 2.79, 5.25);
  s.box(pale, -3.94, -4.02, 4.04, 2.46, -0.58, 15.41);
  const [side, , , front] = sides(bay);
  for (const u of [-0.9, 0.9]) {
    grate(side, u, 1.29, 0.21, 2.61, 0.045, iron, 2, 3);
    for (const y of [4.23, 7.48, 10.48, 13.43]) grate(side, u, 0.81, y, 1.34, 0.04, red, 2, 4);
  }
  k.pane(iron, front, -1.08, 1.08, 0, 3.98, 0.034);
  for (const y of [4.23, 7.48, 10.48, 13.43]) {
    const w = y > 13 ? 1.01 : 1.42;
    grate(front, 0, w, y, y > 13 ? 1.32 : 1.87, 0.05, red, 4, 5);
    for (const e of both) {
      const u = e * (w / 2 + 0.24);
      k.block(trim, front, u - 0.13, u + 0.13, y - 0.19, y + 1.96, 0, 0.12);
      k.block(pale, front, u - 0.18, u + 0.18, y + 1.78, y + 1.96, 0.1, 0.187);
    }
    k.ledge(trim, bay, [
      [0, y - 0.43],
      [0.12, y - 0.34],
      [0.132, y - 0.24],
      [0, y - 0.16],
    ]);
  }
  k.slab(iron, front, [[-1.25, 15.34], [1.25, 15.34], [0, 17.92]], -4.04, 0.036);
  grate(front, 0, 0.84, 15.46, 1.04, 0.052, red, 3, 3);
  k.hoop(gold, front, [0, 16.91], [[0.218, 0.06], [0.172, 0.092]], 20);
  finial(...spot(front, 0, 0), 17.86, 0.52, iron);
}

bridge();
belfry();
cupola();
approaches();
k.turn(-27);
const file = process.argv[2] ?? ".cache/gros-horloge.glb";
writeFileSync(file, portable(k.save(), "Gros-Horloge"));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name: "Gros-Horloge",
    building: "w63205872",
    replaces: ["w63206189"],
    at: [49.441526, 1.09126],
    by: "omartineau",
    source:
      "https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_ID_2024-12-20/LHD_FXX_0561_6929_PTS_LAMB93_IGN69.copc.laz",
    license: "CC-BY-4.0",
    credit: "IGN, LiDAR HD",
    gates: [
      {
        width: 4.7,
        height: 4,
        ends: [[49.441568, 1.091134], [49.441511, 1.091307]],
      },
    ],
    notes:
      "Drawn in site/scripts/art/gros-horloge.mjs. IGN's points reach 43.5 m at the vane and 22.7 m at the pavilion finial. OpenStreetMap gives the street axis and footprints. Each 2.5 m dial has one hand set to 10:30. Openings, colours, vault and decoration are estimated from photographs. The reliefs and the fountain are simplified. See SOURCES.md.",
  },
  console.log,
);
