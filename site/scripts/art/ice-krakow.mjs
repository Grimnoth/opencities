// ICE Kraków, the congress center on the Vistula: a building with a rolling white roof, walls of white, gray and red tiles that dissolve into glass, and a tall glass foyer facing Wawel.
// The outline and the whole roof were measured in GUGiK's open surface model (0.5 m), smoothed and thinned to a point every 3 m. Skylights, joints and the open pits for machines were read in GUGiK's open aerial photo. The foyer's lean, the two hollows, the tiles, windows and colors are read by eye from openly licensed photos. No lettering is drawn.
// In meters east and north of SPOT, with heights above the sea less ZERO.
//   node site/scripts/art/ice-krakow.mjs ice-krakow.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { glb, shape, unit } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, floor, round, hypot } = Math, [file = "ice-krakow.glb"] = process.argv.slice(2), SPOT = [566672, 242714];
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
// The edge of the roof, counterclockwise from its southwest corner, in decimeters, about 1.25 m apart.
const EDGE = "-511,-391 -499,-394 -486,-395 -474,-395 -461,-395 -449,-395 -436,-395 -424,-395 -411,-395 -399,-395 -386,-395 -374,-395 -361,-395 -349,-395 -336,-395 -324,-395 -311,-395 -299,-395 -286,-395 -274,-395 -261,-395 -249,-395 -236,-395 -224,-395 -211,-395 -199,-395 -186,-395 -174,-395 -161,-395 -149,-395 -136,-395 -123,-395 -111,-395 -98,-395 -86,-395 -73,-395 -61,-395 -48,-395 -36,-395 -23,-395 -11,-395 2,-395 14,-395 27,-395 39,-395 52,-395 64,-395 77,-395 89,-394 102,-394 114,-394 127,-394 139,-394 152,-395 164,-395 177,-395 189,-394 202,-394 214,-394 227,-395 239,-394 252,-393 264,-391 276,-390 289,-391 301,-392 314,-392 326,-391 339,-391 351,-391 364,-392 376,-390 388,-386 399,-380 407,-371 416,-362 427,-356 439,-355 449,-362 456,-373 464,-382 475,-388 488,-390 500,-390 513,-390 525,-390 538,-390 550,-390 563,-390 575,-390 588,-390 600,-390 613,-390 625,-390 638,-390 650,-390 663,-390 675,-390 688,-390 700,-388 711,-382 717,-371 716,-359 713,-347 709,-335 706,-323 703,-311 700,-298 697,-286 694,-274 691,-262 687,-250 683,-238 679,-226 676,-214 672,-202 668,-191 663,-179 659,-167 656,-155 652,-143 648,-132 643,-120 639,-108 635,-96 630,-85 625,-73 620,-62 615,-50 610,-39 605,-27 600,-16 595,-5 589,7 584,18 578,29 572,40 567,51 561,63 556,74 550,85 544,96 539,107 533,118 526,129 520,140 513,150 507,161 501,172 495,183 488,193 480,203 472,213 464,222 455,231 444,237 432,241 420,241 408,237 398,229 393,218 391,205 392,193 393,181 392,168 384,160 372,164 364,174 359,185 353,196 347,207 341,218 335,229 328,240 322,250 314,261 307,270 298,280 290,289 281,298 272,306 263,315 253,323 244,331 234,338 223,346 213,352 202,358 190,363 179,368 167,373 156,378 144,382 132,386 120,390 108,393 96,395 83,397 71,398 59,401 46,402 34,402 21,402 9,400 -4,399 -16,396 -28,394 -41,393 -53,393 -66,391 -78,388 -90,385 -102,382 -114,380 -127,379 -139,376 -151,372 -162,368 -174,364 -186,360 -198,357 -210,353 -222,349 -234,345 -246,342 -258,338 -270,334 -282,330 -293,325 -305,321 -317,316 -328,312 -340,308 -352,304 -364,301 -376,296 -387,291 -399,286 -410,281 -422,277 -433,272 -445,267 -456,262 -468,257 -479,251 -490,246 -502,241 -513,236 -524,230 -535,224 -546,219 -558,214 -570,209 -581,204 -592,199 -604,193 -614,187 -625,180 -636,174 -647,169 -657,161 -660,149 -658,137 -655,125 -652,112 -648,101 -645,89 -642,76 -639,64 -636,52 -632,40 -629,28 -625,16 -622,4 -619,-8 -616,-20 -613,-32 -609,-44 -606,-56 -603,-68 -601,-81 -598,-93 -594,-105 -589,-116 -586,-129 -583,-141 -581,-153 -578,-165 -575,-177 -571,-189 -568,-201 -566,-214 -563,-226 -559,-238 -555,-250 -552,-262 -549,-274 -546,-286 -543,-298 -539,-310 -537,-322 -534,-335 -531,-347 -528,-359 -525,-371 -520,-382".split(" ").map((p) => p.split(",").map((v) => v / 10)), N = EDGE.length;
// The roof's height every 3 m, from 41 m south and 69 m west of the spot: three digits each, in steps of 5 cm above 220 m.
const ROOF = "070070144143144145146150155160165171176180182190199205211214217218214201178160152151149146144142135099093085084086082081080078077075074072071070 070070144144143144145150155160164171176181182190199205211215217218215201178160152151149146145142138106092085086085082081080078077075074072071070 070070143144144143143149154159164170175180184192197202208213216216214208187164150149150148146144141124096087086085083081080078076075073072071070 070082143143144144145150155159164170176180185190195200206212215218218213196171156153151149147145143136109089086084083081080078076075073072071071 070091143143143144146150155160165170175179185189194199204209214217218215203180159154152150148146144141123094087085083081079078076075073071071071 071113143143144144147151156160165169174179184188193198202207212216218217208187163154152150148146145143133102087085084082080078076078073071071071 071138143143143144147151156160165169174178183187192197201206211215217217211193168155153151149147145144138109088086084082080079076074072071071071 071144143143143144148152157161165170174179183187192196201205210215218218213197170156153151149147145144139113088086084082080078076074072071071071 089145144143143146149154158162166170175179184188192196201205209215217218214198171156153151149147145144139113088091104082079077075073071071071071 121145145144144147151155159163167172176181185189193197201205210215217218214197171156153151149147145143138110088105109085079077075073071071071071 144145145145144148152157161165169174178182186191195199203207211216218217212194168155153151149147145143135105089112111082078076074072071071071071 145145145145146150154159163167171176180184188193197201205209214217218217208187163154152150148146144142130099098114108080078076074071070070071071 144145145145147152155162165170173178182187191195199203207212216218218215202178159154152149148146144141122092106115104079077075073071071070070071 144144145145149154158163168172175180184189193198202206210215217218217210191167155153151149147145143137110088109112091078076074072071071071070072 145144144146150155160165170173177183187192196201205209214217218218213200177159154152150148146144142128098087107107080077075073072071071071071105 145145145147152156162167172176181185190195199204208213216218218215205185164155152151149147145143137112090086102090079077074072072072071071071142 144145145149153158163168175179184188193198203207212215218218216209191169157153151149147145143139123096087085083080078076073072072072072071071146 146144145150155161166171177181186191196201205210215217218217212196175159154152149147145143139127102088086084081079077075072071072072072072071146 146146146152157163168173179184189194199204209214216218217213201180162154152149147145142138124102088090091082080078075073071071071072072072091146 146146148154160165171176181187191197202207212216218218215204185166155152149147144142135117098088099108099081076075074072071071071071072072114146 146147153156161167173178184189194199205210215217218216208191169157152149146144140131111093088104113109083079073074073072071071071071071072136146 147153156161165170176181186192197202208213216218217212197176159153150146143139126104091087101114111092079079074074073072072071071071071071146146 153156161165170176179184188195200205211215218218215204183163154150146143139124101089087094111111096078078078074074073073072072071071071071146146 156161165170176179184188193197201207214217218217210192169156151147143139123100088087086106108093079078077078074074074073073072072071071095146149 161165170176179184188193196201204210214217217215201178160153148144140125100089086085084096084079078078078077078074074074073073072072071121149154 165170176179184188193196201204210214216216214207187166154141142141129103088086085083082080077076079078078078077078074074074073073072072096154158 109151173184188193196201204210214216216214207189168157150146142135110090086085083082080081078076076079078078078077078076076074074074073072071070 070070130145145153170187202214216216214207189168157150147145136129097087085084083082080080081078076076079078080083084084080078077075074072071070 070070128145145145146150155160165175185185173161150147145136131102087085085084084083082080080081090089091086084084084081080078077075074072071070".split(" ").map((r) => r.match(/.../g).map((v) => 220 + v / 20));

