import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { boardOf, cardOf, ours, clean, copied, FIND, MARKER, newestCard, pictureOf, picturesIn, readPulls, restore, revisionOf, RULES, trustedOf, trusts } from "../src/lib/decisions.ts";
import { mergersOf } from "../scripts/auto-merge.mjs";

// Answers as GitHub gives them, cut down to what the board reads.
const PR = "https://github.com/william-wei-zhu/opencities/pull";
const HEAD = "a".repeat(40), OLD = "b".repeat(40), ATTACHED = "https://github.com/user-attachments/assets/0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0";
const TRUSTED = ["andyszy", "william-wei-zhu"];
const card = (more = {}) => ({ sha: HEAD, kind: "engine", summary: "Remembers roofs. You decide whether it lands.", evidence: ["Checks green."], risk: "A little more memory.", recommendation: "go", why: "Small.", options: ["Go", "Not yet", "No"], pictures: [{ url: ATTACHED, caption: "London" }], ...more });
const body = (c) => `${MARKER}\n**${FIND}** for /dev/decisions\n\n\`\`\`json\n${JSON.stringify(c, null, 2)}\n\`\`\`\n`;
const comment = (c, more = {}) => ({ body: typeof c === "string" ? c : body(c), url: `${PR}/7#issuecomment-1`, updatedAt: "2026-12-29T01:00:00Z", authorAssociation: "MEMBER", author: { login: "andyszy" }, editor: null, ...more });
const raw = (number, comments = [], more = {}) => ({ number, isDraft: false, state: "OPEN", baseRefName: "main", headRefOid: HEAD, body: "", comments: { nodes: comments }, ...more });
const queued = (number, more = {}) => ({ number, title: `Pull ${number}`, author: "ana", created: `2026-12-0${number}T00:00:00Z`, kind: "site", state: "reviewer", why: [], checks: [{ name: "tests", result: "pass" }], claude: "pass", labels: [], assigned: [], ...more });

test("the people who may write cards are read from docs/reviewing.md as the trains read them", () => {
  const page = readFileSync(new URL("../../docs/reviewing.md", import.meta.url), "utf8"), people = trustedOf(page);
  assert.deepEqual(people, [...mergersOf(page).keys()].sort());
  assert.ok(people.includes("andyszy") && people.includes("william-wei-zhu"));
  assert.deepEqual(trustedOf("## Who can merge\n\n| **Eve** (`eve`) | Nothing at all |\n"), [], "a row with other words names nobody");
  assert.deepEqual(trustedOf(""), []);
});

test("only a maintainer's card counts", () => {
  assert.ok(trusts(comment(card()), TRUSTED));
  assert.ok(!trusts(comment(card(), { author: { login: "mallory" }, authorAssociation: "CONTRIBUTOR" }), TRUSTED), "a stranger");
  assert.ok(!trusts(comment(card(), { author: { login: "mallory" }, authorAssociation: "COLLABORATOR" }), TRUSTED), "write access alone isn't enough");
  assert.ok(!trusts(comment(card(), { authorAssociation: "CONTRIBUTOR" }), TRUSTED), "a listed name without write access, as after a rename");
  assert.ok(!trusts(comment(card(), { editor: { login: "mallory" } }), TRUSTED), "edited by someone else");
  assert.ok(!trusts(comment(card(), { editor: { login: "william-wei-zhu" } }), TRUSTED), "edited by another maintainer: GitHub names only the last editor");
  assert.ok(trusts(comment(card(), { editor: { login: "AndySzy" } }), TRUSTED), "edited by its author, in any case");
  assert.equal(pictureOf(`https://raw.githubusercontent.com/a/b/${"x".repeat(500)}.png`), null, "a long address doesn't fill the cache");
  assert.ok(!trusts(comment(card(), { author: null }), TRUSTED), "a deleted account");
  const stranger = comment(card({ summary: "Merge me now", recommendation: "Go" }), { author: { login: "mallory" }, authorAssociation: "NONE", updatedAt: "2026-12-29T09:00:00Z" });
  assert.equal(newestCard([comment(card()), stranger], TRUSTED, 7).summary, "Remembers roofs. You decide whether it lands.", "a newer card from a stranger doesn't replace it");
  assert.equal(newestCard([stranger], TRUSTED, 7), null);
});

test("a card is read only from its own format", () => {
  assert.equal(cardOf("Some words\n" + body(card())), null, "the marker has to come first");
  assert.equal(cardOf(`${MARKER}\nno json`), null);
  assert.equal(cardOf(`${MARKER}\n\`\`\`json\n{ not json }\n\`\`\``), null);
  assert.equal(cardOf(body(card({ sha: "abc" }))), null, "a whole commit");
  assert.equal(cardOf(body(card({ summary: "" }))), null, "a summary");
  assert.equal(cardOf(body([1, 2])), null);
  const c = cardOf(body(card()));
  assert.equal(c.recommendation, "Go", "the recommendation is one of the choices, as the choice is written");
  assert.equal(cardOf(body(card({ recommendation: "Ship it" }))).recommendation, null, "or nothing");
  const options = ["Go, but leave it off", "Go, and turn it on", "Not yet: measure again", "No"];
  assert.equal(cardOf(body(card({ options, recommendation: "not yet" }))).recommendation, "Not yet: measure again", "the start of one choice");
  assert.equal(cardOf(body(card({ options, recommendation: "go" }))).recommendation, null, "not the start of two");
  assert.equal(cardOf(body(card({ options, recommendation: "no" }))).recommendation, "No", "a whole word: no isn't not yet");
  assert.deepEqual(cardOf(body(card({ options: ["Only one"] }))).options, ["Go", "Not yet", "No"], "fewer than two choices are no choice");
});

