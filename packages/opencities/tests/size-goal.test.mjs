import assert from "node:assert/strict";
import { appendFileSync, cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkPlace } from "../src/check.mjs";

test("a place over the download goal still passes, and the check says so", (t) => {
  const at = mkdtempSync(join(tmpdir(), "size-goal-")), folder = join(at, "us/hanover"), from = process.cwd();
  process.chdir(fileURLToPath(new URL("../../..", import.meta.url)));
  t.after(() => { process.chdir(from); rmSync(at, { recursive: true, force: true }); });
  cpSync("places/us/hanover", folder, { recursive: true });
  const before = checkPlace(folder);
  assert.deepEqual(before.over, []);
  appendFileSync(join(folder, "far.webp"), Buffer.alloc(11 * 1024 * 1024));
  const { bad, over } = checkPlace(folder);
  assert.deepEqual(bad, before.bad, "nothing new fails");
  assert.match(over.join("\n"), /^size: opening this place downloads 1\d\.\d MB, over the goal of 10 MB/);
});
