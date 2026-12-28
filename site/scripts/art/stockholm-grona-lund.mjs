// Gröna Lund in Stockholm, the amusement park by the water from 1883, drawn in code: its four towers, five roller coasters, and the carousels.
// The tracks follow OpenStreetMap, which says where they run and which part passes over which. Heights of the towers are from OpenStreetMap and Gröna Lund. Everything else is estimated from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// The rides are recent, so they are drawn simply. Jetline closed in 2023 and isn't drawn.
// Run with: node site/scripts/art/stockholm-grona-lund.mjs. Run it after npm run new.
import { kit, more } from "./stockholm-kit.mjs";
import { shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, round } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-grona-lund.mjs";
const WHITE = "paint #e9e8e2", GREYS = "metal #a9adb0", IRON = "metal #2f3133", GOLD = "gold #c79b45", BULB = "lamp #ffe2a0", RED = "paint #b23a30", CREAM = "paint #efe3c6", TURQ = "paint #2f9fab", BROWN = "wood #6a4636", DECK = "wood #7d6a58";
const k = kit({ o: [1390, -330], u: [1, 0], trim: WHITE, pane: "glass #6c808a", bars: WHITE }), { s, P, front, local, land } = k, x = more(k);

// The middle of each track as [meters east, meters north, level]. A level of -1 is below the others, and 4 is the highest.
const TRACKS = {
  "Kvasten": [[1427.4,-396.8,1], [1423.1,-395.6,1], [1419.5,-394.2,1], [1415.3,-393.4,2], [1412.2,-393.3,2], [1409.6,-393.5,1], [1405.9,-394.8,1], [1402.4,-397.7,1], [1400.7,-400.5,1],
    [1399.8,-403.7,1], [1400,-407.3,1], [1401.4,-410,1], [1403.9,-411.9,1], [1406.6,-412.6,1], [1410,-411.9,1], [1412.6,-409.4,1], [1413.7,-406.5,1], [1413.5,-403.4,1], [1411.9,-400.6,0],
    [1409.2,-398.9,0], [1406.1,-398.4,0], [1402.8,-399.5,0], [1400.9,-401.7,0], [1399.7,-405.4,0], [1399.8,-408,0], [1401.1,-410.5,0], [1403.4,-412.8,0], [1406.3,-414.5,0], [1409.8,-414.8,0],
    [1413.4,-414,0], [1416,-412.1,0], [1418.1,-408.9,0], [1418.9,-405,0], [1418.4,-400.6,0], [1416.9,-395.4,1], [1412.8,-381.1,1], [1411.1,-378.9,1], [1408.1,-379.1,1], [1393,-388.8,2],
    [1380.9,-396.8,2], [1377.2,-399.6,2], [1373.7,-403.4,2], [1372.2,-408,2], [1372.7,-413.8,2], [1374,-418,2], [1376.4,-421.7,2], [1380.3,-424.8,2], [1384.8,-425.9,2], [1394.1,-426.1,2],
    [1403.6,-426.1,2], [1409.4,-425.9,2], [1415.3,-423.9,2], [1420.1,-419.1,2], [1423.2,-410.8,2], [1425.7,-398.8,2], [1427.9,-388.9,2], [1430.1,-384.8,1], [1433.3,-383.2,1], [1437.1,-383.3,1],
    [1440.1,-384.8,1], [1442.9,-387,1], [1445.6,-389.2,1], [1449.3,-390.7,1], [1452.9,-390.5,1], [1456,-388.2,1], [1457.4,-385.1,1], [1457.2,-381.7,1], [1455.8,-379.2,0], [1453.3,-377.4,0],
    [1450.2,-376.9,0], [1447.4,-377.5,0], [1443.9,-381.2,0], [1443.1,-383.8,0], [1441.2,-389.2,0], [1439.8,-392.7,0], [1437.6,-395.5,0], [1434,-397.1,0], [1430.7,-397.3,0], [1427.4,-396.8,0]],
  "Vilda Musen": [[1338.1,-361,2], [1335.9,-368.3,2], [1336.1,-371,2], [1338.3,-372.5,2], [1341.1,-370.7,2], [1341.4,-366.7,2], [1343,-363.9,2], [1364.5,-355.7,2], [1367.5,-352.8,2],
    [1368.6,-349.7,2], [1368.5,-346.5,2], [1366.9,-341.6,2], [1367.3,-338.4,2], [1370.7,-338.1,2], [1372.1,-341.6,2], [1374.6,-352.6,2], [1376.2,-355.1,2], [1379.3,-354.9,2], [1380.3,-352.2,2],
    [1379.3,-347.3,2], [1379.3,-344.8,2], [1414,-331.3,2], [1416.7,-331.1,2], [1418.8,-332.3,2], [1422.7,-335.6,2], [1425,-336.8,2], [1427.8,-336.4,2], [1429.9,-334.7,2], [1430.7,-331.8,2],
    [1429.5,-329.3,2], [1427.4,-327.7,2], [1420.8,-326.5,2], [1418,-326.8,2], [1407.7,-330.5,2], [1404.3,-332.3,2], [1401.2,-333.4,2], [1397.9,-332.9,2], [1394.5,-330.8,2], [1391.3,-329.5,2],
    [1388.7,-330.2,2], [1386.6,-332.2,2], [1386.9,-335.7,2], [1388.2,-337.1,1], [1391.5,-337.6,1], [1393.8,-335.7,1], [1394.9,-332.3,1], [1396.6,-328.9,1], [1400.2,-327.5,1], [1402.9,-327.6,1],
    [1409.3,-328.2,-1], [1413.1,-328,-1], [1423.5,-324.6,-1], [1425.5,-322.7,0], [1424.9,-320.1,0], [1423.3,-317.5,0], [1420.6,-317.3,0], [1386.7,-330.2,0], [1382.8,-331.3,0], [1379.2,-331.2,0],
    [1373.9,-331,0], [1369.7,-331.1,0], [1367.1,-331.6,0], [1360.9,-333.7,0], [1358.7,-335.3,0], [1357.3,-337.8,0], [1357.3,-340.3,0], [1359,-343.4,0], [1360.9,-347.9,0], [1360.3,-350.5,0],
    [1358.8,-352.4,0], [1345.4,-357.6,0], [1342.7,-358.1,0], [1339.4,-355.7,0], [1334.6,-348.7,0], [1331.7,-346.7,0], [1328.8,-347.9,0], [1329.1,-351.2,0], [1337.3,-357.2,0], [1338.5,-359.6,0],
    [1338.1,-361,0]],
  "Twister": [[1340.5,-379.9,1], [1338.6,-381.7,1], [1336.1,-386,1], [1335.9,-388.9,1], [1336.6,-391.7,1], [1338.1,-394.7,1], [1340.5,-397.4,1], [1345.2,-402.3,1], [1349.8,-407.6,1],
    [1354.5,-413.4,1], [1357.5,-417.4,1], [1360,-419.8,1], [1362.8,-420.8,1], [1365.4,-421,1], [1367.4,-419.6,1], [1368.4,-417.2,1], [1368.7,-414.4,1], [1368.8,-411.1,1], [1369.1,-406.4,1],
    [1369.5,-403.8,1], [1369.9,-400.8,1], [1369.9,-397.7,1], [1367,-394.1,1], [1364.5,-393,1], [1362.6,-392.8,2], [1359.1,-394.3,2], [1356.5,-396.8,2], [1353.9,-399,2], [1350.9,-400.6,2],
    [1348.3,-400.7,2], [1345.9,-399.5,2], [1344.3,-397.1,2], [1344.1,-394.3,2], [1345,-391.9,2], [1350,-389.9,2], [1352.7,-390.3,2], [1355.4,-391.2,2], [1358.7,-391.9,2], [1362,-391.3,2],
    [1364,-388.7,2], [1363.3,-385.2,2], [1360.9,-382.6,2], [1357.5,-381.8,2], [1352.3,-381.8,2], [1349.5,-381.5,2], [1346.9,-381.1,2], [1344.3,-381.5,2], [1341.4,-382.9,2], [1339.2,-385.4,2],
    [1338.6,-388.6,2], [1339.4,-391.4,2], [1342.9,-395.8,2], [1344.8,-398.4,2], [1347.4,-401.4,2], [1350.1,-404,2], [1353.1,-404.7,2], [1355.3,-401.9,0], [1353.8,-396.8,0], [1352.8,-394.2,0],
    [1350.6,-391.2,0], [1346,-387,0], [1340.9,-381.8,0], [1334,-374.5,0], [1331.4,-371.8,0], [1328.9,-370.8,0], [1326.2,-373,0], [1325.6,-376.1,0], [1325.8,-380.5,0], [1326.6,-384.6,0],
    [1329.6,-388.7,0], [1335.3,-394.8,0], [1340.6,-401.3,0], [1347.9,-409.8,0], [1353.4,-416.4,0], [1357.6,-420.5,0], [1362.7,-422.9,0], [1367.5,-423.8,0], [1372.8,-423,0], [1377.3,-420.4,0],
    [1379.2,-417.5,0], [1379.7,-412.7,0], [1378.6,-407.9,0], [1377.2,-403,0], [1375.4,-397.3,0], [1374.6,-394.9,0], [1372.1,-391,0], [1369.4,-389.3,0], [1366.2,-388.8,0], [1363.4,-389.2,0],
    [1361.1,-390.7,0], [1359.9,-393.4,0], [1360.6,-396.7,0], [1362.2,-398.9,0], [1364.6,-399.8,0], [1367.4,-400.6,0], [1370.4,-401.8,0], [1372.2,-403.5,0], [1372.8,-407.6,0], [1372.2,-410.8,0],
    [1370.9,-413.4,0], [1368.8,-414.6,0], [1366.4,-415,0], [1363.5,-414.8,0], [1361.2,-413.7,0], [1357.8,-409.6,0], [1357.6,-406.6,0], [1357.6,-402.2,0], [1357.4,-395.4,0], [1357.1,-389,0],
    [1356.9,-384.5,0], [1355.6,-380.6,0], [1352.4,-378.4,0], [1348.2,-377.6,0], [1344.5,-377.9,0], [1341.8,-379,0], [1340.5,-379.9,0]],
  "Nyckelpigan": [[1485,-242.4,2], [1480,-244.4,2], [1476.5,-246.6,2], [1475.5,-251.2,2], [1476.9,-254,2], [1480.1,-255.5,2], [1484,-254.9,2], [1494.8,-250.3,2], [1497,-248.3,2], [1497.4,-245.1,2],
    [1496.5,-242.7,2], [1494.3,-240.5,2], [1490.7,-239.8,2], [1487.5,-241.3,2], [1485,-242.4,2]],
  "Monster": [[1375,-328.3,2], [1377.7,-328.4,2], [1380.5,-327.1,2], [1382.4,-325,2], [1384.5,-319.9,2], [1385.2,-313,2], [1387.2,-290.3,2], [1388.3,-278.8,-1], [1390.3,-255.8,-1],
    [1390.4,-252.5,-1], [1389.5,-250.2,-1], [1388,-247.9,-1], [1385.2,-247,-1], [1378.6,-246.5,-1], [1324.8,-242.2,3], [1321.4,-243.3,3], [1319.3,-245,3], [1318.5,-249.6,3], [1320.8,-253.2,3],
    [1324.3,-255.9,3], [1331.6,-258.3,3], [1348.4,-263.9,3], [1356.4,-266.8,3], [1370.3,-269.2,3], [1380.8,-271.2,3], [1395.3,-276.1,3], [1403.3,-279.1,2], [1405.5,-281.1,2], [1407.3,-283.5,2],
    [1405.2,-287.3,2], [1401.7,-287.6,2], [1394.2,-285.9,2], [1389.3,-282.8,2], [1383.5,-274.8,2], [1378.3,-264.6,2], [1373.4,-258.1,2], [1370.6,-255.6,2], [1367.9,-254.4,2], [1365.2,-254,2],
    [1360.1,-254.5,2], [1349.2,-256.4,2], [1346.6,-256.7,2], [1344.1,-256.5,2], [1341.5,-255.4,2], [1339.1,-253.2,2], [1337.2,-250.3,2], [1336.5,-246.7,2], [1337.2,-241.8,2], [1339.4,-238,2],
    [1342.6,-236.1,2], [1349.1,-235,2], [1358.4,-236.3,2], [1366.6,-237.6,4], [1372.2,-237.1,4], [1375.6,-235.4,4], [1377,-232.6,4], [1376.9,-228.8,4], [1375.4,-226.4,3], [1372.5,-225.2,3],
    [1369.6,-225.3,3], [1366.9,-226.7,3], [1365.5,-229.9,3], [1365.8,-234.1,3], [1369.5,-239.2,3], [1375.6,-243.6,3], [1382.2,-247.1,3], [1386,-252.1,3], [1393.4,-265.9,3], [1397.2,-270.4,3],
    [1399.5,-271.6,3], [1407.7,-274.1,3], [1412.6,-276.9,3], [1415.6,-280.9,3], [1416.5,-284.3,3], [1415.9,-287.4,3], [1414.5,-289.4,3], [1412.3,-291.5,3], [1389,-300.2,3], [1383.2,-302.6,3],
    [1375.2,-307.1,3], [1370.8,-311.4,3], [1369.2,-316.5,3], [1369,-321.1,3], [1370.3,-324.4,3], [1372.5,-327.3,3], [1375,-328.3,3]],
};

