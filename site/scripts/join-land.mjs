// Build-time reconciliation in meters east and north of each map's center.
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { insideOf, METERS } from "../../packages/opencities/src/builder/geo.mjs";

const MAX_HEIGHT = 8, SHORE = 2, BIN = 64;
const clamp = (n) => Math.max(0, Math.min(n, 1));
const smooth = (n) => { const t = clamp(n); return t * t * (3 - 2 * t); };
const depth = ([x, y], reach) => reach - Math.max(Math.abs(x), Math.abs(y));
const widthAt = (lat) => METERS * Math.cos(lat * Math.PI / 180);
function local([lat, lon]) {
  const east = widthAt(lat);
  return {
    to: ([a, b]) => [(b - lon) * east, (a - lat) * METERS],
    from: ([x, y]) => [lat + y / METERS, lon + x / east],
  };
}
const at = (map, p) => map.projection.from(p).map((n) => n.toFixed(5)).join(", ");
const boxesOverlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

function bounds(a, b, ra, rb) {
  const [x0, y0] = a.projection.to(b.projection.from([-rb, -rb]));
  const [x1, y1] = a.projection.to(b.projection.from([rb, rb]));
  return [Math.max(-ra, x0), Math.max(-ra, y0), Math.min(ra, x1), Math.min(ra, y1)];
}

/** Visit a narrow strip of grid cells along even a very long segment. */
function along(a, b, size, pad, visit) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const pieces = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / size));
  for (let i = 0; i < pieces; i++) {
    const x = a[0] + dx * i / pieces, y = a[1] + dy * i / pieces;
    const ex = x + dx / pieces, ey = y + dy / pieces;
    for (let c = Math.floor((Math.min(x, ex) - pad) / size); c <= Math.floor((Math.max(x, ex) + pad) / size); c++) {
      for (let r = Math.floor((Math.min(y, ey) - pad) / size); r <= Math.floor((Math.max(y, ey) + pad) / size); r++) visit(c, r);
    }
  }
}

function clearance(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function gridOf(hills, low) {
  const { half, across, steps } = hills, cell = 2 * half / (across - 1);
  let height = 0;
  const heights = Float64Array.from(steps, (step) => (height += step));
  const point = (col, row) => [col * cell - half, half - row * cell];
  const up = ([x, y]) => {
    const u = (x + half) / cell, v = (half - y) / cell;
    const i = Math.min(across - 2, Math.max(0, Math.floor(u))), j = Math.min(across - 2, Math.max(0, Math.floor(v)));
    const f = clamp(u - i), g = clamp(v - j), at = j * across + i;
    const a = heights[at], b = heights[at + 1], c = heights[at + across], d = heights[at + across + 1];
    // Keep the same triangle diagonal as the rendered ground.
    return low + (f + g <= 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g)) / 10;
  };
  return { half, across, cell, heights, point, up };
}

function guarded(map, grid) {
  const { cell, half, across, point } = grid;
  const weights = new Uint8Array(across * across).fill(255);
  const protect = (a, b, radius) => {
    const r = radius + cell * 1.42;
    along([a[0] + half, half - a[1]], [b[0] + half, half - b[1]], cell, r + cell, (c, j) => {
      if (c < 0 || j < 0 || c >= across || j >= across) return;
      const i = j * across + c;
      weights[i] = Math.min(weights[i], Math.round(255 * smooth((clearance(point(c, j), a, b) - r) / cell)));
    });
  };
  for (const [wide, ...road] of map.scene.decks ?? []) {
    if (wide < 2) continue; // Narrow entries are bridge cables.
    for (let i = 3; i < road.length; i += 3) {
      protect([road[i - 3] / 2, road[i - 2] / 2], [road[i] / 2, road[i + 1] / 2], wide / 2);
    }
  }
  const tunnels = map.scene.hills?.tunnels;
  const spans = tunnels ? tunnels.map(({ from, to, width }) => [[from[0], -from[1]], [to[0], -to[1]], width])
    : (map.tunnels ?? []).map(({ from, to, width }) => [map.projection.to(from), map.projection.to(to), width]);
  for (const [a, b, wide] of spans) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const dx = 75 * (b[0] - a[0]) / length, dy = 75 * (b[1] - a[1]) / length;
    protect([a[0] - dx, a[1] - dy], [b[0] + dx, b[1] + dy], wide / 2);
  }
  for (const [, x, y] of map.scene.peaks ?? []) protect([x / 2, y / 2], [x / 2, y / 2], cell);
  return weights;
}

