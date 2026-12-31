// The walls of Agra Fort: a high inner wall and a lower outer one with round bastions, the Amar Singh Gate and the Delhi Gate.
// The lines are OpenStreetMap's (agra-fort.json). The inner wall stands 70 ft (21 m) above the ground outside it
// (https://en.wikipedia.org/wiki/Agra_Fort). Both walls stand on the map's own ground, so build the place first, and run this again after its ground changes.
//   node --experimental-strip-types site/scripts/art/agra-fort.mjs places/in/agra
import { readFileSync } from "node:fs";
import { about, box, BUFF, CARVED, DARK, FLOOR, GREY, groundAt, grow, lift, mughal, ngon, put, RED, SHADE, sides, spotAt, WHITE } from "./agra-kit.mjs";

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math, folder = process.argv[2];
const lines = JSON.parse(readFileSync(new URL("./agra-fort.json", import.meta.url), "utf8")), HOME = [27.1795, 78.0211];
const STONE = "ashlar #b15f41", EDGE = "stone #9b4d33", PALE = "stone #bb7a57", TOPS = "stone #a46a4e", TILE = "stone #5f7f86", HOOD = "stone #c07a58";
const within = ([a, b, c, d]) => ([x, y]) => x > a && x < c && y > b && y < d, any = (...boxes) => { const t = boxes.map(within); return (q) => t.some((f) => f(q)); };