const ZERO = groundAt("pl/krakow")(...SPOT), P = (x, y, z) => [x, z - ZERO, -y], mix = (a, b, t) => a + (b - a) * t, s = shape(), normals = new Map();
const WHITE = "paint #cdd2d4", JOINT = "paint #8f9698", RIM = "metal #dde1e3", GLASS = ["glass #4c5f5e", "glass #566a68", "glass #43534f"], SLAB = "glass #93a5a0", WARM = "glass #7d4a3c", BAR = "metal #2f3634", SKY = "glass #6fa09c", TILE = { w: "paint #dcdee0", g: "paint #8b9096", d: "paint #43474e", r: "paint #b8412f" }, DARK = "glass #2d3536", PIT = "metal #565b5c";
let seed = 11; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ————— The roof's height anywhere, in smooth curves through the measured points.
const cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), pick = (j, i) => ROOF[max(0, min(ROOF.length - 1, j))][max(0, min(ROOF[0].length - 1, i))];
const roof = (x, y) => { const u = (x + 69) / 3, v = (y + 41) / 3, i = floor(u), j = floor(v); return cubic(...[-1, 0, 1, 2].map((k) => cubic(...[-1, 0, 1, 2].map((q) => pick(j + k, i + q)), u - i)), v - j); };
const slope = (x, y) => unit([-(roof(x + 0.6, y) - roof(x - 0.6, y)) / 1.2, 1, (roof(x, y + 0.6) - roof(x, y - 0.6)) / 1.2]);

