import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { flatten } from "../src/engine/data.ts";
import { groundOf } from "../src/engine/hills.ts";
import { holds, solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { fitFront, frontsOf, WARES, waresOf } from "../src/engine/explore/fronts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { hang } from "../src/engine/explore/shops.ts";

const level = () => 0, roads = roadsOf([[8, -100, -22, 100, -22]]);
const block = (a, b, ground = level) => solidsOf({ buildings: [["w1", 20, a * 2, 0, b * 2, 0, b * 2, 16, a * 2, 16]] }, ground, true)[0];
const wall = block(-12, 12), world = worldOf([wall], level, []);
const shop = (id, kind = "cafe", name = "Tea") => ({ id, kind, name, at: [0, 0] });
const sign = (x = 0, id = "n2") => ({ wall, x, y: 4.08, z: 0, nx: 0, nz: 1, wide: 2.2, shop: shop(id) });
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, `${a} instead of ${b}`);

test("fitting a window never moves a sign or reserves a different spot for the next one", () => {
  function row(fit) {
    const taken = new Map(), signs = [];
    for (const [i, x] of [-10, 0, 0, 1, 8].entries()) {
      const s = hang(world, roads, shop(`n${i}`), [x, -1], taken);
      assert.ok(s);
      signs.push(s);
      if (fit) assert.ok(fitFront(world, roads, s, signs));
    }
    return signs;
  }
  const before = row(false);
  assert.deepEqual(row(true), before);
  for (const [i, x] of [-10, 0, 2.8, -2.5, 8].entries()) {
    close(before[i].x, x);
    close(before[i].z, 0);
  }
});

test("a window stops short of a street plate on its glass, and ignores one above it or on another wall", () => {
  const s = sign(), plate = (o) => ({ name: "Tea St", x: 2.2, y: 3.4, z: 0, nx: 0, nz: 1, wide: 1, tall: 0.5, ...o }), open = fitFront(world, roads, s, [s]);
  const beside = fitFront(world, roads, s, [s], [plate()]);
  close(beside.right, 1.6);
  close(beside.left, open.left);
  close(fitFront(world, roads, s, [s], [plate({ x: -2.2 })]).left, -1.6);
  for (const o of [{ y: 4.2 }, { nz: -1 }, { z: 5 }]) assert.deepEqual(fitFront(world, roads, s, [s], [plate(o)]), open);
});

test("unequal signs share the gap, not the distance between centers, in either order", () => {
  const a = sign(-3.6, "n1"), b = { ...sign(), wide: 4 }, c = sign(3.6, "n3");
  const row = [a, b, c], fit = (s) => fitFront(world, roads, s, row);
  const left = fit(a), middle = fit(b), right = fit(c);
  close(a.x + left.right, -2.26);
  close(middle.left, -2.24);
  close(middle.right, 2.24);
  close(c.x + right.left, 2.26);
  for (const s of row) assert.deepEqual(fit(s), fitFront(world, roads, s, [...row].reverse()));
  const offset = { ...c, z: 1.49 };
  close(fitFront(world, roads, b, [offset]).right, 2.24);
  assert.ok(fitFront(world, roads, b, [{ ...c, z: 1.51 }]).right > 2.24);
});

test("two windows that nearly touch meet, so no strip of wall glows between them at night", () => {
  const alone = fitFront(world, roads, sign(0, "n1"), []), gap = 0.4, far = 2 * (alone.right + gap);
  const a = sign(-far / 2, "n1"), b = sign(far / 2, "n1");
  close(fitFront(world, roads, a, [b]).right, far / 2 - 0.01);
  close(fitFront(world, roads, b, [a]).left, 0.01 - far / 2);
  close(fitFront(world, roads, a, [{ ...b, x: b.x + 1 }]).right, alone.right);
});

test("windows stop short of corners and wall ends but cross a straight join", () => {
  const s = sign(10), around = { ...sign(12), nx: 1, nz: 0, z: -2 };
  const corner = fitFront(world, roads, s, [around]);
  close(corner.right, 1.7);
  assert.ok(corner.left < -2.1);
  close(fitFront(world, roads, around, [s]).left, -1.7);
  const narrow = block(-1.6, 1.6), one = fitFront(worldOf([narrow], level, []), roads, { ...sign(), wall: narrow }, []);
  assert.ok(one.left >= -1.35 && one.right <= 1.35 && one.right - one.left > 2.67);
  const pieces = [block(-5, 1), block(1, 5)];
  const joined = fitFront(worldOf(pieces, level, []), roads, { ...sign(), wall: pieces[0] }, []);
  assert.ok(joined.right > 2.1);
  assert.equal(fitFront(worldOf([pieces[0], { ...pieces[1], open: true }], level, []), roads, { ...sign(), wall: pieces[0] }, []).right, 0.75);
});

