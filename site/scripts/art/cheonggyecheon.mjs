// Run after cheonggyecheon-ground.mjs: node site/scripts/art/cheonggyecheon.mjs [model ids] [trees]
// The banks share a section in both drawings. Only the close view gets the bridge and planting.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { packNear, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { pairs } from "../../../packages/opencities/src/engine/facades.ts";
import { apart } from "../../../packages/opencities/src/engine/pick.ts";
import { saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cornersOf } from "../../../packages/opencities/src/builder/models.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { makeRoom, readNear, ROOM } from "../../../packages/opencities/src/engine/near.ts";
import { roofsOf } from "../../../packages/opencities/src/engine/explore/roofs.ts";
import { along, cross, mix, shape, sub, unit } from "./tools.mjs";
import { baseOf, section, stairAt, bed, bridges, cap, center, channel, crossing, D, degrees, end, flights, folder, json, lamps, ledge, mean, models, onStream, pool, prepare, put, sections, SIDEWALK, spot, street, stretches, timber, underBridge, walkway, wall, water } from "./cheonggyecheon-line.mjs";

const { abs, min, max, floor, ceil, round, cos, sin, hypot, sign, PI } = Math;
let scene = json("scene.json");
const { hills } = scene, drawn = groundOf(hills), ground = ([x, y]) => drawn(x, -y) + hills.low;
if (!hills.fine) throw new Error("Cut the channel first with cheonggyecheon-ground.mjs.");
const GRANITE = "stone blocks #c7c3b9", COPING = "stone #dad5c9", PAVING = "stone #c5bfb1", CONCRETE = "concrete #aaa9a3", RAIL = "metal #505959";
const WATER = "paint #668580", MIDDLE = "paint #6c8983", SHALLOW = "paint #738f86", WATERS = [WATER, MIDDLE, SHALLOW];
// The close view shows a plain color lighter than the map does.
const CAP = `plain ${SIDEWALK}`, CLOSE = "plain #8d897d", SOIL = "plain #4f5b36", ROCK = "stone #9c978b";
const greens = ["#456839", "#668149", "#879c57", "#61783b", "#77914c", "#8b984f", "#a3ab63", "#596e41", "#6d8a4a"];
const moss = ["#566a3a", "#647a41", "#5d7040", "#70834a"], crowns = ["#6f8a45", "#7d9850", "#8ca45a", "#64803f", "#98ab63"];
const mossy = (s, side) => `plain ${moss[floor(abs(sin(s * 12.9 + side * 4.1)) * 3.999)]}`;
const foliage = new Set([...greens, ...moss, ...crowns].map((c) => `plain ${c}`));
const stone = ["#a6a096", "#938e86", "#b3ab9c", "#88877e", "#aca595", "#989486"];
const point = (s, t, y) => { const [x, north] = spot(s, t); return [x, y, -north]; };
const parts = (a, b, n) => Array.from({ length: n }, (_, i) => [mix(a, b, i / n), mix(a, b, (i + 1) / n)]);
const run = (a, b, step) => parts(a, b, ceil((b - a) / step));
const opening = (s, side) => flights.some((f) => f.side === side && abs(s - f.top) < 1.1);
const planted = (s, side) => !underBridge(s) && !stairAt(s, side);