// ————— The edge: which way is out, and where its parts begin.
const near = (x, y) => EDGE.reduce((b, p, i) => { const d = hypot(p[0] - x, p[1] - y); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1], at = (i) => EDGE[((round(i) % N) + N) % N];
const OUT = EDGE.map((_, i) => { const [a, b] = [at(i - 1), at(i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
const HOLLOW = [[near(37.6, -39), near(47.5, -38.8), 11, 3.6], [near(46, 22.6), near(33.6, 22.9), 7, 6.5]], CORNER = near(-65.7, 16.1), TIP = near(70.5, -38.6), wrap = (i) => ((i % N) + N) % N;
const move = (i, d) => { const [x, y] = at(i), [u, v] = OUT[wrap(round(i))]; return [x + u * d, y + v * d]; };
/** How deep a part of the edge lies inside one of the two hollows, from 0 to 1. */
const hollow = (i) => { for (const [a, b] of HOLLOW) if (i > a && i < b) return sin((PI * (i - a)) / (b - a)); return 0; };
const west = (i) => i >= CORNER, eave = EDGE.map(([x, y], i) => { const [u, v] = OUT[i]; return roof(x - u * 1.6, y - v * 1.6) - 1.5 * hollow(i); });

// ————— The roof, cut into squares of 2 m, inside the round rim.
const INSET = 1.3, inside = EDGE.map((_, i) => move(i, -INSET)), WHITES = []; normals.set(WHITE, WHITES);
const cut = (poly, k, v, e) => { const r = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], p = (a[k] - v) * e, q = (b[k] - v) * e; if (p >= 0) r.push(a); if (p >= 0 !== q >= 0) { const t = p / (p - q); r.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } }); return r; };
for (let y = -42; y < 44; y += 2) {
  const row = cut(cut(inside, 1, y, 1), 1, y + 2, -1); if (row.length < 3) continue;
  for (let x = -70; x < 74; x += 2) {
    const c = cut(cut(row, 0, x, 1), 0, x + 2, -1); if (c.length < 3) continue;
    for (const t of ShapeUtils.triangulateShape(c.map((p) => new Vector2(...p)), [])) { let q = t.map((i) => c[i]); const d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (abs(d) < 1e-4) continue; if (d < 0) q.reverse(); s.tri(WHITE, ...q.map(([a, b]) => P(a, b, roof(a, b)))); for (const [a, b] of q) WHITES.push(...slope(a, b)); }
  }
}
const within = (x, y) => { let on = false; inside.forEach(([a, b], i) => { const [c, d] = inside[(i + 1) % N]; if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) on = !on; }); return on; };
/** A flat strip that lies on the roof. */
const strip = (m, a, b, w, h = 0.07) => { const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(-(b[1] - a[1]) / l) * w * 0.5, ((b[0] - a[0]) / l) * w * 0.5], q = [[a, -1], [b, -1], [b, 1], [a, 1]].map(([p, e]) => [p[0] + u[0] * e, p[1] + u[1] * e]); s.quad(m, ...q.map(([x, y]) => P(x, y, roof(x, y) + h))); };
// Seams, all one way, 1.5 m apart.
for (let k = -60; k < 60; k += 1.5) for (let t = -80; t < 80; t += 2.5) { const a = (8 * PI) / 180, f = (u) => [u * cos(a) - k * sin(a), u * sin(a) + k * cos(a)], [p, q] = [f(t), f(t + 2.5)]; if (within(...p) && within(...q)) strip("paint #c3c8ca", p, q, 0.09, 0.05); }
// The photo is seen a little from the side, so what stands high in it is moved back.
const photo = ([x, y]) => [x / 12 - 77 - 2.2, 56 - y / 12 + 2.1];
for (const l of [[[510, 355], [600, 500], [700, 620], [800, 740], [850, 830], [858, 900], [840, 990], [790, 1090], [745, 1165]], [[760, 275], [830, 400], [940, 540], [1040, 700], [1085, 800], [1095, 900], [1085, 1000], [1050, 1160]], [[840, 245], [900, 330], [1000, 430], [1120, 520], [1220, 610], [1290, 730], [1325, 850], [1330, 950], [1300, 1080], [1250, 1160]], [[930, 230], [1040, 360], [1130, 430], [1240, 510], [1320, 610], [1380, 730], [1410, 850], [1410, 950], [1390, 1050], [1345, 1155]]]) {
  const q = l.map(photo); for (let i = 0; i + 1 < q.length; i++) for (let k = 0; k < 6; k++) { const f = (t) => { const g = (d) => cubic(q[max(0, i - 1)][d], q[i][d], q[i + 1][d], q[min(q.length - 1, i + 2)][d], t); return [g(0), g(1)]; }, [a, b] = [f(k / 6), f((k + 1) / 6)]; if (within(...a) && within(...b)) strip(JOINT, a, b, 0.2, 0.16); }
}
// Two pits full of machines, under white beams.
for (const [q, n] of [[[[142, 515], [450, 378], [540, 740], [218, 820]], 9], [[[298, 1122], [620, 1040], [650, 1162], [312, 1164]], 3]]) {
  const c = q.map(photo), f = (u, v) => [0, 1].map((k) => mix(mix(c[0][k], c[1][k], u), mix(c[3][k], c[2][k], u), v)), U = 10;
  for (let i = 0; i < U; i++) for (let j = 0; j < n; j++) { const r = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, b]) => f(a / U, b / n)); s.quad(chance() < 0.4 ? "metal #7d8384" : PIT, ...r.map(([x, y]) => P(x, y, roof(x, y) + 0.12))); }
  for (let j = 0; j <= n; j++) for (let i = 0; i < U; i++) { const [a, b] = [f(i / U, j / n), f((i + 1) / U, j / n)]; s.bar("paint #e3e5e5", P(...a, roof(...a) + 0.3), P(...b, roof(...b) + 0.3), 0.4, 0.4); }
}
// Two long skylights, like lenses that lean on the last wave of the roof.
for (const [cx, cy, long, wide, turn] of [[24.6, 22.6, 12.4, 4, -46], [41.6, -5.6, 13, 4.1, -74]]) {
  const a = (turn * PI) / 180, H = 1.7, f = (r, t) => { const u = r * long * cos(t), v = r * wide * sin(t), x = cx + u * cos(a) - v * sin(a), y = cy + u * sin(a) + v * cos(a); return P(x, y, roof(cx, cy) + 0.25 + H * (1 - r * r * 0.75)); }, low = (r, t, z) => { const q = f(r, t); q[1] = roof(q[0], -q[2]) - ZERO + z; return q; }, T = 36;
  for (let i = 0; i < T; i++) {
    const [p, q] = [(i / T) * 2 * PI, ((i + 1) / T) * 2 * PI]; s.quad(RIM, low(1.06, p, -0.3), low(1.06, q, -0.3), f(1.03, q), f(1.03, p)); s.quad(RIM, f(1.03, p), f(1.03, q), f(0.97, q), f(0.97, p));
    for (let k = 0; k < 4; k++) { const [r, o] = [(4 - k) / 4, (3 - k) / 4].map((v) => v * 0.97); if (o > 0) s.quad(SKY, f(r, p), f(r, q), f(o, q), f(o, p)); else s.tri(SKY, f(r, p), f(r, q), f(0, 0)); }
  }
  const g = (u, v) => { const r = hypot(u, v), t = Math.atan2(v, u), q = f(r, t); q[1] += 0.05; return q; };
  for (let k = -5; k <= 5; k++) { const u = k / 6, m = Math.sqrt(1 - u * u) * 0.97; for (let i = 0; i < 6; i++) s.bar(BAR, g(u, mix(-m, m, i / 6)), g(u, mix(-m, m, (i + 1) / 6)), 0.09); }
  for (const v of [-0.6, -0.2, 0.2, 0.6]) { const m = Math.sqrt(1 - v * v) * 0.97; for (let i = 0; i < 10; i++) s.bar(BAR, g(mix(-m, m, i / 10), v), g(mix(-m, m, (i + 1) / 10), v), 0.09); }
}

