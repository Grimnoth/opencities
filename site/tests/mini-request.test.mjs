import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path/posix";
import { test } from "node:test";
import { request } from "../scripts/mini/request.mjs";
import { timing } from "../scripts/mini/timing.mjs";
import { words } from "../scripts/speed-plan.mjs";

const a = "343ba1c886b877ca95a7378ebd2857092bec70a8", b = "5b75be2cbb4d6f740a6ced7d19558aa8a0ac9561";
const sizes = ["phone", "desktop"], places = ["us/boston", "gb/london"];
const opening = { kind: "opening", measure: "both" };
const frames = { kind: "frames", sizes, places, spots: "windows", profile: "steady", moves: ["stand", "turn", "walk"] };
const pictures = { kind: "pictures", sizes, places, spots: "windows", sides: "both" };
const foot = { id: "copley", place: "us/boston", view: "foot", at: [42.34975, -71.0758], look: [42.3492, -71.0753], time: "night" };
const air = { id: "tower", place: "gb/london", view: "map", at: [51.5, -0.1], facing: 90, distance: 250, rise: 0.7, height: 45 };
const read = (jobs, spots = {}, extra = {}) => request(JSON.stringify({ v: 1, pr: 1873, a, b, jobs, ...extra }), JSON.stringify(spots));

test("1873 and 1878: one comparison, independent openings, frame times and pictures", () => {
  const r = read([opening, frames, pictures], { windows: [foot, air] }, { mergeOntoA: true });
  assert.deepEqual(r.jobs, [opening, frames, pictures]);
  assert.deepEqual(r.spots.windows, [foot, air]);
  assert.equal(r.mergeOntoA, true);
  assert.equal(timing(r, r.jobs[0], evidence()).state, "skipped");
  assert.deepEqual(r.jobs.slice(1), [frames, pictures]);
});

test("1708n, 1710w and 1662b: marked drives, repeated pictures and first ten seconds on foot", () => {
  const drive = { id: "middle", place: "hk/hong-kong", view: "car", at: [22.267896, 114.160971], facing: 0,
    route: [[22.267896, 114.160971], [22.267003, 114.160457]], marks: [0, 30, 60] };
  const jobs = [
    { ...pictures, places: [drive.place], sides: "b", spots: "road" },
    { ...pictures, spots: "arrival", repeat: 3 },
    { ...frames, profile: "walk-start", moves: undefined, repeat: 3 },
  ];
  const r = read(jobs, { road: [drive], arrival: [{ ...foot, shots: [3, 6, 12], clock: "2026-07-01T12:01:00Z" }], windows: [foot] });
  assert.deepEqual(r.spots.road, [drive]);
  assert.equal(r.jobs[2].profile, "walk-start");
});

test("1592b: two commits without a PR need explicit places and a public reason", () => {
  const job = { ...opening, places: ["us/los-angeles", "at/vienna", "fr/paris"], reason: "Compare two versions of main" };
  const r = read([job], {}, { pr: undefined });
  assert.equal(timing(r, opening).state, "needs a reason");
  assert.deepEqual(timing(r, r.jobs[0]), { state: "time", measure: "both", places: job.places, reason: job.reason, walk: false, night: false });
});

test("1831: prepare neighboring maps even when only one has a camera", () => {
  const neighbors = ["us/san-francisco", "us/daly-city", "us/san-francisco-ocean-beach"];
  const r = read([{ ...pictures, places: neighbors, spots: "border" }], {
    border: [{ ...air, place: neighbors[0], at: [37.76, -122.49] }],
  });
  assert.deepEqual(r.jobs[0].places, neighbors);
});