function stretch({ from, to }, lean) {
  const near = shape(), light = shape(), paving = shape();
  let seed = 1 + round(from * 100);
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[floor(chance() * list.length)];
  const leaf = () => `plain ${pick(greens)}`, rock = () => lean ? ROCK : `stone ${pick(stone)}`;
  const both = [near, light];
  // Profiles run from the street down to the stream. Reverse the north bank to face the water.
  function loft(k, side, a, b, materials, profile) {
    const left = profile(a).map(([t, y]) => point(a, t, y)), right = profile(b).map(([t, y]) => point(b, t, y));
    materials.forEach((name, i) => {
      const q = [left[i], right[i], right[i + 1], left[i + 1]];
      k.quad(name, ...(side > 0 ? q.reverse() : q));
    });
  }
  function parapet(a, b, side, at, first, last) {
    for (const k of both) {
      const ring = (s) => {
        // On the cap people count as climbing a roof, and can step up 1.6 m. Heights round to 10 cm.
        // The first treads of a stair are also within 1.6 m, so nobody may reach across.
        const y = street(s), t = at(s) - (k === light ? side * 0.12 : 0), back = at(s) + side * (k === light ? 0.7 : 0.4), high = y + (k === light ? 1.9 : lean ? 1.05 : 0.96);
        return [[back, y], [back, high], [t, high], [t, y], [back, y]];
      };
      loft(k, side, a, b, lean && k === near ? [GRANITE, COPING, GRANITE] : [GRANITE, COPING, GRANITE, GRANITE], ring);
      for (const [s, close, dir] of [[a, first, -1], [b, last, 1]]) if (close) {
        const q = ring(s).slice(0, 4).map(([t, y]) => point(s, t, y));
        k.quad(GRANITE, ...(side === dir ? q : q.reverse()));
      }
    }
    const rim = (s) => point(s, at(s) + side * 0.2, street(s) + 0.99);
    if (!lean) near.bar(COPING, rim(first ? a - 0.08 : a), rim(last ? b + 0.08 : b), 0.6, 0.12);
  }
  const bands = sections({ from, to });
  // Alternate the overlap hidden under the lowest stone. This keeps both banks'
  // grade breaks when the phone simplifier would otherwise erase just one end.
  const overlaps = new Map(bands.map(([a], i) => [a, i % 2 ? 0.42 : 0.14]));
  const rail = (s, side) => s >= 0 && s <= end && !crossing(s) && !opening(s, side);
  for (const [a, b] of bands) {
    const mid = (a + b) / 2, under = underBridge(mid);
    for (const side of [-1, 1]) {
      const garden = planted(mid, side), face = (s) => wall(s, side);
      const drop = (s) => underBridge(s);
      const top = (s) => street(s) + (drop(s) ? -0.06 : 0.035);
      // Split at the lip even where planting stops, so both sides of a seam
      // have the same rounded corners and nobody finds a crack in the floor.
      const path = (s) => {
        const { lip, inner } = section(s, side);
        return [[lip, walkway(s)], [inner, walkway(s)]];
      };
      // Bury the entire cap under the road, not just its inner edge.
      for (const k of [near, light, paving]) loft(k, side, a, b, [k === near ? CLOSE : CAP], (s) => {
        const w = face(s), outer = w + side * cap;
        return [[outer, drop(s) ? top(s) : ground(spot(s, outer)) + 0.012], [w, top(s)]];
      });
      // The bearing ledge covers the rounded edge of the abutment without offsetting the walk below.
      if (under) loft(near, side, a, b, ["concrete #787875", "concrete #777671"], (s) => {
        const t = face(s) - side * 0.14;
        return [[face(s), top(s)], [t, top(s)], [t, top(s) - 0.22]];
      });
      if (rail(mid, side)) parapet(a, b, side, face, !rail(a - 0.01, side), !rail(b + 0.01, side));
      for (const k of both) {
        if (garden) {
          loft(k, side, a, b, [GRANITE], (s) => [[face(s), top(s)], [face(s), ledge(s)]]);
          loft(k, side, a, b, [GRANITE], (s) => [[section(s, side).lip, ledge(s)], [section(s, side).lip, walkway(s)]]);
          // Both drawings share the same low, uneven bank of green, so it reads from far away too.
          for (const [u, v] of run(a, b, 1.6)) loft(k, side, u, v, [mossy(u, side), mossy(v, -side)], (s) => {
            const { w, lip } = bank(s, side), swell = 0.24 + 0.11 * sin(s * 1.9 + side) + 0.08 * sin(s * 0.7);
            return [[w, ledge(s) + 0.1], [mix(w, lip, 0.5 + 0.15 * sin(s * 1.3)), ledge(s) + swell], [lip, ledge(s) + 0.03]];
          });
          for (const [s, dir] of [[a, -1], [b, 1]]) if (!planted(s + dir * 0.01, side)) {
            const { w, lip } = section(s, side);
            const q = [point(s, w, walkway(s)), point(s, lip, walkway(s)), point(s, lip, ledge(s)), point(s, w, ledge(s))];
            k.quad(GRANITE, ...(dir === side ? q.reverse() : q));
          }
        } else loft(k, side, a, b, [under ? CONCRETE : GRANITE, PAVING], (s) =>
          [[face(s), top(s)], [face(s), walkway(s)], [section(s, side).lip, walkway(s)]]);
      }
      if (garden && !lean) loft(near, side, a, b, [COPING, COPING], (s) => {
        const { lip } = section(s, side);
        return [[lip + side * 0.18, ledge(s) + 0.055], [lip - side * 0.095, ledge(s) + 0.055], [lip - side * 0.095, ledge(s) - 0.1]];
      });
      loft(light, side, a, b, [PAVING], path);
      loft(light, side, a, b, [ROCK], (s) => {
        const { inner, shore } = section(s, side);
        return [[inner, walkway(s)], [shore, water(s)]];
      });
      // The irregular joints meet at the same section on both sides of each slab.
      const pa = path(a)[0][0], pb = path(b)[0][0], sa = section(a, side), sb = section(b, side);
      const levels = lean ? 2 : 3;
      const stoneAt = (s) => {
        const u = (s - a) / (b - a), inner = mix(sa.inner, sb.inner, u), shore = mix(sa.shore, sb.shore, u);
        const out = [[mix(pa, pb, u), walkway(s)], [inner, walkway(s)]];
        for (let i = 1; i <= levels; i++) {
          const t = i === levels ? shore : mix(inner, shore, i / levels + 0.065) + sin(s * 1.6 + i) * 0.045;
          out.push([t, out.at(-1)[1]], [t, i === levels ? water(s) - 0.15 : walkway(s) - i * 0.51 / levels]);
        }
        return out;
      };
      for (const [u, v] of run(a, b, lean ? 4 : 1.7)) {
        const slab = lean ? PAVING : pick([PAVING, "stone #c8c3b8", "stone #bbb7ad", "stone #c1bbae"]);
        loft(near, side, u, v, [slab, ...Array.from({ length: levels }, () => [rock(), ROCK]).flat()], stoneAt);
      }
    }
    // Lighter over the stones along both shores, and deeper in the middle.
    for (const k of both) loft(k, -1, a, b, k === near ? [SHALLOW, MIDDLE, WATER, MIDDLE, SHALLOW] : [MIDDLE, WATER, MIDDLE], (s) => {
      const at = (side, d) => [section(s, side).shore - side * d, water(s)];
      const inner = (side) => 0.95 + 0.4 * sin(s * 0.37 + 2 * side) + 0.2 * sin(s * 1.1 + side);
      const half = (side) => k === near
        ? [at(side, -(overlaps.get(s) ?? 0.14)), at(side, inner(side)), at(side, inner(side) + 1)]
        : [at(side, 0), at(side, inner(side) + 0.5)];
      return [...half(-1), ...half(1).reverse()];
    });
  }

  // Both ends close beneath paving. At Samilgyo the deck hides the whole ramp.
  for (const [s, dir] of [[from, -1], [to, 1]]) {
    if (s !== 0 && s !== end) continue;
    const south = wall(s, -1), north = wall(s, 1), y = street(s);
    for (const k of both) {
      const q = [point(s, south, water(s)), point(s, north, water(s)), point(s, north, y + 0.035), point(s, south, y + 0.035)];
      k.quad(GRANITE, ...(dir > 0 ? q.reverse() : q));
    }
    const back = s + dir * cap;
    // Match every rounded corner across the end. A single long edge leaves tiny gaps
    // where a diagonal approach can miss both the path and the solid top of the wall.
    const stops = [south - cap, north + cap];
    for (const side of [-1, 1]) {
      const { w, lip, inner, shore } = section(s, side);
      stops.push(w, lip, inner, shore);
    }
    stops.sort((a, b) => a - b);
    for (const k of [near, light, paving]) loft(k, -1, min(s, back), max(s, back), stops.slice(1).map(() => k === near ? CLOSE : CAP), (u) =>
      stops.map((t) => [t, dir > 0 ? y - 0.06 : u === s ? y + 0.035 : ground(spot(u, t)) + 0.012]));
  }

  // A narrow flat top catches a walker even where the ramp allows a 1.6 m step.
  function fence(a, b, high = 1.1, solid = true, half = 0.2, over = 0) {
    const length = hypot(a[0] - b[0], a[2] - b[2]), dx = (b[2] - a[2]) / length, dz = (a[0] - b[0]) / length;
    const up = (p, h, d = 0) => [p[0] + d * dx, p[1] + h, p[2] + d * dz];
    const at = (t) => a.map((v, i) => mix(v, b[i], t));
    if (solid) {
      const start = at(-over / length), finish = at(1 + over / length);
      const ring = (h) => [up(start, h, -half), up(finish, h, -half), up(finish, h, half), up(start, h, half)];
      const top = ring(1.9), bottom = ring(0);
      light.quad(RAIL, ...top);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        light.quad(RAIL, bottom[j], bottom[k], top[k], top[j]);
      }
    }
    for (const h of [high * 0.49, high]) {
      if (lean) near.quad(RAIL, up(a, h - 0.09), up(b, h - 0.09), up(b, h), up(a, h));
      else near.bar(RAIL, up(a, h), up(b, h), 0.07);
    }
    const n = ceil(length / (lean ? 2.5 : 1.65));
    for (let i = 0; i <= n; i++) {
      const p = at(i / n);
      if (lean) near.quad(RAIL, p, up(p, 0, 0.1), up(p, high, 0.1), up(p, high));
      else near.bar(RAIL, p, up(p, high), 0.065);
    }
  }

  if (!from) {
    const lip = street(0), basin = water(0), sheet = "paint #a3c4bb", foam = "plain #d9e5dd";
    fence(point(0, wall(0, -1) - 0.3, lip), point(0, wall(0, 1) + 0.3, lip));
    for (const k of both) {
      const middle = [0, 1].map((i) => mean(pool.map((p) => p[i])));
      const rim = (y, inset = 0) => pool.map((p) => point(...p.map((v, i) => v - sign(v - middle[i]) * inset), y)).reverse();
      const outer = rim(lip + 0.16), inner = rim(lip + 0.16, 0.45);
      k.skin(GRANITE, [rim(lip - 0.35), outer], { cap: false });
      outer.forEach((p, i) => k.quad(COPING, p, outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]));
      k.quad(WATER, ...rim(lip + 0.1, 0.45));
      const drops = [[-1.9, lip + 0.19], [0.25, lip + 0.19], [0.56, basin + 2.35], [1.6, basin + 2.35], [1.95, basin + 0.04]];
      // People would find a foothold on the lip and step around the railing, so the shape they
      // bump into starts well below the street.
      if (k === light) drops.splice(0, 2, [0.24, lip - 1.95]);
      for (let i = 1; i < drops.length; i++) {
        const [a, y] = drops[i - 1], [b, z] = drops[i];
        k.quad(sheet, point(a, -2.5, y), point(b, -2.5, z), point(b, 2.5, z), point(a, 2.5, y));
      }
      for (const side of [-1, 1]) {
        const a = side * 2.5, b = side * 2.85;
        k.quad(GRANITE, point(0, a, lip + 0.11), point(0.25, a, lip + 0.11), point(0.56, a, basin + 2.35), point(0, a, basin + 2.35));
        k.quad(GRANITE, point(0, a, basin), point(1.9, a, basin), point(1.6, a, basin + 2.35), point(0, a, basin + 2.35));
        k.quad(COPING, point(0, a, basin + 2.35), point(1.6, a, basin + 2.35), point(1.6, b, basin + 2.35), point(0, b, basin + 2.35));
      }
    }
    for (const [t, u] of run(-2.5, 2.5, lean ? 0.65 : 0.2)) {
      near.quad(foam, point(1.85, t, basin + 0.08), point(2.2 + chance() * 0.45, t, basin + 0.06),
        point(2.2 + chance() * 0.45, u, basin + 0.06), point(1.85, u, basin + 0.08));
    }
  }
  for (const f of flights) if (f.top >= from && f.top < to) {
    const { top, foot, side, count, dir, start } = f, high = street(top) + 0.035, low = walkway(foot);
    const first = floor(count / 2), half = mix(high, low, first / count), landing = start + dir * first * 0.32, back = top - dir * 1.1;
    const at = (s, d, y) => point(s, wall(s, side) - side * d, y);
    const tread = (k, a, b, y, z) => {
      const q = [at(a, 0, y), at(b, 0, z), at(b, 2.35, z), at(a, 2.35, y)];
      k.quad(PAVING, ...((b - a) * side > 0 ? q.reverse() : q));
    };
    for (const k of both) tread(k, top - 1.1, top + 1.1, high, high);
    for (const [a, b, y, z, n] of [[start, landing, high, half, first], [landing, landing + dir * 1.5, half, half, 1], [landing + dir * 1.5, foot, half, low, count - first]]) {
      tread(light, a, b, y, z);
      for (let j = 0; j < n; j++) {
        const u = mix(a, b, j / n), v = mix(a, b, (j + 1) / n), h = mix(y, z, j / n);
        tread(near, u, v, h, h);
        if (y !== z) near.quad(GRANITE, at(v, 0, h), at(v, 2.35, h), at(v, 2.35, h + (z - y) / n), at(v, 0, h + (z - y) / n));
      }
      for (const d of [0.12, 2.23]) {
        near.bar(GRANITE, at(a, d, y), at(b, d, z), 0.21, 0.44);
        fence(at(a, d, y), at(b, d, z), 1.1, d > 1);
      }
      near.quad(GRANITE, at(a, 2.35, y), at(b, 2.35, z), at(b, 2.35, low - 0.05), at(a, 2.35, low - 0.05));
    }
    near.quad(GRANITE, at(start, 2.35, low), at(back, 2.35, low), at(back, 2.35, high), at(start, 2.35, high));
    fence(at(start, 2.23, high), at(back, 2.23, high));
    fence(at(back, -0.18, high), at(back, 2.23, high));
    near.quad(GRANITE, at(back, 0, low), at(back, 2.35, low), at(back, 2.35, high), at(back, 0, high));
  }

  for (const bridge of bridges) if (bridge.from >= from && bridge.from < to) {
    const { from: a, to: b } = bridge, granite = bridge.key === "gwangtonggyo";
    const edge = (s, side, drop) => point(s, wall(s, side) + side * 0.35, street(s) - drop);
    const rim = (d) => [edge(a, -1, d), edge(b, -1, d), edge(b, 1, d), edge(a, 1, d)];
    near.skin(granite ? GRANITE : CONCRETE, [rim(1.43), rim(0.06)], { base: true });
    for (const s of [a, b]) {
      near.bar(granite ? GRANITE : CONCRETE, edge(s, -1, 0.8), edge(s, 1, 0.8), 0.38, 1.34);
      // Cover the map's lower sidewalk rail too, or it becomes a step over this one.
      fence(edge(s, -1, 0), edge(s, 1, 0), 1.1, true, 0.67, 1.05);
    }
    const count = max(1, round((b - a) / 2.75));
    for (let j = 0; j < count; j++) {
      const s = mix(a, b, (j + 0.5) / count);
      const beam = granite ? GRANITE : j % 2 ? "concrete #94948e" : "concrete #9a9a94";
      if (lean) {
        // The slab and abutments hide three faces of each beam.
        for (const d of [-0.25, 0.25]) near.quad(beam, edge(s + d, -1, 1.41), edge(s + d, 1, 1.41), edge(s + d, 1, 1.87), edge(s + d, -1, 1.87));
        near.quad(beam, edge(s - 0.25, -1, 1.87), edge(s - 0.25, 1, 1.87), edge(s + 0.25, 1, 1.87), edge(s + 0.25, -1, 1.87));
      } else near.bar(beam, edge(s, -1, 1.645), edge(s, 1, 1.645), 0.5, 0.45);
    }
    if (granite) for (const t of [-2, 2]) for (const s of [a + 1, (a + b) / 2, b - 1]) {
      near.bar(GRANITE, point(s, t, bed(s)), point(s, t, street(s) - 1.4), 0.95);
    }
  }
  if (from < timber && timber < to) {
    const wood = "paint #927553", y = walkway(timber);
    const at = (d, side, h) => point(timber + d, section(timber + d, side).inner + side * 0.6, y + h);
    for (const k of both) k.quad(wood, at(-1, -1, 0), at(1, -1, 0), at(1, 1, 0), at(-1, 1, 0));
    near.bar(wood, at(0, -1, -0.12), at(0, 1, -0.12), 2, 0.2);
    for (const d of [-0.95, 0.95]) {
      const post = (side) => point(timber + d, section(timber + d, side).inner - side * 0.25, y);
      fence(post(-1), post(1), 1.1);
    }
    for (const t of [-4, 0, 4]) for (const d of [-0.78, 0.78]) near.bar(wood, point(timber + d, t, bed(timber)), point(timber + d, t, y), 0.16);
  }

  /** Rough blocks with a flat, worn top. */
  function boulder(s, t, y, length, width, height, across = false) {
    const rim = Array.from({ length: 8 }, (_, i) => {
      const a = (i + 0.5) * PI / 4, radius = (across ? 1 / cos(PI / 8) : 0.77 + chance() * 0.32) / 2;
      return [cos(a) * length * radius, sin(a) * width * radius];
    });
    const rings = [0, 0.75, 1].map((u) => rim.map(([x, z]) => {
      const scale = u === 1 ? 0.87 : 1;
      return point(s + x * scale, t + z * scale, y - height * (1 - u));
    }));
    if (lean && !across) {
      for (let i = 0; i < 8; i += 2) near.tri(ROCK, rings[0][i], rings[0][(i + 2) % 8], point(s, t, y));
    } else if (lean) near.skin(rock(), [rings[0], rings[2]]);
    else near.skin(rock(), rings);
    if (across) {
      const top = rim.map(([x, z]) => point(s + x * 0.7, t + z * 0.7, y));
      for (let i = 1; i < top.length - 1; i++) light.tri(ROCK, top[0], top[i], top[i + 1]);
    }
  }
  const fords = D.stones.map(({ line }) => line.map(onStream)).filter(([p]) => p && p[0] >= from && p[0] < to);
  for (const line of fords) {
    const route = line.map(([s, t]) => [t, s]).sort(([a], [b]) => a - b), s = route[1][1];
    const a = bank(s, -1).shore, b = bank(s, 1).shore, n = round((b - a) / 1.28);
    for (const [u, v] of parts(a, b, n)) {
      const t = (u + v) / 2, at = along(route, t);
      boulder(at, t, water(at) + 0.15, 1.05 + chance() * 0.4, (v - u - 0.35) / 0.87, 0.61, true);
    }
  }

  /** The blades arch outward, then the tips bend back down. */
  function tuft(s, t, y, height, n, spread, iris = false) {
    for (let j = 0; j < n; j++) {
      const a = chance() * PI * 2, dx = cos(a), dt = sin(a), h = height * (0.55 + chance() * 0.45);
      const w = 0.025 + chance() * 0.055, bend = spread * (0.35 + 0.65 * chance()), color = leaf();
      const p = (d, offset, up) => point(s + dx * d - dt * offset, t + dt * d + dx * offset, y + up);
      const left = p(bend * 0.56, w, h * 0.92), right = p(bend * 0.56, -w, h * 0.92);
      const tip = p(bend, 0, h * (0.58 + chance() * 0.42));
      if (lean) {
        if (!j) near.tri(color, p(0, -spread, 0), p(0, spread, 0), p(bend, 0, height));
        continue;
      }
      near.quad(color, p(0, w * 0.6, 0), p(0, -w * 0.6, 0), right, left);
      near.tri(color, left, right, tip);
      if (iris && j === 0) near.tri("plain #9991b0", left, right, p(bend * 0.5, 0, h + 0.09));
    }
  }
  /** A dome of leaves over a dark core. `n` is how many leaves lie on it, `size` how long they are. */
  function dome(s, t, y, rs, rt, h, n, size, colors, sides = 6) {
    const color = () => `plain ${pick(colors)}`, turn = chance() * PI, rag = Array.from({ length: sides }, () => 0.82 + chance() * 0.3);
    const p = (i, u) => { const a = turn + i * 2 * PI / sides, e = u * PI / 2, r = rag[i % sides]; return point(s + cos(a) * cos(e) * rs * r, t + sin(a) * cos(e) * rt * r, y + h * sin(e) * (0.9 + 0.12 * r)); };
    const top = point(s, t, y + h);
    for (let i = 0; i < sides; i++) {
      const c = color();
      if (lean) near.tri(c, p(i, 0), p(i + 1, 0), top);
      else { near.quad(c, p(i, 0), p(i + 1, 0), p(i + 1, 0.5), p(i, 0.5)); near.tri(color(), p(i, 0.5), p(i + 1, 0.5), top); }
    }
    for (let i = 0; i < n; i++) {
      const a = chance() * 2 * PI, e = 0.08 + 1.35 * chance() ** 1.2, f = (chance() - 0.5) * 2.2, long = size * (0.65 + chance() * 0.6), out = 0.15 + chance() * 0.5;
      const d = [cos(a) * cos(e), sin(a) * cos(e), sin(e)], up = [-cos(a) * sin(e), -sin(a) * sin(e), cos(e)], u = [-sin(a), cos(a), 0];
      const v = d.map((q, j) => (up[j] * cos(f) + u[j] * sin(f)) * 0.9 + q * out), w = d.map((_, j) => u[j] * cos(f) - up[j] * sin(f));
      const at = (g, k) => point(s + d[0] * rs * 0.92 + (v[0] * g + w[0] * k) * long, t + d[1] * rt * 0.92 + (v[1] * g + w[1] * k) * long, y + d[2] * h * 0.95 + (v[2] * g + w[2] * k) * long);
      near.quad(color(), at(-0.5, 0), at(0, 0.24), at(0.5, 0), at(0, -0.24));
    }
  }
  /** A round crown, closed on top, with strands of different lengths hanging from it. */
  function willow(s, t, y) {
    const h = 6 + chance() * 1.3, r = 2.35 + chance() * 0.55, waist = y + h * 0.66, c = [s + 0.35, t + 0.1];
    near.bar("plain #635543", point(s, t, y - 0.15), point(c[0] - 0.1, c[1], y + h * 0.4), 0.34);
    near.bar("plain #635543", point(c[0] - 0.1, c[1], y + h * 0.4), point(c[0] + 0.15, c[1], waist + 0.5), 0.24);
    const rim = Array.from({ length: 8 }, (_, i) => point(c[0] + cos(i * PI / 4) * r * 0.8, c[1] + sin(i * PI / 4) * r * 0.8, waist + 0.12));
    for (let i = 1; i < 7; i++) near.tri("plain #64803f", rim[0], rim[i + 1], rim[i]);
    dome(...c, waist, r, r, h * 0.34, lean ? 14 : 150, lean ? 0.9 : 0.55, crowns, lean ? 7 : 9);
    const both = (color, ...q) => { near.quad(color, ...q); near.quad(color, ...q.reverse()); };
    for (let i = 0; i < (lean ? 30 : 135); i++) {
      const a = i * 2.39996 + chance() * 0.4, d = r * (0.45 + 0.6 * chance() ** 0.55), face = a + PI / 2 + (chance() - 0.5) * 1.6;
      const from = waist + 0.2 + h * 0.3 * Math.sqrt(max(0, 1 - (d / r / 1.08) ** 2)), low = max(y + 1.2, waist - 0.5 - chance() * (0.8 + 2.3 * d / r)), wide = (lean ? 0.3 : 0.12) + chance() * 0.09;
      const at = (n, w) => point(c[0] + cos(a) * (d + 0.25 * sin(n * PI / 2)) + cos(face) * w, c[1] + sin(a) * (d + 0.25 * sin(n * PI / 2)) + sin(face) * w, mix(from, low, n));
      const steps = lean ? [0, 1] : [0, 0.45, 1], width = (n) => wide * (n === 1 ? 0.35 : 1);
      for (let e = 1; e < steps.length; e++) {
        const m = steps[e - 1], n = steps[e];
        both(`plain ${pick(crowns)}`, at(m, -width(m)), at(n, -width(n)), at(n, width(n)), at(m, width(m)));
      }
    }
  }
  // Roots follow the chords of the paving, not the curve between their ends.
  function bank(s, side) {
    const [a, b] = bands.find(([a, b]) => a <= s && b >= s), u = (s - a) / (b - a);
    const left = section(a, side), right = section(b, side);
    const at = (key) => mix(left[key], right[key], u);
    return { w: at("w"), lip: at("lip"), shore: at("shore"), inner: at("inner") };
  }
  // Reset the seed at each clump so a lean crown never moves the next plant.
  const noise = (s, side) => 0.53 * sin(s / 13.7 + side) + 0.32 * sin(s / 5.1 - side) + 0.15 * sin(s / 2.4 + side);
  const roots = (s, side) => { seed = 8701 + round(s * 1009) + side * 3149; chance(); };
  const clear = (s, margin) => !crossing(s, margin + 1.2) && abs(s - timber) > margin + 1
    && !fords.some((line) => abs(line[1][0] - s) < margin + 1)
    && !flights.some((f) => s >= f.from - margin && s <= f.to + margin);
  const trees = [];
  for (const side of [-1, 1]) {
    for (let s = from + 0.7; s < to - 0.7; s += (lean ? 1.5 : 0.95) + 0.25 * sin(s / 8 + side)) {
      roots(s, side);
      if (!planted(s, side) || !planted(s - 0.8, side) || !planted(s + 0.8, side)) continue;
      const { w, lip } = bank(s, side), t = mix(w, lip, 0.45 + chance() * 0.2), y = ledge(s) + 0.08, lush = noise(s, side), half = abs(w - lip) / 2;
      // Low drifts, then a few taller clumps, never evenly spaced.
      dome(s, t, y, 0.6 + 0.35 * chance(), half * (0.75 + 0.2 * chance()), max(0.22, 0.42 + 0.34 * lush + 0.22 * chance()), lean ? 1 : 10, lean ? 0.55 : 0.32, greens, lean ? 5 : 6);
      if (!lean && chance() < 0.2) tuft(s + 0.4, t, y, 0.6 + chance() * 0.6, 5, 0.4);
      if (sin(s * 0.91 + side) + lush > -0.25) {
        for (let i = 0; i < (lean ? 1 : 4); i++) {
          const a = s + chance() * 0.7 - 0.35, d = 0.35 + 0.8 * chance(), edge = bank(a, side).lip;
          const p = (x, out, up) => point(a + x, edge - side * out, y + up);
          const wide = lean ? 0.3 : 0.12, q = [p(-wide, -0.1, 0.12), p(wide, -0.1, 0.12), p(wide, 0.16, -d * 0.3), p(-wide, 0.16, -d * 0.3)];
          // The stream side of the north wall looks the other way.
          near.quad(leaf(), ...(side > 0 ? q.reverse() : q));
          const tip = p(chance() * 0.14 - 0.07, 0.14, -d), left = p(-wide, 0.16, -d * 0.3), right = p(wide, 0.16, -d * 0.3);
          near.tri(leaf(), ...(side > 0 ? [left, tip, right] : [right, tip, left]));
        }
      }
    }
    const drift = (s) => s > 7 && clear(s, 0.9) && sin(s * 0.41 + side * 1.9) + 0.6 * noise(s, side) > -0.86;
    const pocket = (s) => {
      const { shore, inner } = bank(s, side), room = abs(inner - shore);
      const width = min(room - 0.4, 2.6 + 0.6 * sin(s * 0.36 + side) + 0.3 * sin(s * 0.86 + side) + 0.13 * sin(s * 1.6));
      return { shore, width, y: water(s) + 0.6 };
    };
    let length = 0, available = 0;
    for (const [a, b] of run(from + 0.55, to - 0.55, 1.12)) {
      const s = (a + b) / 2;
      if (s > 7 && clear(s, 0)) available += b - a;
      if (!drift(s)) continue;
      roots(s, side);
      length += b - a;
      const soil = (u) => {
        const { shore, width, y } = pocket(u), t = shore + side * width;
        return [[t, water(u) + 0.1], [t, y], [shore + side * width * 0.45, y + 0.1 + 0.07 * sin(u * 1.7)], [shore, y - 0.24], [shore, water(u) - 0.06]];
      };
      for (const k of both) {
        loft(k, side, a, b, [SOIL, mossy(a, side), mossy(b, -side), ROCK], soil);
        for (const [u, dir] of [[a, -1], [b, 1]]) if (u <= from + 0.56 || u >= to - 0.56 || !drift(u + dir * (b - a) / 2)) {
          const [p, q, r, v, w] = soil(u).map(([t, y]) => point(u, t, y));
          for (const f of [[p, q, r], [p, r, v], [p, v, w]]) k.tri(SOIL, ...(dir === side ? f : f.reverse()));
        }
      }
      const { shore, width, y } = pocket(s), lush = noise(s, side);
      if (!lean || sin(s * 7.3 + side) > -0.35) {
        const u = 0.55 + 0.2 * chance();
        // One clump beside the water and one on the step above it.
        for (const v of width > 1.9 ? [u - 0.28, u + 0.16] : [u]) dome(s + chance() * 0.6 - 0.3, shore + side * width * v, y, 0.5 + 0.35 * chance(), width * (width > 1.9 ? 0.18 : 0.28) + 0.1 * chance(), max(0.2, 0.36 + 0.3 * lush + 0.2 * chance()), lean ? 1 : 9, lean ? 0.55 : 0.3, greens, lean ? 5 : 6);
      }
      for (let j = 0; j < (lean ? 0 : 2); j++) {
        const u = chance() * 0.35 + 0.08;
        tuft(s + chance() * 0.78 - 0.39, shore + side * width * u, y - 0.2 * (1 - u) - 0.05, 0.7 + 0.38 * lush + 0.36 * chance(), 4, 0.4, lush < -0.25);
      }
      if (sin(s * 2.36 + side) > 0.47) {
        roots(s + 0.23, side);
        const h = 0.18 + chance() * 0.32;
        boulder(s, shore - side * 0.07, water(s) + h, h * 2.35, h * 1.75, h + 0.18);
      }
      if (width > 1.3 && clear(s, 5)) trees.push({ s, t: shore + side * width / 2, y, side });
    }
    if (!lean) console.log(`${side > 0 ? "North" : "South"} shore: ${round(100 * length / available)}% of available steps planted.`);
  }
  const plantedAt = [];
  for (const [i, fraction] of (to - from > 200 ? [0.2, 0.5, 0.83] : [0.62]).entries()) {
    const target = mix(from, to, fraction) + 14 * sin(from + i * 7);
    const score = (p) => abs(p.s - target) + (p.side === (i % 2 ? 1 : -1) ? 25 : 0);
    const site = [...trees].sort((a, b) => score(a) - score(b))[0];
    if (!site) throw new Error("No clear tree site.");
    plantedAt.push(site.s); roots(site.s, site.side);
    willow(site.s, site.t, site.y);
  }
  if (!lean) console.log("Willows at", plantedAt.map(round).join(", "));
  const ends = [from, ...bands.map(([, b]) => b)];
  const outline = [-1, 1].flatMap((side) => (side < 0 ? ends : [...ends].reverse()).map((s) => spot(s, wall(s, side))));
  return { near, light, paving, outline };
}

