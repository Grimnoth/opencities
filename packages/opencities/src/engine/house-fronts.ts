import * as THREE from "three";
import { cornersOf } from "./corners.ts";
import { pairs, rollOf } from "./facades.ts";
import { footing, type Ground } from "./hills.ts";
import { HOUSES, type Mark } from "./houses.ts";
import { ROOF, type Part } from "./parts.ts";
import { FACADE } from "./shaders.ts";
import type { Rows, Spot as Square } from "./squares.ts";

/** How far from the middle of the view houses get their fronts, in meters, and how many triangles all of them may have. */
export const REACH = { walking: 150, above: 240 }, MOST = { small: 50_000, large: 160_000 };
/** One mesh holds about this many triangles, so none takes long to finish. */
const BATCH = 12_000;

type Color = readonly number[];
const colors = new Map<string, Color>();
const rgb = (hex: string): Color => { let own = colors.get(hex); if (!own) colors.set(hex, (own = new THREE.Color(hex).toArray())); return own; };
const shade = (c: Color, by: number): Color => c.map((v) => Math.min(1, v * by));

/** A wall to draw on. `u` runs along it from the left as someone in front of it sees it, `h` is the height above the house's footing and `v` how far something stands out. */
type Wall = { a: THREE.Vector2; dx: number; dy: number; len: number; foot: number };
type Mesh = ReturnType<typeof cornersOf>;
type Spot = readonly [u: number, h: number, v: number];

/** A small set of shapes that every style is made of. Another style should need only these. */
function kit(mesh: Mesh, { a, dx, dy, foot }: Wall, seed: number) {
  const about = [seed, 0, FACADE.plain, 80];
  const put = ([u, h, v]: Spot, n: Color, color: Color, x = u, /* Upright pieces are wall, so lamps light them and snow stays off. Only what faces up counts as roof. */ y = n[1] > 0.5 ? -1 : Math.max(h, 0.01), kind: readonly number[] = about) => mesh.put(a.x + dx * u + dy * v, foot + h, -(a.y + dy * u - dx * v), n[0], n[1], n[2], x, y, kind, color);
  /** A flat piece with four corners, facing `along`, `up` and `out` as the wall sees it. */
  const quad = (p: Spot, q: Spot, r: Spot, s: Spot, color: Color, [along, up, out]: Spot = [0, 0, 1]) => {
    const n = [dx * along + dy * out, up, -dy * along + dx * out], first = put(p, n, color);
    put(q, n, color);
    const third = put(r, n, color);
    mesh.again(first); mesh.again(third);
    put(s, n, color);
  };
  const tool = {
    quad,
    panel: (u0: number, u1: number, h0: number, h1: number, v: number, color: Color) => quad([u0, h0, v], [u1, h0, v], [u1, h1, v], [u0, h1, v], color),
    /** A block that stands out of the wall. Its back isn't drawn. */
    box(u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, color: Color) {
      tool.panel(u0, u1, h0, h1, v1, color);
      quad([u0, h1, v1], [u1, h1, v1], [u1, h1, v0], [u0, h1, v0], color, [0, 1, 0]);
      if (h0 > 0.3) quad([u0, h0, v0], [u1, h0, v0], [u1, h0, v1], [u0, h0, v1], shade(color, 0.8), [0, -1, 0]);
      quad([u0, h0, v0], [u0, h0, v1], [u0, h1, v1], [u0, h1, v0], color, [-1, 0, 0]);
      quad([u1, h0, v1], [u1, h0, v0], [u1, h1, v0], [u1, h1, v1], color, [1, 0, 0]);
    },
    /** A flat strip from one spot of the wall to another, such as a slanted timber. */
    strip(u0: number, h0: number, u1: number, h1: number, wide: number, v: number, color: Color) {
      const l = Math.hypot(u1 - u0, h1 - h0) || 1, x = (-(h1 - h0) / l) * wide / 2, y = ((u1 - u0) / l) * wide / 2;
      quad([u0 - x, h0 - y, v], [u1 - x, h1 - y, v], [u1 + x, h1 + y, v], [u0 + x, h0 + y, v], color);
    },
    triangle(p: Spot, q: Spot, r: Spot, color: Color) { const n = [dy, 0, dx]; put(p, n, color); put(q, n, color); put(r, n, color); },
    /** A window pane, which mirrors the sky and has its own light after dark. */
    glass(u0: number, u1: number, h0: number, h1: number, v: number) {
      const kind = [seed, 0, FACADE.glass, h1 + (h1 > 5.8 ? 1.2 : 0.3)], n = [dy, 0, dx], c = [0.2, 0.22, 0.24], first = put([u0, h0, v], n, c, 0, h0, kind);
      put([u1, h0, v], n, c, 1, h0, kind);
      const third = put([u1, h1, v], n, c, 1, h1, kind);
      mesh.again(first); mesh.again(third);
      put([u0, h1, v], n, c, 0, h1, kind);
    },
    /** A pane in a frame, with a bar across where the two sashes meet, or upright between two casements. */
    window(u: number, w: number, h0: number, h1: number, v: number, frame: Color, bar: "across" | "upright" | "both" = "across") {
      const t = 0.09;
      tool.glass(u - w / 2, u + w / 2, h0, h1, v + 0.02);
      for (const [x0, x1, y0, y1] of [[u - w / 2 - t, u + w / 2 + t, h1, h1 + t], [u - w / 2 - t, u - w / 2, h0, h1], [u + w / 2, u + w / 2 + t, h0, h1]]) tool.panel(x0, x1, y0, y1, v + 0.06, frame);
      if (bar !== "upright") tool.panel(u - w / 2, u + w / 2, (h0 + h1) / 2 - 0.035, (h0 + h1) / 2 + 0.035, v + 0.05, frame);
      if (bar !== "across") tool.panel(u - 0.035, u + 0.035, h0, h1, v + 0.05, frame);
    },
  };
  return tool;
}
type Kit = ReturnType<typeof kit>;

