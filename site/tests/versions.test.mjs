import assert from "node:assert/strict";
import test from "node:test";
import { versions } from "../src/lib/versions.ts";

/** PostHog with an answer that comes when we say so, and a list of what it was asked. */
const posthog = (flags, about) => { let then; const asked = []; return { asked, answer: () => then([], {}, about), onFeatureFlags: (f) => { then = f; }, getFeatureFlag: (k) => { asked.push(k); return flags[k]; } }; };

test("a test that isn't running shows today's site and asks nothing", async () => {
  const p = posthog({ hint: "test" }), v = versions([], 5);
  v.from(p); p.answer();
  assert.equal(await v.versionOf("hint"), null);
  assert.deepEqual(p.asked, []);
});
test("a running test waits for the answer, and counts someone once", async () => {
  const p = posthog({ hint: "test" }), v = versions(["hint"], 1000), first = v.versionOf("hint");
  v.from(p); p.answer();
  assert.deepEqual([await first, await v.versionOf("hint")], ["test", "test"]);
  assert.deepEqual(p.asked, ["hint"]);
});
test("nobody is counted before they are about to see it", () => {
  const p = posthog({ hint: "test" }), v = versions(["hint"], 5);
  v.from(p); p.answer();
  assert.deepEqual(p.asked, []);
});
test("an answer that comes too late changes nothing and counts nobody", async () => {
  const p = posthog({ hint: "test" }), v = versions(["hint"], 5);
  v.from(p);
  assert.equal(await v.versionOf("hint"), null);
  p.answer();
  assert.equal(await v.versionOf("hint"), null);
  assert.deepEqual(p.asked, []);
});
test("an error, a flag that is off and an unknown flag all show today's site", async () => {
  const broken = posthog({ hint: "test" }, { errorsLoading: true }), a = versions(["hint"], 1000);
  a.from(broken); broken.answer();
  assert.equal(await a.versionOf("hint"), null);
  assert.deepEqual(broken.asked, []);
  for (const flags of [{ hint: false }, {}]) { const p = posthog(flags), v = versions(["hint"], 1000); v.from(p); p.answer(); assert.equal(await v.versionOf("hint"), null); }
});
