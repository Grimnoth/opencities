import assert from "node:assert/strict";
import test from "node:test";
import { back, plan } from "../scripts/back.mjs";

const SHA = "a".repeat(40), pull = (more = {}) => ({ state: "open", user: { login: "mia" }, head: { sha: SHA }, labels: [], ...more });

test("a pull request goes back with a review that asks for changes, and the label", async () => {
  const wrote = [], ask = async (path, ...more) => { if (more.length) { wrote.push([path, ...more]); return {}; } return path.includes("/reviews") ? [] : pull(); };
  await back(31, "Please fix the roof.\n", ask, async () => "andyszy");
  assert.deepEqual(wrote, [
    ["pulls/31/reviews", "-X", "POST", "-f", `commit_id=${SHA}`, "-f", "event=REQUEST_CHANGES", "-f", "body=Please fix the roof."],
    ["issues/31/labels", "-X", "POST", "-f", "labels[]=waiting-on-contributor"],
  ]);
});

test("nothing is sent twice, and not everything can go back", () => {
  const said = { user: { login: "Andyszy" }, state: "CHANGES_REQUESTED", commit_id: SHA, body: "Fix it." };
  assert.deepEqual(plan(pull({ labels: [{ name: "waiting-on-contributor" }] }), "andyszy", "Fix it.", [said]), { review: null, label: false });
  assert.ok(plan(pull(), "andyszy", "Fix it.", [{ ...said, commit_id: "b".repeat(40) }]).review, "an older version");
  for (const [p, me, note] of [[pull({ state: "closed" }), "andyszy", "x"], [pull(), "andyszy", " "], [pull(), "mia", "x"]]) assert.ok(plan(p, me, note, []).why);
});