test("only bounded data, never a builder, a local probe or caller-supplied authority", () => {
  for (const extra of [{ a: "main" }, { b: b.slice(0, 9) }, { pr: -1 }, { v: 2 }, { actor: "writer" }, { mergeOntoA: 1 }]) {
    assert.throws(() => read([opening], {}, extra));
  }
  for (const job of [{ kind: "new", sizes, places }, { ...opening, tool: "portlegs.mjs" }, { ...opening, env: {} },
    { ...opening, measure: "custom" }, { ...opening, measure: "limits", sizes: ["desktop"] }, { ...opening, places: ["../main"] }, { ...opening, places, reason: " " },
    { ...opening, reason: "Investigate" }, { ...opening, night: true }, { ...opening, places, reason: "x".repeat(241) }]) assert.throws(() => read([job]));
  assert.throws(() => read([]));
  assert.throws(() => read(Array(13).fill(opening)));
  assert.throws(() => request(" ".repeat(60001)), /size/);
  assert.throws(() => read([frames]), /Missing/);
  for (const spot of [{ ...foot, at: [91, 0] }, { ...foot, place: "fr/paris" }, { ...foot, script: "walk" },
    { ...foot, shots: [10, 3] }, { ...foot, route: [[0, 0]] }, { ...foot, marks: [5] }, { ...foot, clock: "2026-02-30T12:00:00Z" }]) {
    assert.throws(() => read([pictures], { windows: [spot] }));
  }
  assert.throws(() => read([frames], { windows: [foot, foot] }), /Duplicate/);
  assert.throws(() => read([{ ...frames, repeat: 10 }], { windows: [foot] }), /repeat/);
  assert.throws(() => read([{ ...frames, profile: "trace" }], { windows: [foot] }), /profile/);
  assert.throws(() => read([{ ...pictures, repeat: 9 }], { windows: [{ ...foot, shots: Array.from({ length: 15 }, (_, i) => i) }] }), /Too much work/);
  assert.throws(() => read([opening], { unused: [foot] }), /unused/);
  assert.throws(() => read([{ ...frames, profile: "walk-start", moves: undefined }], { windows: [air] }), /frame spot/);
  for (const key of ["__proto__", "constructor"]) {
    assert.throws(() => read([opening], {}, { [key]: {} }));
    assert.throws(() => read([pictures], { [key]: [foot] }));
  }
  assert.throws(() => request(JSON.stringify({ v: 1, a, b, jobs: [pictures] }), JSON.stringify({ windows: [air] }).replace('"height":45', '"height":1e400')), /map view/);
  for (const c of ["\n", "\u0000", "\u009f", "\u061c", "\u200f", "\u202e", "\u2067"]) {
    assert.throws(() => read([{ ...opening, places, reason: `test${c}again` }]), /reason/);
  }
});

test("bound the whole request, including automatic places, both sides and all kinds of work", () => {
  assert.throws(() => read([opening, { measure: "both", kind: "opening" }]), /Duplicate job/);
  assert.throws(() => read([{ ...frames, sizes: ["phone", "phone"] }], { windows: [foot] }), /sizes/);
  assert.throws(() => read([{ ...opening, places: [places[0], places[0]] }]), /places/);
  const many = Array.from({ length: 12 }, (_, i) => `us/place-${i}`);
  const manual = { ...opening, places: many, reason: "Round" };
  read([manual, opening]);
  assert.throws(() => read([manual, opening, pictures], { windows: [foot] }), /Too many places/);
  const windows = Array.from({ length: 39 }, (_, i) => ({ ...foot, id: `spot-${i}` }));
  // 39 * 3 movements * 2 sizes * 2 sides + 4 * 5 visits * 2 sides + 4 captures.
  const jobs = [frames, opening, { ...pictures, spots: "still" }];
  read(jobs, { windows, still: [foot] });
  assert.throws(() => read(jobs, { windows, still: [foot, air] }), /Too much work/);
  assert.throws(() => read([{ ...frames, repeat: 9 }], { windows }), /Too much work/);
});

