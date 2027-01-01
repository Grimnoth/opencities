// Draws the small houses of a very dense city as low blocks, because there are far more of them than a phone can draw one by one.
import { area, boxOf, inside, middle, simplify, tidy } from "./geo.mjs";

/** Half meters. Streets are marked on squares this wide. */
const STREET = 8, CELL = 5;
/** How far, in squares, an outline may stray from the houses. Every corner it saves is one the viewer doesn't have to keep. */
const LOOSE = 1.6;
/** Meters the ground may climb under one block. A longer one would be buried at one end and hang in the air at the other. */
const CLIMB = 5;
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/** The direction most walls run, from 0 to a quarter turn. */
export function grain(rings) {
  let x = 0, y = 0;
  for (const r of rings) r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length], long = Math.hypot(c - a, d - b), turn = Math.atan2(d - b, c - a) * 4; x += Math.cos(turn) * long; y += Math.sin(turn) * long; });
  return Math.atan2(y, x) / 4;
}

/** Numbers every piece of ground between the streets. Lines and `h` are in half meters. */
export function betweenStreets(lines, h) {
  const n = Math.ceil((2 * h) / STREET) + 1, land = new Int32Array(n * n), at = (v) => Math.floor((v + h) / STREET);
  for (const l of lines) for (let i = 0; i + 1 < l.length; i++) {
    const [[a, b], [c, d]] = [l[i], l[i + 1]], steps = Math.ceil((Math.hypot(c - a, d - b) / STREET) * 3) || 1;
    for (let s = 0; s <= steps; s++) { const x = at(a + ((c - a) * s) / steps), y = at(b + ((d - b) * s) / steps); if (x >= 0 && y >= 0 && x < n && y < n) land[y * n + x] = -1; }
  }
  let next = 0;
  const stack = [];
  for (let start = 0; start < land.length; start++) {
    if (land[start]) continue;
    next++;
    stack.push(start); land[start] = next;
    while (stack.length) {
      const k = stack.pop(), x = k % n;
      for (const [q, ok] of [[k - 1, x > 0], [k + 1, x < n - 1], [k - n, k >= n], [k + n, k < n * (n - 1)]]) if (ok && !land[q]) { land[q] = next; stack.push(q); }
    }
  }
  /** The piece a point is on, or -1 on a street. */
  return ([x, y]) => { const i = at(x), j = at(y); return i < 0 || j < 0 || i >= n || j >= n ? -1 : land[j * n + i]; };
}

