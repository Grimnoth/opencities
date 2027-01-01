import assert from "node:assert/strict";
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
  assert.throws(() => read([{ ...pictures, repeat: 9 }], { windows: [{ ...foot, shots: Array.from({ length: 15 }, (_, i) => i) }] }), /Too many pictures/);
});

function evidence(message = "No speed test needed") {
  return {
    pull: { number: 1873, state: "open", base: { ref: "main" }, head: { sha: b, ref: "rooms", repo: { id: 1 } }, changed_files: 1 },
    files: [{ filename: "places/us/boston/scene.json", status: "modified" }],
    run: { id: 42, run_attempt: 2, path: ".github/workflows/frames.yml", event: "pull_request", head_sha: b, head_branch: "rooms",
      head_repository: { id: 1 }, pull_requests: [{ number: 1873 }], status: "completed", conclusion: "success" },
    jobs: [{ name: "Speed test needed?", head_sha: b, run_id: 42, run_attempt: 2, id: 37, conclusion: "success" }],
    checkId: 37, annotations: [{ title: "Speed test", annotation_level: "notice", message }],
  };
}
const r = read([opening]);

test("wait for this attempt, skip only a definite no, use exactly the check's places and modes", () => {
  const pending = evidence();
  pending.run.status = "in_progress";
  pending.run.conclusion = null;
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

test("no skip or timing from missing, failed, stale, ambiguous or unrelated evidence", () => {
  const e = evidence();
  for (const bad of [{}, { ...e, run: null }, { ...e, files: [] }, { ...e, files: [{ filename: "elsewhere", status: "renamed" }] },
    { ...e, checkId: 38 }, { ...e, jobs: [...e.jobs, ...e.jobs] }, { ...e, jobs: {} }, { ...e, annotations: [] },
    { ...e, annotations: [...e.annotations, ...e.annotations] }, { ...e, pull: { ...e.pull, head: { ...e.pull.head, sha: a } } },
    ...[{ conclusion: "failure" }, { head_sha: a }, { run_attempt: 1 }, { run_id: 12 }].map((change) => ({ ...e, jobs: [{ ...e.jobs[0], ...change }] })),
    ...[{ conclusion: "failure" }, { head_sha: a }, { path: "other" }, { event: "push" }, { head_repository: { id: 2 } },
      { head_branch: "other" }, { pull_requests: [{ number: 9 }] }].map((change) => ({ ...e, run: { ...e.run, ...change } })),
    evidence("Decide by hand: not every place could be counted"), evidence("Speed test needed in ../test"), evidence("Speed test needed in us/boston, us/boston")]) {
    assert.equal(timing(r, opening, bad).state, "needs a reason");
  }
});

test("a change to either name of a check input cannot decide for itself, even with a positive notice", () => {
  for (const path of [".github/workflows/frames.yml", "site/scripts/speed-plan.mjs", "site/scripts/frames-bundle.mjs",
    "site/scripts/prepare-both.sh", "site/scripts/frame-sandbox.mjs", "site/scripts/lean.mjs", "package-lock.json"]) {
    for (const file of [{ filename: path }, { filename: "elsewhere", status: "renamed", previous_filename: path }]) {
      for (const e of [evidence(), evidence("Speed test needed in fr/paris")]) {
        e.files = [file];
        assert.equal(timing(r, opening, e).state, "needs a reason");
        const job = { ...opening, places, walk: true, reason: "Investigate a reporting change" };
        assert.deepEqual(timing(r, job, e), { state: "time", measure: "both", places, reason: job.reason, walk: true, night: false });
      }
    }
  }
});
