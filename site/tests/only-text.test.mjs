import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { onlyText, textBetween } from "../scripts/only-text.mjs";
import { git, STEP } from "../scripts/train.mjs";

const all = (...files) => onlyText(files.map((file) => ({ from: "100644", to: "100644", file })));

test("only guides that the build never reads count as text", () => {
  for (const file of ["README.md", "CONTRIBUTING.md", "docs/reviewing.md", "docs/contributing/roads.md", ".agents/skills/land/SKILL.md"]) assert.equal(all(file), true, file);
  for (const file of ["places/fr/paris/SOURCES.md", "site/README.md", "packages/opencities/README.md", "live/README.md", ".github/claude-review.md", "docs/home.jpg", "docs/x.md/run.mjs", "package.json", "docs/x.mdx", "mydocs/x.md"]) assert.equal(all(file), false, file);
  assert.equal(all("docs/reviewing.md", "site/src/i18n/en.json"), false, "one other file is enough");
  assert.equal(all(), false, "nothing changed");
  for (const mode of ["120000", "100755", "160000"]) assert.equal(onlyText([{ from: "100644", to: mode, file: "docs/a.md" }]), false, mode);
});

test("it reads what changed from git, also a file that moves, goes or becomes a link", async () => {
  const at = mkdtempSync(join(tmpdir(), "only-text-"));
  try {
    const put = (file, text) => { mkdirSync(dirname(join(at, file)), { recursive: true }); writeFileSync(join(at, file), text); };
    const save = async () => { await git(at, "add", "-A"); await git(at, "-c", "user.name=a", "-c", "user.email=a@example.com", "commit", "-qm", "x"); return git(at, "rev-parse", "HEAD"); };
    await git(at, "init", "-q");
    put("docs/a b.md", "one\n"); put("site/page.md", "a page that moves\n"); put("site/a.ts", "1\n");
    const first = await save();
    put("docs/a b.md", "two\n"); put("docs/ñ.md", "new\n");
    const text = await save();
    assert.equal(await textBetween(at, first, text), true);
    assert.equal(await textBetween(at, text, text), false);
    await git(at, "mv", "site/page.md", "docs/page.md");
    const moved = await save();
    assert.equal(await textBetween(at, text, moved), false, "it left the site");
    rmSync(join(at, "docs/page.md"));
    const gone = await save();
    assert.equal(await textBetween(at, moved, gone), true);
    rmSync(join(at, "docs/a b.md")); symlinkSync("../site/a.ts", join(at, "docs/a b.md"));
    assert.equal(await textBetween(at, gone, await save()), false, "a link");
  } finally { rmSync(at, { recursive: true, force: true }); }
});

test("the workflows skip only the build, and main is always built", () => {
  const read = (f) => readFileSync(new URL(`../../.github/workflows/${f}`, import.meta.url), "utf8"), check = read("check.yml"), build = check.slice(check.indexOf("\n  build:"));
  assert.ok(!check.slice(0, check.indexOf("\n  build:")).includes("only-text"), "the tests and the places always run");
  assert.match(build, /- id: only\n {8}if: github\.event_name == 'pull_request'\n/);
  const train = read("train.yml"), step = train.slice(train.indexOf(`- name: ${STEP}`));
  assert.match(step, /^.*\n {8}run: \|\n {10}if \[ "\$PART" = build \] && \[ "\$TEXT" = true \]; then/, "the step always runs, because trains read its answer");
});