// ---- Roller coasters
/** The track every `step` meters, with smooth heights made from the levels. */
function path(list, level, { step = 2.5, soft = 4, wave = () => 0 } = {}) {
  const p = list.map(([a, b, l]) => [...local([a, b]), level[l]]), out = []; let left = 0;
  for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < d; t += step) out.push([a[0] + ((b[0] - a[0]) * t) / d, a[1] + ((b[1] - a[1]) * t) / d, b[2]]); left = t - d; }
  const n = out.length; let z = out.map((q) => q[2]); for (let r = 0; r < 3; r++) z = z.map((_, i) => { let sum = 0; for (let j = -soft; j <= soft; j++) sum += z[(i + j + n) % n]; return sum / (2 * soft + 1); });
  const flat = out.map((_, i) => [0, 1].map((c) => (out[(i + n - 1) % n][c] + 2 * out[i][c] + out[(i + 1) % n][c]) / 4)); return flat.map(([u, v], i) => [u, v, z[i] + wave((i / n) * 2 * PI)]);
}
/** A square pipe along a closed line of [u, v, z] spots, `aside` meters to the right and `down` meters below. */
function pipe(m, p, w, aside = 0, down = 0) {
  const n = p.length, rings = p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, r = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; return [[1, -1], [-1, -1], [-1, 1], [1, 1]].map(([e, f]) => P(q[0] + r[0] * (aside + e * w), q[1] + r[1] * (aside + e * w), q[2] - down + f * w)); });
  s.skin(m, [...rings, rings[0]], { cap: false });
}
const across = (p, i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; };
/** What shows from far away: one plain ribbon for the track with a few legs, because rails and posts are too thin to load with the city. */
const afar = shape(), sheet = (m, a, b, c, d) => { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [((b[2] - a[2]) / l) * 0.3, 0, (-(b[0] - a[0]) / l) * 0.3], back = (p) => p.map((v, i) => v + n[i]); afar.quad(m, a, b, c, d); afar.quad(m, back(d), back(c), back(b), back(a)); };
const ribbon = (p, m, leg) => { const q = p.filter((_, i) => i % 4 === 0); q.forEach(([u, v, z], i) => { const [a, b, c] = q[(i + 1) % q.length], g = land(u, v); sheet(m, P(u, v, z - 0.8), P(a, b, c - 0.8), P(a, b, c + 0.3), P(u, v, z + 0.3)); if (i % 2 === 0 && z > g + 4) { const d = hypot(a - u, b - v) || 1, e = [((a - u) / d) * 0.35, ((b - v) / d) * 0.35]; sheet(leg, P(u - e[0], v - e[1], g), P(u + e[0], v + e[1], g), P(u + e[0], v + e[1], z), P(u - e[0], v - e[1], z)); } }); };
/** Rails with a spine under them, ties between, and posts down to the ground. */
function steel(p, { rail, spine, post, every, thick = 0.22, gauge = 0.55, pipes = 0.09, back = 0.2 }) {
  ribbon(p, rail, post); for (const e of [-gauge, gauge]) pipe(rail, p, pipes, e); pipe(spine, p, back, 0, 0.55);
  p.forEach((q, i) => { const r = across(p, i); if (i % 2 === 0) s.bar(spine, P(q[0] - r[0] * gauge, q[1] - r[1] * gauge, q[2] - 0.12), P(q[0] + r[0] * gauge, q[1] + r[1] * gauge, q[2] - 0.12), 0.1);
    if (i % every || q[2] < 2.5) return; const g = land(q[0], q[1]) - 0.3; if (p.some((w) => w[2] < q[2] - 2 && hypot(w[0] - q[0], w[1] - q[1]) < 1.7)) return;
    s.bar(post, P(q[0], q[1], g), P(q[0], q[1], q[2] - 0.7), thick * 2); if (q[2] > 14) { const o = 3.2; s.bar(post, P(q[0] + r[0] * o, q[1] + r[1] * o, g), P(q[0], q[1], q[2] - 1), thick * 1.6); } });
}
/** Cars on the track, as small boxes in a row. */
const train = (p, from, cars, m, w = 1.3) => { for (let c = 0; c < cars; c++) { const i = (from + c) % p.length, a = p[i], b = p[(i + 1) % p.length], q = (t, h) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h); s.bar(m, q(0.08, 0.5), q(0.88, 0.5), w, 0.7); for (const t of [0.3, 0.68]) s.bar("paint #2b2f38", q(t, 0.8), q(t, 1.45), w * 0.75, 0.22); } };

