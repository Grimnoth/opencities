import * as THREE from "three";
import type { SceneData } from "../build.ts";
import { rollOf } from "../facades.ts";
import type { Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import { type FurnitureFile, furniturePlan, type Item, type Lanes, type Placed, placeItem, type Shape } from "./furniture.ts";
import { furnitureShape } from "./furniture-shapes.ts";
import { paintOf } from "./posts.ts";
import type { Roads } from "./roads.ts";
import type { Shop } from "./shops.ts";
import type { Post, thingsOf } from "./things.ts";

export type Furniture = { read: () => Promise<FurnitureFile>; id: string; land: SceneData };
type Batch = { mesh: THREE.InstancedMesh; items: Item[]; plain: boolean };
type Standing = { batch: Batch; slot: number; at: Placed };
const stone = ["#998f80", "#a3664a", "#55595b", "#454f49"];
/** The most common color on the map. Red where too few hydrants say. */
const paints: Record<string, string> = { white: "#d5d6d1", yellow: "#c69b39", black: "#34383a", red: "#ac4134", silver: "#9fa4a3", green: "#3f6b4a", orange: "#c26a32", blue: "#3b6391", brown: "#6b4a36" };

/** The lists come back in a different order when the lamps are drawn again. Only a changed spot matters. */
function changed(before: Post[], after: Post[], visit: (p: Post) => void) {
  const key = (p: Post) => `${p.x},${p.z}`, old = new Map(before.map((p) => [key(p), p]));
  for (const p of after) if (!old.delete(key(p))) visit(p);
  for (const p of old.values()) visit(p);
}

export function streetFurniture(scene: THREE.Scene, world: World, roads: Roads, things: ReturnType<typeof thingsOf>, file: FurnitureFile, spot: (at: [number, number]) => readonly [number, number], uniforms: Record<string, THREE.IUniform>, small: boolean, source: Furniture, country: boolean, shops: Shop[], paths?: Lanes) {
  const plan = furniturePlan(file, roads, spot, source.land, shops, country);
  const most = small ? 40 : 96, far = small ? 74 : 110, listed = 156, close = small ? 18 : 26;
  const batches = new Map<string, Batch>(), material = paintOf(uniforms), seat = new THREE.Object3D(), tint = new THREE.Color(), coats = [paints[file.paint ?? "red"] ?? paints.red];
  /** Things are listed for collisions farther away than they are drawn. */
  const nearby = new Set<Item>(), seen = new Set<Item>(), placed = new Map<Item, Placed>(), todo = new Set<Item>(), standing = new Map<Item, Standing>();
  let opening: Generator<void, void> | undefined, later: Generator<void, void> | undefined, open = false, whole = false, detailed = false, startX = 0, startZ = 0, reach = 40;
  let dirty = false, lastX = Infinity, lastZ = 0, lastWalls: Solid[] | undefined;
  let revision = -1, planting = -1, lamps: Post[] = [];
  let search: { item: Item; steps: ReturnType<typeof placeItem> } | undefined;
  /** The nearest things come first, in their plain shapes. */
  function* begin(x: number, z: number) { yield* plan.index({ x, z }); yield* make(true); }
  function* finish() { yield* plan.index(); whole = true; yield* make(false); }
  function* make(plain: boolean) {
    for (const shape of ["hydrant", "bin", "bench", "seat", "planter", "wallace"] as const) {
      if (!(file.spots[shape === "seat" ? "bench" : shape] ?? []).length && (shape === "seat" || !file.fill.includes(shape))) continue;
      const g = yield* furnitureShape(shape, plain);
      g.setAttribute("aFirst", new THREE.InstancedBufferAttribute(new Float32Array(most), 1));
      const mesh = new THREE.InstancedMesh(g, material, most);
      mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.count = 0;
      scene.add(mesh); batches.set(shape + Number(plain), { mesh, items: [], plain });
      yield;
    }
  }
  function put(item: Item, { batch: { mesh }, slot, at }: Standing) {
    seat.position.set(at.x, at.y, at.z); seat.rotation.set(0, at.turn, at.tilt); seat.updateMatrix();
    mesh.setMatrixAt(slot, seat.matrix); mesh.instanceMatrix.needsUpdate = true;
    if (item.kind === "hydrant" || item.kind === "planter") {
      const colors = item.kind === "hydrant" ? coats : stone;
      mesh.setColorAt(slot, tint.setStyle(colors[Math.floor(rollOf(item.x, item.z) * colors.length)], THREE.LinearSRGBColorSpace));
      mesh.instanceColor!.needsUpdate = true;
    }
  }
  /** Fill a vacated slot with the last thing in its row. Nothing else has to move. */
  function remove(item: Item) {
    const old = standing.get(item);
    if (!old) return;
    const { batch: { items, mesh }, slot } = old, last = items.pop()!;
    if (last !== item) {
      const moved = standing.get(last)!;
      items[slot] = last; moved.slot = slot; put(last, moved);
    }
    mesh.count--; standing.delete(item);
  }
  function show(item: Item, at: Placed, plain: boolean) {
    plain ||= !batches.has(item.shape + 0);
    const old = standing.get(item);
    if (old && old.batch.plain === plain && old.at.x === at.x && old.at.z === at.z && old.at.y === at.y && old.at.tilt === at.tilt) return;
    remove(item);
    const row = batches.get(item.shape + Number(plain))!, next = { batch: row, slot: row.mesh.count++, at };
    row.items.push(item); standing.set(item, next); put(item, next);
  }
  const queue = (item: Item) => { if (search?.item === item) search = undefined; todo.add(item); };
  const check = (p: Post) => { for (const item of plan.near(p.x, p.z, 7)) if (nearby.has(item)) queue(item); };
  return {
    follow(x: number, z: number, walls: Solid[]) {
      // Allow for the last step, so a frame stays under 2 ms.
      const until = performance.now() + 1.4;
      if (!opening) { opening = begin(x, z); startX = x; startZ = z; }
      while (!open) {
        open = Boolean(opening.next().done);
        if (performance.now() >= until) return;
      }
      // Someone who left the first surroundings needs the rest of the city before anything new can stand.
      while (!whole && Math.max(Math.abs(x - startX), Math.abs(z - startZ)) > 60) {
        (later ??= finish()).next();
        if (performance.now() >= until) return;
      }
      if (Math.hypot(x - lastX, z - lastZ) >= 3) {
        for (const _ of plan.prepare(x, z, reach)) if (performance.now() >= until) return;
        lastX = x; lastZ = z;
        const counts = new Map<Shape, number>(), wanted = new Set<Item>(), away = (p: Item) => Math.hypot(p.x - x, p.z - z);
        seen.clear();
        for (const item of [...plan.near(x, z, reach)].sort((a, b) => away(a) - away(b) || a.rank - b.rank || a.x - b.x || a.z - b.z)) {
          const d = away(item), n = counts.get(item.shape) ?? 0;
          wanted.add(item);
          if (!nearby.has(item)) queue(item);
          if (d <= far && n < most) { counts.set(item.shape, n + 1); seen.add(item); }
        }
        for (const p of nearby) if (!wanted.has(p)) { todo.delete(p); dirty = placed.delete(p) || dirty; }
        // Make room in the rows before anything new takes a place in them.
        for (const p of [...standing.keys()]) if (!seen.has(p)) remove(p);
        for (const p of seen) {
          const old = standing.get(p), at = placed.get(p);
          if (at) show(p, at, old ? away(p) > close + (old.batch.plain ? -2 : 2) : away(p) > close);
        }
        nearby.clear(); for (const p of wanted) nearby.add(p);
      }
      if (walls !== lastWalls || planting !== things.planting) {
        lastWalls = walls; planting = things.planting;
        for (const p of nearby) queue(p);
      } else if (revision !== things.changes) changed(lamps, things.standing, check);
      revision = things.changes; lamps = things.standing;
      if (!todo.size && !dirty) {
        if (reach < listed) { reach = listed; lastX = Infinity; return; }
        later ??= finish();
        while (performance.now() < until) if (later.next().done) { if (!detailed) { detailed = true; lastX = Infinity; } return; }
        return;
      }
      placing: for (const item of todo) {
        if (performance.now() >= until) break;
        if (!plan.wanted(item)) { todo.delete(item); continue; }
        if (search?.item !== item) search = { item, steps: placeItem(item, world, roads, things, plan, paths) };
        let step = search.steps.next();
        while (!step.done) {
          if (performance.now() >= until) break placing;
          step = search.steps.next();
        }
        const at = step.value;
        search = undefined; todo.delete(item);
        if (at) placed.set(item, at); else placed.delete(item);
        dirty = true;
        if (at && seen.has(item)) show(item, at, standing.get(item)?.batch.plain ?? Math.hypot(item.x - x, item.z - z) > close);
        else remove(item);
      }
      if (dirty) {
        things.furnish(Array.from(placed, ([{ kind }, { x, y, z, turn, posts }]) => ({ kind, x, y, z, turn, posts }))); dirty = false;
      }
    },
    dispose() {
      for (const { mesh } of batches.values()) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); }
      material.dispose(); things.furnish([]);
    },
  };
}