type House = { k: Kit; /** How long the wall is, and how high its gutter. */ len: number; eaves: number; /** The wall's color, and a number from 0 to 1 for each choice that this house makes. */ wall: Color; roll: (salt: number) => number; /** Whether this is the side with the door, and the free space in front of it in meters. */ front: boolean; gap: number; shop: boolean; walk: number; /** Whether it stands in line with that side, as part of the same front. */ street: boolean; /** The line of the roof above this wall, from left to right, where it rises above the gutter. */ gable?: [u: number, top: number][] };

/** A New York or Boston row house: steps up to a tall parlor floor, stone lintels and a heavy cornice. */
function brownstone({ k, len, eaves, wall, roll, front, gap, shop }: House) {
  if (!front || eaves < 6) return;
  const stone = shade(wall, 1.12), dark = shade(wall, 0.72), frame = rgb(["#2e2a27", "#3b2f28", "#ded6c4"][Math.floor(roll(41) * 3)]), wood = rgb(["#3d2417", "#5a2e1c", "#1f2a26", "#241d1a"][Math.floor(roll(42) * 4)]);
  const crown = rgb(["#4a352b", "#5c4334", "#2f2b28", "#6b4a3a"][Math.floor(roll(43) * 4)]), units = len > 9.5 ? Math.round(len / 6.4) : 1, wide = len / units;
  k.panel(0, len, 0, eaves, 0.08, wall);
  // The steps climb over the sidewalk's edge only where there is room to walk past them.
  const deep = shop ? 0 : Math.min(3, gap - 2.2), stoop = deep > 1.4 && eaves > 8, rise = stoop ? 1.75 : 0.35, cornice = eaves > 9 ? 1 : 0.8;
  const ground = shop ? 3.9 : rise, floors = Math.max(1, Math.round((eaves - cornice - ground - 0.5) / 3.35)), storey = (eaves - cornice - ground - 0.5) / (floors + 0.25);
  for (let n = 0; n < units; n++) {
    const from = n * wide, bays = wide < 4.6 ? 2 : wide < 8 ? 3 : Math.round(wide / 2.2), step = (wide - 0.5) / bays, at = (i: number) => from + 0.25 + step * (i + 0.5), left = roll(44) < 0.5, door = left ? 0 : bays - 1, w = Math.min(1.08, step * 0.56);
    for (let f = 0; f < floors; f++) {
      const tall = f === 0 && !shop, h = ground + (f ? storey * (f + 0.25) : 0), high = tall ? storey * 1.25 - 0.95 : Math.min(2, storey - 1.25), sill = h + (tall ? 0.45 : 0.8);
      for (let i = 0; i < bays; i++) {
        if (tall && i === door) continue;
        const u = at(i);
        k.window(u, w, sill, sill + high, 0.08, frame);
        k.box(u - w / 2 - 0.2, u + w / 2 + 0.2, sill + high + 0.06, sill + high + 0.32, 0.08, tall ? 0.34 : 0.24, stone);
        k.box(u - w / 2 - 0.14, u + w / 2 + 0.14, sill - 0.16, sill, 0.08, 0.26, stone);
      }
    }
    if (!shop) {
      const u = at(door), dw = Math.min(1.3, step * 0.72), top = rise + 2.35;
      k.box(u - dw / 2 - 0.34, u - dw / 2, rise, top + 0.55, 0.08, 0.3, stone);
      k.box(u + dw / 2, u + dw / 2 + 0.34, rise, top + 0.55, 0.08, 0.3, stone);
      k.panel(u - dw / 2, u + dw / 2, rise, top, 0.1, wood);
      for (const s of [-1, 1]) k.glass(u + s * dw / 4 - dw * 0.15, u + s * dw / 4 + dw * 0.15, rise + 1.05, top - 0.2, 0.13);
      k.glass(u - dw / 2, u + dw / 2, top + 0.08, top + 0.5, 0.11);
      // The hood over the door rests on two brackets.
      k.box(u - dw / 2 - 0.5, u + dw / 2 + 0.5, top + 0.55, top + 0.85, 0.08, 0.72, stone);
      for (const s of [-1, 1]) k.box(u + s * (dw / 2 + 0.2) - 0.11, u + s * (dw / 2 + 0.2) + 0.11, top + 0.1, top + 0.55, 0.3, 0.6, dark);
      if (stoop) {
        const steps = 9, half = dw / 2 + 0.2, landing = 0.75, run = (deep - landing) / steps;
        k.quad([u - half, rise, landing], [u + half, rise, landing], [u + half, rise, 0], [u - half, rise, 0], stone, [0, 1, 0]);
        for (let i = 0; i < steps; i++) {
          const v = landing + i * run, h = rise * (1 - i / steps), low = rise * (1 - (i + 1) / steps);
          k.panel(u - half, u + half, low, h, v, dark);
          k.quad([u - half, low, v + run], [u + half, low, v + run], [u + half, low, v], [u - half, low, v], stone, [0, 1, 0]);
        }
        for (const s of [-1, 1]) {
          const x0 = u + s * half, x1 = u + s * (half + 0.24), rail = 0.62;
          for (const [x, side] of [[x0, -s], [x1, s]]) {
            k.quad([x, 0, 0], [x, 0, landing], [x, rise + rail, landing], [x, rise + rail, 0], wall, [side, 0, 0]);
            k.quad([x, 0, landing], [x, 0, deep], [x, rail, deep], [x, rise + rail, landing], wall, [side, 0, 0]);
          }
          const [l, r] = s < 0 ? [x1, x0] : [x0, x1];
          k.quad([l, rise + rail, landing], [r, rise + rail, landing], [r, rise + rail, 0], [l, rise + rail, 0], stone, [0, 1, 0]);
          k.quad([l, rail, deep], [r, rail, deep], [r, rise + rail, landing], [l, rise + rail, landing], stone, [0, 0.8, 0.6]);
          k.box(l - 0.07, r + 0.07, 0, 1.15, deep - 0.05, deep + 0.35, stone);
          k.box(l - 0.13, r + 0.13, 1.15, 1.28, deep - 0.11, deep + 0.41, stone);
        }
        // An iron fence closes off the sunken yard beside the steps, with the windows of the garden floor behind it.
        const iron = [0.05, 0.05, 0.055], [f0, f1] = left ? [u + half + 0.3, from + wide - 0.1] : [from + 0.1, u - half - 0.3], fence = Math.min(deep, 1.9);
        if (f1 - f0 > 1) {
          k.box(f0, f1, 1, 1.05, fence - 0.04, fence, iron);
          const bars = Math.round((f1 - f0) / 0.3);
          for (let i = 0; i <= bars; i++) k.panel(f0 + ((f1 - f0) * i) / bars - 0.018, f0 + ((f1 - f0) * i) / bars + 0.018, 0, 1.16, fence, iron);
          for (let i = 0; i < bays; i++) if (i !== door) k.window(at(i), w, 0.35, 1.45, 0.08, frame, "upright");
        }
      }
      k.box(from, from + wide, ground - 0.12, ground + 0.1, 0.08, 0.2, stone);
    }
    const c = eaves - cornice;
    for (let i = 0, count = Math.max(3, Math.round(wide / 1.1)); i <= count; i++) { const u = from + 0.2 + ((wide - 0.4) * i) / count; k.box(u - 0.09, u + 0.09, c + 0.12, eaves - 0.24, 0.12, 0.52, crown); }
    // A line between two houses that share one outline.
    if (n) k.panel(from - 0.05, from + 0.05, 0, c, 0.1, dark);
  }
  const c = eaves - cornice;
  k.box(0, len, c, eaves - 0.24, 0.08, 0.14, shade(crown, 1.15));
  k.box(0, len, c - 0.14, c, 0.08, 0.24, crown);
  k.box(0, len, eaves - 0.24, eaves + 0.06, 0.08, 0.7, crown);
}

