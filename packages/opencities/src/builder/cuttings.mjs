// Where tracks go down into the ground: under a street, or into a tunnel. The map says where a tunnel begins, and how steep the way down is follows from how much room a train needs under what lies over it.
import { footingOf } from "../engine/footing.ts";
import { Pieces } from "./track-levels.mjs";
import { packed, thin, unpacked } from "./trains.mjs";

const { max, min, abs, hypot, ceil, floor } = Math;
/** From the rails up to the street over them, for a train, its wires and the street's own thickness, and the least that still looks right. */
const DEEP = 6, LEAST = 4.8;
/** Meters down for each meter of track: as a rule, and where a street or a bridge leaves less room. */
const EASY = { light_rail: 0.055, subway: 0.04, other: 0.025 }, STEEP = { light_rail: 0.09, subway: 0.06, other: 0.045 };
/** How far into a tunnel its tracks are drawn, in meters. Trains go out of sight there. */
export const INSIDE = 40;
/** Tracks this far below the ground lie in a cutting with walls. */
export const SUNK = 0.5;
/** How high rails on the ground lie over it. */
const FREE = 0.3;
/** Tracks this near to each other share a cutting. */
const BESIDE = 12;
/** From the middle of a street at a level crossing to where its tracks may start to go down, in meters. */
const WIDE = 14;
const CELL = 24;
const easy = (l) => EASY[l.kind] ?? EASY.other, steep = (l) => STEEP[l.kind] ?? STEEP.other;

/** The tracks of a yard, which lie level, so wagons don't roll away. */
const side = (l) => l.kind === "rail" && /^(yard|siding|spur)$/.test(l.tags?.service ?? "");