function detail(k, [x, north], base, lean = false) {
  const out = soup();
  // Anchor the packing grid in the city, not at the lowest point of each file.
  // Otherwise a level sheet of water can rise 2 cm across a phone file boundary.
  const step = lean ? 0.03 : 0.008, origin = [x, base, -north], least = [Infinity, Infinity, Infinity];
  for (const list of k.sets.values()) for (let j = 0; j < list.length; j++) least[j % 3] = min(least[j % 3], list[j]);
  const coordinate = (v, i) => {
    // The phone simplifier first rounds to 2 cm. A common multiple starts both grids.
    const q = lean && v === least[i] ? floor(v / 0.06) * 0.06 : round(v / step) * step;
    return q - origin[i];
  };
  for (const [name, list] of k.sets) {
    const [words, hex] = name.split(" #"), kind = surfaceOf({ name: words }), color = parseInt(hex, 16);
    for (let i = 0; i < list.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), normal = cross(sub(b, a), sub(c, a));
      if (hypot(...normal) < 1e-5) continue;
      // Adjacent water quads share the same normal as well as the same corners. Leaves mostly face the sky, or they glitter.
      const flat = unit(normal), n = WATERS.includes(name) ? [0, 1, 0] : foliage.has(name) ? unit([flat[0] * 0.5, abs(flat[1]) * 0.5 + 0.5, flat[2] * 0.5]) : flat;
      for (const q of [a, b, c]) {
        out.position.push(...q.map(coordinate));
        out.normal.push(...n); out.uv.push(0, 0); out.color.push(color);
      }
      out.kind.push(kind); out.under.push(kind); out.picture.push(0); out.flat.push(0);
    }
  }
  return out;
}