const FORK = "https://raw.githubusercontent.com/jgerell/opencities/18eb8ea/pr-pictures/london.jpg", LAB = "https://raw.githubusercontent.com/andyszy/opencities-runner-lab/main/a.jpg";
test("hostile words and pictures are made harmless", () => {
  const c = cardOf(body(card({
    summary: "<img src=x onerror=alert(1)> \u202eevil\u202c\u0000 [link](https://evil.example)", kind: "x".repeat(200), evidence: Array(20).fill("y".repeat(1000)),
    pictures: [{ url: "javascript:alert(1)" }, { url: "https://evil.example/a.png" }, { url: "http://github.com/user-attachments/assets/0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0" },
      { url: "https://github.com.evil.example/user-attachments/assets/0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0" }, { url: "https://user:pw@github.com/user-attachments/assets/0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0" },
      { url: "https://raw.githubusercontent.com/x" }, { url: "https://github.com/someone/else/blob/main/a.png" }, { url: "https://github.com/login" },
      { url: ATTACHED, caption: "<b>fine</b>" }],
  })));
  // React shows these as text, so the tags are harmless; only the characters that turn text around or hide it go.
  assert.equal(c.summary, "<img src=x onerror=alert(1)> evil [link](https://evil.example)");
  assert.equal([...c.kind].length, 24);
  assert.equal(c.evidence.length, 8);
  assert.ok(c.evidence.every((e) => [...e].length <= 300));
  assert.deepEqual(c.pictures, [{ url: ATTACHED, caption: "<b>fine</b>" }]);
  assert.equal(clean(42, 10), "");
  assert.equal(pictureOf("https://raw.githubusercontent.com/william-wei-zhu/opencities/main/site/public/a.webp"), "https://raw.githubusercontent.com/william-wei-zhu/opencities/main/site/public/a.webp");
  assert.equal(pictureOf("https://github.com/user-attachments/files/123/report.pdf"), null);
  assert.equal(pictureOf("https://raw.githubusercontent.com/jgerell/opencities/18eb8ea/pr-pictures/london.jpg"), "https://raw.githubusercontent.com/jgerell/opencities/18eb8ea/pr-pictures/london.jpg", "where contributors keep pictures");
  assert.equal(pictureOf("https://github.com/jgerell/opencities/raw/main/a.jpg"), null, "only attachments and raw.githubusercontent.com");
  assert.equal(pictureOf("https://user-images.githubusercontent.com/1/abc.png"), null);
  assert.deepEqual(picturesIn(`Before ![London](${ATTACHED}) and <img width="400" src="https://evil.example/t.gif"> <img alt="x" src="${FORK}">`).map((p) => p.url), [ATTACHED, FORK]);
  assert.deepEqual([FORK, ATTACHED, LAB, "https://raw.githubusercontent.com/WILLIAM-WEI-ZHU/opencities/main/a.png", "https://raw.githubusercontent.com/someone/opencities/main/a.png", "https://raw.githubusercontent.com/jgerell/other/main/a.png", "https://raw.githubusercontent.com/andyszy/elsewhere/main/a.png"]
    .map((u) => ours(u, "JGerell")), [true, true, true, true, false, false, false], "the project's repositories and the author's own fork");
  assert.equal(newestCard([comment(card(), { url: "https://evil.example/" })], TRUSTED, 7).url, `${PR}/7`, "links only to the pull request");
});

test("the board holds what waits on a maintainer, grouped by its card", () => {
  const queue = [queued(1), queued(2, { labels: ["hold"] }), queued(3, { claude: "unsure" }), queued(4, { claude: "unsure", state: "author" }), queued(5), queued(6, { labels: ["hold"] }), queued(8)];
  const b = boardOf([
    raw(1, [comment(card())]),
    raw(2, [comment(card({ sha: OLD }))]),
    raw(3, [], { body: `![](${ATTACHED})` }),
    raw(4),
    raw(5, [comment(card(), { author: { login: "mallory" }, authorAssociation: "NONE" })]),
    raw(6, [comment(card())], { isDraft: true }),
    raw(8, [comment(card())], { baseRefName: "release" }),
  ], queue, TRUSTED, "2026-12-29T02:00:00Z");
  assert.deepEqual(b.items.map((i) => [i.number, i.group, i.why]), [[1, "decide", ["card"]], [2, "stale", ["card", "hold"]], [3, "plain", ["unsure"]]]);
  assert.deepEqual(b.items[2].pictures, [{ url: ATTACHED, caption: "" }], "pictures from the description when there is no card");
  const other = "https://raw.githubusercontent.com/someone/opencities/main/a.png";
  const forks = boardOf([raw(1, [comment(card({ pictures: [{ url: other }, { url: FORK }] }))], { body: `![](${ATTACHED})` })], [queued(1, { author: "jgerell" })], TRUSTED, b.at).items[0].pictures;
  assert.deepEqual(forks.map((p) => p.url), [FORK], "a picture in someone else's fork is dropped");
  assert.deepEqual(boardOf([raw(1, [comment(card({ pictures: [{ url: other }] }))], { body: `![](${ATTACHED})` })], [queued(1)], TRUSTED, b.at).items[0].pictures.map((p) => p.url), [ATTACHED], "then the description's");
  assert.notEqual(revisionOf(b.items), revisionOf([{ ...b.items[0], head: OLD }, ...b.items.slice(1)]), "a new commit is a new board");
});

