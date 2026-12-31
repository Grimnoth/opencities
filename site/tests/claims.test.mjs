import assert from "node:assert/strict";
import { test } from "node:test";
import { claimsFrom, placeClaimed, readClaims } from "../src/lib/claims.ts";

const form = (name, who = "I am building it now") => `### Place, with its state or province\n\n${name}\n\n### Who will build it?\n\n${who}\n\n### Why does it belong on the map?\n\n_No response_\n`;
const older = (name) => form(name).replace("Place, with its state or province", "Place and country");
const now = Date.parse("2026-12-25T20:00:00Z");
const open = (number, body, more = {}) => ({ number, body, html_url: `https://github.com/x/y/issues/${number}`, created_at: "2026-12-25T19:00:00Z", updated_at: "2026-12-25T19:00:00Z", user: { login: `user${number}`, type: "User" }, ...more });

test("a claim made with the form names its place", () => {
  assert.equal(placeClaimed(form("San Diego, California, United States")), "San Diego, California, United States");
  assert.equal(placeClaimed(older("Oslo, Norway")), "Oslo, Norway");
  assert.equal(placeClaimed(form("Kraków, Poland").replaceAll("\n", "\r\n")), "Kraków, Poland");
});
test("a suggestion, another issue, a link or a long text isn't shown", () => {
  for (const body of [form("Oslo, Norway", "I'd like someone else to build it"), "The map is broken", null, form("https://example.com"), form("a".repeat(80)), form("<b>Oslo</b>")]) assert.equal(placeClaimed(body), null);
});
test("a claim lapses after a week, and a pull request takes its place", () => {
  assert.deepEqual(claimsFrom([open(1, form("Oslo, Norway"), { created_at: "2026-12-17T00:00:00Z" })], {}, now), []);
  const list = claimsFrom([open(3, "Adds it", { pull_request: {} }), open(2, form("San Diego, California")), open(4, form("Oslo, Norway")), open(5, form("oslo"), { created_at: "2026-12-25T19:30:00Z" })], { 3: ["us/san-diego"] }, now);
  assert.deepEqual(list.map((c) => [c.name, c.user]), [["San Diego", "user3"], ["Oslo", "user4"]]);
  // Search still finds it by its country.
  assert.match(list[1].full, /Norway/);
});

/** Stands in for GitHub's GraphQL. `files` holds the pages of names of each pull request, and `asked` collects which ones each question names. */
const files = (pages, asked = []) => async (query) => {
  const named = [...query.matchAll(/p(\d+): pullRequest\(number: \1\) \{ files\(first: 100, after: (null|"(\d+)")\)/g)];
  asked.push(named.map((m) => `${m[1]}:${m[3] ?? 0}`));
  return { repository: Object.fromEntries(named.map(([, number, , after]) => {
    const page = Number(after ?? 0), all = pages[number] ?? [[]];
    return [`p${number}`, { files: { nodes: all[page], pageInfo: { hasNextPage: page + 1 < all.length, endCursor: String(page + 1) } } }];
  })) };
};
const adds = (id, changeType = "ADDED") => ({ path: `places/${id}/place.json`, changeType });

test("a claim on the second page of open issues counts", async () => {
  const first = Array.from({ length: 100 }, (_, i) => open(i + 1, null)), asked = [];
  const list = await readClaims(async (path) => {
    if (path === "issues?state=open&per_page=100&page=1") return first;
    assert.equal(path, "issues?state=open&per_page=100&page=2");
    return [open(101, form("Oslo, Norway"))];
  }, files({}, asked), now);
  assert.deepEqual(list.map((c) => [c.name, c.user]), [["Oslo", "user101"]]);
  assert.deepEqual(asked, []);
});

test("a place added on the second page of a pull request's files counts, and only that one is asked again", async () => {
  const asked = [], buildings = Array.from({ length: 100 }, (_, i) => ({ path: `places/us/fort-myers/buildings/w${i}.json`, changeType: "ADDED" }));
  const list = await readClaims(async () => [open(3, null, { pull_request: {} }), open(4, null, { pull_request: {} })], files({ 3: [buildings, [adds("us/fort-myers")]], 4: [[adds("no/oslo")]] }, asked), now);
  assert.deepEqual(list.map((c) => [c.name, c.user]), [["Fort Myers", "user3"], ["Oslo", "user4"]]);
  assert.deepEqual(asked, [["3:0", "4:0"], ["3:1"]]);
});

test("changing a place that is already there isn't building it", async () => {
  assert.deepEqual(await readClaims(async () => [open(3, null, { pull_request: {} })], files({ 3: [[adds("us/fort-myers", "MODIFIED")]] }), now), []);
});

test("many pull requests take one question for every 50", async () => {
  const asked = [], pulls = Array.from({ length: 99 }, (_, i) => open(i + 1, null, { pull_request: {} }));
  const list = await readClaims(async () => pulls, files({ 1: [[adds("no/oslo")]], 51: [[adds("us/fort-myers")]] }, asked), now);
  assert.deepEqual(asked.map((a) => a.length), [50, 49]);
  assert.deepEqual(list.map((c) => [c.name, c.user]), [["Oslo", "user1"], ["Fort Myers", "user51"]]);
});

test("when GitHub refuses a question the whole list fails, so the last good one stays", async () => {
  await assert.rejects(readClaims(async () => [open(3, null, { pull_request: {} })], async () => { throw new Error("GitHub answered 403"); }, now), /403/);
});

test("a pull request shifted onto a second page is read once and never duplicated", async () => {
  const pull = open(100, null, { pull_request: {} }), asked = [];
  const first = [...Array.from({ length: 99 }, (_, i) => open(i + 1, null)), pull];
  const list = await readClaims(async (path) => path.endsWith("page=1") ? first : [pull], files({ 100: [[adds("us/fort-myers")]] }, asked), now);
  assert.deepEqual(asked, [["100:0"]]);
  assert.deepEqual(list.map((c) => [c.name, c.user]), [["Fort Myers", "user100"]]);
});

test("the files of bots and missing users aren't read, and an exact page of 100 stops on an empty next page", async () => {
  const calls = [], asked = [];
  const first = [
    open(1, null, { pull_request: {}, user: { login: "dependabot[bot]", type: "Bot" } }),
    open(2, null, { pull_request: {}, user: null }),
    ...Array.from({ length: 98 }, (_, i) => open(i + 3, null)),
  ];
  const list = await readClaims(async (path) => {
    calls.push(path);
    return path.endsWith("page=1") ? first : [];
  }, files({}, asked), now);
  assert.deepEqual(list, []);
  assert.deepEqual(asked, []);
  assert.deepEqual(calls, ["issues?state=open&per_page=100&page=1", "issues?state=open&per_page=100&page=2"]);
});
