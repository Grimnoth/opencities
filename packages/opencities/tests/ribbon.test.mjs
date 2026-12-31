import assert from "node:assert/strict";
import { test } from "node:test";
import { along } from "../../../site/scripts/art/paving.mjs";
import { ribbon } from "../../../site/scripts/art/ribbon.mjs";

test("a street's paving faces up and its sides face out, whichever way the street runs", () => {
  for (const end of [[8, 0], [0, 8], [-6, 5], [3, -7]]) {
    const near = [], far = [], pictures = [], line = along([[0, 0], end]), middle = [end[0] / 2, 0.1, -end[1] / 2];
    // The way that paver() places a spot: east, up and south.
    ribbon({ near: { tri: (_, ...p) => near.push(p) }, far: { tri: (_, ...p) => far.push(p) }, pictures, put: (x, y, h) => [x, h, -y] }, line, { long: 4, bands: [{}] }, { from: 0, to: line.long, u0: -2, u1: 2, up: 0.24, across: 4, edge: "stone", plain: "plain" });
    const facing = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
    const flat = pictures[0].position, top = Array.from({ length: flat.length / 9 }, (_, i) => [0, 3, 6].map((k) => flat.slice(i * 9 + k, i * 9 + k + 3)));
    assert.ok(top.length && far.length && near.length);
    for (const t of [...top, ...far]) assert.ok(facing(t)[1] > 0);
    for (const t of near) { const n = facing(t), out = t[0].map((_, k) => (t[0][k] + t[1][k] + t[2][k]) / 3 - middle[k]); assert.ok(n[0] * out[0] + n[2] * out[2] > 0); }
  }
});