const mergeBase = "c".repeat(40);
const comparison = { title: "Speed comparison", annotation_level: "notice", message: `1873 main ${mergeBase} ${b}` };
function attempt(message = "No speed test needed") {
  return {
    run: { id: 42, run_attempt: 2, path: ".github/workflows/frames.yml", event: "pull_request", head_sha: b, head_branch: "rooms",
      created_at: "2026-12-31T12:00:00Z", head_repository: { id: 1 }, pull_requests: [{ number: 1873, base: { ref: "main", repo: { id: 1 } }, head: { sha: b } }], status: "completed", conclusion: "success" },
    jobs: [{ name: "Speed test needed?", head_sha: b, run_id: 42, run_attempt: 2, id: 37, status: "completed", conclusion: "success" }],
    checkId: 37, annotations: [{ title: "Speed test", annotation_level: "notice", message }, comparison],
  };
}
function evidence(message) {
  return {
    openHeads: 1, lastBaseChange: null, mergeBase,
    pull: { number: 1873, state: "open", base: { ref: "main", repo: { id: 1 } }, head: { sha: b, ref: "rooms", repo: { id: 1 } }, changed_files: 1 },
    files: [{ filename: "places/us/boston/scene.json", status: "modified" }],
    runs: [attempt(message)],
  };
}
const r = read([opening]);

test("wait for this attempt, skip only a definite no, use exactly the check's places and modes", () => {
  const pending = evidence();
  pending.runs[0].jobs[0].status = "in_progress";
  pending.runs[0].jobs[0].conclusion = null;
  assert.deepEqual(timing(r, opening, pending), { state: "waiting for the check", run: 42 });
  assert.deepEqual(timing(r, opening, evidence()), { state: "skipped", run: 42 });
  for (const walk of [false, true]) for (const night of [false, true]) {
    const needed = ["fr/paris", "gb/london"];
    const title = words({ places: needed, walk, night, why: [], missing: [] }, []).split("\n")[0].slice(4);
    for (const measure of ["comparison", "limits", "both"]) {
      const [job] = read([{ ...opening, measure, places }]).jobs;
      assert.deepEqual(timing(r, job, evidence(title)), { state: "time", measure, run: 42, places: needed, walk, night });
      assert.equal(timing(r, job, evidence()).state, "skipped");
      assert.equal(timing(r, job, pending).state, "waiting for the check");
      assert.equal(timing(r, job).state, "needs a reason");
    }
  }
});

test("wait while the answer is not listed, but not after the run finishes", () => {
  const e = evidence(), [entry] = e.runs;
  entry.jobs = [];
  entry.run.status = "queued";
  entry.run.conclusion = null;
  assert.deepEqual(timing(r, opening, e), { state: "waiting for the check", run: 42 });
  entry.run.status = "in_progress";
  entry.jobs.push({ name: "plan", status: "completed" }, { name: "counts (fr/paris)", status: "in_progress" });
  assert.deepEqual(timing(r, opening, e), { state: "waiting for the check", run: 42 });
  entry.run.status = "completed";
  assert.equal(timing(r, opening, e).state, "needs a reason");
});

test("only the newest run and attempt decide, never array order or a stale answer", () => {
  const yes = "Speed test needed in fr/paris";
  for (const [before, after, state] of [[undefined, yes, "time"], [yes, undefined, "skipped"]]) {
    const older = attempt(before), latest = attempt(after);
    Object.assign(older.run, { id: 41, created_at: "2026-12-31T11:00:00Z", run_attempt: 3 });
    Object.assign(older.jobs[0], { run_id: 41, run_attempt: 3, id: 36 });
    older.checkId = 36;
    for (const runs of [[older, latest], [latest, older]]) {
      const result = timing(r, opening, { ...evidence(), runs });
      assert.equal(result.state, state);
      assert.equal(result.run, 42);
    }
    const decide = () => timing(r, opening, { ...evidence(), runs: [older, latest] }).state;
    older.run.created_at = latest.run.created_at;
    assert.equal(decide(), "needs a reason", "a higher attempt cannot break a tie across runs");
    older.run = { ...latest.run, run_attempt: 1 };
    Object.assign(older.jobs[0], { run_id: 42, run_attempt: 1 });
    assert.equal(decide(), state);
    older.run.run_attempt = 2;
    assert.equal(decide(), "needs a reason");
    older.run.created_at = undefined;
    assert.equal(decide(), "needs a reason");
  }
});

test("an older unrecorded negative answer cannot skip any opening profile", () => {
  const e = evidence();
  e.runs[0].annotations.pop();
  for (const measure of ["comparison", "limits", "both"]) {
    assert.deepEqual(timing(r, { ...opening, measure }, e), { state: "needs a reason", why: "the check didn't record what it compared" });
  }
});

