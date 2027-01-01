import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { automatic, manual } from "../scripts/mini/line.mjs";

test("the hand-run list leaves out comments, finished jobs and spacers", () => {
  const text = `
    # test old check.sh
    test finished check.sh
    wait one gap.sh
    wait two tools/gapfirst.sh
    wait three ./pause.sh
    test left check.sh --walk
  `;
  assert.deepEqual(manual(text, (id) => id === "test-finished"), ["test-left"]);
});

const now = Date.parse("2027-01-01T12:00:00Z");
const pack = (id, more) => ({ id, name: "speed-test", workflow_run: { head_sha: `${id}` }, created_at: "2027-01-01T11:00:00Z", ...more });
const pull = (number, more) => ({
  number, state: "open", base: { ref: "main" }, head: { sha: `${number}`, repo: { full_name: "william-wei-zhu/opencities" } },
  mergeable: true, labels: [], ...more,
});
const live = (p) => p;
const failed = () => { throw new Error("timeout"); };

test("an unfinished manual job can outlive its merged pull request without a place in the automatic line", () => {
  assert.deepEqual(manual("wait one gap.sh\ntest 7x check.sh", () => false), ["test-7x"]);
  assert.deepEqual(automatic([pack(7)], [], [], assert.fail, assert.fail, now), { ready: [], waiting: [] });
});

test("the line follows the picker and counts neither finished nor superseded packs", () => {
  const packs = [pack(1), pack(2), pack(3), pack(4, { workflow_run: { head_sha: "3" } }), pack(5)];
  const pulls = [pull(1, { draft: true }), pull(2), pull(3), pull(5)];
  const seen = [];
  const result = automatic(packs, pulls, [4], assert.fail, (p) => {
    seen.push(p.number);
    return p.number === 5 ? pull(5, { state: "closed" }) : p;
  }, now);
  assert.deepEqual(result, { ready: [2, 1], waiting: [] });
  assert.deepEqual(seen, [2, 5, 1]);
});

test("only a confirmed conflict is called a conflict", () => {
  const reason = (artifact, pr, detail = live, approved = () => false) =>
    automatic([artifact], [pr], [], approved, detail, now).waiting[0][1];
  assert.equal(reason(pack(1), pull(1, { mergeable: false })), "conflicts with main");
  assert.match(reason(pack(1), pull(1, { mergeable: null })), /hasn't worked out/);
  assert.throws(() => reason(pack(1), pull(1), failed), /timeout/);
  assert.match(reason(pack(1, { created_at: new Date(now).toISOString() }), pull(1)), /under ten minutes/);
  assert.match(reason(pack(1, { created_at: null }), pull(1)), /no valid date/);
  assert.match(reason(pack(1, { size_in_bytes: 2e9 }), pull(1)), /too large/);
  assert.match(reason(pack(1), pull(1, { head: { sha: "1", repo: null } })), /repository is gone/);
  const fork = pull(1, { head: { sha: "1", repo: { full_name: "fork/opencities" } } });
  assert.match(reason(pack(1), fork), /speed-test label/);
  fork.labels.push({ name: "speed-test" });
  assert.match(reason(pack(1), fork), /for this commit/);
  assert.throws(() => reason(pack(1), fork, live, failed), /timeout/);
  assert.deepEqual(automatic([pack(1)], [fork], [], () => true, live, now), { ready: [1], waiting: [] });
});

test("the default stays offline and a refused lookup never prints a count", (t) => {
  const home = mkdtempSync(join(tmpdir(), "mini-line-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  mkdirSync(join(home, "opencities/tools"), { recursive: true });
  writeFileSync(join(home, "opencities/tools/queue.txt"), "test waiting check.sh\n");
  writeFileSync(join(home, "gh"), '#!/bin/sh\nif [ "$1" = auth ]; then exit 0; fi\nexit 1\n', { mode: 0o755 });
  const script = join(home, "line.mjs");
  symlinkSync(fileURLToPath(new URL("../scripts/mini/line.mjs", import.meta.url)), script);
  const run = (...args) => spawnSync(process.execPath, [script, ...args],
    { env: { HOME: home, PATH: home }, encoding: "utf8", input: '{"done":[]}' });
  const local = run();
  assert.equal(local.status, 0);
  assert.match(local.stdout, /Jobs added by hand: 1/);
  const remote = run("--automatic");
  assert.equal(remote.status, 1);
  assert.equal(remote.stderr.trim(), "GitHub refused, automatic line unknown");
  assert.equal(remote.stdout, "");
});