/** Dark timbers with plaster between them, over a stone ground floor. */
function halfTimbered({ k, len, eaves, wall, roll, front, street, gap, shop, gable }: House) {
  if (len < 0.4 || eaves < 2.4) return;
  const wood = rgb(["#4a2f20", "#3a271c", "#5a3a26", "#6a2f22"][Math.floor(roll(51) * 4)]), frame = rgb("#e9e2d2"), shutter = rgb(["#6d3b2a", "#3f5a44", "#46586b", "#7c5a3a", "#5a6e4a"][Math.floor(roll(52) * 5)]), stone = rgb(["#b59a80", "#c2ad92", "#a98d78"][Math.floor(roll(53) * 3)]), beam = 0.2;
  const ground = eaves > 4.6 ? 2.75 : 0, floors = Math.max(1, Math.round((eaves - ground) / 2.6)), storey = (eaves - ground) / floors, jetty = street && gap > 1 ? 0.16 : 0, bays = Math.max(1, Math.round(len / 1.25)), wide = len / bays;
  // Windows stand in every other bay, and in pairs on a front with a shop below.
  const lit = (i: number) => wide > 0.9 && (front ? i % 3 !== (bays % 3 === 1 ? 0 : 2) || bays < 3 : i % 3 === 1);
  if (ground) {
    k.panel(0, len, 0, ground, 0.08, stone);
    if (front && !shop) {
      const door = Math.floor(roll(54) * bays), n = Math.max(1, Math.round(len / 2.4));
      for (let i = 0; i < n; i++) {
        const u = (len * (i + 0.5)) / n;
        if (i === door % n) { k.box(u - 0.72, u + 0.72, 0, 2.4, 0.08, 0.16, shade(stone, 1.15)); k.panel(u - 0.52, u + 0.52, 0.1, 2.2, 0.19, wood); k.glass(u - 0.3, u + 0.3, 1.5, 2, 0.21); }
        else { k.window(u, 0.95, 0.95, 2.15, 0.08, shade(stone, 1.2), "upright"); for (const s of [-1, 1]) k.panel(u + s * 0.8 - 0.24, u + s * 0.8 + 0.24, 0.92, 2.2, 0.15, shutter); }
      }
    }
  }
  for (let f = 0; f < floors; f++) {
    const h0 = ground + storey * f, h1 = h0 + storey, v = 0.1 + jetty * (f + (ground ? 1 : 0)), t = v + 0.035;
    if (jetty) k.box(0, len, h0, h1, 0, v, wall); else k.panel(0, len, h0, h1, v, wall);
    // The sill beam is thicker, because the floor above rests on it.
    k.box(0, len, h0, h0 + beam * 1.25, v, v + 0.06, wood);
    k.panel(0, len, h1 - beam, h1, t, wood);
    const rail = h0 + storey * 0.36;
    k.panel(0, len, rail - 0.06, rail + 0.06, t, wood);
    for (let i = 0; i <= bays; i++) { const u = Math.max(beam / 2, Math.min(len - beam / 2, i * wide)); k.panel(u - beam / 2, u + beam / 2, h0 + beam, h1 - beam, t, wood); }
    for (let i = 0; i < bays; i++) {
      const u0 = i * wide + beam / 2, u1 = (i + 1) * wide - beam / 2, u = (u0 + u1) / 2;
      if (lit(i)) {
        k.window(u, Math.min(0.78, wide - 0.4), rail + 0.08, h1 - beam - 0.12, v, frame, "both");
        // Crossed timbers under the window.
        k.strip(u0, h0 + beam, u1, rail, 0.12, t, wood);
        if (roll(55) < 0.6) k.strip(u1, h0 + beam, u0, rail, 0.12, t + 0.005, wood);
        else if (front) k.box(u - 0.45, u + 0.45, rail - 0.02, rail + 0.2, v, v + 0.24, shutter);
      } else {
        const up = i % 2 === 0;
        k.strip(up ? u0 : u1, h0 + beam, up ? u1 : u0, h1 - beam, 0.15, t, wood);
      }
    }
  }
  if (!gable) return;
  // The gable: plaster up to the roof, a beam for each attic floor, short posts and one or two small windows.
  const v = 0.1 + jetty * (floors - (ground ? 0 : 1)), t = v + 0.035, top = Math.max(...gable.map((p) => p[1])), tip = gable.find((p) => p[1] === top)![0];
  if (top - eaves < 0.8) return;
  for (let i = 0; i + 1 < gable.length; i++) {
    const [u0, h0] = gable[i], [u1, h1] = gable[i + 1];
    if (h0 > eaves) k.triangle([u0, eaves, v], [u1, h1, v], [u0, h0, v], wall);
    if (h1 > eaves) k.triangle([u0, eaves, v], [u1, eaves, v], [u1, h1, v], wall);
    k.strip(u0, h0 - 0.1, u1, h1 - 0.1, 0.26, t + 0.02, wood);
  }
  /** From where to where the wall is higher than this. */
  const above = (h: number) => {
    let l = len, r = 0;
    for (let i = 0; i + 1 < gable.length; i++) {
      const [u0, h0] = gable[i], [u1, h1] = gable[i + 1];
      if (h0 >= h) { l = Math.min(l, u0); r = Math.max(r, u0); }
      if (h1 >= h) { l = Math.min(l, u1); r = Math.max(r, u1); }
      if (h0 >= h !== h1 >= h) { const u = u0 + ((u1 - u0) * (h - h0)) / (h1 - h0); l = Math.min(l, u); r = Math.max(r, u); }
    }
    return [l, r];
  };
  for (let h = eaves; h < top - 1; h += 2.3) {
    const [l, r] = above(h), next = Math.min(top - 0.5, h + 2.3), [l1, r1] = above(next);
    k.panel(l, r, h, h + beam, t, wood);
    if (r1 - l1 > 1.1) {
      k.window((l1 + r1) / 2, 0.68, h + 0.75, Math.min(next - 0.25, h + 1.8), v, frame, "both");
      for (const s of [-1, 1]) { const x = (l1 + r1) / 2 + s * 0.56; k.panel(x - 0.08, x + 0.08, h + beam, next, t, wood); }
      if (r1 - l1 > 3) { k.strip(l1 + 0.1, next, l1 + 1, h + beam, 0.14, t, wood); k.strip(r1 - 0.1, next, r1 - 1, h + beam, 0.14, t, wood); }
    } else { const x = Math.max(0.08, Math.min(len - 0.08, tip)); k.panel(x - 0.08, x + 0.08, h + beam, top - 0.4, t, wood); }
  }
}