test("Frames records one comparison before artifacts; a second record cannot override it", () => {
  const workflow = readFileSync(new URL("../../.github/workflows/frames.yml", import.meta.url), "utf8");
  const answer = workflow.split("\n  answer:")[1].split("\n  pack:")[0];
  assert.equal(answer.match(/::notice title=Speed comparison::/g)?.length, 1);
  assert.match(answer, /git merge-base "\$BASE_SHA" "\$HEAD_SHA"[^]*::notice title=Speed comparison::[^]*\n      - uses:[^]*download-artifact/);
  assert.match(answer, /::stop-commands::\$token[^]*frames-bundle\.mjs decide counts[^]*::\$token::[^]*::notice title=Speed test::/);
  const e = evidence();
  e.runs[0].annotations.unshift({ ...comparison, message: `1874 main ${mergeBase} ${b}` });
  assert.equal(timing(r, opening, e).why, "No matching speed comparison");
});

test("both answers need exactly one record of this PR, target, merge base and head", () => {
  for (const message of [undefined, "Speed test needed in fr/paris"]) {
    const e = evidence(message), [entry] = e.runs, [answer] = entry.annotations;
    for (const records of [[], [comparison, comparison], [{ ...comparison, annotation_level: "warning" }],
      ...[`1874 main ${mergeBase} ${b}`, `1873 other ${mergeBase} ${b}`, `1873 main ${a} ${b}`, `1873 main ${mergeBase} ${a}`]
        .map((text) => [{ ...comparison, message: text }])]) {
      entry.annotations = [answer, ...records];
      assert.equal(timing(r, opening, e).state, "needs a reason");
    }
    assert.equal(timing(r, opening, { ...evidence(message), mergeBase: undefined }).state, "needs a reason");
  }
});

test("a newer run for a closed PR cannot decide for the open PR sharing its head", () => {
  const e = evidence("Speed test needed in fr/paris"), newer = attempt();
  Object.assign(newer.run, { id: 43, created_at: "2026-12-31T12:01:00Z" });
  newer.jobs[0].run_id = 43;
  newer.annotations[1] = { ...comparison, message: `1874 main ${mergeBase} ${b}` };
  e.runs.push(newer);
  assert.equal(timing(r, opening, e).why, "No matching speed comparison");
});

test("only the answer job matters, even if pack is running or failed", () => {
  for (const status of ["queued", "in_progress", "completed"]) {
    const e = evidence("Speed test needed in fr/paris, after dark");
    const conclusion = status === "completed" ? "failure" : null;
    const [entry] = e.runs;
    Object.assign(entry.run, { status, conclusion });
    entry.jobs.push({ name: "pack", status, conclusion });
    assert.deepEqual(timing(r, opening, e), { state: "time", measure: "both", places: ["fr/paris"], walk: false, night: true, run: 42 });
    Object.assign(entry.jobs[0], { status, conclusion });
    assert.equal(timing(r, opening, e).state, conclusion ? "needs a reason" : "waiting for the check");
  }
});

test("skip requires an unambiguous main comparison, unchanged target and no drawing changes", () => {
  const e = evidence(), [entry] = e.runs, [record] = entry.run.pull_requests;
  for (const change of [{ lastBaseChange: undefined }, { lastBaseChange: entry.run.created_at }, { lastBaseChange: "2026-12-31T13:00:00Z" },
    ...[[], [record, { number: 2 }], [{ number: 1873 }], [{ ...record, base: { ...record.base, ref: "topic" } }]].map((pull_requests) => ({ runs: [{ ...entry, run: { ...entry.run, pull_requests } }] }))]) {
    assert.equal(timing(r, opening, { ...e, ...change }).state, "needs a reason");
  }
  assert.equal(timing(r, opening, { ...e, lastBaseChange: "2026-12-31T11:59:59Z" }).state, "skipped");
  const fork = evidence();
  fork.pull.head.repo.id = fork.runs[0].run.head_repository.id = 2;
  fork.runs[0].run.pull_requests = [];
  assert.equal(timing(r, opening, fork).state, "needs a reason");
  assert.equal(timing(r, opening, { ...evidence("Speed test needed in fr/paris"), openHeads: 2 }).state, "needs a reason");
  const drawing = "packages/opencities/src/engine/rails.ts";
  for (const file of [{ filename: drawing }, { filename: "other", status: "renamed", previous_filename: drawing }]) {
    assert.equal(timing(r, opening, { ...e, files: [file] }).state, "needs a reason");
    assert.equal(timing(r, opening, { ...evidence("Speed test needed in pl/warsaw"), files: [file] }).state, "time");
  }
  for (const filename of ["site/scripts/prepare.mjs", "site/scripts/place.mjs", "packages/opencities/src/builder/scene.mjs"]) {
    assert.equal(timing(r, opening, { ...e, files: [{ filename }] }).state, "skipped");
  }
});

