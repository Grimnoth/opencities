import assert from "node:assert/strict";
import test from "node:test";
import { layout } from "../src/lib/photo-card.ts";

test("the whole photo fits on the card, and the stamp stays on the photo, on a computer and on a phone", () => {
  for (const [w, h] of [[2880, 1800], [1170, 2532], [2532, 1170], [640, 360]]) {
    const l = layout(w, h);
    assert.equal(l.width, w + l.edge * 2); assert.equal(l.height, h + l.edge + l.foot); assert.ok(l.foot > l.edge);
    // The postmark reaches 8 units to the left of the stamp.
    assert.ok(l.stamp.x - l.unit * 8.5 > l.edge && l.stamp.x + l.stamp.width < l.edge + w && l.stamp.y > l.edge && l.stamp.y + l.stamp.height < l.edge + h / 2, `${w} x ${h}`);
  }
});
