// The towers, cables and trusses of famous bridges. How high every road is comes from roads.mjs.
import { finerOf } from "../engine/fine.ts";
import { project } from "./geo.mjs";

/** The ground's height in meters at a point in half meters. Matches how the viewer reads the same grid. */
export function groundFrom(hills, drawn = false) {
  if (!hills) return () => 0;
  const { half, across, steps } = hills, up = new Float32Array(steps.length), cell = (2 * half) / (across - 1);
  steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
  const finer = finerOf(hills, up), n = hills.fine?.across ?? 1, mix = (list, k, row, u, v) => {
    const [a, b, d, e] = [list[k], list[k + 1], list[k + row], list[k + row + 1]];
    if (drawn) return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
    return (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
  };
  return ([x, y]) => {
    const c = Math.min(across - 1.001, Math.max(0, (x / 2 + half) / cell)), r = Math.min(across - 1.001, Math.max(0, (half - y / 2) / cell)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * across + i;
    const own = finer.get(k);
    if (!own) return mix(up, k, across, u, v);
    const a = Math.min(n - 1, Math.floor(u * n)), b = Math.min(n - 1, Math.floor(v * n));
    return mix(own, b * (n + 1) + a, n + 1, u * n - a, v * n - b);
  };
}

/** Where somebody has written down a road's height over the water, for points in meters. */
export const knownBridges = (bridges, p) => bridges.map((b) => {
  if (b.along) {
    const line = b.along.map(([lat, lon]) => p.to({ lat, lon }));
    return { height: b.deck, whole: b.whole, near: ([u, v]) => line.slice(1).some(([c, d], i) => { const [a, e] = line[i], dx = c - a, dy = d - e, t = Math.max(0, Math.min(1, ((u * 2 - a) * dx + (v * 2 - e) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a + dx * t - u * 2, e + dy * t - v * 2) < b.width + 20; }) };
  }
  const spots = (b.towers.length > 1 ? b.towers.map((t) => t.at) : b.ends).map(([lat, lon]) => p.to({ lat, lon })), [q, r] = [spots[0], spots.at(-1)], long = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
  return { height: b.deck, whole: b.whole, near: ([u, v]) => { const x = u * 2, y = v * 2, t = ((x - q[0]) * (r[0] - q[0]) + (y - q[1]) * (r[1] - q[1])) / long ** 2; return t >= 0 && t <= 1 && Math.abs((x - q[0]) * (r[1] - q[1]) - (y - q[1]) * (r[0] - q[0])) / long < b.width + 20; } };
});

/**
 * A bridge hung from its towers, or from its only one, by straight cables. Each tower's legs lean together and join below its tip, or stand upright with bars between them where `crossbars` says how high those are.
 * `meet` is how high leaning legs join, and `attach` how high the lowest and the highest cable are fixed to a tower. `cables` says how far each row of cables is from the middle of the road.
 */
function shapeStayed(b, center, heightAt) {
  const { to } = project(center), beams = [], n1 = (v) => Math.round(v * 10) / 10, half = b.width / 2, count = b.stays ?? 12, rows = b.cables ?? [-half, half];
  const beam = (color, thick, [x, y], z, [u, v], w) => beams.push([color, thick, n1(x), n1(y), n1(z * 2), n1(u), n1(v), n1(w * 2)]);
  const stops = [b.ends[0], ...b.towers.map((t) => t.at), b.ends[1]].map(([lat, lon]) => to({ lat, lon })), first = stops[1], last = b.towers.length > 1 ? stops.at(-2) : stops[2], long = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1;
  const go = [(last[0] - first[0]) / long, (last[1] - first[1]) / long], along = (p) => (p[0] - first[0]) * go[0] + (p[1] - first[1]) * go[1];
  // The road may slope, so its height runs straight through the towers' own. With one tower, it is the drawn road's.
  const z0 = b.towers[0].deck ?? b.deck, z1 = b.towers.at(-1).deck ?? b.deck, spot = (s, m) => [first[0] + go[0] * s - go[1] * m * 2, first[1] + go[1] * s + go[0] * m * 2], road = (s) => (b.towers.length > 1 ? z0 + ((z1 - z0) * s) / long : (heightAt(spot(s, 0), 120) ?? z0));
  b.towers.forEach((t, i) => {
    const s = along(stops[i + 1]), deck = road(s), meet = b.meet ?? deck + (t.top - deck) * 0.72, foot = b.towerWidth ? b.towerWidth / 2 : half + 5, thick = b.legThickness, tint = b.towerColor ?? b.color;
    // How far a leg is from the middle at some height.
    const leg = (z) => Math.max(0, (foot * (meet - z)) / (meet - deck));
    // With no legs, the towers are buildings of the map.
    if (b.mast) {
      // One tapering pole between two roads, in short pieces because each piece has one thickness.
      const { base, tip, metalFrom = t.top, metal = tint } = b.mast, n = 14;
      for (let k = 0; k < n; k++) { const [low, high] = [k, k + 1].map((v) => (t.top * v) / n), round = base + (tip - base) * Math.min(1, ((k + 0.5) / n) * 1.15); beam((low + high) / 2 >= metalFrom ? metal : tint, round, spot(s, 0), k ? low : -2, spot(s, 0), high); }
    } else if (b.crossbars) {
      for (const m of [-1, 1]) beam(tint, thick ?? 1.9, spot(s, m * foot), -2, spot(s, m * foot), t.top);
      for (const z of b.crossbars) beam(tint, (thick ?? 1.9) * 0.8, spot(s, -foot), z, spot(s, foot), z);
    } else if (b.legs !== 0) {
      for (const m of [-1, 1]) { beam(tint, thick ?? 1.7, spot(s, m * (foot - 3)), -2, spot(s, m * foot), deck); beam(tint, thick ?? 1.7, spot(s, m * foot), deck, spot(s, 0), meet); }
      beam(tint, thick ?? 1.9, spot(s, 0), meet - 2, spot(s, 0), t.top);
      beam(tint, 1.2, spot(s, -foot), deck - 3, spot(s, foot), deck - 3);
    }
    for (const side of [i, i + 2]) {
      const end = along(stops[side]), outer = side === 0 || side === stops.length - 1, reach = outer ? end - s : (end - s) * 0.47;
      for (let k = 1; k <= count; k++) {
        const at = s + reach * (0.12 + (0.88 * k) / count), high = b.attach ? b.attach[0] + ((b.attach[1] - b.attach[0]) * (k - 1)) / Math.max(1, count - 1) : deck + (t.top - deck) * (b.mast ? 0.46 + (0.48 * k) / count : 0.3 + (0.55 * k) / count);
        for (const m of outer && b.backStays === "middle" ? [0] : rows) beam(b.color, b.cableThickness ?? 0.16, spot(at, m), road(at), spot(s, b.mast ? 0 : Math.sign(m) * (b.legs === 0 ? Math.min(Math.abs(m), foot) : b.crossbars ? foot : leg(high))), high);
      }
    }
  });
  return { beams, cables: [] };
}

/** A steel arch over the road, with a stone tower on each side of the road at both ends. Its two ribs are trusses, joined across the top, and the road hangs from them. */
function shapeArch(b, center) {
  const { to } = project(center), beams = [], n1 = (v) => Math.round(v * 10) / 10, a = b.arch, half = a.apart / 2;
  const beam = (color, thick, [x, y], z, [u, v], w) => beams.push([color, thick, n1(x), n1(y), n1(z * 2), n1(u), n1(v), n1(w * 2)]);
  const [first, last] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1, side = [-(last[1] - first[1]) / long, (last[0] - first[0]) / long];
  const move = (p, m) => [p[0] + side[0] * m * 2, p[1] + side[1] * m * 2], spot = (t, m) => move([first[0] + (last[0] - first[0]) * t, first[1] + (last[1] - first[1]) * t], m);
  // An even number of panels, so that the slanted bars mirror each other about the middle.
  const n = 2 * Math.round((a.panels ?? 20) / 2), rise = (t) => 4 * t * (1 - t);
  const low = (t) => a.foot + (a.top - a.thick - a.foot) * rise(t), high = (t) => a.foot + a.endThick + (a.top - a.foot - a.endThick) * rise(t);
  const tint = b.towerColor ?? b.color, thick = b.legThickness ?? 4, wide = b.towerWidth ?? b.width + thick * 2;
  for (const t of b.towers) for (const m of [-wide / 2, wide / 2]) { const p = move(to({ lat: t.at[0], lon: t.at[1] }), m); beam(tint, thick, p, -2, p, t.top); }
  for (const m of [-half, half]) for (let k = 0; k <= n; k++) {
    const t = k / n, p = spot(t, m);
    beam(b.color, 0.5, p, low(t), p, high(t));
    if (low(t) > b.deck + 1) beam(b.color, 0.3, p, b.deck, p, low(t));
    if (k === n) continue;
    const u = (k + 1) / n, q = spot(u, m);
    beam(b.color, 1, p, low(t), q, low(u));
    beam(b.color, 0.9, p, high(t), q, high(u));
    if (k < n / 2) beam(b.color, 0.5, p, high(t), q, low(u)); else beam(b.color, 0.5, p, low(t), q, high(u));
  }
  // Bars between the ribs, left out where they would cross the road.
  for (const z of [low, high]) for (let k = 0; k <= n; k++) {
    const t = k / n, clear = (v) => z(v) > b.deck + 8 || z(v) < b.deck - 3;
    if (!clear(t)) continue;
    beam(b.color, 0.45, spot(t, -half), z(t), spot(t, half), z(t));
    const u = (k + 1) / n;
    if (k < n && clear(u) && z(t) > b.deck === z(u) > b.deck) { beam(b.color, 0.3, spot(t, -half), z(t), spot(u, half), z(u)); beam(b.color, 0.3, spot(t, half), z(t), spot(u, -half), z(u)); }
  }
  return { beams, cables: [] };
}

/** The height in meters of the raised road under a point in half meters, or null where none is close. Of two roads one above the other, it is the upper one's. */
export const roadHeights = (decks) => (q, within = 60) => {
  const found = [];
  for (const [width, ...f] of decks) if (width >= 2) for (let i = 0; i + 5 < f.length; i += 3) {
    const [x, y, z, u, v, w] = f.slice(i, i + 6), dx = u - x, dy = v - y, t = Math.max(0, Math.min(1, ((q[0] - x) * dx + (q[1] - y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x + dx * t - q[0], y + dy * t - q[1]);
    if (d < within) found.push([d, (z + (w - z) * t) / 2]);
  }
  const near = Math.min(...found.map(([d]) => d)) + 16;
  return found.length ? Math.max(...found.filter(([d]) => d <= near).map(([, z]) => z)) : null;
};

/** How wide the raised roads beside each other at a point in half meters are together, in meters. */
export const roadWidths = (decks) => (q) => {
  const near = decks.flatMap(([width, ...f]) => { if (width < 2) return []; let best = Infinity; for (let i = 0; i + 5 < f.length; i += 3) { const dx = f[i + 3] - f[i], dy = f[i + 4] - f[i + 1], t = Math.max(0, Math.min(1, ((q[0] - f[i]) * dx + (q[1] - f[i + 1]) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(f[i] + dx * t - q[0], f[i + 1] + dy * t - q[1]) / 2); } return best < 30 ? [best + width / 2] : []; });
  return near.length ? Math.max(...near) * 2 + 2 : 0;
};

/**
 * The towers and cables, or trusses, of a contributed bridge, as beams the viewer draws.
 * `ropes` is how far apart the vertical ropes of a suspension bridge are, in meters. `gathered` is for main cables that meet over the middle of the road at the towers.
 * `braced` puts crosses between the legs: true for as many as fit above the road, or how many there are below and above it.
 */
export function shapeBridge(b, center, heightAt) {
  if (b.type === "stayed") return shapeStayed(b, center, heightAt);
  if (b.type === "arch") return shapeArch(b, center);
  const { to } = project(center), spot = ([lat, lon]) => to({ lat, lon }), beams = [], cables = [];
  const stops = [b.ends[0], ...b.towers.map((t) => t.at), b.ends[1]].map(spot), tops = [null, ...b.towers.map((t) => t.top), null];
  const [first, last] = [stops[0], stops.at(-1)], long = Math.hypot(last[0] - first[0], last[1] - first[1]), side = [-(last[1] - first[1]) / long, (last[0] - first[0]) / long];
  const move = (p, m) => [p[0] + side[0] * m * 2, p[1] + side[1] * m * 2], n1 = (v) => Math.round(v * 10) / 10, deck = (p) => heightAt(p, 120) ?? b.deck;
  const beam = (color, half, p, z, q, w) => beams.push([color, half, n1(p[0]), n1(p[1]), n1(z * 2), n1(q[0]), n1(q[1]), n1(w * 2)]);
  const truss = b.type === "truss", half = b.width / 2, tint = b.towerColor ?? b.color;
  // With no legs, the towers are buildings of the map.
  for (const t of b.legs === 0 ? [] : b.towers) {
    const p = spot(t.at), legs = b.legs ?? 2, thick = b.legThickness ?? 2, wide = b.towerWidth ?? b.width;
    const place = Array.from({ length: legs }, (_, i) => move(p, -wide / 2 + (wide * i) / Math.max(1, legs - 1)));
    for (const q of place) beam(tint, thick, q, -2, q, t.top);
    for (const z of b.crossbars ?? [t.top - thick]) if (z < t.top) beam(tint, thick, place[0], z, place.at(-1), z);
    const cross = (low, high, bar = 0.6) => { beam(tint, bar, place[0], low, place.at(-1), high); beam(tint, bar, place.at(-1), low, place[0], high); };
    if (Array.isArray(b.braced)) {
      // The crosses above and below the road fill the tower between its foot, the road and its top bar.
      for (const [count, low, high] of [[b.braced[0], 6, b.deck - 10], [b.braced[1], b.deck + 7, t.top - thick]]) for (let k = 0; k < count; k++) {
        const [z, w] = [k, k + 1].map((v) => low + ((high - low) * v) / count);
        cross(z, w, 0.9);
        beam(tint, 1.2, place[0], z, place.at(-1), z);
        if (k === count - 1) beam(tint, 1.2, place[0], w, place.at(-1), w);
      }
    } else if (b.braced) for (let z = b.deck + 4; z + 14 < t.top; z += 14) cross(z, z + 14);
  }
  const spans = stops.slice(1).map((q, i) => { const p = stops[i]; return { p, q, i, long: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, z0: tops[i] ?? deck(p) + 1, z1: tops[i + 1] ?? deck(q) + 1, main: Boolean(tops[i] && tops[i + 1]) }; });
  const sag = (s) => Math.max(0, (s.z0 + s.z1) / 2 - b.deck - (b.lowest ?? 3)), widest = spans.filter((s) => s.main).sort((a, c) => c.long - a.long)[0];
  for (const s of spans) {
    const { p, q, z0, z1 } = s, n = Math.max(4, Math.round(s.long / (truss ? 16 : (b.ropes ?? 14))));
    // The same cable pulls on both sides of a tower, so a side span hangs as much less as it is shorter, squared.
    const dip = s.main ? sag(s) : widest && !truss ? Math.min(sag(widest) * (s.long / widest.long) ** 2, Math.abs(z1 - z0) * 0.24) : Math.abs(z1 - z0) * 0.12;
    for (const m of b.cables ?? [-half, half]) {
      const points = Array.from({ length: n + 1 }, (_, k) => {
        const t = k / n, on = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], out = !b.gathered || s.main ? 1 : tops[s.i] ? t : 1 - t;
        return [move(on, m * out), z0 + (z1 - z0) * t - 4 * dip * t * (1 - t), move(on, m)];
      });
      if (!truss) cables.push([1, ...points.flatMap(([a, z]) => [Math.round(a[0]), Math.round(a[1]), Math.round(z * 2)])]);
      points.forEach(([a, z, edge], k) => {
        const floor = deck(edge);
        if (z - floor > 1 && k && k < n) beam(b.color, truss ? 0.45 : 0.18, edge, floor, a, z);
        if (truss && k < n) { const [c, w] = points[k + 1]; beam(b.color, 0.8, a, z, c, w); beam(b.color, 0.45, a, k % 2 ? floor : z, c, k % 2 ? w : deck(c)); }
      });
    }
  }
  return { beams, cables };
}
