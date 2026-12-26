import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { changesOf, privateIn, sharedOf } from "../scripts/findings.mjs";
import { mergeOf, must } from "../scripts/pull-request.mjs";
import { thanked, thanksOf } from "../scripts/thank.mjs";
import { nameOf, withTune } from "../scripts/tune-list.mjs";

test("only what other cities can feel is shared", () => {
  const c = (file, status = "M", removed = 1) => ({ file, status, added: 5, removed });
  const own = [c("places/it/rome/scene.json"), c("site/scripts/art/rome.mjs", "A", 0), c("packages/opencities/src/builder/lazio.mjs", "A", 0), c("packages/opencities/src/engine/styles.ts", "M", 0), c("DATA-LICENSE.md", "M", 0)];
  const shared = [c("packages/opencities/src/builder/cities/it-rome.mjs", "A", 0), c("packages/opencities/src/builder/cities/it-rome.mjs"), c("packages/opencities/src/builder/records.mjs", "M", 0), c("packages/opencities/src/builder/sections.mjs"), c("packages/opencities/src/engine/styles.ts"), c("AGENTS.md", "M", 0), c("package.json"), c("site/src/app/new.tsx", "A", 0), c("site/scripts/art/tools.mjs")];
  assert.deepEqual(sharedOf([...own, ...shared]), shared);
});
test("git's two lists become one", () => {
  assert.deepEqual(changesOf("M\0a b.md\0A\0x.bin\0", "3\t1\ta b.md\0-\t-\tx.bin\0"), [{ status: "M", file: "a b.md", added: 3, removed: 1 }, { status: "A", file: "x.bin", added: 0, removed: 0 }]);
  assert.deepEqual(changesOf("", ""), []);
});
test("phone numbers and email addresses in the wrong field are found", () => {
  const found = (shop) => privateIn({ shops: [shop] }).map(([where, what]) => `${where} ${what}`);
  assert.deepEqual(found({ website: "https://info@example.com/" }), ["shops.0.website info@example.com"]);
  assert.deepEqual(found({ address: "07701234567" }), ["shops.0.address 07701234567"]);
  assert.deepEqual(found({ name: "+971 50 123 4567" }), ["shops.0.name +971 50 123 4567"]);
  assert.deepEqual(found({ id: "n5457684468", name: "Lav@sciuga", address: "11 Via Montebello, 10001-1234", website: "https://medium.com/@example.cafe", at: [41.87468, 12.46612] }), []);
});
test("a tune is added once, and a replaced one gets a new name", () => {
  const text = 'export const THEMES = ["us/chicago", "us/scottsdale"];\nconst VERSIONS: Record<string, number> = { "us/scottsdale": 2 };\n', added = withTune(text, "it/rome");
  assert.match(added, /"us\/scottsdale", "it\/rome"\];/);
  assert.equal(nameOf(added, "it/rome"), "it-rome");
  assert.throws(() => withTune(added, "it/rome"), /already/);
  assert.throws(() => withTune(text, "it/rome", true), /no tune/);
  assert.equal(nameOf(withTune(text, "us/scottsdale", true), "us/scottsdale"), "us-scottsdale-3");
  assert.match(withTune(text, "us/chicago", true), /\{ "us\/scottsdale": 2, "us\/chicago": 2 \};/);
});
test("the real list of tunes can still be read", () => {
  const text = readFileSync(new URL("../src/lib/music.ts", import.meta.url), "utf8");
  assert.equal(nameOf(withTune(text, "xx/nowhere"), "xx/nowhere"), "xx-nowhere");
});
test("the merge on main is found, also when main moved after the review", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "merge-of-")), git = (...a) => must("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...a], { cwd }), save = async (m) => { await git("commit", "-q", "--allow-empty", "-m", m); return git("rev-parse", "HEAD"); };
  try {
    await git("init", "-q", "-b", "main"); await save("start");
    await git("checkout", "-q", "-b", "review"); const head = await save("their work");
    assert.equal(await mergeOf(head, "main", cwd), null);
    await git("checkout", "-q", "main"); await save("main moves");
    await git("checkout", "-q", "review"); await git("merge", "-q", "--no-edit", "main");
    await git("checkout", "-q", "main"); await git("merge", "-q", "--no-ff", "-m", "the merge", "review"); const merge = await git("rev-parse", "HEAD");
    await save("later");
    assert.equal(await mergeOf(head, "main", cwd), merge);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
test("a thank-you links the work and the certificate, once", () => {
  const place = { slug: "austin", name: "Austin", full: "Austin, Texas", added: true, landmarks: ["Texas State Capitol", "Congress Avenue Bridge", "UT Tower", "Zilker"], works: [] }, of = (places) => thanksOf({ user: "ann", number: "7", places });
  const city = of([place]);
  assert.match(city, /^Thank you, @ann! Austin, Texas is live now: https:\/\/opencities\.dev\/austin\n/);
  assert.match(city, /Texas State Capitol, Congress Avenue Bridge, and UT Tower\./);
  const building = of([{ ...place, added: false, works: [{ name: "Frost @bob [Tower](x)", building: "w12" }] }]);
  assert.match(building, /- Frost bob Tower\(x\), Austin: https:\/\/opencities\.dev\/austin\?building=w12\n/);
  assert.match(of([{ ...place, added: false }]), /improvements to Austin are live/);
  for (const words of [city, building, of([])]) assert.match(words, /https:\/\/opencities\.dev\/contributors\/ann\/7\n/);
  const by = (login, body) => [{ author: { login }, body }];
  assert.equal(thanked(by("will", "Yours: https://opencities.dev/contributors/ann/7"), "ann", "7", city), true);
  assert.equal(thanked(by("will", "Yours: https://opencities.dev/contributors/ann/71"), "ann", "7", city), false);
  assert.equal(thanked(by("ann", "Is it contributors/ann/7?"), "ann", "7", city), false);
});