/** Keep the exact edges, especially the narrow parapet and the gap at the stair. */
function distant(k, [x, north], base) {
  const corners = [], faces = [], seen = new Map();
  let previous = [0, 0, 0];
  for (const [name, list] of k.sets) {
    const face = [name.slice(-7), "plain"];
    for (let i = 0; i < list.length; i += 3) {
      const q = [list[i] - x, list[i + 1] - base, -list[i + 2] - north].map((v) => round(v * 10));
      const key = q.join();
      if (!seen.has(key)) {
        seen.set(key, seen.size);
        corners.push(...q.map((v, j) => v - previous[j]));
        previous = q;
      }
      face.push(seen.get(key));
    }
    faces.push(face);
  }
  return { corners, faces };
}

function checkCap({ from, to }, paving, outline) {
  const roof = roofsOf([...paving.sets.values()]), solid = { low: -Infinity, high: Infinity };
  const start = from === 0 ? -cap - 1 : from, last = to === end ? to + cap + 1 : to;
  let missing = 0, looked = 0;
  for (let s = start; s <= last; s += 0.25) for (let t = wall(s, -1) - cap - 1; t <= wall(s, 1) + cap + 1; t += 0.25) {
    const p = spot(s, t);
    if (ground(p) >= street(s) - 0.15 || inside(p, outline) || ((s === from || s === to) && channel([s, t]))) continue;
    looked++;
    if (roof(solid, p[0], -p[1]) < street(s) - 0.1) {
      if (missing < 3) console.log("Uncovered at", s, t, ground(p), roof(solid, p[0], -p[1]));
      missing++;
    }
  }
  console.log(`Cap: ${missing} of ${looked} ramp samples uncovered.`);
  if (missing) throw new Error("A ground ramp shows outside the paving.");
}