/** A shophouse of the old port cities: a covered walkway, tall louvered windows between pilasters, and bright tiles. */
function shophouse({ k, len, eaves, wall, roll, front, shop, walk }: House) {
  if (!front || eaves < 5) return;
  const trim = rgb(["#f4efe2", "#fbf7ee", "#f1e6cf"][Math.floor(roll(61) * 3)]), louver = rgb(["#2f6b5e", "#365f86", "#7a3b2e", "#4b7a52", "#8a5a34", "#2d5560"][Math.floor(roll(62) * 6)]), tile = rgb(["#5f9c93", "#c98a8f", "#5d7fae", "#b9a04a", "#7fae7a"][Math.floor(roll(63) * 5)]), units = Math.max(1, Math.round(len / 5.8)), wide = len / units, low = 3.5;
  k.panel(0, len, low, eaves, 0.08, wall);
  const floors = Math.max(1, Math.round((eaves - low - 0.6) / 3.3)), storey = (eaves - low - 0.6) / floors;
  for (let n = 0; n < units; n++) {
    const from = n * wide, bays = wide < 3.6 ? 2 : 3, room = wide - 0.7, step = room / bays;
    for (const u of [from, from + wide - 0.35]) k.box(u, u + 0.35, low, eaves - 0.45, 0.08, 0.26, trim);
    for (let f = 0; f < floors; f++) {
      const h = low + 0.35 + storey * f, top = h + storey - 0.75;
      for (let i = 0; i < bays; i++) {
        const u = from + 0.35 + step * (i + 0.5), w = step * 0.66;
        // Colored tiles below, two louvered leaves, and a fanlight above.
        k.panel(u - step * 0.42, u + step * 0.42, h, h + 0.42, 0.12, tile);
        k.panel(u - step * 0.22, u + step * 0.22, h + 0.08, h + 0.34, 0.135, trim);
        for (const s of [-1, 1]) {
          const x0 = s < 0 ? u - w / 2 : u + 0.03, x1 = x0 + w / 2 - 0.03;
          k.panel(x0, x1, h + 0.5, top - 0.5, 0.15, louver);
          for (let y = h + 0.66; y < top - 0.62; y += 0.2) k.panel(x0 + 0.07, x1 - 0.07, y, y + 0.07, 0.16, shade(louver, 0.6));
        }
        k.glass(u - w / 2, u + w / 2, top - 0.42, top, 0.13);
        k.box(u - w / 2 - 0.12, u + w / 2 + 0.12, top, top + 0.14, 0.08, 0.24, trim);
        for (const s of [-1, 1]) { const x = u + s * (w / 2 + 0.05); k.panel(x - 0.05, x + 0.05, h + 0.45, top, 0.17, trim); }
      }
      if (f) k.box(from, from + wide, h - 0.24, h - 0.08, 0.08, 0.28, trim);
    }
    if (walk) {
      // The pillars at the street, the beam over them, and the shop's own wall at the back of the walkway.
      const back = -walk + 0.07;
      for (const u of [from, from + wide - 0.42]) {
        k.box(u, u + 0.42, 0, low, -0.45, 0.08, wall);
        k.quad([u + 0.42, 0, -0.45], [u, 0, -0.45], [u, low, -0.45], [u + 0.42, low, -0.45], wall, [0, 0, -1]);
        k.box(u - 0.03, u + 0.45, 0, 0.75, -0.48, 0.12, tile);
        k.box(u - 0.05, u + 0.47, low - 0.35, low - 0.2, -0.45, 0.16, trim);
      }
      k.panel(from, from + wide, 0, low, back, shade(wall, 0.96));
      if (shop) k.glass(from + 0.6, from + wide - 0.6, 0.4, 2.7, back + 0.03);
      else {
        const u = from + wide / 2;
        k.panel(from + 0.45, from + wide - 0.45, 0, 0.8, back + 0.02, tile);
        k.box(u - 0.75, u + 0.75, 0, 2.6, back, back + 0.08, trim);
        for (const s of [-1, 1]) { k.panel(u + s * 0.32 - 0.29, u + s * 0.32 + 0.29, 0.1, 2.45, back + 0.11, louver); k.window(u + s * (wide * 0.32), Math.min(0.95, wide * 0.17), 1, 2.4, back, trim, "both"); }
      }
    } else if (!shop) {
      const u = from + wide / 2;
      k.panel(from, from + wide, 0, low, 0.08, wall);
      k.panel(from, from + wide, 0, 0.8, 0.1, tile);
      k.box(u - 0.75, u + 0.75, 0, 2.6, 0.08, 0.18, trim);
      for (const s of [-1, 1]) { k.panel(u + s * 0.32 - 0.29, u + s * 0.32 + 0.29, 0.1, 2.45, 0.2, louver); k.window(u + s * (wide * 0.32), Math.min(0.95, wide * 0.17), 1, 2.4, 0.08, trim, "both"); }
    }
  }
  if (walk) {
    k.quad([0, low, -walk], [len, low, -walk], [len, low, 0], [0, low, 0], shade(trim, 0.8), [0, -1, 0]);
    k.quad([0, 0.12, 0], [len, 0.12, 0], [len, 0.12, -walk], [0, 0.12, -walk], rgb("#a56a50"), [0, 1, 0]);
    k.panel(0, len, 0, 0.12, 0, rgb("#b8b0a2"));
  }
  k.box(0, len, low - 0.2, low + 0.15, 0.02, 0.22, trim);
  k.box(0, len, eaves - 0.45, eaves - 0.25, 0.08, 0.32, trim);
  k.box(0, len, eaves - 0.25, eaves, 0.08, 0.46, trim);
}