/** Where on the track a train of `cars` stands most level, above the ground's own tracks. */
const level = (p, cars) => { const bump = (i) => { let most = 0; for (let j = 0; j < cars; j++) most = max(most, Math.abs(p[(i + j + 1) % p.length][2] - p[(i + j) % p.length][2])); return most; }; return p.map((q, i) => [bump(i) - q[2] / 1000, i]).sort((a, b) => a[0] - b[0])[0][1]; };

const monster = path(TRACKS.Monster, { "-1": 3, 2: 9, 3: 19, 4: 33 }), VIOLET = "paint #4a4760"; steel(monster, { rail: VIOLET, spine: VIOLET, post: "paint #6f7285", every: 5, thick: 0.4, gauge: 0.7, pipes: 0.14, back: 0.36 }); train(monster, 40, 7, "paint #7a2f6d", 2.4);
const mouse = path(TRACKS["Vilda Musen"], { "-1": 9, 0: 11.5, 1: 14.5, 2: 18.5 }, { step: 2, soft: 3 }); steel(mouse, { rail: TURQ, spine: TURQ, post: TURQ, every: 4, thick: 0.13 }); for (const i of [10, 60, 105]) train(mouse, i, 1, "paint #d9b13b", 1.2);
const broom = path(TRACKS.Kvasten, { 0: 5.5, 1: 10.5, 2: 17 }), DARK = "paint #a33a2f"; steel(broom, { rail: DARK, spine: DARK, post: WHITE, every: 3, thick: 0.17 }); train(broom, level(broom, 7), 7, "paint #4c6b45", 1.3);
steel(path(TRACKS.Nyckelpigan, { 2: 2.6 }), { rail: RED, spine: RED, post: WHITE, every: 3, thick: 0.1 });
{ // Twister, the wooden one: brown rails on a white forest of posts and braces.
  const p = path(TRACKS.Twister, { 0: 5, 1: 9, 2: 14 }, { step: 3.4, soft: 2, wave: (a) => 2 * sin(a * 9) }); ribbon(p, WHITE, WHITE); for (const e of [-0.65, 0.65]) pipe(BROWN, p, 0.16, e); for (const e of [-1.35, 1.35]) pipe(WHITE, p, 0.06, e, -0.7); train(p, level(p, 6), 6, "paint #b23a30", 1.4);
  const foot = (q, r, e) => { const u = q[0] + r[0] * e * 1.5, v = q[1] + r[1] * e * 1.5; return [u, v, land(u, v) - 0.3]; };
  p.forEach((q, i) => { const r = across(p, i); s.bar(BROWN, P(q[0] - r[0] * 1.4, q[1] - r[1] * 1.4, q[2] - 0.25), P(q[0] + r[0] * 1.4, q[1] + r[1] * 1.4, q[2] - 0.25), 0.14); const a = foot(q, r, -1), b = foot(q, r, 1), h = q[2] - 0.3; for (const c of [a, b]) s.bar(WHITE, P(...c), P(c[0], c[1], h), 0.2);
    for (let z = a[2] + 2.8, j = i; z < h - 0.6; z += 3.4, j++) { s.bar(WHITE, P(a[0], a[1], z), P(b[0], b[1], z), 0.11); s.bar(WHITE, ...(j % 2 ? [P(a[0], a[1], z), P(b[0], b[1], z - 3.2)] : [P(b[0], b[1], z), P(a[0], a[1], z - 3.2)]), 0.09); }
    const n = p[(i + 1) % p.length], w = foot(n, across(p, (i + 1) % p.length), 1); if (hypot(w[0] - b[0], w[1] - b[1]) < 5) for (let z = b[2] + 3.4; z < h - 0.4 && z < n[2] - 0.7; z += 3.4) s.bar(WHITE, P(b[0], b[1], z), P(w[0], w[1], i % 2 ? z : z - 3.2), 0.09); });
}
{ // Insane, where the seats spin along a track that folds down between tall violet legs.
  const f = front(local([1335.1, -287.7]), local([1366.2, -277]) ), L = f.long, g = land(...local([1351, -282])), LEG = "paint #6a5aa8", RAIL = "paint #e6e4ee", line = [], arc = (t, z, r, a0, a1, n = 9) => { for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; line.push([t + r * cos(a), z + r * sin(a)]); } };
  line.push([1.4, 4], [1.4, 27]); arc(5.4, 27, 4, 180, 80); line.push([14, 33.2]); arc(L - 5, 31.5, 4, 80, -90); line.push([14, 25.3]); arc(10, 22, 3.2, 90, 270); line.push([14, 18.9]); arc(L - 7, 15.6, 3.2, 90, -90); line.push([14, 11.6]); arc(11, 8.4, 3, 90, 270); arc(L - 7, 2.2, 3.2, 90, 20);
  for (const o of [-0.9, 0.9]) { f.band(RAIL, line.map(([t, z]) => [t, z + g]), 0.16, o - 0.12, o + 0.12); } line.forEach(([t, z], i) => { if (i % 2 === 0) s.bar(RAIL, f.at(t, z + g, -0.9), f.at(t, z + g, 0.9), 0.14); });
  for (const t of [4.5, L * 0.42, L - 6]) for (const e of [-1, 1]) { s.bar(LEG, f.at(t + (t > L / 2 ? 3 : -2), g - 0.4, e * 5), f.at(t, g + 35, e * 1.9), 0.8); if (e > 0) for (const z of [8, 17, 26, 34]) s.bar(LEG, f.at(t, g + z, -1.9 - (35 - z) * 0.088), f.at(t, g + z, 1.9 + (35 - z) * 0.088), 0.45); } for (const e of [-1, 1]) s.bar(LEG, f.at(4.5, g + 34.6, e * 1.9), f.at(L - 6, g + 34.6, e * 1.9), 0.55);
  for (const [t, z] of [[14, 33.2], [16, 18.9]]) for (const e of [-1, 1]) s.bar("paint #d9b13b", f.at(t, g + z - 0.9, e * 1.1), f.at(t, g + z + 0.9, e * 2.3), 1.5, 0.5);
}