/** Tools for one model that stands at O, in meters from HOME. */
function site(O) {
const m = mughal(), { s } = m, AT = spotAt(HOME, O);
const ground = groundAt(folder, AT), here = ([x, y]) => [x - O[0], y - O[1]], up = (q) => ground(...q);

/** Splits long sides, so a wall follows the ground. */
const fine = (line, closed) => line.flatMap((a, i) => { const b = line[i + 1] ?? (closed ? line[0] : undefined); if (!b) return [a]; const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 7)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
const smooth = (list, closed, w) => list.map((_, i) => { let t = 0, n = 0; for (let k = -w; k <= w; k++) { const j = closed ? (i + k + list.length) % list.length : i + k; if (list[j] !== undefined) { t += list[j]; n++; } } return t / n; });

/** A wall along a line whose outside is on its right. `rise` gives its top at a point, from the ground outside and inside. `skip` leaves stretches out for a gate, `plain` those without battlements. */
function rampart(raw, { closed = true, thick = 2, rise, high, pitch, skip = () => false, plain = () => false, bands = [] }) {
  const line = fine(raw.map(here), closed), n = line.length, at = (i) => line[closed ? (i + n) % n : min(n - 1, max(0, i))];
  const out = line.map((q, i) => { const a = at(i - 1), b = at(i + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const wide = line.map((q, i) => { const go = (a) => { let x = 0, y = 0; for (let k = -a; k <= a; k++) { const [u, v] = out[closed ? (i + k + n) % n : min(n - 1, max(0, i + k))]; x += u; y += v; } const l = hypot(x, y) || 1; return [x / l, y / l]; }; return go(6); });
  const far = (i, d) => up([line[i][0] + wide[i][0] * d, line[i][1] + wide[i][1] * d]), outside = line.map((_, i) => min(...[2, 8, 14, 20, 26].map((d) => far(i, d)))), inside = line.map((_, i) => max(far(i, -4), far(i, -12)));
  const top = smooth(smooth(line.map((q, i) => rise(outside[i], inside[i], [q[0] + O[0], q[1] + O[1]])), closed, 5), closed, 4), foot = line.map((q, i) => min(up(q), far(i, 3), far(i, -3)) - 1.5), back = line.map((q, i) => [q[0] - out[i][0] * thick, q[1] - out[i][1] * thick]);
  const P = (q, y) => [q[0], y, -q[1]];
  let tally = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, a = line[i], b = line[j], mid = [(a[0] + b[0]) / 2 + O[0], (a[1] + b[1]) / 2 + O[1]];
    if (skip(mid)) continue;
    const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
    const f = sides([a, b])[0], h = L / 2, y = (u) => top[i] + ((top[j] - top[i]) * (u + h)) / L;
    // The foot leans out a little.
    const lean = (q, k, d) => [q[0] + out[k][0] * d, q[1] + out[k][1] * d], knee = [i, j].map((k) => foot[k] + (top[k] - foot[k]) * 0.45);
    s.quad(STONE, P(lean(a, i, 0.55), foot[i]), P(lean(b, j, 0.55), foot[j]), P(b, knee[1]), P(a, knee[0])); s.quad(STONE, P(a, knee[0]), P(b, knee[1]), P(b, top[j]), P(a, top[i]));
    s.quad(STONE, P(back[j], foot[j]), P(back[i], foot[i]), P(back[i], top[i] - 0.4), P(back[j], top[j] - 0.4)); s.quad(TOPS, P(a, top[i] - 0.4), P(b, top[j] - 0.4), P(back[j], top[j] - 0.4), P(back[i], top[i] - 0.4));
    for (const d of bands) { const band = (q, k, e, dy) => P(lean(q, k, e), top[k] - d + dy); s.quad(EDGE, band(a, i, 0.02, -0.12), band(b, j, 0.02, -0.12), band(b, j, 0.24, 0.05), band(a, i, 0.24, 0.05)); s.quad(PALE, band(a, i, 0.24, 0.05), band(b, j, 0.24, 0.05), band(b, j, 0.02, 0.3), band(a, i, 0.02, 0.3)); }
    if (plain(mid)) continue;
    const c = max(1, round(L / pitch)), step = L / c, w = step * 0.44;
    for (let k = 0; k < c; k++) {
      const u = -h + step * (k + 0.5), y0 = y(u) - 0.05;
      m.slab(STONE, f, [[u - w, y0], [u + w, y0], [u + w, y0 + high * 0.62], [u, y0 + high], [u - w, y0 + high * 0.62]], -0.55, 0);
      // Every other battlement has a small stone hood on brackets, with an opening under it to shoot down through.
      if (tally++ % 2) {
        const [w1, d1, a, b] = [0.55, 0.62, y0 + 0.1, y0 + high * 0.95], q = [[u - w1, a, 0], [u - w1, a, d1], [u + w1, a, d1], [u + w1, a, 0]].map((v) => f.at(...v)), tip = f.at(u, b, 0.02);
        for (let i = 0; i < 3; i++) s.tri(HOOD, q[i], q[i + 1], tip);
        m.block(EDGE, f, u - w1, u + w1, a - 0.14, a, 0, d1); for (const e of [-0.42, 0.42]) m.block(STONE, f, u + e - 0.12, u + e + 0.12, a - 0.95, a - 0.14, 0, 0.42); m.pane(SHADE, f, u - 0.28, u + 0.28, a - 1.15, a - 0.14, 0.04);
      } else m.pane(SHADE, f, u - 0.1, u + 0.1, y0 + high * 0.18, y0 + high * 0.55, 0.02);
    }
    if (L > 3 && top[i] - foot[i] > 9) { const u = 0, y0 = y(0) - 5.2; for (const e of [-1.2, 1.2]) m.pane(SHADE, f, u + e - 0.12, u + e + 0.12, y0 + 2.2, y0 + 3.2, 0.03); }
  }
  // Round bastions get a floor at the height of the wall walk.
  const src = raw.map(here), short = (i) => { const a = src[i], b = src[(i + 1) % src.length]; return hypot(b[0] - a[0], b[1] - a[1]) < 7.2; };
  for (let i = 0; i < src.length - (closed ? 0 : 1); i++) {
    if (!short(i) || (i && short(i - 1))) continue;
    let j = i; while (j - i < 40 && short(j % src.length) && (closed || j < src.length - 1)) j++;
    if (j - i < 6) continue;
    const arc = Array.from({ length: j - i + 1 }, (_, k) => src[(i + k) % src.length]), c = arc[arc.length >> 1], near = line.reduce((b, q, k) => (hypot(q[0] - c[0], q[1] - c[1]) < hypot(line[b][0] - c[0], line[b][1] - c[1]) ? k : b), 0);
    m.lid(TOPS, arc, top[near] - 0.42);
  }
  return { top: (q) => { const c = here(q), k = line.reduce((b, p, j) => (hypot(p[0] - c[0], p[1] - c[1]) < hypot(line[b][0] - c[0], line[b][1] - c[1]) ? j : b), 0); return top[k]; } };
}

/** A gate: a block with a pointed arch right through it. `turn` is the way it looks out, in degrees counterclockwise from east. */
const gates = [];
function gate([x, y], turn, w, d, h, { arch = [4, 6], frame = false, walk = true, door = false, panels = 0, blue = false, crown = true } = {}) {
  const [px, py] = here([x, y]), c = cos((turn * PI) / 180), e = sin((turn * PI) / 180), to = (a, b) => [px + a * c - b * e, py + a * e + b * c], plan = box(-d / 2, d / 2, -w / 2, w / 2).map((q) => to(...q)), y0 = up([px, py]), low = min(...plan.map(up)) - 2;
  for (const f of sides(plan)) {
    const H = y0 + h, holes = [];
    const long = f.out[0] * c + f.out[1] * e, way = long > 0.9 ? 1 : long < -0.9 ? -1 : 0;
    if (way) {
      const [aw, ah] = arch, rise = aw * 0.62, tall = frame ? { u0: -aw * 0.85, u1: aw * 0.85, y0: y0 - 0.3, y1: y0 + ah + 3.6, deep: 1.6, arch: true, rise: aw * 1.02, open: true, side: BUFF } : { u0: -aw / 2, u1: aw / 2, y0: y0 - 0.3, y1: y0 + ah, deep: 0.1, arch: true, rise, open: true };
      if (panels) for (const g of [-1, 1]) for (let k = 0; k < panels; k++) for (const [a, b] of [[1.2, 4.4], [5.2, 8.2]]) if (b < h - 1) holes.push(m.niche(f, g * (aw * 0.85 + 1.9 + k * 2.4), 1.55, y0 + a, y0 + b, { deep: 0.25, back: CARVED, frame: WHITE, line: 0.15 }));
      m.wall(STONE, f, -w / 2, w / 2, low, H, 0, [tall, ...holes]);
      if (frame) { m.wall(BUFF, f, tall.u0, tall.u1, y0 - 0.3, tall.y1, -1.6, [{ u0: -aw / 2, u1: aw / 2, y0: y0 - 0.3, y1: y0 + ah - 0.6, deep: 0.1, arch: true, rise, open: true }]); m.outline(PALE, f, 0, aw * 1.7 + 1.2, y0 + 0.2, y0 + ah + 4.4, 0.05, 0.25); }
      if (blue) m.pane(TILE, f, -w / 2 + 0.6, w / 2 - 0.6, H - 1.7, H - 1, 0.04);
      m.tunnel(DARK, f, -aw / 2, aw / 2, y0 - 0.3, y0 + ah - rise * 0.35, frame ? -1.6 : -0.1, -d / 2);
      if (door) m.pane("paint #4d3a2c", f, -aw / 2, aw / 2, y0 - 0.3, y0 + ah - rise * 0.3, -1.75);
      m.mould(EDGE, f, -w / 2, w / 2, [[0, H - 0.75], [0.35, H - 0.6], [0.35, H - 0.4], [0, H - 0.2]]);
    } else m.wall(STONE, f, -f.long / 2, f.long / 2, low, H, 0);
    if (crown) m.merlons(STONE, f, -f.long / 2, f.long / 2, H, { pitch: 1.5, high: 1.3, thick: 0.45 });
  }
  m.lid(TOPS, plan, y0 + h);
  if (walk) gates.push({ width: arch[0], height: round((y0 + arch[1]) * 10) / 10, ends: [d / 2 + 1.2, -d / 2 - 1.2].map((a) => { const q = to(a, 0); return spotAt(AT, q); }) });
  return { y0, to };
}
/** A round or eight-sided gate tower with bands of niches. */
function tower([x, y], r, h, { n = 24, kiosk = true, dome = "stone #6f5a4c" } = {}) {
  const c = here([x, y]), y0 = up(c), low = min(...ngon(r + 2, 8, c).map(up)) - 2, p = ngon(r, n, c);
  s.skin(STONE, [lift(grow(p, 0.7), low), lift(p, y0 + h * 0.45), lift(p, y0 + h)], { cap: false }); m.lid(TOPS, p, y0 + h);
  for (const a of [0.42, 0.68, 0.9]) m.ledge(EDGE, p, [[0, y0 + h * a - 0.2], [0.3, y0 + h * a], [0.3, y0 + h * a + 0.15], [0, y0 + h * a + 0.35]]);
  for (const [i, f] of sides(p).entries()) { if (n < 12 || i % 3 === 0) { for (const [a, b] of [[0.72, 0.86]]) { m.pane(SHADE, f, -0.65, 0.65, y0 + h * a, y0 + h * b, 0.04); m.outline(PALE, f, 0, 1.7, y0 + h * a - 0.2, y0 + h * b + 0.25, 0.05, 0.18); } } m.merlons(STONE, f, -f.long / 2, f.long / 2, y0 + h, { pitch: 1.4, high: 1.4, thick: 0.45 }); }
  if (kiosk) m.chhatri(...c, y0 + h, { r: r * 0.42, h: 2.9, rise: r * 0.4, stone: STONE, dome, eave: EDGE, out: 1.1, spike: 1.6, arches: true, parts: 24, post: 0.3, cover: 1 });
  return y0 + h;
}

return { m, AT, here, up, rampart, gate, tower, gates };
}

// The model of the gate stands at its own street, so people can walk in through its three arches.
{
const { m, AT, rampart, gate, tower, gates } = site([96, -334]);
// The way in from the south: the outer gate at the moat, the Amar Singh Gate, and the tall inner gate with its two round towers.
gate([84.3, -345], 240, 14.5, 6, 10.5, { arch: [4.2, 6.2] });
gate([110.6, -321.4], 194, 26, 11.5, 13.5, { arch: [4, 5.6], frame: true, panels: 2, blue: true });
rampart([[103, -311], [115, -306.5], [121, -305]], { closed: false, rise: (o, i) => max(o, i) + 13, high: 1.7, pitch: 2, bands: [1.2] });
rampart([[146, -300.8], [162, -298], [166, -324]], { closed: false, rise: (o, i) => max(o, i) + 13, high: 1.7, pitch: 2, bands: [1.2] });
gate([133.2, -303.2], 279.5, 14, 9, 15.5, { arch: [4.6, 6.5], frame: true, panels: 1 });
tower([122.6, -306.3], 4.6, 17); tower([144.2, -302.6], 4.6, 17);
await put(folder, m, {
  id: "amar-singh-gate", name: "Amar Singh Gate", building: "w311885062", at: AT, terrainFit: true, gates,
  notes: "The place of the three gates and the walls between them follow OpenStreetMap. Their sizes and heights are estimated from photos on Wikimedia Commons.",
});
}
{
const { m, AT, here, up, rampart, gate, tower } = site([0, 36]);
// The palaces stand on the river side of the inner wall, level with its top.
const river = within([200, -262, 275, 30]);
const inner = rampart(lines.inner, { rise: (o, i, q) => (river(q) ? i + 0.7 : max(o + 21, i + 1.6)), high: 1.9, pitch: 2.1, bands: [1.3, 8], thick: 2.4, plain: river, skip: any([102, -334, 111, -311], [-262, 66.5, -250, 113]) });
const outer = rampart(lines.outer, { rise: (o, i) => max(o + 10.5, min(i + 2.5, o + 13)), high: 1.7, pitch: 2.2, bands: [5.2], thick: 1.8, skip: any([77, -349, 91, -340]) });
rampart([...lines.outwork].reverse(), { closed: false, rise: (o, i) => max(o, i) + 6, high: 1.5, pitch: 2.2, thick: 1.5 });

// The Delhi Gate, also called Hathi Pol: two great towers with a domed kiosk each, on either side of a blind arch. The army keeps it closed.
const west = inner.top([-256, 60]);
gate([-254.5, 88.7], 177, 17, 9, west + 2.2 - up(here([-250.5, 88.7])), { arch: [5, 7.5], frame: true, panels: 1, walk: false, door: true, blue: true });
gate([-246, 88.4], 177, 49, 23.5, west - 0.4 - up(here([-243, 88.4])), { arch: [4.5, 7], walk: false, door: true, panels: 5 });
for (const q of [[-259.5, 75.2], [-258.6, 102.6]]) tower(q, 7.6, west + 5.5 - up(here(q)), { n: 8 });
for (const [x, y] of [[-251, 83], [-251, 94]]) { const c = here([x, y]); m.chhatri(...c, west + 2.2, { r: 1.2, h: 1.8, rise: 1.2, stone: STONE, dome: "stone #6f5a4c", eave: EDGE, sides: 4, out: 0.6 }); }

await put(folder, m, {
  id: "agra-fort", name: "Agra Fort", building: "w310318567", replaces: ["w490089675"], at: AT, hollow: true, terrainFit: true,
  notes: "The lines of the walls follow OpenStreetMap. The inner wall's top is 21 m (70 ft, https://en.wikipedia.org/wiki/Agra_Fort) above the ground outside it, or just above the ground inside where that is higher. The outer wall's 10.5 to 13 m, the hoods and battlements, the Delhi Gate and its towers are estimated from photos on Wikimedia Commons. The fort's palaces, mosques and Amar Singh Gate are models of their own.",
});
}
