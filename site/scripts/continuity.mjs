import { heightsOf } from "../../packages/opencities/src/builder/refresh.mjs";
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { join } from "node:path";
import { flatten } from "../../packages/opencities/src/engine/data.ts";
import { touch } from "../../packages/opencities/src/engine/overlap.mjs";
import { joinLand } from "./join-land.mjs";
import { joinRoads } from "./join-roads.mjs";
import { shareDecks } from "./shared-decks.mjs";

const json = (file) => JSON.parse(readFileSync(file, "utf8"));

export function buildingsOf(folder) {
  const dir = join(folder, "buildings");
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => json(join(dir, f))) : [];
}

export function checkBuildings(a, b) {
  const there = new Map(b.buildings.map((building) => [building.id, building]));
  return a.buildings.filter(({ id, sections }) => there.has(id) && !isDeepStrictEqual(sections, there.get(id).sections))
    .map(({ id }) => `Conflicting shapes for ${id}. Check both buildings folders and keep one sourced shape.`);
}

export function pairsOf(maps, only) {
  const sorted = maps.toSorted((a, b) => a.id.localeCompare(b.id, "en"));
  return sorted.flatMap((a, i) => sorted.slice(i + 1)
    .filter((b) => (!only || only === a.id || only === b.id) && touch(a, b)).map((b) => [a, b]));
}

// Trees have no IDs. Share height only for a unique match both ways, within
// the rounding error of two half-meter grids. Never move or plant a tree.
export function joinTrees(a, b) {
  if (!a.trees || !b.trees) return 0;
  const index = new Map(), matches = new Map(), used = new Map();
  const key = (x, y) => x * 65536 + y;
  for (let i = 0; i < a.trees.length; i += 6) {
    const k = key(a.trees.readInt16LE(i), a.trees.readInt16LE(i + 2));
    index.set(k, index.has(k) ? -1 : i);
  }
  const flat = flatten(a.center), wide = 111320 * Math.cos(b.center[0] * Math.PI / 180);
  for (let i = 0; i < b.trees.length; i += 6) {
    const point = [b.center[0] + b.trees.readInt16LE(i + 2) / 222640, b.center[1] + b.trees.readInt16LE(i) / (2 * wide)];
    const [x, y] = flat(point);
    if (Math.max(Math.abs(x), Math.abs(y)) > 2 * a.reach + 1.01) continue;
    const near = [];
    for (let u = Math.ceil(x - 1.01); u <= x + 1.01; u++) for (let v = Math.ceil(y - 1.01); v <= y + 1.01; v++) {
      if (u < -32768 || u > 32767 || v < -32768 || v > 32767) continue;
      const j = index.get(key(u, v));
      if (j === undefined) continue;
      near.push(j);
      used.set(j, (used.get(j) ?? 0) + 1);
    }
    if (near.length === 1 && near[0] >= 0 && !a.others?.some((m) => flatten(m.center)(point).every((n) => Math.abs(n) <= 2 * m.reach)))
      matches.set(i, near[0]);
  }
  let trees = 0;
  for (const [i, j] of matches) {
    const h = b.trees.readInt16LE(i + 4), k = a.trees.readInt16LE(j + 4);
    if (used.get(j) !== 1 || Math.abs(h - k) > 10) continue;
    const height = Math.round((h + k) / 2);
    b.trees.writeInt16LE(height, i + 4);
    a.trees.writeInt16LE(height, j + 4);
    trees++;
  }
  return trees;
}

// A support stores its own copy of the deck height. Use the same nearest
// level and rounding as the road survey, keeping unrelated posts untouched.
function supportHeights({ decks, posts }) {
  if (!posts?.length || !decks?.length) return [];
  const up = heightsOf(decks);
  return posts.map(([x, y, z]) => {
    const height = up(x / 2, y / 2, z / 2);
    return height === null ? null : Math.round(height * 20) / 10;
  });
}

/** Read only neighboring surveys. Keep the shared layers until each map is cut,
 * leaving source files, measured overrides and isolated cities alone. */
export function prepareNeighbors(maps, spans, only) {
  const layers = new Map(), reports = [];
  const read = (m) => {
    if (!layers.has(m.id)) {
      const { roads, decks, posts, hills, peaks, water, land, islands, inland } = json(join(m.folder, "scene.json"));
      const file = join(m.folder, "trees.bin"), border = join(m.folder, "border.json");
      const trees = existsSync(file) ? readFileSync(file) : null;
      if (trees && trees.length % 6) throw new Error(`${m.id}: incomplete tree row`);
      layers.set(m.id, { ...m, buildings: m.buildings ?? buildingsOf(m.folder), scene: { roads, decks, posts, hills, peaks, water, land, islands, inland }, trees,
        supports: supportHeights({ decks, posts }),
        border: !m.link && existsSync(border) ? json(border).rings : undefined });
    }
    return layers.get(m.id);
  };
  for (const pair of pairsOf(maps, only)) {
    const [a, b] = pair.map(read);
    const others = maps.filter((m) => !pair.includes(m) && touch(a, m) && touch(b, m));
    a.others = b.others = others;
    for (const map of [a, b]) map.spans ??= spans.filter((span) => span.places.includes(map.id));
    const land = joinLand(a, b), roads = joinRoads(a, b, spans), trees = joinTrees(a, b);
    const warnings = [...land.warnings, ...roads.warnings, ...checkBuildings(a, b)];
    if (others.length) warnings.push("Check the overlap with " + others.map((m) => m.id).join(", ") + " by hand.");
    if (!!a.trees !== !!b.trees) warnings.push("Only one map has trees. Verify forest coverage.");
    if (!!a.photos !== !!b.photos) warnings.push("Only one map has aerial photos. Check the change at the edge.");
    reports.push({ a, b, ...land, ...roads, trees, warnings });
  }
  for (const m of layers.values()) {
    shareDecks(m.id, m.scene, flatten(m.center), spans, zeroOf(m.scene.hills, m));
    supportHeights(m.scene).forEach((height, i) => {
      if (height !== null && m.supports[i] !== null && m.supports[i] !== height) m.scene.posts[i][2] = height;
    });
  }
  return { layers, reports };
}