// ---- The towers
/** A square mast of open steel, `w` meters wide. */
function mast(u, v, z0, z1, w, m, brace = m, step = w * 1.5) {
  afar.bar(m, P(u, v, z0), P(u, v, z1), w * 0.6); const h = w / 2, c = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [u + a, v + b]); for (const p of c) s.bar(m, P(...p, z0), P(...p, z1), w * 0.17);
  const n = max(2, round((z1 - z0) / step)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = c[j], b = c[(j + 1) % 4], z = z0 + i * d; s.bar(brace, P(...a, z + d), P(...b, z + d), w * 0.08); s.bar(brace, P(...((i + j) % 2 ? a : b), z), P(...((i + j) % 2 ? b : a), z + d), w * 0.07); }
}
const spot = (a, b) => { const p = local([a, b]); return [...p, land(...p)]; }, seats = (u, v, z, r, n, m) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; s.bar(m, P(u + r * cos(a), v + r * sin(a), z), P(u + r * cos(a), v + r * sin(a), z + 1.3), 0.55, 0.45); } };
{ // Eclipse, 121 meters: chairs on long lines round a white mast, with a golden globe and a pennant on top.
  const [u, v, g] = spot(1400.1, -358.5), t = 66; x.turned("stone #b9b4a8", u, v, [[g - 1, 11.2], [g + 0.5, 11.2]], 20); x.turned(WHITE, u, v, [[g + 0.5, 4], [g + 3.6, 4]], 12); x.turned("paint #44525c", u, v, [[g + 3.6, 5.2], [g + 3.9, 5.2], [g + 5.2, 2.2]], 12); mast(u, v, g + 0.4, g + 103, 2.6, WHITE, "metal #8b8a7e"); 
  x.turned(WHITE, u, v, [[t - 0.8, 2.3], [t + 0.8, 2.3]], 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (r, z, b = a) => P(u + r * cos(b), v + r * sin(b), z), b = ((i + 1) / 12) * 2 * PI; s.bar(WHITE, p(2, t + 1), p(8, t + 0.4), 0.22); s.bar(WHITE, p(2, t - 0.6), p(8, t + 0.2), 0.16); s.bar(BULB, p(8, t + 0.3), p(8, t + 0.3, b), 0.18); for (const e of [0, 0.12]) { s.bar(GREYS, p(8, t + 0.2, a + e), p(12.4, t - 8.6, a + e), 0.05); } s.bar(IRON, p(12.4, t - 9.2, a + 0.02), p(12.4, t - 9.2, a + 0.11), 0.5, 0.7); }
  x.turned(GOLD, u, v, [[g + 103, 2.2], [g + 103.6, 2.2], [g + 104, 1]], 12); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, l = Array.from({ length: 9 }, (_, j) => { const q = (-0.44 + (0.88 * j) / 8) * PI; return P(u + 3.1 * cos(q) * cos(a), v + 3.1 * cos(q) * sin(a), g + 107 + 3.3 * sin(q)); }); for (let j = 0; j < 8; j++) s.bar(GOLD, l[j], l[j + 1], 0.16); } x.turned(BULB, u, v, [[g + 105.6, 0.1], [g + 106.2, 0.9], [g + 107.6, 0.9], [g + 108.2, 0.1]], 10); x.turned(GOLD, u, v, [[g + 106.85, 3.2], [g + 107.15, 3.2]], 20);
  x.turned(GOLD, u, v, [[g + 110, 0.9], [g + 111, 0.5], [g + 112.4, 0.12]], 8); s.bar(GREYS, P(u, v, g + 112), P(u, v, g + 121), 0.16); s.bar("paint #2f5f9c", P(u + 0.1, v, g + 119.9), P(u + 3, v, g + 119.9), 0.05, 1.3); 
}
{ // Ikaros, 95 meters, with a golden sun.
  const [u, v, g] = spot(1348.3, -331), z = g + 91.4, f = front([u - 4, v - 0.2], [u + 4, v - 0.2]); x.tiers("stone #b9b4a8", [u - 4, u + 4, v - 4, v + 4], [[g - 1, 0], [g + 0.6, 0]]); mast(u, v, g + 0.5, g + 87.5, 2.5, "metal #a4925a", "metal #6d6f63"); x.turned(GOLD, u, v, [[g + 87.5, 2], [g + 88.2, 2], [g + 88.8, 0.8]], 12);
  for (const q of [f, front([u + 4, v + 0.2], [u - 4, v + 0.2])]) { x.disc(q, "lamp #f2c14b", 4, z, 1.95, 0.35, 20); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, r = i % 2 ? 2.9 : 3.6, w = 0.2, c = (b, d) => [4 + d * cos(b), z + d * sin(b)]; q.fan(GOLD, [c(a - w, 1.9), c(a, r), c(a + w, 1.9)].reverse(), 0.2); } } s.skin(GOLD, [[-0.35], [0.35]].map(([o]) => Array.from({ length: 20 }, (_, i) => { const a = (-i / 20) * 2 * PI; return P(u + 1.95 * cos(a), v + o, z + 1.95 * sin(a)); })), { cap: false });
  x.tiers("paint #d9b13b", [u - 2.4, u + 2.4, v - 2.4, v + 2.4], [[g + 38, 0], [g + 39, 0]]); seats(u, v, g + 38.6, 3, 12, IRON);
}
{ // Katapulten, 55 meters, half white and half yellow.
  const [u, v, g] = spot(1328.8, -343); mast(u, v, g - 0.5, g + 34, 2.1, "paint #d9b13b", "paint #c79c33"); x.tiers(WHITE, [u - 1.2, u + 1.2, v - 1.2, v + 1.2], [[g + 34, 0], [g + 46, 0]]); x.turned(WHITE, u, v, [[g + 45.5, 1.4], [g + 46.5, 2.5], [g + 48.6, 2.7], [g + 48.8, 2.1], [g + 49.3, 2.1]], 16); x.turned(BULB, u, v, [[g + 47.4, 2.68], [g + 47.7, 2.72]], 16); s.bar(GREYS, P(u, v, g + 49), P(u, v, g + 55), 0.18); x.tiers(RED, [u - 1.9, u + 1.9, v - 1.9, v + 1.9], [[g + 8.1, 0], [g + 9.2, 0]]); seats(u, v, g + 8.6, 2.4, 8, IRON);
}
{ // Fritt fall, 80 meters.
  const [u, v, g] = spot(1441.1, -326.7); mast(u, v, g - 0.5, g + 62, 1.9, WHITE, GREYS); x.tiers(WHITE, [u - 1.1, u + 1.1, v - 1.1, v + 1.1], [[g + 61, 0], [g + 65, 0]]); x.turned(WHITE, u, v, [[g + 64, 1.4], [g + 65, 2.6], [g + 67, 2.8], [g + 67.2, 2.1], [g + 67.8, 2.1], [g + 68.2, 0.4]], 16); x.turned(BULB, u, v, [[g + 65.8, 2.75], [g + 66.1, 2.8]], 16); s.bar(GREYS, P(u, v, g + 68), P(u, v, g + 80), 0.18); x.turned("paint #2f5f9c", u, v, [[g + 21, 2.4], [g + 22, 2.4]], 12); seats(u, v, g + 21.6, 2.8, 12, IRON);
}