/** One outline around houses that stand close together, square to their walls. `free` says where it may fill a gap. With `square`, a small block keeps at least four corners, where cutting them would leave a triangle or nothing. `gap` is how many squares of ground on each side of two houses it may close. */
export function outlineOf(rings, free = () => true, square = false, gap = 1) {
  const rim = gap + 1;
  const turn = grain(rings), c = Math.cos(turn), s = Math.sin(turn), to = ([x, y]) => [x * c + y * s, y * c - x * s], from = ([x, y]) => [Math.round(x * c - y * s), Math.round(x * s + y * c)];
  const turned = rings.map((r) => r.map(to)), [x0, y0, x1, y1] = boxOf(turned.flat()), w = Math.ceil((x1 - x0) / CELL) + 2 * rim + 1, t = Math.ceil((y1 - y0) / CELL) + 2 * rim + 1, spot = (i, j) => [x0 + (i - rim + 0.5) * CELL, y0 + (j - rim + 0.5) * CELL];
  const solid = new Uint8Array(w * t);
  for (const r of turned) { const [a, b, d, e] = boxOf(r); for (let j = Math.max(rim, Math.floor((b - y0) / CELL) + rim - 1); j <= (e - y0) / CELL + rim; j++) for (let i = Math.max(rim, Math.floor((a - x0) / CELL) + rim - 1); i <= (d - x0) / CELL + rim; i++) if (inside(spot(i, j), r)) solid[j * w + i] = 1; }
  // Grow and shrink again, which closes narrow gaps and nothing else.
  let wide = solid;
  for (let n = 0; n < gap; n++) { const last = wide; wide = new Uint8Array(last); for (let j = 1; j < t - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; if (!last[k] && (last[k - 1] || last[k + 1] || last[k - w] || last[k + w]) && free(from(spot(i, j)))) wide[k] = 1; } }
  let full = wide;
  for (let n = 0; n < gap; n++) { const last = full; full = new Uint8Array(solid); for (let j = 1; j < t - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; if (last[k] && last[k - 1] && last[k + 1] && last[k - w] && last[k + w]) full[k] = 1; } }
  // Walk around the edge with the inside on the left.
  const edges = new Map(), add = (a, b, c, d) => { const k = b * w + a; (edges.get(k) ?? edges.set(k, []).get(k)).push(d * w + c); };
  for (let j = 1; j < t; j++) for (let i = 1; i < w; i++) if (full[j * w + i]) { if (!full[(j - 1) * w + i]) add(i, j, i + 1, j); if (!full[j * w + i + 1]) add(i + 1, j, i + 1, j + 1); if (!full[(j + 1) * w + i]) add(i + 1, j + 1, i, j + 1); if (!full[j * w + i - 1]) add(i, j + 1, i, j); }
  const out = [];
  for (const first of edges.keys()) while (edges.get(first)?.length) {
    const ring = [];
    for (let k = first; ;) { const next = edges.get(k)?.pop(); if (next === undefined) break; ring.push([k % w, Math.floor(k / w)]); k = next; if (k === first) break; }
    const corners = ring.filter((p, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length]; return (b[0] - a[0]) * (p[1] - a[1]) !== (b[1] - a[1]) * (p[0] - a[0]); });
    // Courtyards run the other way around, and are left out.
    if (corners.length < 4 || area(corners) <= 0) continue;
    let far = 0;
    corners.forEach((p, i) => { if (Math.hypot(p[0] - corners[0][0], p[1] - corners[0][1]) > Math.hypot(corners[far][0] - corners[0][0], corners[far][1] - corners[0][1])) far = i; });
    const cut = (loose) => [...simplify(corners.slice(0, far + 1), loose).slice(0, -1), ...simplify([...corners.slice(far), corners[0]], loose).slice(0, -1)];
    let even = cut(LOOSE);
    if (square) for (let loose = LOOSE; even.length < 4 && loose > 0.1; ) even = cut((loose /= 1.5));
    const r = tidy(even.map(([i, j]) => from([x0 + (i - rim) * CELL, y0 + (j - rim) * CELL])));
    if (r && area(r) >= 25) out.push(r);
  }
  return out;
}

/** Joins small buildings into about `wanted` blocks that never cross a street, and that are smaller on a steep hill, where `up` gives the ground's height. Each stands as high as the middle one of its houses. */
export function mergeHouses(houses, lines, h, wanted, up = null, square = false, gap = 1) {
  const piece = betweenStreets(lines, h), groups = new Map(), out = [], most = Math.max(4, Math.ceil((houses.length / wanted) * 1.5));
  for (const b of houses) {
    const c = middle(b.ring), k = [c, ...b.ring].map(piece).find((v) => v > 0) ?? -1;
    (groups.get(k) ?? groups.set(k, []).get(k)).push({ ...b, c, z: up ? up(c) : 0 });
  }
  const split = (list, k) => {
    const turn = grain(list.map((b) => b.ring)), u = [Math.cos(turn), Math.sin(turn)], along = [(b) => b.c[0] * u[0] + b.c[1] * u[1], (b) => b.c[1] * u[0] - b.c[0] * u[1]], spans = along.map((f) => { const v = list.map(f); return v.reduce((a, b) => Math.max(a, b), -Infinity) - v.reduce((a, b) => Math.min(a, b), Infinity); });
    const low = list.reduce((a, b) => Math.min(a, b.z), Infinity), climb = list.reduce((a, b) => Math.max(a, b.z), -Infinity) - low;
    if (list.length > 1 && (list.length > most || Math.max(...spans) > 130 || climb > CLIMB)) {
      const f = climb > CLIMB && list.length <= most ? (b) => b.z : along[spans[0] >= spans[1] ? 0 : 1], sorted = [...list].sort((a, b) => f(a) - f(b)), half = sorted.length >> 1;
      split(sorted.slice(0, half), k); split(sorted.slice(half), k);
      return;
    }
    const height = median(list.map((b) => b.height));
    if (list.length === 1) out.push({ ring: list[0].ring, height, houses: 1 });
    else for (const ring of outlineOf(list.map((b) => b.ring), (q) => piece(q) === k, square, gap)) out.push({ ring, height, houses: list.length });
  };
  for (const [k, list] of groups) split(list, k);
  return out;
}

