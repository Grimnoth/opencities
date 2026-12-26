// Quy Nhon's landmarks: Tháp Đôi, Nhà thờ Nhọn and Chùa Long Khánh. Original shapes drawn in code from open data and openly licensed photos.
// Run with: node site/scripts/art/quy-nhon.mjs OUT_FOLDER [name ...]
// Then put each on the map with npm run landmark. The commands are printed.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { church } from "./church.mjs";
import { glb, mix, round, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, min, abs } = Math;

/** A flat polygon on a face `f(u, y, out)`. Points are in meters across and up, counterclockwise seen from outside. */
function panel(s, m, f, points, out = 0) {
  const clean = points.filter((p, i) => i === 0 || hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-4);
  for (const t of ShapeUtils.triangulateShape(clean.map(([u, y]) => new Vector2(u, y)), [])) {
    const [p, q, r] = t.map((i) => clean[i]), turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (abs(turn) < 1e-9) continue;
    s.tri(m, ...(turn > 0 ? [p, q, r] : [p, r, q]).map(([u, y]) => f(u, y, out)));
  }
}
function rectPts(cx, y0, y1, w) { const r = w / 2; return [[cx - r, y0], [cx + r, y0], [cx + r, y1], [cx - r, y1]]; }
function archPts(cx, w, y0, y1, n = 10) {
  const r = w / 2, spring = y1 - r, pts = [[cx - r, y0], [cx + r, y0]];
  for (let i = 1; i < n; i++) { const a = (i / n) * PI; pts.push([cx + r * cos(a), spring + r * sin(a)]); }
  return pts;
}
function discPts(cx, cy, r, n = 28) { return Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [cx + r * cos(a), cy + r * sin(a)]; }); }
function faceSouth(z, cx) { return (u, y, o = 0) => [cx + u, y, z + o]; }
function faceNorth(z, cx) { return (u, y, o = 0) => [cx - u, y, z - o]; }
function faceEast(x, cz) { return (u, y, o = 0) => [x + o, y, cz - u]; }
function faceWest(x, cz) { return (u, y, o = 0) => [x - o, y, cz + u]; }
/** Flat faces of a regular n-gon, centered on angles j * 360/n measured from east toward north. Matches round(..., n, x, z). */
function polyFaces(cx, cz, R, n = 8) {
  const ap = R * cos(PI / n);
  return Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * PI, nx = cos(a), nz = -sin(a), rx = -sin(a), rz = -cos(a); return { w: 2 * R * sin(PI / n), f: (u, y, o = 0) => [cx + (ap + o) * nx + u * rx, y, cz + (ap + o) * nz + u * rz] }; });
}
function column(s, m, x, z, r, y0, y1, n = 12) { s.skin(m, [round(r, y0, n, x, z), round(r, y1, n, x, z)], { base: true }); }
function ball(s, m, x, z, y, r, n = 10) { s.skin(m, [-0.95, -0.6, -0.2, 0.2, 0.6, 0.95].map((k) => [r * Math.sqrt(1 - k * k), y + k * r, n, x, z]).map(([rr, yy, nn, xx, zz]) => round(rr, yy, nn, xx, zz)), { base: false, cap: true }); }
function setRings(s, m, rings, opts = { base: true, cap: true }) { s.skin(m, rings, opts); }
/** A chamfered square ring, counterclockwise from the southwest corner. */
function chamferRing(x, z, hx, hz, y, c = 0.22) {
  const cx = min(hx, hz) * c;
  return [[x - hx + cx, y, z + hz], [x + hx - cx, y, z + hz], [x + hx, y, z + hz - cx], [x + hx, y, z - hz + cx], [x + hx - cx, y, z - hz], [x - hx + cx, y, z - hz], [x - hx, y, z - hz + cx], [x - hx, y, z + hz - cx]];
}
/** A curved Asian roof over a rectangle, with upturned corners. `topW` and `topD` are the ridge's sizes. */
function curvedRoof(s, m, { x, z, w, d, y0, y1, over = 1.2, topW = w * 0.5, topD = 0.45, lift = 0.5, steps = 5, pw = 1.35, ridge, finial }) {
  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, W = mix(w + 2 * over, topW, t), D = mix(d + 2 * over, topD, t), Y = mix(y0, y1, t ** pw), c = lift * (1 - t) ** 2;
    rings.push([[x - W / 2, Y + c, z + D / 2], [x, Y, z + D / 2], [x + W / 2, Y + c, z + D / 2], [x + W / 2, Y, z], [x + W / 2, Y + c, z - D / 2], [x, Y, z - D / 2], [x - W / 2, Y + c, z - D / 2], [x - W / 2, Y, z]]);
  }
  s.skin(m, rings, { cap: true });
  if (ridge) {
    s.bar(ridge, [x - topW / 2, y1 + 0.12, z], [x + topW / 2, y1 + 0.12, z], 0.2, 0.24);
    for (const k of [-1, 1]) s.bar(ridge, [x + k * topW / 2, y1 + 0.12, z], [x + k * (topW / 2 + 0.32), y1 + 0.55, z], 0.16);
  }
  if (finial) {
    const mat = finial;
    column(s, mat, x, z, 0.5, y1 - 0.1, y1 + 0.35, 10);
    s.skin(mat, [round(0.42, y1 + 0.35, 10, x, z), round(0.18, y1 + 0.95, 10, x, z), round(0.04, y1 + 1.35, 10, x, z)], { base: true, cap: true });
  }
}
function translate(s, dx, dz) { for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) { p[i] += dx; p[i + 2] += dz; } }
function save(folder, name, s) {
  let tris = 0, top = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of s.sets.values()) { tris += p.length / 9; for (let i = 0; i < p.length; i += 3) { top = max(top, p[i + 1]); x0 = min(x0, p[i]); x1 = max(x1, p[i]); z0 = min(z0, p[i + 2]); z1 = max(z1, p[i + 2]); } }
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `${name}.glb`);
  writeFileSync(file, glb(s));
  console.log(`${file}: ${Math.round(tris)} triangles, ${top.toFixed(2)} m tall, ${(x1 - x0).toFixed(1)} by ${(z1 - z0).toFixed(1)} m in plan`);
}