test("no skip or timing from missing, failed, stale, ambiguous or unrelated evidence", () => {
  const e = evidence(), [entry] = e.runs, { jobs, annotations, run } = entry;
  const changed = (fields) => ({ ...e, runs: [{ ...entry, ...fields }] });
  for (const bad of [{}, { ...e, runs: [] }, changed({ run: null }), { ...e, files: [] }, { ...e, files: [{ filename: "elsewhere", status: "renamed" }] },
    changed({ checkId: 38 }), changed({ jobs: [...jobs, ...jobs] }), changed({ jobs: {} }), changed({ annotations: [] }),
    changed({ annotations: [...annotations, ...annotations] }), { ...e, pull: { ...e.pull, head: { ...e.pull.head, sha: a } } },
    ...[{ conclusion: "failure" }, { head_sha: a }, { run_attempt: 1 }, { run_id: 12 }].map((change) => changed({ jobs: [{ ...jobs[0], ...change }] })),
    { ...e, openHeads: 2 }, { ...e, openHeads: undefined }, changed({ annotations: [{ ...annotations[0], annotation_level: "warning" }, comparison] }),
    ...[{ state: "closed" }, { base: { ref: "feature" } }, { number: 1 }].map((change) => ({ ...e, pull: { ...e.pull, ...change } })),
    ...[{ head_sha: a }, { path: "other" }, { event: "push" }, { head_repository: { id: 2 } },
      { head_branch: "other" }, { pull_requests: [{ number: 9 }] }].map((change) => changed({ run: { ...run, ...change } })),
    evidence("Speed test needed in us/boston, gb/london, fr/paris, au/sydney, pl/warsaw"),
    evidence("Decide by hand: not every place could be counted"), evidence("Speed test needed in ../test"), evidence("Speed test needed in us/boston, us/boston")]) {
    assert.equal(timing(r, opening, bad).state, "needs a reason");
  }
});

test("a change to either name of a check input cannot decide for itself, even with a positive notice", () => {
  const tools = new Set(["site/scripts/frames-bundle.mjs", "site/scripts/frames.mjs", "site/scripts/lean.mjs"]);
  for (const path of tools) {
    const text = readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
    for (const [, file] of text.matchAll(/(?:\b(?:import|export)\b[^;'"`]*?\bfrom|\bimport\s*\(?|\brequire\s*\()\s*["'`](\.{1,2}\/[^"'`]+)["'`]/g)) {
      tools.add(join(dirname(path), file));
    }
  }
  for (const path of [".github/workflows/frames.yml", "site/scripts/prepare-both.sh", "npm-shrinkwrap.json", "package-lock.json", ...tools]) {
    for (const file of [{ filename: path }, { filename: "elsewhere", status: "renamed", previous_filename: path }]) {
      for (const e of [evidence(), evidence("Speed test needed in fr/paris")]) {
        e.files = [file];
        assert.equal(timing(r, opening, e).why, "The pull request changes the speed check", path);
        const job = { ...opening, places, walk: true, reason: "Investigate a reporting change" };
        assert.deepEqual(timing(r, job, e), { state: "time", measure: "both", places, reason: job.reason, walk: true, night: false });
      }
    }
  }
});
