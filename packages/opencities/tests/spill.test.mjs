import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, BufferGeometry, Color, Vector3 } from "three";
import { buildSpill, spillUniforms, stale, within } from "../src/engine/spill.ts";
import { buildingFragment, terrainFragment } from "../src/engine/shaders.ts";

const block = (x, z, triangles = 100) => ({ solid: { geometry: Object.assign(new BufferGeometry(), { index: { count: triangles * 3 } }) }, box: new Box3(new Vector3(x - 10, 0, z - 10), new Vector3(x + 10, 30, z + 10)) });

/** A graphics chip that only counts. */
function chip() {
  const eyes = {}, color = new Color("#123456");
  let target = eyes, alpha = 0.5;
  return {
    eyes, drawn: 0, passes: 0, xr: { enabled: true }, autoClear: true,
    getRenderTarget: () => target, setRenderTarget(to) { target = to; },
    getClearColor: (to) => to.copy(color), getClearAlpha: () => alpha, setClearColor(c, a) { color.copy(c); alpha = a; },
    clear() { assert.notEqual(target, eyes); },
    compileAsync: async () => {},
    render(scene) {
      assert.equal(this.xr.enabled, false);
      assert.equal(this.autoClear, false);
      assert.notEqual(target, eyes);
      if (scene.isScene) this.drawn += scene.children.length; else this.passes++;
    },
    untouched() { return target === eyes && this.autoClear && this.xr.enabled && alpha === 0.5 && color.getHexString() === "123456"; },
  };
}

async function night(blocks, small = false) {
  const uniforms = spillUniforms(), gpu = chip(), uHours = { value: 0 };
  let asked = 0;
  const spill = buildSpill(uniforms, uHours, small, () => blocks, () => asked++);
  const look = (x = 0, z = 0, distance = 100, dark = 1) => { spill.before(gpu, dark, x, z, distance); assert.ok(gpu.untouched(), "the city's own picture is drawn as before"); };
  look();
  await new Promise((r) => setTimeout(r, 0));
  return { uniforms, gpu, spill, look, uHours, asked: () => asked };
}

test("by day nothing is drawn, and nothing gives light", () => {
  const uniforms = spillUniforms(), gpu = chip();
  buildSpill(uniforms, { value: 0 }, false, () => { throw new Error("nobody should look at the buildings"); }, () => {}).before(gpu, 0, 0, 0, 100);
  assert.equal(gpu.drawn + gpu.passes, 0);
  assert.equal(uniforms.uSpillNearAt.value.w + uniforms.uSpillFarAt.value.w, 0);
});

test("after dark the light is drawn once, and again only when the view moves on or a building changes", async () => {
  const { uniforms: u, gpu, spill, look } = await night([block(0, 0), block(1000, 0), block(9000, 0)]);
  look();
  // One building near the middle, two in the wide picture, and none that is out of reach.
  assert.equal(gpu.drawn, 3);
  assert.ok(u.uSpillNearAt.value.w === 1 && u.uSpillFarAt.value.w === 1);
  look(); look(20, 0);
  assert.equal(gpu.drawn, 3);
  look(40, 0);
  assert.equal(gpu.drawn, 4, "only the sharp picture moves along");
  spill.changed();
  await new Promise((r) => setTimeout(r, 450));
  look(40, 0);
  assert.equal(gpu.drawn, 7);
  look(40, 0, 2000);
  assert.equal(u.uSpillNearAt.value.w, 0, "from high up the wide picture is enough");
  const before = gpu.drawn;
  look(3000, 0, 5000);
  assert.ok(u.uSpillFarAt.value.w === 0 && gpu.drawn === before, "from where the whole city shows, every street has the same even glow, and nothing is drawn for it");
  look(40, 0);
  assert.equal(u.uSpillFarAt.value.w, 1);
  spill.dispose();
  assert.equal(u.uSpillFarAt.value.w, 0);
});

test("a dense city is drawn over several frames, and shows its light once that is whole", async () => {
  const { uniforms: u, gpu, look } = await night([block(500, 0, 390_000), block(600, 0, 390_000), block(700, 0, 390_000)]);
  look();
  assert.equal(u.uSpillFarAt.value.w, 0);
  look(); look();
  assert.equal(gpu.drawn, 3);
  assert.equal(u.uSpillFarAt.value.w, 1);
});

test("only blocks in reach count, and small moves don't", () => {
  assert.equal(within([block(0, 0), block(105, 0), block(200, 0)], 0, 0, 100).length, 2);
  const drawn = { x: 0, z: 0, version: 1 };
  assert.ok(stale(null, 0, 0, 1, 30) && stale(drawn, 31, 0, 1, 30) && stale(drawn, 0, 0, 2, 30));
  assert.ok(!stale(drawn, 30, -30, 1, 30));
});

test("the walls and the light in front of them ask the same question about each window", () => {
  for (const name of ["floorsOf", "busyOf", "litRoom", "litShop", "lampColor"]) assert.ok(buildingFragment.match(new RegExp(`\\b${name}\\(`, "g")).length > 1, name);
  assert.match(terrainFragment, /spilled\(vPos\.xz\);\s*c \+= street \* lampGlow\(/, "the even glow comes right after the light it makes room for");
});
