import assert from "node:assert/strict";
import test from "node:test";
import { compact } from "../src/engine/corners.ts";
import { USE } from "../src/engine/data.ts";
import { deckGeometry, liningOf } from "../src/engine/hills.ts";
import { buildRails, FINE } from "../src/engine/rails.ts";

test("deck wear follows grade, skips the roadway, cables and custom colors, and distinguishes buried feet", () => {
  const road = [12, 0, 0, 14, 60, 0, 20];
  const make = (deck, color, posts = []) => {
    const g = compact(deckGeometry([deck], "#777777", [color], { banks: [], posts, ground: () => 2 }));
    const { position, aWall, aTurn } = g.attributes;
    return Array.from({ length: position.count }, (_, i) => {
      const packed = Math.floor(aTurn.array[i * 4 + 3] / 8);
      assert.equal(packed % 4, 0);
      const use = packed / 4;
      assert.ok(use === 0 || !Object.values(USE).includes(use));
      return { y: position.getY(i), drop: aWall.getX(i), up: aWall.getY(i), use };
    });
  };
  for (const face of [...make(road, "#773311"), ...make([1, ...road.slice(1)], "")]) assert.equal(face.use, 0);
  const faces = make(road, "", [[0, 0, 14, 0, 12]]);
  assert.ok(faces.some((p) => p.use === 5 && Math.abs(p.drop - 1.4) < 0.001));
  assert.ok(faces.some((p) => p.use === 6));
  for (const p of faces) {
    if (p.up < 0) assert.equal(p.use, 0);
    if (p.use === 6) assert.ok(Math.abs((p.up - 20) - (p.y - 2)) < 0.001);
  }
});

test("the paving of a long diagonal platform has one metric frame and its line stays separate", async () => {
  const platforms = [[1000, 0, 8, 3000, 4000, 0, -40, 30, 0, -3000, -4000, 0]];
  const rails = await buildRails({ period: 120, cars: {}, trains: {}, tracks: [], platforms, routes: [], trips: [] }, () => 0, { defines: {}, uniforms: {} }, async () => {});
  try {
    const bed = rails.group.children.find((m) => m.renderOrder === 7).geometry.attributes;
    const top = Array.from({ length: bed.position.count }, (_, i) => i).filter((i) => bed.normal.getY(i) > 0.99);
    const span = (a) => Math.max(...a) - Math.min(...a);
    assert.equal(span(top.map((i) => bed.aAbout.getX(i) / FINE.across)), 5);
    assert.equal(span(top.map((i) => bed.aAlong.getX(i))), 500);
    const sides = Array.from({ length: bed.position.count }, (_, i) => i).filter((i) => bed.normal.getY(i) === 0);
    assert.ok(sides.some((i) => bed.aAbout.getX(i) > 0));
    for (const i of sides) {
      assert.equal(bed.aAbout.getY(i), 3 * FINE.what);
      assert.equal(bed.aAlong.getX(i), -1);
      assert.ok(Math.abs(bed.aAbout.getX(i) / FINE.across - (0.8 - bed.position.getY(i))) < 0.003);
    }
    const line = rails.group.children.find((m) => m.renderOrder === 8);
    assert.ok(line.material.defines.OVER);
    assert.ok(line.geometry.attributes.position.count > 0);
  } finally {
    rails.dispose();
  }
});

test("a bent platform keeps the path between its local edges", async () => {
  const platforms = [[0, 0, 8, 500, 0, 0, 300, 100, 0, 0, 40, 0, -300, -100, 0, -500, 0, 0]];
  const rails = await buildRails({ period: 120, cars: {}, trains: {}, tracks: [], platforms, routes: [], trips: [] }, () => 0, { defines: {}, uniforms: {} }, async () => {});
  try {
    const bed = rails.group.children.find((m) => m.renderOrder === 7).geometry.attributes;
    for (let i = 0; i < bed.position.count; i++) {
      if (bed.normal.getY(i) > 0.99) assert.equal(Math.abs(bed.aAbout.getX(i)) / FINE.across, 2);
    }
  } finally {
    rails.dispose();
  }
});

test("the tunnel finish reaches both walls and ceiling but not the safety rails or lamps", () => {
  const bore = { from: [0, 0, 0], to: [45, 0, 3], width: 14, levels: [0] };
  const panels = liningOf([bore], {}).children[0].children;
  const cast = panels.filter((m) => m.material.uniforms.uCast.value);
  assert.equal(cast.length, 3);
  for (const panel of panels) {
    const { width, height } = panel.geometry.parameters;
    assert.equal(cast.includes(panel), !panel.isInstancedMesh && (width >= bore.width || height > 5));
    panel.geometry.dispose();
    panel.material.dispose();
  }
});
