import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";
import { BENCHMARKS, manifest, plan, scope } from "../scripts/frames-bundle.mjs";

const cache = fileURLToPath(new URL("../../.cache", import.meta.url));
mkdirSync(cache, { recursive: true });
const made = mkdtempSync(join(cache, "frames-test-"));
after(() => rmSync(made, { recursive: true, force: true }));

function checkout(name, files) {
  const root = join(made, name);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), typeof content === "string" ? content : JSON.stringify(content));
  }
  return root;
}
test("plans a build for the viewer, and counts every changed place in groups", () => {
  const names = ["a", "b", "c", "d", "e", "f", "g"], root = checkout("plan", Object.fromEntries(names.map((n) => [`places/us/${n}/place.json`, "{}"])));
  const changed = names.map((n) => `places/us/${n}/scene.json`);
  assert.deepEqual(plan([...changed, "README.md", "places/us/gone/place.json", "places/$(x)/y/z", ""], root), { build: false, count: ["us/a us/b us/c", "us/d us/e us/f", "us/g"] });
  assert.deepEqual(plan(["packages/opencities/src/engine/view.ts"], root), { build: true, count: [BENCHMARKS.join(" ")] });
  assert.deepEqual(plan(["site/scripts/frames.mjs", ".github/workflows/frames.yml"], root), { build: false, count: [] });
});

test("an older prepare.mjs gets the same PREPARE_ONLY line as this one", () => {
  const now = readFileSync(new URL("../scripts/prepare.mjs", import.meta.url), "utf8");
  const before = now.split("\n").filter((line) => !line.includes("PREPARE_ONLY")).join("\n");
  const root = checkout("scope", { "site/scripts/prepare.mjs": before }), file = join(root, "site/scripts/prepare.mjs");
  scope(root);
  const made = readFileSync(file, "utf8"), line = /^.*if \(process\.env\.PREPARE_ONLY.*$/m;
  assert.equal(made.match(line)[0], now.match(line)[0]);
  scope(root);
  assert.equal(readFileSync(file, "utf8"), made);
  writeFileSync(file, "// something else");
  assert.throws(() => scope(root), /Can't tell/);
});

test("the manifest lists every copied file, and nothing that isn't a plain known file", () => {
  const root = checkout("manifest", {
    "site/public/opencities.js": "viewer",
    "site/public/viewer/a.woff2": "font",
    "site/public/drive/car.bin": "car",
    "site/public/places/index.json": "[]",
    ...Object.fromEntries(BENCHMARKS.map((id) => [`site/public/places/${id}/place.json`, "{}"])),
  });
  const out = join(made, "bundle"), about = { run: 7, attempt: 2, head: "a".repeat(40), base: "b".repeat(40), side: "head" };
  const { files, ...rest } = manifest(root, out, about);
  assert.deepEqual(rest, about);
  assert.deepEqual(files.map((f) => f.path), ["site/public/drive/car.bin", "site/public/opencities.js", "site/public/places/fr/paris/place.json", "site/public/places/gb/fareham/place.json", "site/public/places/gb/london/place.json", "site/public/viewer/a.woff2"]);
  assert.deepEqual(files[0], { path: "site/public/drive/car.bin", size: 3, sha256: createHash("sha256").update("car").digest("hex") });
  assert.equal(readFileSync(join(out, files[0].path), "utf8"), "car");

  const surfaces = "site/public/places/surfaces.webp";
  writeFileSync(join(root, surfaces), "shared texture");
  assert.ok(manifest(root, out, about).files.some((file) => file.path === surfaces));
  assert.equal(readFileSync(join(out, surfaces), "utf8"), "shared texture");

  symlinkSync(join(root, "site/public/opencities.js"), join(root, "site/public/viewer/link.js"));
  assert.throws(() => manifest(root, out, about), /Not a plain file/);
  assert.throws(() => manifest(root, out, { ...about, head: "main" }), /Give the run/);
});