// ————— The rim: a round fold of bright metal all around, but a plain edge on the street side.
const FOLD = [[-INSET, 0], [-0.8, 0.28], [-0.3, 0.26], [0.1, 0], [0.3, -0.45], [0.32, -0.95], [0.15, -1.4], [-0.2, -1.65], [-0.75, -1.7]], EDGY = [[-INSET, 0], [-0.8, 0.05], [-0.3, 0.05], [0, 0.03], [0.05, -0.02], [0.05, -0.5], [0.05, -1], [0.05, -1.65], [-0.3, -1.7]];
const fold = (i, k) => { const j = wrap(i), t = max(0, min(1, min((j - CORNER) / 2, (N - j) / 2))), [d, h] = [0, 1].map((c) => mix(FOLD[k][c], EDGY[k][c], t)), [x, y] = move(j, d); return P(x, y, k ? eave[j] + h : roof(x, y)); };
const RIMS = [];
{
  const M = "metal #dde1e4"; normals.set(M, RIMS);
  const tilt = (i, k) => { const a = fold(i, max(0, k - 1)), b = fold(i, min(FOLD.length - 1, k + 1)), [u, v] = OUT[wrap(i)], d = (b[0] - a[0]) * u - (b[2] - a[2]) * v, h = b[1] - a[1], l = hypot(d, h) || 1; return [(-h / l) * u, d / l, (h / l) * v]; };
  for (let i = 0; i < N; i++) for (let k = 0; k + 1 < FOLD.length; k++) { const q = [[i, k + 1], [i + 1, k + 1], [i + 1, k], [i, k]]; s.quad(M, ...q.map((c) => fold(...c))); for (const c of [0, 1, 2, 0, 2, 3]) RIMS.push(...tilt(...q[c])); }
  for (let i = 0; i < N; i += 2) for (let k = 1; k < 6; k++) { const a = fold(i, k), b = fold(i, k + 1), o = OUT[i], w = (p) => [p[0] + o[0] * 0.01, p[1] + 0.01, p[2] - o[1] * 0.01]; s.bar("paint #b4b9bc", w(a), w(b), 0.05, 0.03); }
}