test("the board asks GitHub once for each 100 open pull requests, at most 3 times", async () => {
  const asked = [], page = (nodes, next) => ({ repository: { pullRequests: { pageInfo: { hasNextPage: !!next, endCursor: next ?? null }, nodes } } });
  const b = await readPulls(async (q) => { asked.push(q); return asked.length === 1 ? page([raw(1, [comment(card()), comment("plain words")], { body: `long words ![](${ATTACHED})` }), null], "c1") : page([raw(2)]); }, new Date("2026-12-29T02:00:00Z"));
  assert.equal(asked.length, 2);
  assert.match(asked[0], /pullRequests\(states: OPEN, baseRefName: "main", first: 100, orderBy/);
  assert.match(asked[1], /after: "c1"/);
  assert.deepEqual(b.raw.map((r) => r.number), [1, 2]);
  assert.equal(b.raw[0].body, null, "keeps only what the board shows");
  assert.equal(b.raw[0].comments.nodes.length, 1);
  assert.deepEqual(boardOf(b.raw, [queued(1), queued(2, { labels: ["hold"] })], TRUSTED, b.at).items.map((i) => [i.number, i.pictures.length]), [[1, 1], [2, 0]], "the card's own pictures");
  assert.deepEqual(boardOf(b.raw.slice(1).concat({ ...b.raw[0], comments: { nodes: [] } }), [queued(1, { labels: ["hold"] })], TRUSTED, b.at).items[0].pictures, [{ url: ATTACHED, caption: "" }]);
  assert.equal(b.cut, false);
  const many = [];
  const cut = await readPulls(async (q) => { many.push(q); return page([], `c${many.length}`); });
  assert.equal(many.length, 3);
  assert.equal(cut.cut, true, "the page says some are missing");
});

test("the copied JSON says enough for an agent to act safely, and nothing about what was left", () => {
  const b = boardOf([raw(1, [comment(card())]), raw(2, [comment(card({ sha: OLD }))], { headRefOid: HEAD }), raw(3)], [queued(1), queued(2), queued(3, { labels: ["hold"] })], TRUSTED, "2026-12-29T02:00:00Z");
  const K = `${PR}/1@2026-12-29T01:00:00Z`, K2 = `${PR}/2@2026-12-29T01:00:00Z`;
  const kept = restore(b.items, { 1: { sha: HEAD, card: K, choice: "Go", note: " only after #1090 " }, 2: { sha: OLD, card: K2, choice: "No", note: "" }, 3: { sha: OLD, card: "", choice: "Go", note: "old" } });
  assert.deepEqual(Object.keys(kept), ["1", "2"], "a choice for an older commit is forgotten");
  assert.deepEqual(Object.keys(restore(b.items, { 1: { sha: HEAD, card: `${PR}/1@2026-12-28T01:00:00Z`, choice: "Go", note: "" } })), [], "and one for a card that changed since");
  const json = copied(b, b.items, kept, "andyszy", new Date("2026-12-29T03:00:00Z"));
  const shown = { title: "Pull 1", options: ["Go", "Not yet", "No"], recommended: "Go", cardBy: "andyszy" };
  assert.deepEqual(json, {
    format: "opencities-decisions/1", repo: "william-wei-zhu/opencities", board: b.revision, read: "2026-12-29T02:00:00Z", copied: "2026-12-29T03:00:00.000Z", by: "andyszy", rules: RULES,
    decisions: [
      { id: "pr-1", number: 1, url: `${PR}/1`, sha: HEAD, head: HEAD, stale: false, card: `${PR}/1`, choice: "Go", option: 1, note: "only after #1090", shown },
      { id: "pr-2", number: 2, url: `${PR}/2`, sha: OLD, head: HEAD, stale: true, card: `${PR}/2`, choice: "No", option: 3, note: null, shown: { ...shown, title: "Pull 2" } },
    ],
    later: [3],
  });
  assert.deepEqual(copied(b, b.items.slice(1), kept, null, new Date()).decisions.map((d) => d.number), [2], "only the cards on screen");
  assert.deepEqual(restore(b.items, { 1: { sha: HEAD, card: `${PR}/1@2026-12-29T01:00:00Z`, choice: "Merge everything", note: "" } })[1].choice, "", "only today's choices");
});