// ---- Carousels
/** A striped tent from [height, radius] pairs, with a row of lamps along its edge. */
function tent(u, v, g, r, z, rise, a, b, n = 20) { const q = (i, d) => [u + d * cos((i / n) * 2 * PI), v + d * sin((i / n) * 2 * PI)]; for (let i = 0; i < n; i++) { const m = i % 2 ? a : b; s.tri(m, P(...q(i, r), g + z), P(...q(i + 1, r), g + z), P(u, v, g + z + rise)); s.quad(m, P(...q(i, r), g + z - 0.7), P(...q(i + 1, r), g + z - 0.7), P(...q(i + 1, r), g + z), P(...q(i, r), g + z)); s.bar(BULB, P(...q(i + 0.5, r + 0.02), g + z - 0.45), P(...q(i + 0.5, r + 0.02), g + z - 0.2), 0.2); } x.turned(CREAM, u, v, [[g + z - 0.68, 0.5], [g + z - 0.66, r - 0.05]], n, 0); x.turned(GOLD, u, v, [[g + z + rise - 0.1, 0.12], [g + z + rise + 0.3, 0.4], [g + z + rise + 0.7, 0.05]], 8); }
{ // Kättingflygaren, the chain carousel on its own pier.
  const [u, v, g] = spot(1297.2, -331.4); x.turned(DECK, u, v, [[g - 1.5, 5.6], [g + 0.7, 5.6]], 20); x.turned(CREAM, u, v, [[g + 0.7, 1.5], [g + 2, 1.5], [g + 2.3, 1.1], [g + 7, 1.1], [g + 8, 2.4], [g + 9, 5.8]], 16); tent(u, v, g, 6.1, 9.9, 1.7, CREAM, "paint #e2c67a", 24); x.turned(RED, u, v, [[g + 11.6, 0.9], [g + 12.5, 1.1], [g + 13, 0.2]], 8);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, o = i % 2 ? 5.6 : 4.6; s.bar(GREYS, P(u + o * cos(a), v + o * sin(a), g + 9.2), P(u + (o + 2.4) * cos(a), v + (o + 2.4) * sin(a), g + 4.7), 0.05); s.bar(i % 3 ? RED : "paint #2f5f9c", P(u + (o + 2.4) * cos(a), v + (o + 2.4) * sin(a), g + 3.9), P(u + (o + 2.4) * cos(a), v + (o + 2.4) * sin(a), g + 4.7), 0.5); }
}
for (const [a, b, r, z, rise, m] of [[1454.4, -263.7, 7.8, 4.6, 3, "paint #3d7f9c"], [1456.3, -220.3, 5.2, 4.4, 2.6, RED]]) { // The teacups and the circus carousel.
  const [u, v, g] = spot(a, b), cups = r > 6; x.turned(DECK, u, v, [[g - 0.8, r - 0.4], [g + 0.4, r - 0.4]], 20); tent(u, v, g, r, z, rise, m, CREAM); for (let i = 0; i < 10; i++) { const c = (i / 10) * 2 * PI, q = [u + (r - 0.5) * cos(c), v + (r - 0.5) * sin(c)]; s.bar(GOLD, P(...q, g + 0.3), P(...q, g + z - 0.66), 0.14); const w = [u + r * 0.6 * cos(c), v + r * 0.6 * sin(c)]; if (cups) x.turned(i % 2 ? RED : "paint #d9b13b", ...w, [[g + 0.4, 0.5], [g + 0.8, 1], [g + 1.4, 1.15]], 10); else { s.bar(GOLD, P(...w, g + 0.4), P(...w, g + z - 0.7), 0.08); s.bar(CREAM, P(w[0] - 0.7 * sin(c), w[1] + 0.7 * cos(c), g + 1.6), P(w[0] + 0.7 * sin(c), w[1] - 0.7 * cos(c), g + 1.6), 0.45, 0.6); } } x.turned(CREAM, u, v, [[g + 0.4, 0.8], [g + z - 0.7, 0.8]], 12);
}
{ // The flying elephants, going round on long arms.
  const [u, v, g] = spot(1479.1, -282.4); x.turned(DECK, u, v, [[g - 0.8, 8.1], [g + 0.3, 8.1]], 20); x.turned("paint #3d7f9c", u, v, [[g + 0.3, 1.5], [g + 2.4, 1.1], [g + 3.6, 1.4], [g + 4.6, 0.2]], 12); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, h = 1.6 + (i % 3) * 0.7, p = (r, z, e = 0) => P(u + r * cos(a) - e * sin(a), v + r * sin(a) + e * cos(a), g + z), E = "paint #8f9fae"; s.bar(WHITE, p(1.2, 2.2), p(5.6, h), 0.16); s.bar(E, p(6.2, h + 0.3, -0.9), p(6.2, h + 0.3, 0.7), 1, 1); s.bar(E, p(6.2, h + 0.6, 0.6), p(6.2, h + 0.6, 1.4), 0.75, 0.8); s.bar(E, p(6.2, h + 0.5, 1.4), p(6.2, h - 0.2, 1.8), 0.22); s.bar(RED, p(6.2, h + 0.8, -0.6), p(6.2, h + 0.8, 0.3), 1.04, 0.25); }
}
{ // The small Ferris wheel.
  const [u, v, g] = spot(1479, -297.2), r = 5, z = g + 6.4, n = 10, p = (i, o, q = r) => P(u + q * cos((i / n) * 2 * PI), v + o, z + q * sin((i / n) * 2 * PI)); for (const o of [-0.9, 0.9]) { for (let i = 0; i < n; i++) { s.bar(WHITE, p(i, o), p(i + 1, o), 0.14); s.bar(WHITE, p(i, o, 0.2), p(i, o), 0.1); } for (const e of [-1, 1]) s.bar(RED, P(u + e * 3, v + o * 1.6, g - 0.3), P(u, v + o * 1.3, z), 0.25); } s.bar(IRON, P(u, v - 1.4, z), P(u, v + 1.4, z), 0.3);
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, c = [u + r * cos(a), z + r * sin(a)], m = [RED, "paint #d9b13b", "paint #3d7f9c"][i % 3]; s.bar(m, P(c[0], v, c[1] - 1.4), P(c[0], v, c[1] - 0.6), 1.2, 1.2); x.turned(m, c[0], v, [[c[1] - 0.05, 0.9], [c[1] + 0.35, 0.1]], 8); s.bar(GREYS, P(c[0], v, c[1] - 0.6), P(c[0], v, c[1]), 0.1); }
}
{ // Lyktan, a small drop tower shaped like a lantern, 12 meters.
  const [u, v, g] = spot(1475.7, -262.5); x.turned("copper #3f6a5c", u, v, [[g - 0.4, 1], [g + 0.6, 0.6], [g + 9, 0.45]], 10); x.turned("copper #3f6a5c", u, v, [[g + 9, 1.3], [g + 9.3, 1.3]], 6); x.turned(BULB, u, v, [[g + 9.3, 0.9], [g + 10.8, 1.2]], 6); x.turned("copper #3f6a5c", u, v, [[g + 10.8, 1.5], [g + 11, 1.4], [g + 11.7, 0.3], [g + 12, 0.05]], 6); seats(u, v, g + 3, 1.2, 8, RED);
}
await k.save({ afar, id: "grona-lund", name: "Gröna Lund's rides", building: "w238784202", source: SELF, credit: "OpenCities, Gröna Lund drawn in code", houses: true, open: true, replaces: ["w1122922291", "w1122927971", "w1122930534", "w116067382", "w116336785", "w116336929", "w1122935083", "w240080461", "w240080462"],
  notes: "Drawn in code, and kept simple because the rides are recent. The tracks follow OpenStreetMap, and the towers' heights are from OpenStreetMap and Gröna Lund. The rest is estimated from openly licensed photos, listed in SOURCES.md. Jetline closed in 2023 and isn't drawn." });
