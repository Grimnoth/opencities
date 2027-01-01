import assert from "node:assert/strict";
import test from "node:test";
import { EACH, pagesIn } from "../src/lib/paging.ts";

test("twelve rows fit on a page, unless a list says otherwise", () => {
  assert.equal(EACH, 12);
  assert.deepEqual([0, 1, 12, 13, 24, 25].map((n) => pagesIn(n)), [0, 1, 1, 2, 2, 3]);
  assert.deepEqual([8, 9].map((n) => pagesIn(n, 8)), [1, 2]);
});