// ── Tháp Đôi ────────────────────────────────────────────────────────────────
// Two Cham brick towers on an N–S line. Their Overture footprints and the OSM node give their positions; Vietnamtourism gives 20 m and 18 m.
function thapDoi() {
  const s = shape(), BRICK = "brick #a9573c", BRICK_DARK = "brick #8c4832", BRICK_LIGHT = "brick #b56447", STONE = "stone #b5ad9d", ASHLAR = "ashlar #817d72", DARK = "paint #2c2320";
  const NODE = { x: -4.5, z: 0 };
  /** One tower: stone plinth, brick body with pilasters and cornice, gopuras, and a stepped curved brick crown. */
  function tower({ cx, cz, baseW, baseD, bodyW, bodyD, bodyTop, total, outerGopura, crownBase, rich }) {
    // Stepped stone plinth.
    s.box(ASHLAR, cx, cz, baseW + 1.1, baseD + 1.1, 0, 0.45);
    s.box(ASHLAR, cx, cz, baseW + 0.55, baseD + 0.55, 0.45, 0.95);
    s.box("ashlar #8a8579", cx, cz, baseW, baseD, 0.95, 1.85);
    s.box("ashlar #77736a", cx, cz, baseW + 0.35, baseD + 0.35, 1.85, 2.15);
    s.box("ashlar #8a8579", cx, cz, baseW - 0.15, baseD - 0.15, 2.15, 2.6);
    s.box(STONE, cx, cz, baseW - 0.35, baseD - 0.35, 2.6, 2.85);
    // Brick body.
    s.box(BRICK, cx, cz, bodyW, bodyD, 2.6, bodyTop);
    const hw = bodyW / 2, hd = bodyD / 2;
    // Corner pilasters and faint banded brick courses.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) s.box(BRICK_LIGHT, cx + sx * (hw - 0.35), cz + sz * (hd - 0.35), 0.9, 0.9, 2.8, bodyTop - 0.1);
    for (const y of [2.8, 5.5, 5.85, 8.4, 8.75]) s.box(BRICK_DARK, cx, cz, bodyW + (y < 3 ? 0.18 : 0.12), bodyD + (y < 3 ? 0.18 : 0.12), y - 0.16, y + 0.16);
    // Recessed vertical panels on each face.
    for (const [f, span] of [[faceEast(cx + hw, cz), bodyD], [faceWest(cx - hw, cz), bodyD], [faceSouth(cz + hd, cx), bodyW], [faceNorth(cz - hd, cx), bodyW]]) {
      for (const u of [-span * 0.27, span * 0.27]) panel(s, BRICK_DARK, f, rectPts(u, 3.15, bodyTop - 1.25, 0.34), 0.05);
    }
    // Main east gopura: projecting porch with a curved brick roof and an arched doorway.
    const eastX = cx + hw + 2.0, eave = bodyTop - 2.5;
    s.box(BRICK, cx + hw + 0.95, cz, 2.1, 3.7, 2.6, eave);
    for (const sz of [-1, 1]) s.box(BRICK_LIGHT, cx + hw + 1.4, cz + sz * 1.5, 1.1, 0.65, 2.8, eave);
    s.box(BRICK_LIGHT, eastX - 0.35, cz, 0.45, 4.05, eave - 0.5, eave + 0.15);
    curvedRoof(s, BRICK, { x: cx + hw + 1.05, z: cz, w: 2.5, d: 4.0, y0: eave, y1: min(bodyTop + 0.8, eave + 2.9), over: 0.5, topW: 1.6, topD: 0.3, lift: 0.35, steps: 4, ridge: STONE });
    const ef = faceEast(eastX, cz);
    panel(s, STONE, ef, archPts(0, 1.95, 2.65, 6.3), 0.04);
    panel(s, DARK, ef, archPts(0, 1.45, 2.65, 5.85), 0.09);
    s.box(STONE, eastX + 0.35, cz, 0.9, 2.4, 2.6, 2.9);
    // Projecting gopura on the outer side (south for the south tower, north for the north tower).
    if (outerGopura === "south") {
      const z0 = cz + hd;
      s.box(BRICK, cx, z0 + 0.9, 3.6, 1.8, 2.6, eave - 0.3);
      curvedRoof(s, BRICK, { x: cx, z: z0 + 0.85, w: 4.0, d: 2.4, y0: eave - 0.3, y1: min(bodyTop + 0.4, eave + 2.5), over: 0.45, topW: 0.3, topD: 1.6, lift: 0.35, steps: 4, ridge: STONE });
      const ff = faceSouth(z0 + 1.85, cx);
      panel(s, STONE, ff, archPts(0, 1.75, 2.7, 6.0), 0.04); panel(s, DARK, ff, archPts(0, 1.25, 2.7, 5.55), 0.09);
    } else {
      const z0 = cz - hd;
      s.box(BRICK, cx, z0 - 0.9, 3.6, 1.8, 2.6, eave - 0.3);
      curvedRoof(s, BRICK, { x: cx, z: z0 - 0.85, w: 4.0, d: 2.4, y0: eave - 0.3, y1: min(bodyTop + 0.4, eave + 2.5), over: 0.45, topW: 0.3, topD: 1.6, lift: 0.35, steps: 4, ridge: STONE });
      const ff = faceNorth(z0 - 1.85, cx);
      panel(s, STONE, ff, archPts(0, 1.75, 2.7, 6.0), 0.04); panel(s, DARK, ff, archPts(0, 1.25, 2.7, 5.55), 0.09);
    }
    // Blind arched niches on the two remaining faces.
    for (const [f, span] of [[faceWest(cx - hw, cz), bodyD], [outerGopura === "south" ? faceNorth(cz - hd, cx) : faceSouth(cz + hd, cx), bodyW]]) {
      for (const u of [-span * 0.24, span * 0.24]) { panel(s, BRICK_DARK, f, archPts(u, 1.35, 3.6, 6.0), 0.06); panel(s, BRICK_LIGHT, f, archPts(u, 1.0, 3.6, 5.65), 0.1); }
    }
    // Cornice band at the top of the body.
    s.box(BRICK_LIGHT, cx, cz, bodyW + 0.55, bodyD + 0.55, bodyTop - 0.35, bodyTop + 0.1);
    s.box(STONE, cx, cz, bodyW + 0.85, bodyD + 0.85, bodyTop + 0.1, bodyTop + 0.55);
    s.box(BRICK, cx, cz, bodyW + 0.35, bodyD + 0.35, bodyTop + 0.55, bodyTop + 0.95);
    // Curved stepped brick crown.
    const crown = [], lowTop = crownBase + 2.65;
    if (rich) {
      // The taller north tower's lower crown has carved registers, corner stone finials and miniature arches.
      const steps = [[crownBase, 4.02, 3.52], [mix(crownBase, lowTop, 0.45), 3.78, 3.32], [mix(crownBase, lowTop, 0.8), 3.5, 3.1], [lowTop, 3.25, 2.9]];
      s.skin(BRICK, steps.map(([y, hx, hz]) => chamferRing(cx, cz, hx, hz, y, 0.3)), { base: false, cap: true });
      for (const [f, w] of [[faceEast(cx + 3.55, cz), 7.0], [faceWest(cx - 3.55, cz), 7.0], [faceSouth(cz + 3.15, cx), 8.0], [faceNorth(cz - 3.15, cx), 8.0]]) {
        for (const u of [-w * 0.28, 0, w * 0.28]) { panel(s, BRICK_DARK, f, archPts(u, w * 0.15, crownBase + 0.45, crownBase + 1.75), 0.06); panel(s, STONE, f, archPts(u, w * 0.10, crownBase + 0.45, crownBase + 1.5), 0.1); }
        for (const u of [-w * 0.28, 0, w * 0.28]) panel(s, BRICK_DARK, f, rectPts(u, crownBase + 1.95, lowTop - 0.25, w * 0.13), 0.06);
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = cx + sx * 3.45, z = cz + sz * 3.0;
        s.box(BRICK_LIGHT, x, z, 0.8, 0.8, crownBase - 0.3, lowTop + 0.2);
        s.skin(STONE, [[0, 0.55], [0.7, 0.45], [1.5, 0.28], [2.0, 0.05]].map(([h, r]) => chamferRing(x, z, r, r, lowTop + 0.2 + h, 0.25)), { base: false, cap: true });
      }
      // Upper crown: curved, banded and tapering to a small cap.
      const N = 8;
      for (let i = 0; i < N; i++) { const t = i / (N - 1), y = mix(lowTop - 0.05, total, t), hx = mix(3.15, 0.5, t ** 0.86), hz = mix(2.82, 0.45, t ** 0.86); crown.push(chamferRing(cx, cz, hx, hz, y, 0.28)); }
    } else {
      const N = 10;
      for (let i = 0; i < N; i++) { const t = i / (N - 1), y = mix(crownBase, total, t), hx = mix(3.55, 0.45, t ** 0.82), hz = mix(3.1, 0.4, t ** 0.82); crown.push(chamferRing(cx, cz, hx, hz, y, 0.27)); }
    }
    s.skin(BRICK, crown, { base: false, cap: true });
    // A couple of projecting brick bands and a lighter cap.
    if (!rich) for (const y of [crownBase + 1.6, crownBase + 3.6]) { const t = (y - crownBase) / (total - crownBase), hx = mix(3.55, 0.45, t ** 0.82) + 0.1, hz = mix(3.1, 0.4, t ** 0.82) + 0.1; s.skin(BRICK_DARK, [chamferRing(cx, cz, hx, hz, y, 0.27), chamferRing(cx, cz, hx, hz, y + 0.26, 0.27)], { base: false, cap: false }); }
    else for (const y of [lowTop + 1.1, lowTop + 2.3]) { const t = (y - lowTop) / (total - lowTop), hx = mix(3.15, 0.5, t ** 0.86) + 0.09, hz = mix(2.82, 0.45, t ** 0.86) + 0.09; s.skin(BRICK_DARK, [chamferRing(cx, cz, hx, hz, y, 0.28), chamferRing(cx, cz, hx, hz, y + 0.22, 0.28)], { base: false, cap: false }); }
    s.skin(STONE, [chamferRing(cx, cz, 0.6, 0.55, total - 0.02, 0.3), chamferRing(cx, cz, 0.18, 0.16, total + 0.3, 0.3)], { base: false, cap: true });
  }
  // South tower: 18 m, smaller, simpler curved crown, doorway on its south face too.
  tower({ cx: NODE.x + (-5.15 + 4.5), cz: NODE.z + 4.53, baseW: 8.9, baseD: 7.6, bodyW: 7.6, bodyD: 6.4, bodyTop: 10.4, total: 17.7, outerGopura: "south", crownBase: 11.35 });
  // North tower: 20 m, larger, richer carved crown.
  tower({ cx: NODE.x + (-4.43 + 4.5), cz: NODE.z - 7.38, baseW: 11.8, baseD: 10.1, bodyW: 9.8, bodyD: 8.4, bodyTop: 12.2, total: 19.7, outerGopura: "north", crownBase: 13.15, rich: true });
  return { s, model: "thap-doi", at: [13.7862534, 109.2110825], building: "n1534828632", name: "Tháp Đôi" };
}