function joinTerrain(a, b, thirdDepth, warnings) {
  if (!a.scene.hills || !b.scene.hills) {
    if (a.scene.hills || b.scene.hills) warnings.push(`${a.scene.hills ? b.id : a.id} has no surveyed height grid. Check height sources before matching terrain.`);
    return 0;
  }
  const grids = [a, b].map((m) => gridOf(m.scene.hills, zeroOf(m.scene.hills, m)));
  let total = 0, large = 0, highest = 0, worst;
  for (const [map, other, own, peer] of [[a, b, ...grids], [b, a, ...grids.toReversed()]]) {
    const { heights, point, across, cell, half } = own;
    const low = zeroOf(map.scene.hills, map), otherLow = zeroOf(other.scene.hills, other);
    const [left, bottom, right, top] = bounds(map, other, half, peer.half);
    const [cols, rows] = [[left + half, right + half], [half - top, half - bottom]].map(([lo, hi]) => [Math.ceil(lo / cell), Math.floor(hi / cell)]);
    const weights = guarded(map, own), next = heights.slice();
    let changed = 0;
    for (let j = rows[0]; j <= rows[1]; j++) for (let i = cols[0]; i <= cols[1]; i++) {
      const p = point(i, j), geo = map.projection.from(p), q = other.projection.to(geo);
      const d = depth(q, peer.half), k = j * across + i, third = thirdDepth(geo);
      if (d <= 0 || third >= 0) continue;
      const here = heights[k] / 10 + low, there = peer.up(q), jump = there - here, difference = Math.abs(jump);
      if (difference >= MAX_HEIGHT) {
        large++;
        if (difference > highest) [highest, worst] = [difference, at(map, p)];
        continue;
      }
      const fade = 2 * Math.max(cell, peer.cell);
      const influence = smooth(d / (d + Math.max(0, depth(p, half))));
      const floorHere = Math.min(low, here), floorThere = Math.min(otherLow, there);
      const target = Math.max(here + jump * influence, floorHere, floorThere);
      const change = (target - here) * smooth(d / fade) * smooth((MAX_HEIGHT - difference) / 4) * smooth(-third / fade) * weights[k] / 255;
      next[k] = Math.round(heights[k] + 10 * change);
      if (next[k] !== heights[k]) changed++;
    }
    if (changed) map.scene.hills.steps = Array.from(next, (height, i) => height - (next[i - 1] ?? 0));
    total += changed;
  }
  if (large) warnings.push(`Terrain differs by up to ${highest.toFixed(1)} m near ${worst} (${large} samples at least ${MAX_HEIGHT} m apart). Check the height surveys and datums there.`);
  return total;
}

const points = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i] / 2, ring[2 * i + 1] / 2]);
const box = (ring) => ring.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [Infinity, Infinity, -Infinity, -Infinity]);
const within = ([x, y], [a, b, c, d]) => x >= a && x <= c && y >= b && y <= d;
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));

function intersects(a, b, c, d) {
  const u = turn(a, b, c), v = turn(a, b, d), x = turn(c, d, a), y = turn(c, d, b);
  if (!u && within(c, box([a, b])) || !v && within(d, box([a, b])) || !x && within(a, box([c, d])) || !y && within(b, box([c, d]))) return true;
  return u * v < 0 && x * y < 0;
}

function shoreOf(map, shared) {
  const rings = ["water", "land", "islands"].flatMap((kind) => (map.scene[kind] ?? []).flatMap((source, index) => {
    const line = points(source), extent = box(line);
    const padded = [extent[0] - SHORE, extent[1] - SHORE, extent[2] + SHORE, extent[3] + SHORE];
    return boxesOverlap(padded, shared) ? [{ kind, index, line, original: line.slice() }] : [];
  }));
  const corners = new Map(), edges = new Map();
  const add = (index, item, c, r) => {
    const key = `${c},${r}`;
    if (!index.has(key)) index.set(key, new Set());
    index.get(key).add(item);
  };
  for (const ring of rings) ring.line.forEach((p, i) => {
    const edge = { ring, i, j: (i + 1) % ring.line.length };
    add(corners, edge, Math.floor(p[0] / BIN), Math.floor(p[1] / BIN));
    along(p, ring.line[edge.j], BIN, 2 * SHORE, (c, r) => add(edges, edge, c, r));
  });
  return { rings, corners, edges };
}

function matches(p, q, r, shore, kind) {
  let match, distance = SHORE;
  along(p, p, BIN, SHORE, (i, j) => {
    for (const edge of shore.corners.get(`${i},${j}`) ?? []) {
      const { ring, i: k } = edge;
      if (ring.kind !== kind) continue;
      const peer = ring.original[k], away = Math.hypot(p[0] - peer[0], p[1] - peer[1]);
      if (away >= distance) continue;
      const prev = ring.original.at(k - 1), next = ring.original[edge.j];
      const parallel = (a, b) => {
        const dx = a[0] - p[0], dy = a[1] - p[1], ex = b[0] - peer[0], ey = b[1] - peer[1];
        return dx * ex + dy * ey >= 0.8 * Math.hypot(dx, dy) * Math.hypot(ex, ey);
      };
      if (parallel(q, prev) && parallel(r, next)) [match, distance] = [peer, away];
    }
  });
  return match;
}