test("only solid walls down to the street have windows", () => {
  for (const change of [{ gates: [{}] }, { open: true }, { rough: true }, { low: 0.1 }]) {
    const raised = { ...wall, ...change };
    assert.equal(fitFront(worldOf([raised], level, []), roads, { ...sign(), wall: raised }, []), null);
  }
  assert.equal(fitFront(world, roads, { ...sign(), y: 2.87 }, []), null);
  for (const [low, high] of [[0, 1], [2.8, 3.2]]) {
    const ledge = { ...block(-3, 3), low, high };
    for (const p of ledge.ring) p.y -= 0.05;
    assert.equal(fitFront(worldOf([wall, ledge], level, []), roads, sign(), []), null);
  }
});

test("a level floor above a stone foot can take half a meter of fall, but not a steep hill", () => {
  const on = (ground) => {
    const w = block(-12, 12, ground);
    return fitFront(worldOf([w], ground, []), roads, { ...sign(), wall: w }, []);
  };
  const gentle = on((x) => Math.min(0.5, Math.max(0, x / 8 + 0.25)));
  close(gentle.sill, 0);
  close(gentle.floor, 0.5);
  close(gentle.top, 3.705);
  const short = on((x) => x * 0.25);
  assert.ok(short.right - short.left >= 2.2 && short.right - short.left <= 3.2);
  assert.ok(short.floor - short.sill <= 0.8);
  assert.equal(on((x) => x * 0.5), null);
});

test("an awning needs headroom and open sidewalk at both ends and in the middle", () => {
  const awning = (s, ground = level, edge = () => 2, walls = [wall]) => fitFront(worldOf(walls, ground, []), { edge }, s, []).awning;
  assert.ok(awning(sign()));
  assert.ok(awning(sign(), (_, z) => z > 1 ? 0.57 : 0));
  assert.ok(!awning(sign(), (_, z) => z > 1 ? 0.58 : 0));
  for (const side of [-1, 0, 1]) {
    assert.ok(!awning(sign(), level, (x, z) => Math.sign(x) === side && z === 1.1 ? 0.35 : 1));
  }
  const overhang = solidsOf({ buildings: [["w2", 10, -2, -2, 2, -2, 2, -3, -2, -3]] }, level, true)[0];
  overhang.low = 3.2;
  assert.ok(!awning(sign(), level, undefined, [wall, overhang]));
  for (const kind of ["bank", "theatre", "cinema", "hotel", "car_repair", "motorcycle", "storage_rental"]) {
    assert.ok(!awning({ ...sign(), shop: shop("n2", kind) }), kind);
  }
});

test("mapped trades come first, then the name, then a plain counter and shelves", () => {
  for (const [room, kinds] of [
    ["desk", "cinema theatre mobile_phone car_repair storage_rental estate_agent motorcycle"],
    ["table", "restaurant deli"], ["cafe", "tea pastry"], ["books", "stationery books"], ["bar", "pub"],
    ["goods", "convenience houseware cheese medical_supply anime craft spices musical_instrument mall"],
    ["gallery", "bed carpet lighting frame kitchen"], ["dress", "clothes household_linen"],
    ["salon", "hairdresser"], ["market", "supermarket"], ["bicycle", "bicycle"],
  ]) for (const kind of kinds.split(" ")) assert.equal(waresOf(shop("n1", kind, "Coffee")), WARES[room], kind);
  assert.equal(waresOf(shop("n2", "yes", "Café Rose")), WARES.cafe);
  assert.equal(waresOf(shop("n3", "unlisted", "Corner Books")), WARES.books);
  for (const kind of ["unlisted", "yes"]) assert.equal(waresOf(shop("n4", kind, "Smith & Co.")), WARES.any);
});