// ── Nhà thờ Nhọn ─────────────────────────────────────────────────────────────
// The cathedral's published cross plan is 57.5 m by 22.6 m, and its spire is 47.2 m tall. The front faces south toward Trần Hưng Đạo.
function nhaTho() {
  const c = church({ o: [0, 0], t: [1, 0], at: [0, 0] }), s = c.s, { box, gable, lean, turned, window, flat, front, back, left, right, ball, cross } = c;
  const WALL = "paint #b4c3cf", LIGHT = "paint #e1e8ec", TRIM = "stone #d8d2c0", CREAM = "paint #d7c6a4", ROOF = "roof #b65e49", SPIRE = "roof #c2674b", DARK = "glass #3c4650", DOOR = "paint #57392b", GOLD = "gold #c79a55", CLOCK = "paint #efe9d7", BLACK = "paint #2e2b28";
  // `d` runs north: the front is at d = -28.75, the apse at d = +28.75.
  // Nave, sanctuary and apse.
  box(WALL, -6.2, 6.2, -21.4, 25.0, -2, 17.0); gable(ROOF, WALL, -6.2, 6.2, -21.4, 25.0, 17.0, 24.2, 0.45);
  box(LIGHT, -6.55, 6.55, -21.6, 25.2, 16.5, 17.25);
  box(WALL, -4.05, 4.05, 25.0, 28.75, -2, 15.4); gable(ROOF, WALL, -4.05, 4.05, 25.0, 28.75, 15.4, 21.4, 0.35); box(LIGHT, -4.3, 4.3, 24.9, 28.9, 15.0, 15.65);
  // Side aisles with lean-to red roofs.
  for (const k of [-1, 1]) {
    box(WALL, k > 0 ? 6.2 : -9.6, k > 0 ? 9.6 : -6.2, -21.4, 20.5, -2, 10.7);
    box(LIGHT, k > 0 ? 6.2 : -9.85, k > 0 ? 9.85 : -6.2, -21.6, 20.7, 10.35, 10.95);
    if (k > 0) lean(ROOF, WALL, 9.85, 10.75, 6.2, 13.15, -21.6, 20.7); else lean(ROOF, WALL, -9.85, 10.75, -6.2, 13.15, -21.6, 20.7);
  }
  // Transept crossing, making the published 22.6 m width.
  box(WALL, -11.3, 11.3, -10.5, -1.5, -2, 15.4);
  box(LIGHT, -11.55, 11.55, -10.75, -1.25, 14.95, 15.6);
  // East–west gable roof over the transept.
  {
    const dm = -6.0, over = 0.4, eave = 15.4, ridge = 21.8, k = (over * (ridge - eave)) / (4.5);
    const A = c.P;
    s.quad(ROOF, A(-11.7, -10.9, eave - k), A(11.7, -10.9, eave - k), A(11.7, dm, ridge), A(-11.7, dm, ridge));
    s.quad(ROOF, A(11.7, -1.1, eave - k), A(-11.7, -1.1, eave - k), A(-11.7, dm, ridge), A(11.7, dm, ridge));
    s.tri(WALL, A(-11.3, -10.5, eave), A(-11.3, dm, ridge), A(-11.3, -1.5, eave));
    s.tri(WALL, A(11.3, -1.5, eave), A(11.3, dm, ridge), A(11.3, -10.5, eave));
  }
  // Front block with its low hipped red roof.
  box(WALL, -10.2, 10.2, -28.05, -21.4, -2, 12.4);
  box(LIGHT, -10.45, 10.45, -28.25, -21.2, 12.0, 12.65);
  {
    const d0 = -28.2, d1 = -21.2, dm = (d0 + d1) / 2, eave = 12.5, ridge = 15.4, over = 0.4, k = (over * (ridge - eave)) / ((d1 - d0) / 2), A = c.P;
    s.quad(ROOF, A(-10.5, d0 - over, eave - k), A(10.5, d0 - over, eave - k), A(10.5, dm, ridge), A(-10.5, dm, ridge));
    s.quad(ROOF, A(10.5, d1 + over, eave - k), A(-10.5, d1 + over, eave - k), A(-10.5, dm, ridge), A(10.5, dm, ridge));
    s.tri(WALL, A(-10.2, d0, eave), A(-10.2, dm, ridge), A(-10.2, d1, eave));
    s.tri(WALL, A(10.2, d1, eave), A(10.2, dm, ridge), A(10.2, d0, eave));
  }
  // Stone base band and steps.
  box(TRIM, -10.4, 10.4, -28.15, -21.3, 0, 1.0);
  for (const [i, w, d0, d1] of [[0, 13.6, -31.3, -28.75], [1, 12.5, -30.85, -28.75], [2, 11.4, -30.4, -28.75]]) box(TRIM, -w / 2, w / 2, d0, d1, -0.5, 0.35 + i * 0.33);
  // Tower: square shaft, louver stage, clock stage, octagonal belfry and spire to 47.2 m.
  const DC = -25.0, HW = 3.7;
  box(WALL, -HW, HW, DC - 3.75, DC + 3.75, -2, 20.2);
  // Corner buttresses.
  for (const sx of [-1, 1]) for (const sd of [-1, 1]) box(WALL, sx * HW - 0.35, sx * HW + 0.35, DC + sd * 3.75 - 0.35, DC + sd * 3.75 + 0.35, -2, 17.2);
  for (const y of [4.2, 11.8]) for (const sx of [-1, 1]) for (const sd of [-1, 1]) box(LIGHT, sx * HW - 0.42, sx * HW + 0.42, DC + sd * 3.75 - 0.42, DC + sd * 3.75 + 0.42, y, y + 0.35);
  box(LIGHT, -HW - 0.32, HW + 0.32, DC - 4.07, DC + 4.07, 19.7, 20.35);
  // Portal and door on the south face.
  window(front(DC - 3.75), 0, 3.1, 1.0, 5.7, { glass: DOOR, frame: TRIM, arch: true });
  // The tall cream cross relief and lattice panels on the south face.
  {
    const wf = front(DC - 3.75), raised = (m, pts, out) => flat(m, (q, y) => wf(q, y, out), pts);
    raised("paint #c9bda6", rectPts(0, 7.0, 19.2, 4.0), 0.04);
    for (const u of [-1.3, 1.3]) {
      for (let y = 7.5; y <= 18.2; y += 1.0) raised("glass #7e6a48", rectPts(u, y, y + 0.62, 0.72), 0.075);
      raised(CREAM, rectPts(u - 0.58, 7.1, 19.0, 0.14), 0.09); raised(CREAM, rectPts(u + 0.58, 7.1, 19.0, 0.14), 0.09);
    }
    box(CREAM, -0.4, 0.4, DC - 3.95, DC - 3.75, 7.0, 19.2); box(CREAM, -2.1, 2.1, DC - 3.97, DC - 3.75, 13.1, 13.95);
    flat(GOLD, (q, y) => wf(q, y, 0.11), rectPts(0, 13.2, 13.85, 0.28));
  }
  // Narrow side windows on the shaft.
  for (const [wf, cx] of [[right(HW), DC], [left(-HW), -DC], [back(DC + 3.75), 0]]) for (const u of [-1.9, 1.9]) window((q, y, o = 0) => wf(cx + u, y, o), 0, 0.62, 8.0, 11.2, { glass: DARK, frame: TRIM });
  // Louver stage from 20.2 to 27.0 m.
  const W2 = 3.15;
  box(WALL, -W2, W2, DC - W2, DC + W2, 20.0, 27.2);
  for (const sx of [-1, 1]) for (const sd of [-1, 1]) box(LIGHT, sx * W2 - 0.27, sx * W2 + 0.27, DC + sd * W2 - 0.27, DC + sd * W2 + 0.27, 20.2, 26.8);
  box(LIGHT, -W2 - 0.28, W2 + 0.28, DC - W2 - 0.28, DC + W2 + 0.28, 26.55, 27.25);
  {
    const walls = [front(DC - W2), back(DC + W2), right(W2), left(-W2)];
    for (const wf of walls) {
      const cx = wf === walls[2] ? DC : wf === walls[3] ? -DC : 0;
      flat(DARK, (q, y) => wf(q, y, 0.05), rectPts(cx, 21.35, 25.6, 2.7));
      for (let i = 0; i < 8; i++) { const y = 21.65 + i * 0.53; flat(LIGHT, (q, yy) => wf(q, yy, 0.09), rectPts(cx, y - 0.085, y + 0.085, 2.75)); }
      for (const u of [-0.9, 0, 0.9]) flat(LIGHT, (q, y) => wf(q, y, 0.1), rectPts(cx + u, 21.3, 25.65, 0.12));
    }
  }
  // Clock stage from 27.0 to 31.4 m.
  const W3 = 2.95, CLK = 29.45;
  box(WALL, -W3, W3, DC - W3, DC + W3, 27.0, 31.5);
  for (const sx of [-1, 1]) for (const sd of [-1, 1]) box(LIGHT, sx * W3 - 0.22, sx * W3 + 0.22, DC + sd * W3 - 0.22, DC + sd * W3 + 0.22, 27.1, 31.2);
  box(LIGHT, -W3 - 0.3, W3 + 0.3, DC - W3 - 0.3, DC + W3 + 0.3, 31.05, 31.65);
  {
    const walls = [front(DC - W3), back(DC + W3), right(W3), left(-W3)];
    for (const wf of walls) {
      const cx = wf === walls[2] ? DC : wf === walls[3] ? -DC : 0, at = (q, y, out) => wf(q, y, out);
      flat(TRIM, (q, y) => at(q, y, 0.06), discPts(cx, CLK, 1.45 + 0.16));
      flat(CLOCK, (q, y) => at(q, y, 0.1), discPts(cx, CLK, 1.45));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, r0 = 1.44 - (i % 3 === 0 ? 0.3 : 0.2), r1 = 1.44; const p = (r) => [cx + r * cos(a), CLK + r * sin(a)], ta = a + 0.035, pts = [[...p(r0)], [cx + r0 * cos(a + 0.03), CLK + r0 * sin(a + 0.03)], [cx + r1 * cos(a + 0.03), CLK + r1 * sin(a + 0.03)], [...p(r1)]].map(([x, y]) => [x, y]); flat(BLACK, (q, y) => at(q, y, 0.12), pts); }
      // Hands at ten past ten.
      flat(BLACK, (q, y) => at(q, y, 0.13), [[cx - 0.07, CLK - 0.18], [cx + 0.07, CLK - 0.18], [cx + 0.085, CLK + 0.62], [cx - 0.05, CLK + 0.64]]);
      flat(BLACK, (q, y) => at(q, y, 0.13), [[cx - 0.01, CLK - 0.06], [cx + 0.06, CLK - 0.04], [cx + 0.86, CLK + 0.46], [cx + 0.79, CLK + 0.54], [cx - 0.03, CLK + 0.1]]);
      flat(BLACK, (q, y) => at(q, y, 0.14), discPts(cx, CLK, 0.12, 10));
      flat(LIGHT, (q, y) => at(q, y, 0.09), [[cx - 2.1, 31.0], [cx + 2.1, 31.0], [cx, 32.05]]);
    }
  }
  // Octagonal belfry, from 31.4 to 35.8 m.
  const OCT = 2.75, YB0 = 31.4, YB1 = 35.8;
  turned(WALL, [0, DC], [[OCT, YB0 - 0.2], [OCT, YB1]], 8, 0.5);
  turned(LIGHT, [0, DC], [[OCT + 0.28, YB0 - 0.25], [OCT + 0.28, YB0 + 0.35]], 8, 0.5);
  turned(LIGHT, [0, DC], [[OCT + 0.3, YB1 - 0.45], [OCT + 0.3, YB1 + 0.35]], 8, 0.5);
  for (const { w, f } of polyFaces(0, -DC, OCT, 8)) { window((q, y, o = 0) => f(q, y, o), 0, w * 0.38, YB0 + 0.9, YB0 + 2.85, { glass: DARK, frame: TRIM }); }
  // The orange-red octagonal spire, dormers, ball and cross up to 47.2 m.
  const YS = YB1 + 0.25, YT = 46.25;
  turned(SPIRE, [0, DC], [[3.05, YS], [2.88, YS + 0.6], [2.35, YS + 2.2], [1.75, YS + 4.7], [1.15, YS + 7.3], [0.62, YS + 9.4], [0.22, YT], [0.09, YT + 0.3]].map(([r, y]) => [r, y]), 8, 0.5);
  for (const { w, f } of polyFaces(0, -DC, 2.55, 8)) {
    if (w < 1.5) continue;
    panel(s, LIGHT, (q, y, o = 0) => f(q, y, o), [[-0.33, 38.9], [0.33, 38.9], [0.33, 40.2], [0, 40.85], [-0.33, 40.2]], 0.14);
    panel(s, DARK, (q, y, o = 0) => f(q, y, o), rectPts(0, 39.15, 40.15, 0.24), 0.19);
  }
  turned(LIGHT, [0, DC], [[0.42, YT + 0.2], [0.5, YT + 0.4], [0.3, YT + 0.55]], 8, 0.5);
  ball([0, DC], YT + 0.55, 0.25);
  cross([0, DC], YT + 0.75, 47.2 - (YT + 0.75));
  // Windows along the nave, aisles, transept and apse.
  const bay = (wf, cx, w, y0, y1) => { for (const u of [-w * 1.35, 0, w * 1.35]) window(wf, cx + u, w, y0, y1, { glass: DARK, frame: LIGHT }); };
  for (let d = -18.5; d <= 17.5; d += 4.5) { bay(right(6.2), d, 0.62, 13.45, 16.35); bay(right(9.6), d, 0.72, 4.7, 8.9); bay(left(6.2), -d, 0.62, 13.45, 16.35); bay(left(9.6), -d, 0.72, 4.7, 8.9); }
  for (const [wf, cx] of [[right(11.3), -6], [left(-11.3), 6]]) {
    bay((q, y, o = 0) => wf(q, y, o), cx, 1.05, 5.8, 11.8);
    const wf2 = (q, y, o = 0) => wf(q, y, o);
    flat(TRIM, (q, y) => wf2(q, y, 0.06), discPts(cx, 16.7, 1.75)); flat("glass #7a6a4d", (q, y) => wf2(q, y, 0.1), discPts(cx, 16.7, 1.4));
    flat(TRIM, (q, y) => wf2(q, y, 0.12), rectPts(cx, 15.25, 18.15, 0.24)); flat(TRIM, (q, y) => wf2(q, y, 0.12), rectPts(cx, 16.0, 17.4, 2.8));
  }
  for (const u of [-6.65, 6.65]) {
    bay(front(-28.05), u, 0.82, 3.35, 6.75);
    flat(TRIM, (q, y) => front(-28.05)(q, y, 0.06), discPts(u, 9.35, 1.25)); flat("glass #7a6a4d", (q, y) => front(-28.05)(q, y, 0.1), discPts(u, 9.35, 0.95));
    flat(TRIM, (q, y) => front(-28.05)(q, y, 0.12), rectPts(u, 8.35, 10.35, 0.22)); flat(TRIM, (q, y) => front(-28.05)(q, y, 0.12), rectPts(u, 9.25, 10.45, 2.1));
  }
  bay(back(28.75), 0, 0.95, 5.8, 12.3);
  return { s, model: "nha-tho-nhon", at: [13.7754735, 109.2350309], building: "n1527934275", name: "Nhà thờ Nhọn" };
}