const FRONTS: { [style: string]: (house: House) => void } = { brownstone, "half-timbered": halfTimbered, shophouse };
/** The styles whose fronts exist, for the tests. */
export const DRAWN = Object.keys(FRONTS);

/** The line of a pitched roof above this wall, from left to right. The same sums as in parts.ts. */
function gableOn(ring: THREE.Vector2[], part: Part, i: number, eaves: number): [number, number][] | undefined {
  const rise = part[3] / 2, a = ring[i], b = ring[(i + 1) % ring.length], len = a.distanceTo(b);
  const reach = (dx: number, dy: number) => { const at = ring.map((p) => p.x * dx + p.y * dy); return [Math.min(...at), Math.max(...at)]; };
  let line: [number, number][];
  if (part[2] === ROOF.slope) {
    const way = (part[4] * Math.PI) / 180, [dx, dy] = [Math.sin(way), Math.cos(way)], [low, high] = reach(dx, dy), up = (p: THREE.Vector2) => eaves + (rise * (high - p.x * dx - p.y * dy)) / (high - low || 1);
    line = [[0, up(a)], [len, up(b)]];
  } else if (part[2] === ROOF.gable) {
    let x = 1, y = 0, longest = 0;
    ring.forEach((c, n) => { const d = ring[(n + 1) % ring.length], l = c.distanceTo(d); if (l > longest) { longest = l; x = (d.x - c.x) / l; y = (d.y - c.y) / l; } });
    let [ax, ay] = [-y, x];
    const [l0, l1] = reach(x, y), [w0, w1] = reach(ax, ay);
    if ((w1 - w0 > l1 - l0) !== (part[4] === 1)) [ax, ay] = [x, y];
    const [low, high] = reach(ax, ay), ridge = (low + high) / 2, half = (high - low) / 2 || 1, p = a.x * ax + a.y * ay - ridge, q = b.x * ax + b.y * ay - ridge, up = (off: number) => eaves + rise * (1 - Math.abs(off) / half);
    line = [[0, up(p)], ...(p * q < 0 ? [[(len * p) / (p - q), eaves + rise] as [number, number]] : []), [len, up(q)]];
  } else return;
  return line.some(([, h]) => h > eaves + 0.3) ? line : undefined;
}