test("the single front mesh waits for the signs and refits when a neighboring sign arrives or leaves", (t) => {
  t.mock.method(performance, "now", () => 0);
  const scene = new THREE.Scene(), a = sign(), b = sign(3, "n3"), shown = [a], taken = new Map([["0,0", [a]]]);
  const fronts = frontsOf(scene, world, roads, {}, false, shown, taken, () => "#6b4128");
  t.after(() => fronts.dispose());
  assert.equal(scene.children.length, 1);
  const mesh = scene.children[0], p = mesh.geometry.attributes.position;
  fronts.replace(0);
  fronts.follow(false);
  assert.equal(p.getX(1), 0);
  fronts.follow(true);
  const end = p.getX(1);
  assert.ok(end > 2);
  close(p.getZ(1), 0.06);
  close(p.getY(1), -0.05);
  close(p.getY(2), 3.705);
  taken.get("0,0").push(b);
  fronts.changed(b);
  fronts.follow(true);
  close(p.getX(1), 1.49);
  taken.get("0,0").pop();
  fronts.changed(b);
  fronts.follow(true);
  close(p.getX(1), end);
  fronts.clear(0);
  assert.ok(p.array.every((x) => x === 0));
});

test("every San Francisco window has an outside wall and misses the other windows", () => {
  const read = (file) => JSON.parse(readFileSync(new URL(`../../../places/us/san-francisco/${file}.json`, import.meta.url), "utf8"));
  const scene = read("scene"), flat = flatten(read("place").center), ground = scene.hills ? groundOf(scene.hills) : level;
  const world = worldOf(solidsOf(scene, ground, true), ground, scene.decks ?? []), roads = roadsOf(scene.roads), taken = new Map();
  for (const shop of read("street").shops) {
    const [x, y] = flat(shop.at);
    hang(world, roads, shop, [x / 2, -y / 2], taken);
  }
  const fitted = new Map();
  for (const row of taken.values()) for (const s of row) {
    const { x, z, nx, nz } = s, neighbors = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) neighbors.push(...taken.get(`${Math.floor(x / 12) + i},${Math.floor(z / 12) + j}`) ?? []);
    const f = fitFront(world, roads, s, neighbors);
    if (!f) continue;
    const walls = world.near(x, z, 6).filter(({ box }) => box.distanceToPoint(new THREE.Vector3(x, s.y, z)) < 6);
    const n = Math.ceil((f.right - f.left) / 0.4);
    for (let i = 0; i <= n; i++) {
      const d = f.left + (f.right - f.left) * i / n, px = x + nz * d, pz = z - nx * d;
      const base = ground(px + nx * 0.06, pz + nz * 0.06);
      for (const h of [base + 0.6, base + 3]) {
        const occupied = (out) => walls.some((w) => w.low <= h && w.high >= h && holds(w.ring, px + nx * out, -pz - nz * out));
        assert.ok(occupied(-0.041) && !occupied(0.041) && !occupied(1.5), `${s.shop.id} at ${d}, height ${h}`);
      }
    }
    for (const o of neighbors) {
      const g = fitted.get(o);
      if (!g) continue;
      const dx = o.x - x, dz = o.z - z, turn = nz * o.nx - nx * o.nz, dot = nx * o.nx + nz * o.nz;
      const along = dx * nz - dz * nx, off = dx * nx + dz * nz;
      const pair = `${s.shop.id} and ${o.shop.id}`;
      if (Math.abs(turn) < 0.15 && Math.abs(off) < 1.5) {
        const a = along + dot * g.left, b = along + dot * g.right;
        assert.ok(Math.max(a, b) < f.left || Math.min(a, b) > f.right, pair);
      } else if (Math.abs(turn) > 1e-6) {
        const a = (dx * o.nx + dz * o.nz) / turn, b = off / turn;
        assert.ok(a < f.left || a > f.right || b < g.left || b > g.right, pair);
      }
    }
    fitted.set(s, f);
  }
  assert.ok(fitted.size > 2000, `${fitted.size} windows`);
});

test("illustrative bays leave room for the glass beyond a narrow shop sign", async () => {
  const { signedBay } = await import("../src/engine/explore/frontage.ts");
  const s = sign();
  const front = fitFront(world, roads, s, [s]);
  const edge = { x: 0, z: 0, dx: 1, dz: 0 };
  assert.ok(front.right > 1.5);
  assert.equal(signedBay(edge, 1.5, 4, [s]), true);
  assert.equal(signedBay(edge, -4, -1.5, [s]), true);
  assert.equal(signedBay(edge, 5, 8, [s]), false);
});