// ————— The walls, from under the rim to the ground. Beside the hollows the foot runs on, so the glass there leans and fans out.
const FOOT = 201.6, ROWS = 17;
const lean = (i) => { const j = wrap(i); if (j >= HOLLOW[0][1] && j <= HOLLOW[1][0]) return 2.4; if (j > HOLLOW[1][1] && j < HOLLOW[1][1] + 40) return 0.9 * (1 - (j - HOLLOW[1][1]) / 40); return 0; };
const foot = (i) => {
  for (const [a, b, back, deep] of HOLLOW) {
    if (i > a && i < b) { const t = (i - a) / (b - a), p = move(a - back, -0.9), q = move(b, -2.4 * (lean(b) ? 1 : 0.4)), l = hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; return [mix(p[0], q[0], t) - n[0] * deep * sin(PI * t) ** 0.7, mix(p[1], q[1], t) - n[1] * deep * sin(PI * t) ** 0.7]; }
    if (i > a - 24 && i <= a) { const t = (i - a + 24) / 24, k = a - 24 + t * (24 - back), f = floor(k), [p, q] = [f, f + 1].map((c) => move(c, -0.9 - lean(c) * 0.7)); return [0, 1].map((c) => mix(p[c], q[c], k - f)); }
  }
  return move(i, -0.9 - lean(i));
};
const head = (i) => [...move(i, -0.72), eave[wrap(i)] - 1.6], wall = (i, r, d = 0) => { const j = wrap(i), [x, y, z] = head(j), [a, b] = foot(j), t = r / ROWS, [u, v] = OUT[j]; return P(mix(a, x, t) + u * d, mix(b, y, t) + v * d, mix(202.9, z, t)); };
const glassy = (i, r) => { const x = at(i)[0], j = wrap(i); if (west(j)) return false; const edge = j < TIP ? 9 + r * 0.95 : 4 + r * 0.8; return x > edge + (chance() - 0.5) * 9; };
const kind = [];
for (let i = 0; i < N; i++) {
  kind[i] = []; const t = west(i) ? (i - CORNER) / (N - CORNER) : -1, x = at(i)[0];
  for (let r = 0; r < ROWS; r++) {
    const q = (d) => [wall(i, r, d), wall(i + 1, r, d), wall(i + 1, r + 1, d), wall(i, r + 1, d)], glass = glassy(i, r);
    let k = "tile"; if (glass) k = "glass";
    if (t >= 0) { if (t > 0.42 && t < 0.54 && r > 1 && r < 14) k = "slot"; else if (t < 0.42 && (r === 11 || r === 12 || r === 7)) k = "window"; else if ((t > 0.6 && t < 0.72 || t > 0.76 && t < 0.86) && (r === 7 || r === 3)) k = "window"; else if (r < 2 && ((t > 0.1 && t < 0.3) || (t > 0.75 && t < 0.9))) k = "window"; }
    else if (!glass && x < -38 && (r === 11 || r === 12 || r === 7) && i > TIP) k = "window"; else if (!glass && x > -30 && x < 0 && (r === 5 || r === 9) && floor((x + 30) / 7) % 2) k = "window";
    kind[i][r] = k;
    if (k === "glass") s.quad(r === 5 || r === 10 ? SLAB : r < 5 && x > 14 && x < 41 && i < TIP && chance() < 0.55 ? WARM : GLASS[floor(chance() * 3)], ...q(0));
    else if (k === "window") s.quad("glass #52666b", ...q(-0.12));
    else if (k === "slot") s.quad(DARK, ...q(-1.3));
    else for (const h of [0, 1]) { const up = r / ROWS, c = chance(), m = chance() < 0.05 ? "r" : c < 0.16 + up * 0.86 ? "w" : c < 0.16 + up * 0.86 + (1 - up) * 0.42 ? "d" : "g", [a, b, e, f] = q(0), half = (u, v, t) => u.map((n, k) => mix(n, v[k], t)); s.quad(TILE[m], half(a, b, h / 2), half(a, b, (h + 1) / 2), half(f, e, (h + 1) / 2), half(f, e, h / 2)); }
  }
  s.quad("stone #8d8b86", P(...foot(i), FOOT), P(...foot(i + 1 === N ? 0 : i + 1), FOOT), wall(i + 1, 0), wall(i, 0));
}
// The sides of the slot in the street front, and the bars of all the glass.
for (const e of [0.42, 0.54]) { const i = kind.findIndex((k) => k[5] === "slot"), j = kind.findLastIndex((k) => k[5] === "slot") + 1, c = e < 0.5 ? i : j, q = [wall(c, 2, -1.3), wall(c, 2, 0), wall(c, 14, 0), wall(c, 14, -1.3)]; s.quad(TILE.d, ...(e < 0.5 ? q.reverse() : q)); if (e < 0.5) s.quad(TILE.d, wall(i, 14, 0), wall(i, 14, -1.3), wall(j, 14, -1.3), wall(j, 14, 0)); }
for (let i = 0; i < N; i++) for (let r = 0; r < ROWS; r++) {
  const on = kind[i][r] === "glass", before = kind[wrap(i - 1)][r] === "glass"; if (on || before) s.bar(BAR, wall(i, r, 0.05), wall(i, r + 1, 0.05), 0.09, 0.16);
  if (on && r % 2 === 0) s.bar(BAR, wall(i, r, 0.05), wall(i + 1, r, 0.05), 0.09, 0.12);
  if (kind[i][r] === "window" && i % 2 === 0) s.bar(BAR, wall(i, r, -0.06), wall(i, r + 1, -0.06), 0.07, 0.1);
}
// The way in: a white band over glass doors, inside the southern hollow.
{ const [a, b] = HOLLOW[0]; for (let i = a; i < b; i++) s.bar("paint #e4e4df", wall(i, 3, 0.35), wall(i + 1, 3, 0.35), 0.5, 0.45); for (let i = a + 2; i < b - 2; i++) s.quad(i % 2 ? "glass #a88f63" : "glass #8a7653", ...[[i, 0.1], [i + 1, 0.1], [i + 1, 2.2], [i, 2.2]].map(([k, r]) => wall(k, r, 0.12))); }

writeFileSync(file, glb({ sets: s.sets, normals }));
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers, zero at ${ZERO.toFixed(1)}`);