/** The direction of one wall, or nothing for a section without a door side. */
const side = (ring: THREE.Vector2[], i: number) => (i < 0 ? undefined : ring[(i + 1) % ring.length].clone().sub(ring[i]).normalize());

/** Draws the fronts of the houses near a spot, nearest first. Give it the squares around the view. It yields each finished batch, and nothing after a step without one. */
export function* houseFronts(squares: Rows[], ground: Ground, x: number, z: number, walking: boolean, small: boolean): Generator<THREE.BufferGeometry | undefined, void> {
  const near: { away: number; style: string; mark: Mark; part: Part; all: Part[] }[] = [], reach = walking ? REACH.walking : REACH.above;
  for (const rows of squares) {
    yield;
    if (!rows.h) continue;
    const groups = new Map<number, Part[]>();
    for (const list of [rows.p, rows.t]) for (const p of list) { const own = groups.get(p[8]); if (own) own.push(p); else groups.set(p[8], [p]); }
    for (const [style, marks] of Object.entries(rows.h)) if (Object.hasOwn(FRONTS, style)) for (const mark of marks) {
      const all = groups.get(mark[0]), part = all?.[mark[1]];
      if (!part) continue;
      const away = Math.hypot((part[10] as number) / 2 - x, (part[11] as number) / 2 + z);
      if (away < reach) near.push({ away, style, mark, part, all: all! });
    }
  }
  near.sort((a, b) => a.away - b.away);
  const fresh = () => cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 });
  let mesh = fresh(), left = (small ? MOST.small : MOST.large) * 3;
  for (const { style, mark, part, all } of near) {
    yield;
    const [group, , front, free, gap, shop, walk] = mark, ring = pairs(part.slice(10) as number[]), { foot, rise } = footing(ground, all.flatMap((p) => pairs(p.slice(10) as number[]))), eaves = (part[0] - part[3]) / 2 + rise, seed = (group * 7.31) % 97;
    const draw = FRONTS[style], way = side(ring, front);
    for (let i = 0; i < ring.length; i++) {
      if (i !== front && (!HOUSES[style].around || Math.floor(free / 2 ** i) % 2 === 0)) continue;
      const a = ring[i], b = ring[(i + 1) % ring.length], len = a.distanceTo(b);
      if (len < 0.4) continue;
      const k = kit(mesh, { a, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len, len, foot }, seed);
      draw({ k, len, eaves, wall: rgb(part[6] || HOUSES[style].walls[0]), roll: (salt) => rollOf(group, salt), front: i === front, street: !!way && (b.x - a.x) * way.x + (b.y - a.y) * way.y > len * 0.9, gap: gap / 10, shop: shop === 1, walk: walk / 10, gable: gableOn(ring, part, i, eaves) });
    }
    if (mesh.used() < Math.min(left, BATCH * 3)) continue;
    left -= mesh.used();
    yield mesh.done(true);
    mesh = fresh();
    if (left <= 0) return;
  }
  if (mesh.used()) yield mesh.done(true);
}