const source = "https://www.openstreetmap.org/copyright";
const notes = "Walls, water, paths, stairs, fountain and crossings from OpenStreetMap. Heights estimated from the old ground with water 5 m below the street. The cascade, wall split, shore curves, steps, planting, street trees, lane positions beside the stream, colors, bridge piers, widths and thicknesses are estimates. The east cut ends beneath Samilgyo. Drawing: https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/cheonggyecheon.mjs";

// Tiny upright triangles under the paving define a hull, not a second walking surface.
// The high corner keeps even the upstream parapet within the roof search's 6 m allowance.
function hull({ ends, side, from, to, deck }) {
  const k = shape();
  const mark = ([x, y], top) => k.tri(CONCRETE, [x, top, -y], [x, top - 0.1, -y], [x + 0.1, top - 0.1, -y]);
  if (ends) {
    // Support the corners of the cap all the way back to level ground.
    for (const [i, [x, y]] of ends.entries()) {
      mark([x, y], street(to) - 0.4);
      const s = i ? to + 0.4 : from - 0.4;
      mark(spot(s, wall(s, side) + side * cap), street(to) - 0.4);
    }
  } else {
    const stations = deck ? [from, to] : [from || -cap, ...sections({ from, to }).map(([, s]) => s)];
    for (const s of stations) for (const side of [-1, 1]) {
      mark(spot(s, wall(s, side) + side * (deck ? 1 : cap)), street(s) - (deck ? 0.8 : 0.35));
    }
  }
  return k;
}