/** Works out how deep each point of the net of tracks lies at most, as `cap`, and which links are `roofed`: streets or a hill lie over them. `streets(a, b)` gives the street on the ground that crosses the piece of track between two points, if one does. */
export function dig({ nodes, links }, ground, streets) {
  const seen = new Set(), groups = [];
  for (const n of nodes) { n.over = ground(n.x, n.y); n.cap = Infinity; }
  const other = (i, l) => (l.a === i ? l.b : l.a), under = (l) => l.tunnel || l.uncovered || l.passed;
  for (const first of links) {
    if (!under(first) || seen.has(first)) continue;
    const group = [first], at = new Set(), mouths = new Set(); seen.add(first);
    for (const l of group) for (const n of [l.a, l.b]) { at.add(n); for (const i of nodes[n].links) { const o = links[i]; if (!under(o)) mouths.add(n); else if (!seen.has(o)) { seen.add(o); group.push(o); } } }
    // Where only side tracks go in, something stands over them, such as a building or a deck. They stay level, and end there unless it is a hill.
    if (mouths.size && group.every((l) => side(l) || l.tags?.service === "crossover") && group.some(side)) { for (const l of group) l.level = true; continue; }
    if (mouths.size) groups.push({ group, at, mouths, long: group.some((l) => l.tunnel) });
  }
  // Tracks can't go down where a street crosses them or a bridge carries them.
  const fixed = new Set(), crossed = [];
  for (const l of links) { if (under(l)) continue; const street = !l.bridge && streets(nodes[l.a], nodes[l.b]); if (street) crossed.push([l, street]); else if (l.bridge) { fixed.add(l.a); fixed.add(l.b); } }
  const spread = (from, slope, better, go = () => true) => { const best = new Map(from); let edge = [...best.keys()]; while (edge.length) { const next = []; for (const i of edge) for (const k of nodes[i].links) { const l = links[k]; if (!go(l)) continue; const o = other(i, l), v = best.get(i) + slope(l) * l.long; if (better(v, best.get(o))) { best.set(o, v); next.push(o); } } edge = next; } return best; };
  // Beside a tunnel, a street that leaves no room to get down goes over the tracks. Trams and light rail do climb right up to a crossing.
  const near = spread(groups.flatMap((g) => [...g.mouths].map((n) => [n, 0])), () => 1, (v, had) => v < (had ?? 200), (l) => !under(l)), over = [];
  // Where the map has a crossing with the street at its own height, the tracks stay up over the width of that street.
  const level = spread(nodes.flatMap((n, i) => (n.crossing && !n.links.some((k) => under(links[k])) ? [[i, 0]] : [])), () => 1, (v, had) => v < (had ?? WIDE), (l) => !under(l)); for (const n of level.keys()) fixed.add(n);
  for (const [l, street] of crossed) if (!level.has(l.a) && !level.has(l.b) && l.kind !== "light_rail" && min(near.get(l.a) ?? Infinity, near.get(l.b) ?? Infinity) * steep(l) < LEAST) over.push([l, street]); else { fixed.add(l.a); fixed.add(l.b); }
  // The other tracks of a yard stay up where the way down to the tunnel is long enough without them.
  for (const l of links) if (side(l) && !under(l) && !l.bridge) for (const n of [l.a, l.b]) if ((near.get(n) ?? Infinity) * steep(l) >= DEEP) fixed.add(n);
  const floorOf = spread([...fixed].map((n) => [n, nodes[n].links.some((i) => links[i].bridge) ? max(nodes[n].over, nodes[n].up ?? -Infinity) : nodes[n].over]), (l) => -steep(l), (v, had) => v > (had ?? -Infinity) && v > -1e4, () => true);
  const kept = [];
  for (const g of groups) {
    // The first few meters of a tunnel are still under the slope of its hill.
    const inner = spread([...g.mouths].map((n) => [n, 0]), () => 1, (v, had) => v < (had ?? 60), (l) => g.group.includes(l));
    const low = [...g.at].filter((n) => inner.has(n) && (g.mouths.size > 1 && !g.long || inner.get(n) >= 8 || nodes[n].links.length < 2));
    g.caps = (low.length ? low : [...g.mouths]).map((n) => [n, nodes[n].over - DEEP]);
    if (!g.long && g.caps.some(([n]) => (floorOf.get(n) ?? -Infinity) > nodes[n].over - LEAST)) { g.flat = true; continue; }
    kept.push(g); for (const l of g.group) l.roofed = true;
  }
  for (const [l, street] of over) {
    const ends = [l.a, l.b]; if (ends.some((n) => (floorOf.get(n) ?? -Infinity) > nodes[n].over - LEAST)) continue;
    kept.push({ caps: ends.map((n) => [n, nodes[n].over - DEEP]) });
    // The street is wider than the line that it is on the map.
    for (const n of spread(ends.map((k) => [k, 0]), () => 1, (v, had) => v < (had ?? 30), (o) => !under(o)).keys()) for (const i of nodes[n].links) if (!under(links[i])) (links[i].streets ??= []).push(street);
  }
  const caps = new Map(); for (const g of kept) for (const [n, v] of g.caps) caps.set(n, min(v, caps.get(n) ?? Infinity));
  const lay = (from) => { for (const [n, v] of spread(from, easy, (v, had) => v < (had ?? Infinity) && v < 9e3)) { const p = nodes[n]; p.cap = min(p.cap, max(v, floorOf.get(n) ?? -Infinity)); } };
  lay([...caps]);
  // Tracks side by side in one cutting share its floor. One that stays up on the ground beside a ramp doesn't go down with it.
  const cut = (n) => n.over - n.cap > 0.3 && n.cap < Infinity, squares = new Map(), sq = (v) => floor(v / CELL);
  for (const l of links) { const A = nodes[l.a], B = nodes[l.b]; if (under(l) || l.bridge || !cut(A) || !cut(B)) continue; for (let i = sq(min(A.x, B.x) - BESIDE); i <= sq(max(A.x, B.x) + BESIDE); i++) for (let j = sq(min(A.y, B.y) - BESIDE); j <= sq(max(A.y, B.y) + BESIDE); j++) { const k = i * 1e5 + j, list = squares.get(k); if (list) list.push([A, B]); else squares.set(k, [[A, B]]); } }
  for (let round = 0; round < 4; round++) {
    const lower = [];
    nodes.forEach((n, index) => {
      if (!cut(n) || !n.links.length) return;
      const o = nodes[other(index, links[n.links[0]])], u = o.x - n.x, v = o.y - n.y; let least = n.cap;
      for (const [A, B] of squares.get(sq(n.x) * 1e5 + sq(n.y)) ?? []) {
        if (A === n || B === n) continue;
        const p = B.x - A.x, q = B.y - A.y, long = p * p + q * q || 1, t = ((n.x - A.x) * p + (n.y - A.y) * q) / long; if (t < 0 || t > 1 || abs(p * u + q * v) < 0.95 * Math.sqrt(long * (u * u + v * v)) || hypot(n.x - A.x - p * t, n.y - A.y - q * t) > BESIDE) continue;
        const cap = A.cap + (B.cap - A.cap) * t; if (n.cap - cap < 3) least = min(least, cap);
      }
      if (n.cap - least > 0.05) lower.push([index, least]);
    });
    if (!lower.length) break;
    lay(lower);
  }
  // A bridge or a bank that ends at a tunnel comes down to its mouth, no steeper than a track can, so there is no step. Under a hill it goes in with room for a train.
  const down = new Map();
  nodes.forEach((n, i) => {
    if (n.up === undefined || !n.links.some((k) => links[k].tunnel) || n.links.every((k) => links[k].tunnel)) return;
    const land = n.low ?? n.over, inside = spread([[i, 0]], () => 1, (v, had) => v < (had ?? 30), (l) => l.tunnel), v = max(land, max(...[...inside.keys()].map((k) => nodes[k].over)) - DEEP);
    n.mouth = min(v, n.cap, n.up); if (n.up - n.mouth > 0.05) down.set(i, v);
  });
  for (let edge = [...down.keys()]; edge.length; ) {
    const next = [];
    for (const i of edge) for (const k of nodes[i].links) {
      const l = links[k], o = other(i, l), p = nodes[o], v = down.get(i) + steep(l) * l.long;
      if (!l.tunnel && v < min(down.get(o) ?? Infinity, (p.up ?? p.over) + 0.3)) { down.set(o, v); next.push(o); }
    }
    edge = next;
  }
  // Where the land stands higher on the way, the tracks rise to it and come down from it no steeper than that either.
  const land = spread([...down.keys()].map((n) => [n, nodes[n].low ?? nodes[n].over]), (l) => -steep(l), (v, had) => v > (had ?? -Infinity) + 1e-6, (l) => !l.tunnel && down.has(l.a) && down.has(l.b));
  for (const [i, v] of down) nodes[i].cap = min(nodes[i].cap, max(v, nodes[i].mouth === undefined ? land.get(i) : nodes[i].low ?? nodes[i].over));
  return { groups, kept };
}
/** Undoes `sink`: tracks, trains and platforms go back up to the ground, and the first meters of the tunnels are left out. `linkAt` gives the link outside a tunnel that a piece of track was drawn from. */
export function afloat(rails, ground, linkAt) {
  const up = (line, over, on = () => true) => { let any = false; line.forEach((p, i) => { const land = ground(p.x, p.y); if (land - p.up > 0.3 && on(p, i)) { p.up = land + over; any = true; } }); return any; };
  const open = (line) => { const m = max(1, floor(line.length / 2)); return linkAt(line[m - 1], line[m]); }, tracks = [], of = [];
  rails.tracks.forEach((track, index) => {
    const deep = track[0] >= 8, line = unpacked(track.slice(1));
    if ((track[0] > 1 && !deep) || (!deep && !line.some((p) => ground(p.x, p.y) - p.up > 0.3))) { tracks.push(track); of.push(rails.of?.[index]); return; }
    if (deep && !open(dense(line))) return;
    const whole = dense(line); up(whole, FREE);
    tracks.push([deep ? track[0] - 8 : track[0], ...packed(thin(whole, 0.07))]); of.push(rails.of?.[index]);
  });
  const platforms = rails.platforms.map((flat) => { const ring = unpacked(flat); return up(ring, FREE + 0.76) ? packed(ring) : flat; });
  const routes = rails.routes?.map((r) => { const line = dense(unpacked(r.line)); return up(line, FREE, (p, i) => { const q = line[i + 1] ?? line[i - 1]; return i + 1 < line.length ? linkAt(p, q) : linkAt(q, p); }) ? { ...r, line: packed(thin(line, 0.07)) } : r; });
  return { ...rails, tracks, ...(rails.of && { of }), platforms, ...(routes && { routes }) };
}
const mod = (p, q) => hypot(p.x - q.x, p.y - q.y);
/** Match the long sides of a platform to tracks at their original level, then follow those tracks through the cutting. */
export function sunkPlatforms(rails, tracks) {
  const index = (lines) => {
    const pieces = new Pieces();
    for (const [kind, ...flat] of lines) {
      const line = unpacked(flat);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], length = mod(a, b);
        if (length) pieces.add({ a, b, kind, start: line[0], u: (b.x - a.x) / length, v: (b.y - a.y) / length });
      }
    }
    return pieces;
  };
  const before = index(rails.tracks), after = index(tracks);
  const height = ({ a, b }, t) => a.up + (b.up - a.up) * t;
  return rails.platforms.map((flat) => {
    const ring = unpacked(flat);
    // Average edge directions modulo half a turn so that the two long sides count together.
    let x = 0, y = 0;
    ring.forEach((p, i) => {
      const q = ring.at(i - 1), u = p.x - q.x, v = p.y - q.y, d = mod(p, q) || 1;
      x += (u * u - v * v) / d; y += 2 * u * v / d;
    });
    const angle = Math.atan2(y, x) / 2, dx = Math.cos(angle), dy = Math.sin(angle);
    const along = (p) => p.x * dx + p.y * dy;
    const beside = (p) => {
      let best = Infinity, rail;
      after.near(p.x, p.y, BESIDE, (piece, d, t) => {
        if (d >= best || abs(dx * piece.u + dy * piece.v) < 0.94) return;
        const { a, b, start, kind } = piece, up = height(piece, t);
        // A new tunnel lead has no old track inside the tunnel. Use its mouth.
        let was, source, off = 0.5;
        const match = (old, distance, at) => {
          if (kind < 8 && (old.kind > 1) !== (kind > 1)) return;
          if (distance >= off || abs(old.u * piece.u + old.v * piece.v) < 0.9) return;
          was = height(old, at); source = old.start; off = distance;
        };
        before.near(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, off, match);
        const lead = was === undefined && kind >= 8;
        if (lead) before.near(start.x, start.y, off, match);
        if (was === undefined || abs(p.up - was - 0.76) > 1.5) return;
        const score = d + (lead ? BESIDE : 0);
        if (score >= best) return;
        best = score;
        rail = { up, was, d, at: along(p), lead, p, source };
      });
      return rail;
    };
    // Sample both edges, including long straight stretches with no intermediate corners.
    const samples = dense([...ring, ring[0]]).map(beside).filter((r) => r && !r.lead);
    if (!samples.some((r) => r.was - r.up > 0.05)) return flat;
    const boarding = new Set(samples.filter((r) => r.d < 2.3).map((r) => r.source));
    // Beyond the last mapped rail, carry the boarding edge's grade across
    // the platform to the lead, but not up a ramp to the street.
    const matched = ring.map((p) => {
      const at = along(p);
      const own = beside(p);
      let rail = own;
      if (!own || !boarding.has(own.source)) {
        let best = Infinity;
        if (own?.lead) rail = undefined;
        for (const r of samples) {
          const distance = abs(r.at - at);
          if (own && !own.lead && (distance > 8 || !boarding.has(r.source))) continue;
          const score = mod(p, r.p) + r.d;
          if (distance > INSIDE || score >= best) continue;
          if (own && !own.lead) {
            if (p.up - r.p.up > 1.5 || r.p.up - p.up > 2.5) continue;
          } else if (abs(p.up - r.was - 0.76) > 1.5) continue;
          rail = r;
          best = score;
        }
        if (own && rail && abs(own.up - rail.up) < 2) rail = own;
      }
      if (!rail) return null;
      // Between diverging tracks on a broad island, neither grade alone
      // describes the surface. Interpolate between its boarding edges.
      if (rail.d > 6 && samples.some((r) => r.d > 6 && r.source !== rail.source && boarding.has(r.source)
        && mod(r.p, p) < BESIDE && abs(r.was - rail.was) < 1 && abs(r.up - rail.up) > 2)) return null;
      if (rail.was - rail.up <= 0.05) return p;
      return { ...p, up: min(p.up, rail.up + 0.76) };
    });
    if (!matched.some(Boolean)) return flat;
    // Beyond the modeled length of a tunnel, interpolate between the two
    // boarding edges. Don't extend a cutting onto a higher access ramp.
    const end = (i, step) => {
      let distance = 0;
      do {
        const j = (i + step + ring.length) % ring.length;
        distance += mod(ring[i], ring[j]);
        i = j;
      } while (!matched[i]);
      return { distance, was: ring[i].up, up: matched[i].up };
    };
    return packed(ring.map((p, i) => {
      if (matched[i]) return matched[i];
      const a = end(i, -1), b = end(i, 1);
      if (abs(a.was - p.up) > 1.5 || abs(b.was - p.up) > 1.5 || a.up === a.was && b.up === b.was) return p;
      return { ...p, up: min(p.up, a.up + (b.up - a.up) * a.distance / (a.distance + b.distance || 1)) };
    }));
  });
}
const dense = (line) => line.flatMap((b, i) => { if (!i) return [{ ...b }]; const a = line[i - 1], n = max(1, ceil(mod(a, b) / 4)); return Array.from({ length: n }, (_, k) => { const t = (k + 1) / n; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, up: a.up + (b.up - a.up) * t }; }); });
/** Where two tracks cross or meet, a spot can be nearer to the other one. A track that leaves its own links for a few meters stays on them. */
const steady = (on) => {
  const met = (l, o) => !l || !o || l === o || l.a === o.a || l.a === o.b || l.b === o.a || l.b === o.b, out = [...on];
  for (let i = 0; i < out.length; i++) {
    const was = out[i - 1], fits = (o) => o && met(was, o);
    if (i && was && !met(was, out[i])) { let j = i; while (j < out.length && j - i < 5 && !fits(out[j])) j++; if (j === out.length || j - i < 5) out.fill(was, i, j); }
    else if (!i && out[0]) { let j = 1; while (j < out.length && j < 5 && met(out[j - 1], out[j])) j++; if (j < 4 && j < out.length && out[j]) out.fill(out[j], 0, j); }
  }
  return out;
};
/** Brings the tracks of a `rails.json` down to where the net says, and marks what lies under a street or in a tunnel. `linkAt` gives the link that a piece of track was drawn from. */
export function sink(rails, net, ground, linkAt) {
  const { nodes, links } = net;
  /** How deep the track may lie at a spot on a link. */
  const capAt = (l, p) => { const A = nodes[l.a], B = nodes[l.b], u = B.x - A.x, v = B.y - A.y, t = max(0, min(1, ((p.x - A.x) * u + (p.y - A.y) * v) / (u * u + v * v || 1))); return A.cap === B.cap ? A.cap : min(A.cap, 1e5) * (1 - t) + min(B.cap, 1e5) * t; };
  const tracks = [], of = [], moved = new Map(), key = (x, y) => floor(x / CELL) * 1e5 + floor(y / CELL);
  const note = (p, by) => { const k = key(p.x, p.y), list = moved.get(k), v = { x: p.x, y: p.y, by, up: p.up }; if (list) list.push(v); else moved.set(k, [v]); };
  rails.tracks.forEach((track, index) => {
    const [kind, ...flat] = track, street = kind === 7, whole = unpacked(flat);
    const over = kind > 1 && !street;
    const line = dense(whole), on = steady(line.slice(1).map((p, i) => linkAt({ x: (line[i].x + p.x) / 2, y: (line[i].y + p.y) / 2 }, line[i], p, false, over)));
    let any = false;
    line.forEach((p, i) => { const l = on[i] ?? on[i - 1]; p.was = street ? ground(p.x, p.y) + 0.07 : p.up; p.now = l ? min(p.was, capAt(l, p)) : p.was; if (p.was - p.now > 0.05) any = true; });
    if (over && any) { for (const p of line) if (p.was - p.now > 0.05) note({ ...p, up: p.was }, p.was - p.now); tracks.push([kind, ...packed(thin(line.map((p) => ({ x: p.x, y: p.y, up: p.now })), 0.07))]); of.push(rails.of?.[index]); return; }
    if (over || !any && !on.some((l) => l?.roofed)) { tracks.push(track); of.push(rails.of?.[index]); return; }
    // Pieces: in the street, on the ground or in a cutting, and under a street.
    const covered = (l, i) => l?.roofed || l?.streets?.some((r) => { const x = (line[i].x + line[i + 1].x) / 2, y = (line[i].y + line[i + 1].y) / 2, u = r.c - r.a, v = r.d - r.b, t = max(0, min(1, ((x - r.a) * u + (y - r.b) * v) / (u * u + v * v || 1))); return hypot(x - r.a - u * t, y - r.b - v * t) < r.width / 2 + 1.5; });
    const sort = on.map((l, i) => (covered(l, i) ? 8 + (kind === 0 || (street && l.wired) ? 0 : 1) : street ? (max(line[i].was - line[i].now, line[i + 1].was - line[i + 1].now) > 0.1 ? (l?.wired ? 0 : 1) : 7) : kind));
    for (let i = 0; i < sort.length; ) {
      let j = i; while (j < sort.length && sort[j] === sort[i]) j++;
      const part = line.slice(i, j + 1).map((p) => ({ x: p.x, y: p.y, up: sort[i] === 7 ? p.up : p.now }));
      tracks.push([sort[i], ...packed(thin(part, 0.07))]); of.push(rails.of?.[index]);
      i = j;
    }
    for (const p of line) if (p.was - p.now > 0.05) note({ ...p, up: p.was }, p.was - p.now);
  });
  // A little of each tunnel, so its mouth isn't a wall.
  const leads = leadsOf(net, ground), systems = [...rails.systems ?? []].map((s) => JSON.stringify(s)), numbered = (is) => { let i = systems.findIndex((s) => same(s, is)); if (i < 0) i = systems.push(is) - 1; return i; };
  for (const { line, link } of leads) { tracks.push([link.wired ? 8 : 9, ...packed(thin(line, 0.07))]); of.push(numbered(link.is)); }
  /** How much the track nearest to a spot went down. */
  const down = (x, y, off) => { let best = off, by = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of moved.get(key(x + i * CELL, y + j * CELL)) ?? []) { const d = hypot(p.x - x, p.y - y); if (d < best) { best = d; by = p.by; } } return by; };
  const insideAt = (l, p) => { const A = nodes[l.a], B = nodes[l.b]; if (A.lead === undefined || B.lead === undefined) return null; const d = mod(A, B) || 1, t = min(1, mod(A, p) / d); return A.lead + (B.lead - A.lead) * t; };
  const routes = (rails.routes ?? []).map((r) => {
    const line = dense(unpacked(r.line)); let any = false;
    line.forEach((p, i) => { const q = line[i + 1] ?? line[i - 1], l = linkAt(p, i + 1 < line.length ? p : q, i + 1 < line.length ? q : p, true); if (!l) return; const cap = l.tunnel ? insideAt(l, p) ?? capAt(l, p) : capAt(l, p); if (p.up - cap > 0.03) { p.up = cap; any = true; } });
    return any ? { ...r, line: packed(thin(line, 0.07)) } : r;
  });
  const platforms = sunkPlatforms(rails, tracks);
  let masts = rails.masts;
  if (masts) { const out = []; let x = 0, y = 0, up = 0, last = [0, 0, 0]; for (let i = 0; i < masts.length; i += 4) { x += masts[i]; y += masts[i + 1]; up += masts[i + 2]; const by = down(x / 10, y / 10, 6); if (by > SUNK) continue; const now = up - Math.round(by * 10); out.push(x - last[0], y - last[1], now - last[2], masts[i + 3]); last = [x, y, now]; } masts = out; }
  return { ...rails, tracks, ...(rails.systems && { systems: systems.map((s) => JSON.parse(s)), of }), platforms, ...(rails.routes && { routes }), ...(masts && { masts }) };
}
const same = (a, b) => { const sorted = (s) => JSON.stringify(Object.entries(JSON.parse(s)).sort(([p], [q]) => (p < q ? -1 : 1))); return sorted(a) === sorted(b); };
/** The first meters of each tunnel, from its mouth. */
function leadsOf({ nodes, links }, ground) {
  const out = [], used = new Set(), other = (i, l) => (l.a === i ? l.b : l.a);
  const mouths = []; nodes.forEach((n, i) => { if (n.links.some((k) => links[k].tunnel) && !n.links.every((k) => links[k].tunnel)) { n.lead = n.mouth ?? min(n.low ?? n.over, n.cap); mouths.push(i); } });
  // The way down from every mouth. Where a short tunnel has one at both ends, the two ways meet in the middle.
  const way = new Map(mouths.map((i) => [i, nodes[i].lead]));
  for (const i of way.keys()) for (const k of nodes[i].links) if (links[k].tunnel) { const o = other(i, links[k]), v = way.get(i) - steep(links[k]) * links[k].long; if (v > (way.get(o) ?? nodes[o].over - DEEP) + 1e-6) { way.delete(o); way.set(o, v); } }
  mouths.forEach((from) => {
    const n = nodes[from];
    for (const first of n.links) {
      if (!links[first].tunnel || used.has(first)) continue;
      const line = [{ x: n.x, y: n.y, up: n.lead }]; let at = from, by = first, gone = 0;
      for (;;) {
        const l = links[by]; used.add(by); const o = other(at, l), q = nodes[o]; gone += l.long;
        // It goes on down, and up again only to another way out.
        q.lead ??= max(way.get(o) ?? -Infinity, min(line.at(-1).up, max(line.at(-1).up - steep(l) * l.long, q.over - DEEP)));
        line.push({ x: q.x, y: q.y, up: q.lead });
        if (gone >= INSIDE && (q.over - q.lead > DEEP - 0.5 || gone > 3 * INSIDE)) break;
        const next = q.links.filter((i) => i !== by && links[i].tunnel && !used.has(i)); if (!next.length) break;
        const [a, b] = [line.at(-2), line.at(-1)], ahead = (i) => { const r = nodes[other(o, links[i])]; return ((b.x - a.x) * (r.x - b.x) + (b.y - a.y) * (r.y - b.y)) / (mod(a, b) * mod(b, r) || 1); };
        const best = next.reduce((i, j) => (ahead(j) > ahead(i) ? j : i)); if (ahead(best) < 0.8) break;
        at = o; by = best;
      }
      if (!links[first].level || line.some((p) => ground(p.x, p.y) - p.up > LEAST)) out.push({ line, link: links[first] });
    }
  });
  return out;
}

/** The trees of a place without those on its tracks and in their cuttings. `bytes` is its `trees.bin`: east and north in half meters, then the height and shape. */
export function treesBeside(bytes, rails, ground) {
  const list = new Int16Array(new Uint8Array(bytes).buffer), feet = footingOf(rails, ground), kept = [];
  for (let i = 0; i + 2 < list.length; i += 3) {
    const x = list[i] / 2, z = -list[i + 1] / 2, cut = feet.cut(x, z);
    if (!(cut && !cut.roofed) && !feet.on(x, z)) kept.push(list[i], list[i + 1], list[i + 2]);
  }
  return kept.length === list.length ? bytes : Buffer.from(new Int16Array(kept).buffer);
}