/** Keeps the fronts around the view on the map. `near` works for about a millisecond each time and says whether there is more to do. */
export function frontsOf(scene: THREE.Scene, ground: Ground, paint: () => THREE.Material, small: boolean) {
  // While new fronts are made, the old ones stay. Where both stand they are the same.
  let drawn: THREE.Mesh[] = [], old: THREE.Mesh[] = [], making: ReturnType<typeof houseFronts> | undefined, at = { x: Infinity, z: Infinity, made: -1, walking: false };
  const drop = (list: THREE.Mesh[]) => { for (const m of list.splice(0)) { m.removeFromParent(); m.geometry.dispose(); } };
  return {
    clear() { making = undefined; at.x = Infinity; drop(old); drop(drawn); },
    near(squares: { box: Square["box"]; rows: Rows }[], x: number, z: number, made: number, walking: boolean) {
      if (at.made !== made || at.walking !== walking || Math.hypot(x - at.x, z - at.z) > (walking ? 40 : 80)) {
        at = { x, z, made, walking };
        old.push(...drawn);
        drawn = [];
        const far = 2 * REACH.above;
        making = houseFronts(squares.filter(({ box: b }) => b[0] <= 2 * x + far && b[2] >= 2 * x - far && b[1] <= -2 * z + far && b[3] >= -2 * z - far).map((s) => s.rows), ground, x, z, walking, small);
      }
      if (!making) return false;
      const start = performance.now();
      while (performance.now() - start < 1.2) {
        const { done, value } = making.next();
        if (value) { const own = new THREE.Mesh(value, paint()); own.renderOrder = 10; scene.add(own); drawn.push(own); return true; }
        if (!done) continue;
        making = undefined;
        drop(old);
        return false;
      }
      return true;
    },
  };
}