// ── Chùa Long Khánh ──────────────────────────────────────────────────────────
// The whole temple compound inside its OpenStreetMap outline: gate, lotus pond and 17 m A Di Đà statue, main hall with tiered tower, bell and drum towers, side galleries and Tổ đường.
function chuaLongKhanh() {
  const s = shape();
  const YELLOW = "paint #dbb86c", YELLOW_DARK = "paint #c79e51", RED = "paint #8e4535", ROOF = "roof #a9553a", ROOF2 = "roof #b45b3e", GOLD = "gold #c99a45", STONE = "stone #b8b2a4", BLUE_STONE = "ashlar #7e8580", BLACK_STONE = "stone #6f7672", WOOD = "paint #4a3023", DARK = "paint #2e2723", WATER = "glass #56818d", WHITE = "stone #e6e2d5", PINK = "paint #cf8c90", GREEN = "paint #5a8058";
  // Local coords: x across the front (right when looking at it from the street), z toward the street (+z is the front).
  /** Arched doorway or window with a gold or stone surround. */
  function opening(f, cx, w, y0, y1, { frame = GOLD, fill = WOOD, out = 0, arch = true, border = 0.18 } = {}) {
    if (frame) panel(s, frame, f, arch ? archPts(cx, w + 2 * border, y0 - border, y1 + border) : rectPts(cx, y0 - border, y1 + border, w + 2 * border), out + 0.04);
    panel(s, fill, f, arch ? archPts(cx, w, y0, y1) : rectPts(cx, y0, y1, w), out + 0.09);
  }
  // Gate (tam quan) on Trần Cao Vân street, at local z = +30.0.
  const GZ = 30.0;
  for (const [x, w] of [[-3.85, 1.5], [1.6, 0.9], [-1.6, 0.9], [3.85, 1.5]]) {
    s.box(BLUE_STONE, x, GZ, w, 3.0, 0, 4.4);
    s.box(STONE, x, GZ, w + 0.18, 3.18, 0, 0.7); s.box(STONE, x, GZ, w + 0.18, 3.18, 3.75, 4.2);
  }
  s.box(BLUE_STONE, 0, GZ, 9.3, 2.8, 3.5, 4.85); s.box(STONE, 0, GZ, 9.7, 3.1, 4.6, 5.1);
  for (const f of [faceSouth(GZ + 1.4, 0), faceNorth(GZ - 1.4, 0)]) panel(s, GOLD, f, rectPts(0, 3.95, 4.65, 2.4), 0.05);
  curvedRoof(s, ROOF, { x: 0, z: GZ, w: 9.6, d: 3.0, y0: 4.95, y1: 6.9, over: 0.85, topW: 6.2, topD: 0.38, lift: 0.6, steps: 4, ridge: GOLD });
  // Central upper pavilion (cổ lầu) over the gate, with a small white Quan Âm figure.
  s.box(YELLOW, 0, GZ, 3.1, 2.3, 6.55, 8.75); s.box(GOLD, 0, GZ, 3.3, 2.5, 6.6, 6.9); s.box(GOLD, 0, GZ, 3.3, 2.5, 8.55, 8.85);
  for (const f of [faceSouth(GZ + 1.15, 0), faceNorth(GZ - 1.15, 0), faceEast(1.55, GZ), faceWest(-1.55, GZ)]) opening(f, 0, 1.25, 7.05, 8.35, { frame: STONE, fill: DARK });
  curvedRoof(s, ROOF2, { x: 0, z: GZ, w: 3.0, d: 2.2, y0: 8.8, y1: 10.35, over: 0.6, topW: 1.6, topD: 0.25, lift: 0.4, steps: 4, ridge: GOLD });
  column(s, WHITE, 0, GZ, 0.34, 10.1, 11.2, 10); s.skin(WHITE, [round(0.3, 11.2, 10, 0, GZ), round(0.38, 11.55, 10, 0, GZ), round(0.26, 11.85, 10, 0, GZ), round(0.05, 12.05, 10, 0, GZ)], { base: false, cap: true });
  ball(s, GOLD, 0, GZ, 11.25, 0.22);
  // Paved path and courtyards.
  s.box(STONE, 0, 21.4, 4.6, 20.0, 0, 0.13);
  s.box(STONE, 0, 9.8, 13.0, 3.2, 0, 0.13);
  s.box(STONE, 0, -14.0, 22.0, 9.0, 0, 0.11);
  // Main hall platform, steps and walls.
  s.box(STONE, 0, 1.0, 30.4, 20.4, 0, 1.55); s.box("stone #c9c2b2", 0, 1.0, 30.8, 20.8, 1.25, 1.65);
  for (const [i, z0, w] of [[0, 10.9, 13.5], [1, 11.5, 12.0], [2, 12.1, 10.5]]) s.box(STONE, 0, z0, w, 0.62, 0, 0.4 + i * 0.4);
  // Front hall (Tiền đường) and rear hall (Hậu điện).
  s.box(YELLOW, 0, 2.5, 24.0, 7.0, 1.6, 8.45);
  s.box(YELLOW_DARK, 0, -4.5, 20.0, 7.0, 1.6, 9.45);
  s.box(GOLD, 0, 2.5, 24.4, 7.4, 8.2, 8.5); s.box(GOLD, 0, -4.5, 20.4, 7.4, 9.2, 9.5);
  // Front doors, gold frames and columns.
  for (const [cx, w, y1] of [[0, 3.5, 6.9], [-7.0, 2.6, 5.9], [7.0, 2.6, 5.9]]) {
    opening(faceSouth(6.0, 0), cx, w, 2.05, y1, { frame: GOLD, fill: WOOD });
    for (let k = -1; k <= 1; k++) panel(s, GOLD, faceSouth(6.0, 0), rectPts(cx + k * w * 0.24, 2.25, y1 - 0.35, 0.11), 0.15);
    panel(s, GOLD, faceSouth(6.0, 0), rectPts(cx, y1 * 0.42, y1 * 0.42 + 0.12, w - 0.25), 0.15);
  }
  for (const x of [-11.6, -6.2, 6.2, 11.6]) {
    column(s, STONE, x, 6.85, 0.44, 1.6, 2.35, 10); column(s, RED, x, 6.85, 0.27, 2.35, 8.15, 12); column(s, GOLD, x, 6.85, 0.34, 8.05, 8.3, 10);
  }
  // Square side pillars with gold bands.
  for (const sx of [-1, 1]) for (const z of [-7.6, 5.8]) s.box(RED, sx * 11.55, z, 0.75, 0.75, 1.6, 8.3);
  // Roofs of the main hall: two overlapping tiers with upturned corners and gold ridges.
  curvedRoof(s, ROOF, { x: 0, z: 2.5, w: 24.0, d: 7.0, y0: 8.55, y1: 12.35, over: 1.9, topW: 15.5, topD: 0.5, lift: 0.75, steps: 5, ridge: GOLD });
  curvedRoof(s, ROOF2, { x: 0, z: -4.5, w: 20.0, d: 7.0, y0: 9.55, y1: 14.6, over: 1.7, topW: 12.5, topD: 0.5, lift: 0.7, steps: 5, ridge: GOLD });
  // Front roof ridge ornaments (two small gold dragons abstracted as curved bars).
  for (const k of [-1, 1]) { s.bar(GOLD, [k * 7.75, 12.5, 2.5], [k * 7.55, 13.3, 2.5], 0.22); s.bar(GOLD, [k * 7.55, 13.3, 2.5], [k * 7.05, 13.7, 2.5], 0.18); s.bar(GOLD, [k * 7.05, 13.7, 2.5], [k * 6.8, 13.55, 2.5], 0.14); }
  // Side windows of the front and rear halls.
  for (const wf of [faceEast(12.0, 2.5), faceWest(-12.0, 2.5)]) for (const u of [-1.7, 1.7]) opening(wf, u, 1.1, 3.8, 6.9, { frame: GOLD, fill: WOOD });
  for (const wf of [faceEast(10.0, -4.5), faceWest(-10.0, -4.5)]) for (const u of [-1.8, 1.8]) opening(wf, u, 1.15, 4.2, 7.6, { frame: GOLD, fill: WOOD });
  // Multi-tier tower on the front hall, centered at z = 2.6.
  const TZ = 2.6;
  const tiers = [
    { w: 7.4, y0: 12.0, y1: 15.7, rw: 9.1, rd: 8.9, ry0: 15.45, ry1: 16.85 },
    { w: 6.0, y0: 16.5, y1: 19.1, rw: 7.4, rd: 7.3, ry0: 18.85, ry1: 20.15 },
    { w: 4.9, y0: 19.8, y1: 21.8, rw: 6.1, rd: 6.0, ry0: 21.55, ry1: 22.75 },
    { w: 3.9, y0: 22.4, y1: 24.0, rw: 5.0, rd: 4.9, ry0: 23.75, ry1: 24.85 },
    { w: 3.0, y0: 24.5, y1: 25.9, rw: 4.0, rd: 3.9, ry0: 25.65, ry1: 26.65 },
    { w: 2.2, y0: 26.35, y1: 27.5, rw: 3.0, rd: 2.9, ry0: 27.25, ry1: 28.15 },
    { w: 1.45, y0: 27.85, y1: 28.9, rw: 2.1, rd: 2.05, ry0: 28.65, ry1: 29.45 },
  ];
  tiers.forEach((t, i) => {
    s.box(i % 2 ? YELLOW : "paint #e1c27c", 0, TZ, t.w, t.w * 0.96, t.y0, t.y1);
    s.box(GOLD, 0, TZ, t.w + 0.22, t.w * 0.96 + 0.22, t.y0, t.y0 + 0.28); s.box(GOLD, 0, TZ, t.w + 0.22, t.w * 0.96 + 0.22, t.y1 - 0.3, t.y1);
    for (const f of [faceSouth(TZ + t.w * 0.48, 0), faceNorth(TZ - t.w * 0.48, 0), faceEast(t.w / 2, TZ), faceWest(-t.w / 2, TZ)]) {
      const n = t.w > 5 ? 2 : 1, ww = max(0.34, t.w * (n === 2 ? 0.14 : 0.18)), hh = (t.y1 - t.y0) * (t.w > 5 ? 0.5 : 0.45), u = n === 2 ? t.w * 0.15 : 0;
      if (n === 2) for (const k of [-1, 1]) opening(f, k * u, ww, t.y0 + 0.62, t.y0 + 0.62 + hh + 0.25, { frame: RED, fill: DARK, border: 0.1 });
      else opening(f, 0, ww, t.y0 + 0.5, t.y0 + 0.5 + hh + 0.15, { frame: RED, fill: DARK, border: 0.1 });
    }
    curvedRoof(s, i % 2 ? ROOF2 : ROOF, { x: 0, z: TZ, w: t.rw - 0.9, d: t.rd - 0.9, y0: t.ry0, y1: t.ry1, over: 0.45, topW: t.rw * 0.42, topD: t.rd * 0.42, lift: 0.42, steps: 4, ridge: i < 4 ? GOLD : null });
  });
  // Spire finial on top of the tower.
  column(s, GOLD, 0, TZ, 0.36, 29.3, 29.9, 10); s.skin(GOLD, [round(0.4, 29.9, 10, 0, TZ), round(0.3, 30.4, 10, 0, TZ), round(0.1, 31.1, 10, 0, TZ), round(0.03, 31.45, 10, 0, TZ)], { base: true, cap: true });
  // Bell tower and drum tower, left and right of the main hall.
  function pavilion(x, z, isBell) {
    s.box(BLUE_STONE, x, z, 5.0, 5.0, 0, 3.5); s.box(STONE, x, z, 5.3, 5.3, 0, 0.55); s.box(STONE, x, z, 5.3, 5.3, 3.2, 3.7);
    opening(faceEast(x + 2.5, z), 0, 1.5, 0.2, 2.9, { frame: STONE, fill: DARK }); opening(faceWest(x - 2.5, z), 0, 1.5, 0.2, 2.9, { frame: STONE, fill: DARK });
    s.box(YELLOW, x, z, 4.1, 4.1, 3.7, 7.4);
    for (const f of [faceSouth(z + 2.05, x), faceNorth(z - 2.05, x), faceEast(x + 2.05, z), faceWest(x - 2.05, z)]) opening(f, 0, 1.7, 4.5, 6.65, { frame: STONE, fill: DARK });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) column(s, RED, x + sx * 1.95, z + sz * 1.95, 0.23, 3.7, 7.35, 10);
    s.box(GOLD, x, z, 4.35, 4.35, 7.15, 7.45);
    curvedRoof(s, ROOF, { x, z, w: 3.75, d: 3.75, y0: 7.45, y1: 8.85, over: 0.75, topW: 2.2, topD: 2.2, lift: 0.42, steps: 4 });
    s.box(YELLOW, x, z, 2.25, 2.25, 8.7, 9.85); s.box(GOLD, x, z, 2.45, 2.45, 9.65, 9.95);
    for (const f of [faceSouth(z + 1.12, x), faceEast(x + 1.12, z)]) opening(f, 0, 0.8, 9.0, 9.6, { frame: STONE, fill: DARK, border: 0.08 });
    curvedRoof(s, ROOF2, { x, z, w: 2.0, d: 2.0, y0: 9.95, y1: 11.15, over: 0.65, topW: 0.55, topD: 0.55, lift: 0.38, steps: 4, finial: GOLD });
    if (isBell) { column(s, GOLD, x, z, 0.38, 5.25, 6.1, 10); column(s, "metal #6b5e4a", x, z, 0.55, 4.65, 5.3, 12); } else { column(s, RED, x, z, 0.62, 4.75, 5.65, 12); }
  }
  pavilion(-17.0, 3.0, true); pavilion(17.0, 3.0, false);
  // Side galleries (Đông phòng and Tây phòng) around the rear courtyard.
  for (const sx of [-1, 1]) {
    const x = sx * 13.75, z = -13.75, W = 4.5, D = 7.5;
    s.box(YELLOW, x, z, W, D, 0, 7.2); s.box(STONE, x, z, W + 0.25, D + 0.25, 0, 0.7); s.box(GOLD, x, z, W + 0.2, D + 0.2, 6.95, 7.25); s.box(GOLD, x, z, W + 0.2, D + 0.2, 3.3, 3.52);
    const outer = sx < 0 ? faceWest(x - W / 2, z) : faceEast(x + W / 2, z), inner = sx < 0 ? faceEast(x + W / 2, z) : faceWest(x - W / 2, z);
    for (const f of [outer, inner]) for (const u of [-2.3, 0, 2.3]) for (const [y0, y1] of [[1.35, 2.95], [4.0, 5.75]]) opening(f, u, 1.2, y0, y1, { frame: GOLD, fill: WOOD, border: 0.12 });
    for (const f of [faceSouth(z + D / 2, x), faceNorth(z - D / 2, x)]) for (const u of [-0.8, 0.8]) opening(f, u, 1.1, 4.0, 5.75, { frame: GOLD, fill: WOOD, border: 0.12 });
    curvedRoof(s, ROOF, { x, z, w: W, d: D, y0: 7.15, y1: 9.75, over: 0.7, topW: 0.38, topD: 5.4, lift: 0.4, steps: 4, ridge: GOLD });
  }
  // Tổ đường (ancestor hall) at the back.
  const BX = 2.0, BZ = -22.0;
  s.box(STONE, BX, BZ, 21.0, 8.0, 0, 1.1); s.box(YELLOW, BX, BZ, 20.0, 7.0, 1.1, 6.9); s.box(GOLD, BX, BZ, 20.4, 7.4, 6.65, 6.98); s.box(GOLD, BX, BZ, 20.4, 7.4, 3.25, 3.52);
  for (const u of [-4.6, 0, 4.6]) opening(faceSouth(BZ + 3.5, BX), u, u === 0 ? 2.5 : 2.0, 1.5, u === 0 ? 5.4 : 5.0, { frame: GOLD, fill: WOOD });
  for (const f of [faceEast(BX + 10, BZ), faceWest(BX - 10, BZ)]) for (const u of [-1.8, 1.8]) opening(f, u, 1.2, 2.3, 4.9, { frame: GOLD, fill: WOOD, border: 0.12 });
  curvedRoof(s, ROOF, { x: BX, z: BZ, w: 20.0, d: 7.0, y0: 6.95, y1: 10.35, over: 1.5, topW: 12.1, topD: 0.45, lift: 0.6, steps: 5, ridge: GOLD });
  // 17 m A Di Đà statue in the forecourt, on a lotus above an octagonal blue-stone base, with the lotus pond behind it.
  const SX = 7.0, SZ = 24.0;
  s.skin(BLUE_STONE, [[2.8, 0], [2.8, 0.6], [2.45, 0.62], [2.45, 1.9], [2.15, 1.95], [2.15, 2.6], [1.7, 2.75]].map(([r, y]) => round(r, y, 8, SX, SZ)), { base: true, cap: true });
  s.skin(PINK, [[1.45, 2.7], [2.05, 3.25], [2.55, 3.95], [2.45, 4.55], [1.95, 5.0], [1.25, 5.25]].map(([r, y]) => round(r, y, 12, SX, SZ)), { base: false, cap: true });
  s.skin("paint #d79a9e", [[2.15, 3.55], [2.7, 4.0], [2.6, 4.35], [2.15, 4.55]].map(([r, y]) => round(r, y, 12, SX, SZ)).map((ring, i, all) => ring.map(([x, yy, z], k) => [SX + (x - SX) * (1 + 0.06 * (i % 2 ? 1 : -1)), yy, SZ + (z - SZ) * (1 + 0.06 * (i % 2 ? 1 : -1))])), { base: false, cap: false });
  s.skin(WHITE, [[1.15, 4.95], [1.35, 5.55], [1.3, 8.4], [1.18, 11.4], [0.98, 13.1], [0.78, 14.1], [0.6, 14.55], [0.62, 15.15], [0.66, 15.75], [0.5, 16.25], [0.3, 16.55], [0.3, 16.95], [0.08, 17.0]].map(([r, y]) => round(r, y, 16, SX, SZ)), { base: false, cap: true });
  // Gold halo behind the head and a simple raised right hand.
  for (let i = 0; i < 24; i++) { const a1 = (i / 24) * 2 * PI, a2 = ((i + 1) / 24) * 2 * PI, r = 1.55, yc = 15.45; s.bar(GOLD, [SX + r * cos(a1), yc + r * sin(a1), SZ - 0.25], [SX + r * cos(a2), yc + r * sin(a2), SZ - 0.25], 0.14); }
  column(s, WHITE, SX, SZ + 0.85, 0.24, 10.6, 12.7, 10); ball(s, WHITE, SX, SZ + 0.85, 12.85, 0.28);
  // Lotus pond just behind the statue.
  const PX = 7.0, PZ = 16.6;
  s.box("stone #aba596", PX, PZ, 8.6, 5.8, 0, 0.4); s.box(WATER, PX, PZ, 7.7, 4.9, 0.36, 0.44);
  for (const [x, z, r] of [[4.9, 16.2, 0.62], [6.2, 17.6, 0.5], [7.6, 15.6, 0.72], [8.9, 17.0, 0.55], [6.8, 15.1, 0.42], [9.5, 15.5, 0.38], [5.7, 18.0, 0.35], [8.2, 18.1, 0.48]]) s.skin(GREEN, [[r, 0.43], [r * 0.78, 0.5], [0.03, 0.52]].map(([rr, y]) => round(rr, y, 10, x, z)), { base: false, cap: true });
  s.skin(PINK, [[0.22, 0.44], [0.3, 0.62], [0.2, 0.78], [0.04, 0.86]].map(([r, y]) => round(r, y, 8, 7.6, 15.6)), { base: false, cap: true });
  // Turn the compound 76° counterclockwise to face Trần Cao Vân street, then move it onto the mapped outline's middle.
  s.turn(76);
  translate(s, 3.3, -3.1);
  return { s, model: "chua-long-khanh", at: [13.7744322, 109.2295127], building: "w300672242", name: "Chùa Long Khánh" };
}

const MODELS = { "thap-doi": thapDoi, "nha-tho-nhon": nhaTho, "chua-long-khanh": chuaLongKhanh };
const [folder, ...names] = process.argv.slice(2);
if (folder) {
  for (const name of names.length ? names : Object.keys(MODELS)) {
    const m = MODELS[name]; if (!m) throw new Error(`${name} isn't one of ${Object.keys(MODELS).join(", ")}.`);
    const built = m();
    save(folder, name, built.s);
    console.log(`  npm run landmark -- places/vn/quy-nhon ${join(folder, name + ".glb")} --building ${built.building} --at "${built.at.join(", ")}" --name "${built.name}" --by huy-qn --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/quy-nhon.mjs" --license MIT --credit "OpenCities, original shapes" --notes "..."`);
  }
}