/** Flood the actual rounded light tops, not the lines used to draw them. The only
 * allowed ways down are the first risers, so close just those during the flood. */
function checkBarrier(scene) {
  const step = 0.2, west = -750, south = -750, width = 4300, height = 1000;
  const grid = new Uint8Array(width * height), queue = new Int32Array(grid.length);
  const column = (x) => round((x - west) / step), row = (y) => round((y - south) / step);
  const cell = ([x, y]) => row(y) * width + column(x);
  function fill([ax, ay], [bx, by], [cx, cy]) {
    const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay, det = ux * vy - uy * vx;
    if (abs(det) < 1e-7) return;
    for (let i = column(min(ax, bx, cx)); i <= column(max(ax, bx, cx)); i++) {
      for (let j = row(min(ay, by, cy)); j <= row(max(ay, by, cy)); j++) {
        const x = west + i * step - ax, y = south + j * step - ay;
        const u = (x * vy - y * vx) / det, v = (y * ux - x * uy) / det;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) grid[j * width + i] = 1;
      }
    }
  }
  for (const m of scene.models) if (m.open && m.name?.startsWith("cheonggyecheon-")) {
    const tops = cornersOf(m).map(([x, y, z]) => {
      const p = [x / 10, z / 10];
      return y / 10 + hills.low > street(onStream(p)[0]) + 1.6 ? p : null;
    });
    for (const [, , ...f] of m.faces) for (let i = 0; i < f.length; i += 3) {
      const p = f.slice(i, i + 3).map((j) => tops[j]);
      if (p.every(Boolean)) fill(...p);
    }
  }
  for (const { start, side } of flights) {
    const at = (s, d) => spot(s, wall(s, side) - side * d);
    const a = start - 0.19, b = start + 0.19;
    fill(at(a, -0.18), at(b, -0.18), at(b, 2.24));
    fill(at(b, 2.24), at(a, 2.24), at(a, -0.18));
  }
  let head = 0, tail = 0;
  const enter = (i) => { if (!grid[i]) { grid[i] = 2; queue[tail++] = i; } };
  for (let i = 0; i < width; i++) { grid[i] = 1; grid[grid.length - i - 1] = 1; }
  for (let i = 0; i < height; i++) { grid[i * width] = 1; grid[i * width + width - 1] = 1; }
  enter(width + 1);
  for (const b of bridges) enter(cell(spot((b.from + b.to) / 2)));
  while (head < tail) {
    const i = queue[head++];
    enter(i - 1); enter(i + 1); enter(i - width); enter(i + width);
  }
  let count = 0;
  for (let s = 0.5; s < end; s += step) {
    if (crossing(s, 0.4)) continue;
    for (let t = wall(s, -1) + 0.5; t < wall(s, 1) - 0.5; t += step) {
      if (flights.some((f) => abs(s - f.top) < 1.35 && abs(wall(s, f.side) - t) < 2.6)) continue;
      if (grid[cell(spot(s, t))] === 2) throw new Error(`Open barrier into cut at s ${s.toFixed(1)}, t ${t.toFixed(1)}.`);
      count++;
    }
  }
  console.log(`Barrier flood: ${tail} street and deck cells at 0.2 m, none of ${count} channel samples reached.`);
}