function canMove(ring, i, next, edges) {
  const { line } = ring, prev = (i + line.length - 1) % line.length, after = (i + 1) % line.length;
  if (same(line[prev], next) || same(line[after], next)) return false;
  const beforeTurn = turn(line[prev], line[i], line[after]), afterTurn = turn(line[prev], next, line[after]);
  if (beforeTurn * afterTurn < 0 || !afterTurn && (line.length === 3 || !within(next, box([line[prev], line[after]])))) return false;
  for (const index of [prev, after]) {
    const end = line[index];
    const nearby = new Set();
    along(next, end, BIN, SHORE, (c, r) => { for (const edge of edges.get(`${c},${r}`) ?? []) nearby.add(edge); });
    for (const edge of nearby) {
      const a = edge.ring.line[edge.i], b = edge.ring.line[edge.j];
      if (edge.ring === ring && [edge.i, edge.j].some((j) => j === i || j === index)) continue;
      if (intersects(next, end, a, b) !== intersects(line[i], end, a, b)) return false;
    }
  }
  return true;
}

function joinShores(a, b, shared, thirdDepth) {
  const shores = [shoreOf(a, shared), shoreOf(b, bounds(b, a, b.reach, a.reach))];
  let changed = 0;
  for (const [map, other, own, peer] of [[a, b, ...shores], [b, a, ...shores.toReversed()]]) {
    for (const ring of own.rings) {
      let adjusted = false;
      ring.original.forEach((p, i) => {
        const geo = map.projection.from(p), q = other.projection.to(geo);
        const near = depth(p, map.reach), far = depth(q, other.reach);
        if (near < SHORE || far < SHORE || thirdDepth(geo) >= -SHORE) return;
        const before = ring.original.at(i - 1), after = ring.original[(i + 1) % ring.line.length];
        const match = matches(q, other.projection.to(map.projection.from(before)), other.projection.to(map.projection.from(after)), peer, ring.kind);
        if (!match) return;
        const matched = map.projection.to(other.projection.from(match));
        const middle = [(p[0] + matched[0]) / 2, (p[1] + matched[1]) / 2];
        const advantage = depth(other.projection.to(map.projection.from(middle)), other.reach) - depth(middle, map.reach);
        // Prefer the source further in from the edge at the matched spot. Keep the first map at a tie.
        if (advantage < -0.01 || Math.abs(advantage) <= 0.01 && map === a) return;
        const next = matched.map((v) => Math.round(2 * v) / 2);
        if (same(p, next) || Math.hypot(next[0] - p[0], next[1] - p[1]) > SHORE || !canMove(ring, i, next, own.edges)) return;
        ring.line[i] = next;
        adjusted = true;
      });
      if (adjusted) {
        map.scene[ring.kind][ring.index] = ring.line.flatMap(([x, y]) => [x * 2, y * 2]);
        changed++;
      }
    }
  }
  return changed;
}

function waterAt(scene) {
  const of = (kind) => (scene[kind] ?? []).map((ring) => {
    const line = points(ring), extent = box(line), inside = insideOf(line);
    return (p) => within(p, extent) && inside(p);
  });
  const land = scene.inland ? [] : of("land"), water = of("water"), islands = of("islands");
  const wet = (p) => (water.some((inside) => inside(p)) || land.length > 0 && !land.some((inside) => inside(p))) && !islands.some((inside) => inside(p));
  return { wet, hasWater: land.length > 0 || water.length > 0 };
}

function checkWater(a, b, [left, bottom, right, top], thirdDepth, warnings) {
  const one = waterAt(a.scene), other = waterAt(b.scene), size = 49;
  let differs = 0, sampled = 0, first;
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
    const p = [left + (right - left) * (i + 0.5) / size, bottom + (top - bottom) * (j + 0.5) / size];
    const geo = a.projection.from(p);
    if (thirdDepth(geo) >= 0) continue;
    sampled++;
    if (one.wet(p) !== other.wet(b.projection.to(geo))) {
      differs++;
      first ??= at(a, p);
    }
  }
  if (!differs) return;
  if (!one.hasWater || !other.hasWater) warnings.push(`${one.hasWater ? b.id : a.id} is missing water geometry near ${first}. Check the map extract for water or coastline.`);
  else if (differs >= 3) warnings.push(`Water and shoreline still differ near ${first} (${differs} of ${sampled} samples). Check the water and coastline coverage in both map extracts.`);
}

/** Adjust in-memory scenes only. Counts represent changed height samples and changed outline rings. */
export function joinLand(first, second) {
  const [a, b] = [first, second].map((map) => ({ ...map, projection: local(map.center) }));
  const result = { terrain: 0, water: 0, warnings: [] }, shared = bounds(a, b, a.reach, b.reach);
  if (shared[0] >= shared[2] || shared[1] >= shared[3]) return result;
  const thirds = [...(a.others ?? []), ...(b.others ?? [])].map(({ center, reach }) => ({ reach, to: local(center).to }));
  const thirdDepth = (geo) => thirds.reduce((nearest, third) => Math.max(nearest, depth(third.to(geo), third.reach)), -Infinity);
  result.terrain = joinTerrain(a, b, thirdDepth, result.warnings);
  result.water = joinShores(a, b, shared, thirdDepth);
  checkWater(a, b, shared, thirdDepth, result.warnings);
  return result;
}