const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
/** Whether two walls of an outline cross each other. */
const crossed = (r) => r.some((a, i) => { const b = r[(i + 1) % r.length]; for (let j = i + 2; j < r.length; j++) { if (!i && j === r.length - 1) continue; const c = r[j], d = r[(j + 1) % r.length]; if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0) return true; } return false; });

/** A rectangle over the same ground as an outline, or undefined where the outline fills less than `full` of the smallest rectangle around it. It is as large as the outline, so it reaches no farther into a street than a corner of it. */
export function squared(ring, full) {
  const whole = Math.abs(area(ring)); let best;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!long) return;
    const c = (b[0] - a[0]) / long, d = (b[1] - a[1]) / long, along = ring.map(([x, y]) => x * c + y * d), over = ring.map(([x, y]) => y * c - x * d);
    const [w, e, n, o] = [Math.min(...along), Math.max(...along), Math.min(...over), Math.max(...over)], size = (e - w) * (o - n);
    if (!best || size < best.size) best = { size, c, d, w, e, n, o };
  });
  if (!best) return undefined;
  const { c, d, w, e, n, o } = best, fills = whole / Math.abs(area([[w, n], [e, n], [e, o], [w, o]])), less = Math.sqrt(fills);
  if (!(fills >= full)) return undefined;
  const x = (w + e) / 2, y = (n + o) / 2, i = ((e - w) / 2) * less, j = ((o - n) / 2) * less;
  const box = [[x - i, y - j], [x + i, y - j], [x + i, y + j], [x - i, y + j]].map(([p, q]) => [p * c - q * d, p * d + q * c]);
  return Math.sign(area(box)) === Math.sign(area(ring)) ? box : box.reverse();
}

const whole = (ring) => ring.map((p) => p.map((v) => Math.round(v / 2) * 2));
/** The same blocks with fewer corners, for a city that would take too much graphics memory. An outline may stray another `stray` meters, as long as it keeps about the same ground and never crosses itself, and a block smaller than `least` square meters goes. Houses that keep their true walls have a `from` and stay as they are. With `box`, an outline that fills that share of a rectangle becomes one, and corners lie on whole meters and blocks follow their neighbors, which takes less to download. */
export function lighter(blocks, { stray, least, box }) {
  const strip = (b) => Math.floor(b.ring[0][1] / 1000);
  return (box ? [...blocks].sort((a, b) => strip(a) - strip(b) || a.ring[0][0] - b.ring[0][0]) : blocks).flatMap((b) => {
    if (b.from) return [b];
    if (Math.abs(area(b.ring)) < least) return [];
    const r = b.ring, far = r.reduce((f, p, i) => (Math.hypot(p[0] - r[0][0], p[1] - r[0][1]) > Math.hypot(r[f][0] - r[0][0], r[f][1] - r[0][1]) ? i : f), 0);
    if (r.length < 5) return [b];
    const plain = box && squared(r, box); if (plain) return [{ ...b, ring: whole(plain) }];
    if (r.length < 6) return [b];
    // A winding outline can cross itself when it gets plainer, so it then strays less, or stays as it was.
    for (const off of [stray * 2, stray, stray / 2]) {
      const ring = [...simplify(r.slice(0, far + 1), off).slice(0, -1), ...simplify([...r.slice(far), r[0]], off).slice(0, -1)];
      if (ring.length > 3 && Math.abs(area(ring) / area(r) - 1) < 0.25 && !crossed(ring)) return [{ ...b, ring: box ? whole(ring) : ring }];
    }
    return [b];
  });
}