// Check the packed surfaces too: the two packers round heights differently.
const waterlines = { full: [], phone: [] };
function cost(file, model, lines) {
  const data = gunzipSync(file), { head, index, place, normal, color, picture } = readNear(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  if (lines) {
    const tints = WATERS.map((name) => parseInt(name.slice(-6), 16)), offset = [model.near[0], model.foot, -model.near[1]], line = [];
    for (const i of index) {
      const k = i * 4;
      if (!tints.includes(color[k] << 16 | color[k + 1] << 8 | color[k + 2])) continue;
      for (let j = 0; j < 3; j++) line.push(offset[j] / 10 + head.low[j] + place[k + j] * head.step);
    }
    lines.push(line);
  }
  const bytes = index.byteLength + place.byteLength + normal.byteLength + color.byteLength + picture.byteLength + 5 * 1024 ** 2 + 5.4;
  return [head.faces, head.corners, file.length, bytes];
}
function checkWater() {
  for (const [name, lines] of Object.entries(waterlines)) {
    const roof = roofsOf(lines), solid = { low: -Infinity, high: Infinity };
    for (const t of [-1, 0, 1]) {
      let last = Infinity;
      for (let i = 1; i < end * 10; i++) {
        const s = i / 10;
        const [x, y] = spot(s, t), h = roof(solid, x, -y) + hills.low;
        if (h > last + 1e-6 || abs(h - water(s)) > 0.05) throw new Error(`${name} water at ${s}, ${t}: ${last} to ${h}.`);
        last = h;
      }
    }
    console.log(`${name} water: continuous and never uphill along three lines, every 10 cm.`);
  }
}
/** Walk a grid of the district and pick close-ups the way near.ts does, with and without the stream. */
function checkPhones() {
  const list = scene.models.filter((m) => existsSync(`${folder}near/${m.name}-small.bin`)).map((m) => {
    const [triangles, , , bytes] = cost(readFileSync(`${folder}near/${m.name}-small.bin`)), low = [Infinity, Infinity, Infinity], high = low.map((v) => -v);
    for (const [x, y, z] of cornersOf(m)) [x / 10, y / 10, z / 10].forEach((v, j) => { low[j] = min(low[j], v); high[j] = max(high[j], v); });
    return { name: m.name, low, high, cost: { triangles, bytes } };
  });
  const open = (list, eye) => {
    const far = (m) => hypot(...eye.map((v, j) => max(m.low[j] - v, 0, v - m.high[j]))), held = [];
    const near = list.map((m) => ({ ...m, far: far(m) })).filter((m) => m.far < 560 + 0.25 * max(...m.high.map((v, j) => v - m.low[j]))).sort((a, b) => a.far - b.far);
    for (const m of near) if (makeRoom(held, m, ROOM.small)?.length === 0) held.push(m);
    return held;
  };
  let most = { triangles: 0, bytes: 0 };
  const lost = new Map();
  for (let x = -1400; x <= 800; x += 25) for (let y = -1250; y <= 0; y += 25) {
    const eye = [x, street(1000) - hills.low + 2, y], all = open(list, eye), names = new Set(all.map((m) => m.name));
    for (const k of ["triangles", "bytes"]) most[k] = max(most[k], all.reduce((sum, m) => sum + m.cost[k], 0));
    for (const m of open(list.filter((m) => !m.name.startsWith("cheonggyecheon-")), eye)) if (!names.has(m.name)) lost.set(m.name, min(m.far, lost.get(m.name) ?? Infinity));
  }
  console.log(`Phones hold at most ${most.triangles} triangles and ${(most.bytes / 1e6).toFixed(1)} MB. Landmarks that lose their close-up to the stream: ${[...lost].map(([name, far]) => `${name} from ${round(far)} m`).join(", ") || "none"}.`);
  // At the very edge of the 560 m range the nearer stream goes first. Closer than that, a landmark must keep its detail.
  if (min(...lost.values()) < 500) throw new Error("The stream takes room from a landmark.");
}
const totals = Array(10).fill(0);
function report(id, row) {
  if (row !== totals) row.forEach((v, i) => totals[i] += v);
  console.log(id, row.map((v, i) => i === 9 ? `${(v / 1e6).toFixed(3)} MB` : i % 3 === 2 ? `${(v / 1024).toFixed(1)} KB` : v).join(" "));
}
console.log("Light, full, phone (triangles, corners, size), phone memory:");
const chosen = process.argv.slice(2), wanted = (id) => !chosen.length || chosen.includes(id);
for (const id of chosen) if (id !== "trees" && !models.some((r) => r.id === id)) throw new Error(`Unknown stretch: ${id}`);
prepare(scene);
for (const r of models) {
  const { id, name, from, to } = r, here = spot((from + to) / 2).map((v) => round(v * 10) / 10);
  if (!wanted(id)) {
    if (existsSync(`${folder}models/${id}.json`)) scene = put(scene, json(`models/${id}.json`));
    continue;
  }
  const base = hills.low + round(10 * (baseOf(r) - hills.low)) / 10;
  const { light, near, paving, outline } = r.near ? stretch(r, false) : { light: hull(r) };
  if (near) checkCap(r, paving, outline);
  const model = { id, name, building: `r${D.river}`, by: "andyszy", at: degrees(here), source, license: "ODbL-1.0", ...(near && { near: true, open: true }), partly: true, replaces: [], notes, ...distant(light, here, base) };
  scene = put(scene, model);
  const bad = checkModel(model, `${id}.json`, { center, reach: scene.reach, outlines: outlinesOf(scene) });
  if (bad.length) throw new Error(bad.join("\n"));
  const count = model.faces.reduce((n, f) => n + (f.length - 2) / 3, 0);
  const row = [count, model.corners.length / 3];
  if (near) {
    const { full } = await packNear(detail(near, here, base), { spots: [] });
    const { small } = await packNear(detail(stretch(r, true).near, here, base, true), { spots: [] });
    const placed = scene.models.find((m) => m.name === id);
    const rich = cost(full, placed, waterlines.full), phone = cost(small, placed, waterlines.phone);
    row.push(...rich.slice(0, 3), ...phone);
    if (rich[0] > 110000 || full.length > 1100 * 1024 || phone[0] > 26000 || small.length >= 400 * 1024) throw new Error(`${id} exceeds the stream budget.`);
    writeFileSync(`${folder}near/${id}.bin`, full);
    writeFileSync(`${folder}near/${id}-small.bin`, small);
  }
  saveModel(folder, model);
  row.splice(2, 0, readFileSync(`${folder}models/${id}.json`).length);
  report(id, row);
}
report("Total", totals);
if (!chosen.length) {
  checkWater();
  checkPhones();
}
if (stretches.every((r) => scene.models.some((m) => m.name === r.id))) checkBarrier(scene);
writeFileSync(folder + "scene.json", JSON.stringify(scene));
if (models.some((m) => wanted(m.id))) {
  const facts = json("facts.json");
  const id = `r${D.river}`;
  facts[id] = { ...facts[id], name: "Cheonggyecheon" };
  writeFileSync(folder + "facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
}
if (wanted("trees")) {
  const file = folder + "trees.bin", data = readFileSync(file), kept = [];
  for (let i = 0; i < data.length; i += 6) {
    const q = onStream([data.readInt16LE(i) / 2, data.readInt16LE(i + 2) / 2]);
    // Every tree this close behind the wall is one of ours, from an earlier run.
    if (!q || q[0] < 0 || q[0] > end || abs(q[1]) > abs(wall(...q)) + 6) kept.push(data.subarray(i, i + 6));
  }
  const gone = data.length / 6 - kept.length, rows = streetTrees();
  writeFileSync(file, Buffer.concat([...kept, ...rows]));
  console.log(`${gone} trees removed from the channel and its edges, ${rows.length} street trees planted.`);
}

/** A row of ordinary trees behind each wall. Skip a spot rather than crowd a lane, a building, a stair or a lamp. */
function streetTrees() {
  const local = (list) => list.filter((r) => pairs(r.slice(1)).some(({ x, y }) => { const q = onStream([x, y]); return q && abs(q[1]) < 45; }));
  const lanes = local(scene.roads).flatMap(([width, ...flat]) => { const p = pairs(flat); return p.slice(1).map((b, i) => [p[i], b, width / 2]); });
  const rings = [...scene.buildings.map((r) => r.slice(2)), ...scene.parts.map((r) => r.slice(10))].map(pairs)
    .filter((r) => r.some(({ x, y }) => { const q = onStream([x, y]); return q && abs(q[1]) < 45; }));
  const posts = [...local(scene.roads).flatMap(lamps), ...scene.posts.map(([x, y]) => [x / 2, y / 2])];
  const lane = ([x, y]) => min(...lanes.map(([a, b, half]) => {
    const dx = b.x - a.x, dy = b.y - a.y, u = max(0, min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return hypot(x - a.x - u * dx, y - a.y - u * dy) - half;
  }));
  let seed = 77003;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rows = [], count = {};
  for (const side of [1, -1]) for (let s = 5; s < end - 5;) {
    let best;
    for (let d = 2.9; d <= 4.6; d += 0.1) {
      const p = spot(s, wall(s, side) + side * d).map((v) => round(v * 2) / 2), q = onStream(p), off = abs(q[1]) - abs(wall(...q));
      const level = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([x, y]) => abs(ground([p[0] + x, p[1] + y]) - street(s)) < 0.1);
      const room = lane(p);
      if (off < 2.6 || !level || room < 3 || (best && best.room >= room)) continue;
      if (min(...rings.map((r) => apart(r, ...p))) < 3 || posts.some(([x, y]) => hypot(x - p[0], y - p[1]) < 3)) continue;
      if (crossing(s, 6) || flights.some((f) => f.side === side && abs(s - f.top) < 5)) continue;
      best = { p, room };
    }
    if (!best) { s += 1; continue; }
    const row = Buffer.alloc(6);
    row.writeInt16LE(best.p[0] * 2, 0); row.writeInt16LE(best.p[1] * 2, 2);
    row[4] = round(55 + 25 * chance()); row[5] = chance() < 0.75 ? 0 : 4;
    rows.push(row);
    const key = `${side > 0 ? "north" : "south"} ${stretches.find((r) => s < r.to).name.split(", ")[1]}`;
    count[key] = (count[key] ?? 0) + 1;
    s += 9 + 5 * chance();
  }
  console.log("Street trees:", Object.entries(count).map(([k, n]) => `${k} ${n}`).join(", "));
  return rows;
}
