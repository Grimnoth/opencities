import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { asks, RULES_AT, RULES_URL } from "../scripts/kinds.mjs";
import { undo } from "../src/lib/decide.ts";
import { change, readNow } from "../src/lib/rule-desk.ts";
import { itemsNow } from "../src/lib/decisions.ts";
import { changeOf, letsIn, mayChoose, offersRule, rulesTab, stopped, wouldLetIn } from "../src/lib/rules.ts";
import { keep, sessionOf } from "../src/lib/sign-in.ts";

// The route names its files as the site does, with "@/", which Node doesn't know.
registerHooks({ resolve: (name, from, next) => next(name.startsWith("@/") ? new URL(`../src/${name.slice(2)}.ts`, import.meta.url).href : name, from) });

const START = Date.parse("2026-12-30T10:00:00Z"), API = "https://api.github.com/repos/william-wei-zhu/opencities/";
const GUIDE = "## Who can merge\n\n| Who | What |\n| --- | --- |\n| **Noor** (`noor`), **Sam** (`sam`) | Everything |\n| **Mia** (`mia`) | Cities and parks |\n\n## Next\n";
/** GitHub's spelling of each name, and the number of its account. */
const IDS = { Noor: 1, sam: 2, mia: 3, ana: 4, eve: 5 };
const SENTENCE = "Towers over 100 m are fine.";

/** A GitHub that keeps every status, says who may write, and answers what the rules are read with. */
function hub(pulls = {}) {
  const h = { guide: GUIDE, access: { Noor: "ADMIN", sam: "WRITE", mia: "MAINTAIN", ana: "WRITE", eve: "READ" }, statuses: [], taken: [], wrote: [], asked: [], refuse: () => 0, lose: false, behind: 0, before: [], clock: START, waits: 0 };
  /** `as` is whose token asks, or nothing for the site's own. */
  h.graph = (query, as) => {
    h.asked.push(query);
    assert.doesNotMatch(query, /mutation/);
    if (query.includes("viewer {")) {
      assert.ok(as, "only the person's own token says who they are");
      return { viewer: { databaseId: IDS[as], login: as }, repository: { viewerPermission: h.access[as] ?? null } };
    }
    assert.ok(!as, "everything else is read with the site's token");
    if (query.includes("main:docs/reviewing.md")) return { repository: { page: { text: h.guide } } };
    if (query.includes(`object(oid: "${RULES_AT}")`)) {
      const seen = h.behind > 0 && h.wrote.length ? (h.behind--, h.before) : h.statuses;
      // For GitHub two contexts that differ only in case are the same one.
      return { repository: { object: { oid: RULES_AT, status: { contexts: [...new Map(seen.map((s) => [s.context.toLowerCase(), s])).values()] } } } };
    }
    if (query.includes('labels: ["taken-back"]')) return { repository: { pullRequests: { nodes: h.taken, pageInfo: { hasNextPage: false } } } };
    const n = /pullRequest\(number: (\d+)\)/.exec(query)[1];
    if (!pulls[n]) throw new Error(`GitHub answered: Could not resolve to a PullRequest with the number of ${n}.`);
    return { repository: { pullRequest: { state: "OPEN", baseRefName: "main", ...pulls[n] } } };
  };
  h.post = (path, body, login) => {
    const no = h.refuse(path);
    if (no === "timeout") throw new Error("timeout");
    if (no) return { ok: false, status: no };
    h.wrote.push({ path, body, login });
    assert.equal(path, `statuses/${RULES_AT}`, "a status is all that is ever written");
    h.before = [...h.statuses];
    h.statuses.push({ context: body.context, state: body.state.toUpperCase(), description: body.description, targetUrl: body.target_url, createdAt: new Date(h.clock += 1000).toISOString(), creator: { __typename: "User", login } });
    return h.lose ? { ok: false, status: 502 } : { ok: true, status: 201 };
  };
  h.desk = (login = "Noor", id = IDS[login]) => ({ id, ask: async (q) => h.graph(q), asMe: async (q) => h.graph(q, login), write: async (path, body) => h.post(path, body, login), wait: async () => { h.waits++; } });
  h.paths = () => h.wrote.map((w) => w.path.replace(RULES_AT, "rules"));
  return h;
}

test("each choice is written in the person's own name, and reads back as the trains read it", async () => {
  const h = hub({ 5: {} });
  assert.equal((await change({ kind: "map", on: true }, h.desk(), false)).rules.kinds.map.on, true);
  await change({ known: 5, words: SENTENCE }, h.desk(), false);
  const now = await change({ first: 5, on: true }, h.desk(), false);
  assert.deepEqual(await readNow(h.desk().ask, false), now);
  assert.deepEqual(now.everything, ["noor", "sam"]);
  assert.equal(asks(5, ["map"], now.rules, now.back), "somebody wants to be asked about it first");
  assert.equal(asks(6, ["map"], now.rules, now.back), null);
  assert.deepEqual(now.rules.known.map((k) => [k.number, k.words, k.by]), [[5, SENTENCE, "Noor"]]);
  await change({ kind: "small", on: false }, h.desk(), false);
  await change({ first: 5, on: false }, h.desk(), false);
  const then = await change({ known: 5, words: null }, h.desk(), false);
  assert.deepEqual([then.rules.kinds.small.on, then.rules.first, then.rules.known], [false, [], []]);
  assert.deepEqual(h.wrote.map((w) => [w.body.context, w.body.state, w.body.description]), [
    ["rule/map", "success", "map: lands by itself, says Noor"], ["known/5", "success", SENTENCE], ["first/5", "success", "#5: ask me first, says Noor"],
    ["rule/small", "failure", "small: asks a person, says Noor"], ["first/5", "failure", "#5: as its kind, says Noor"], ["known/5", "failure", "taken away by Noor"],
  ]);
  assert.ok(h.wrote.every((w) => w.body.target_url === RULES_URL));
});

test("only somebody who can merge everything lets more land, and anybody who can write may make more ask", async () => {
  const h = hub({ 5: {} }), more = [{ kind: "map", on: true }, { known: 5, words: SENTENCE }, { first: 5, on: false }];
  for (const c of [more[0], more[1], { first: 5, on: true }]) await change(c, h.desk(), false);
  // Mia is in the table for places only, and Ana isn't in it at all.
  for (const who of ["mia", "ana"]) for (const c of more) assert.deepEqual(await change(c, h.desk(who), false), { why: "role" }, `${who} ${JSON.stringify(c)}`);
  assert.equal(h.wrote.length, 3, "and nothing of theirs is written, where it would hide what somebody chose");
  assert.equal((await change({ kind: "map", on: false }, h.desk("mia"), false)).rules.kinds.map.by, "mia");
  assert.deepEqual((await change({ known: 5, words: null }, h.desk("ana"), false)).rules.known, []);
  assert.deepEqual((await change({ first: 6, on: true }, hub({ 6: {} }).desk("ana"), false)).rules.first, [6]);
  // The page gives the same people the same buttons.
  const now = await readNow(h.desk().ask, false), may = (login, writes) => [mayChoose({ login, writes }, now, false), mayChoose({ login, writes }, now)];
  assert.deepEqual([may("Noor", true), may("mia", true), may("ana", true), may("Noor", false), mayChoose(null, now, false), mayChoose({ login: "Noor", writes: true }, null)], [[true, true], [true, false], [true, false], [false, false], false, false]);
});

test("a choice sent to GitHub without our page counts only by its author too", async () => {
  const h = hub();
  h.post(`statuses/${RULES_AT}`, { context: "rule/map", state: "success", description: "map: lands by itself, says mia", target_url: RULES_URL }, "mia");
  const now = await readNow(h.desk().ask, false);
  assert.ok(asks(6, ["map"], now.rules, now.back));
  assert.equal((await change({ kind: "map", on: true }, h.desk(), false)).rules.kinds.map.by, "Noor", "and it doesn't stand in the way of one who may");
});

test("nobody else may choose, by what GitHub says of their own token right now", async () => {
  const h = hub({ 5: {} });
  const refused = async (desk, why = "role") => { for (const c of [{ kind: "map", on: true }, { known: 5, words: SENTENCE }, { first: 5, on: true }]) assert.deepEqual(await change(c, desk, false), { why }, why); };
  await refused(h.desk("eve"));
  // Being in the table with everything doesn't help, and neither does access that was there at sign-in.
  for (const access of ["READ", "TRIAGE", null]) { h.access.sam = access; await refused(h.desk("sam")); }
  // The account behind the token isn't the one that signed in.
  await refused(h.desk("Noor", 99));
  await refused({ ...h.desk(), asMe: async () => null }, "signin");
  h.guide = "";
  await assert.rejects(change({ kind: "map", on: true }, h.desk(), false), /Who can merge/);
  await assert.rejects(readNow(h.desk().ask, false), /Who can merge/, "and no table is no answer, not an empty one");
  assert.deepEqual(h.wrote, []);
});

test("what our page doesn't send is no change", () => {
  for (const body of [null, [], "small", {}, { kind: "small", on: true, also: 1 }, { kind: "small" }, { kind: "tiny", on: false }, { kind: "always", on: true }, { kind: "new", on: true }, { kind: "others", on: true }, { kind: "small", on: "true" },
    { first: 0, on: true }, { first: "5", on: true }, { first: 1.5, on: true }, { first: 1e9, on: true }, { first: 5, on: 1 }, { first: 5, on: true, kind: "small" },
    { known: 5 }, { known: -1, words: SENTENCE }, { known: "5", words: null }, { known: 5, words: "Too short" }, { known: 5, words: "x".repeat(141) }, { known: 5, words: 5 }, { known: 5, words: SENTENCE, by: "noor" }]) assert.equal(changeOf(body), null, JSON.stringify(body));
  assert.deepEqual(changeOf({ known: 5, words: "Towers over\n100 m are fine." }), { known: 5, words: SENTENCE });
});

test("asking twice writes once", async () => {
  const h = hub({ 5: {} });
  for (const c of [{ kind: "small", on: true }, { kind: "map", on: false }, { known: 5, words: null }, { first: 5, on: false }]) assert.ok((await change(c, h.desk(), false)).rules);
  assert.deepEqual(h.wrote, [], "and what already stands needs no writing");
  for (const c of [{ kind: "map", on: true }, { known: 5, words: SENTENCE }, { first: 5, on: true }]) for (let i = 0; i < 2; i++) assert.ok((await change(c, h.desk(), false)).rules);
  assert.deepEqual(h.paths(), ["statuses/rules", "statuses/rules", "statuses/rules"]);
});

test("choosing again after one was taken back writes again, and starts anew", async () => {
  const h = hub();
  await change({ kind: "models", on: true }, h.desk(), false);
  h.taken = [{ number: 9, mergedAt: new Date(h.clock += 1000).toISOString(), files: { totalCount: 1, nodes: [{ path: "places/us/boston/models/w1.json" }] } }];
  const held = await readNow(h.desk().ask, false);
  assert.equal(asks(10, ["models"], held.rules, held.back), "detailed 3D models ask a person again, because #9 was taken back");
  const now = await change({ kind: "models", on: true }, h.desk(), false);
  assert.equal(h.wrote.length, 2);
  assert.equal(asks(10, ["models"], now.rules, now.back), null);
});

test("ask me first is switched on only for an open pull request to main, and off for any that has it", async () => {
  const pulls = { 5: {}, 6: { state: "CLOSED" }, 7: { state: "MERGED" }, 8: { baseRefName: "release" } }, h = hub(pulls);
  for (const first of [6, 7, 8, 99]) assert.deepEqual(await change({ first, on: true }, h.desk(), false), { why: "closed" }, `#${first}`);
  assert.deepEqual(h.wrote, []);
  assert.deepEqual((await change({ first: 5, on: true }, h.desk(), false)).rules.first, [5]);
  assert.deepEqual(h.paths(), ["statuses/rules"], "one status and no comment, so that taking it back leaves nothing behind");
  pulls[5].state = "CLOSED";
  assert.deepEqual((await change({ first: 5, on: false }, h.desk("sam"), false)).rules.first, []);
  assert.ok((await change({ first: 6, on: false }, h.desk(), false)).rules);
  assert.equal(h.wrote.length, 2, "and one that never had it gets nothing");
});

test("a write that GitHub doesn't take is told as failed", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const [answer, why] of [[401, "signin"], [403, "github"], [422, "github"], [500, "github"], ["timeout", "github"]]) {
    const h = hub({ 5: {} });
    h.refuse = () => answer;
    for (const c of [{ kind: "map", on: true }, { first: 5, on: true }]) assert.deepEqual(await change(c, h.desk(), false), { why }, String(answer));
    assert.deepEqual(h.wrote, []);
  }
});

test("GitHub that is behind is asked again, at most three times", async () => {
  const soon = hub();
  soon.behind = 3;
  assert.equal((await change({ kind: "map", on: true }, soon.desk(), false)).rules.kinds.map.on, true, "the reading before the write doesn't count");
  assert.equal(soon.waits, 3);
  const late = hub();
  late.behind = 4;
  assert.deepEqual(await change({ kind: "map", on: true }, late.desk(), false), { why: "github" });
  assert.deepEqual([late.waits, late.wrote.length], [3, 1]);
});

const APP = { id: "Iv23test", secret: "made-up-secret" };
const signedIn = (more) => keep(APP, { id: IDS.Noor, login: "Noor", since: Date.now(), token: "ghu_old", until: Date.now() + 8 * 3600_000, refresh: "ghr_old", may: true, writes: true, ...more }).split(";")[0];
/** A sign-in whose token is about to end, so that the server renews it. */
const ending = () => signedIn({ until: Date.now() + 60_000 });
function request(body, { cookie = signedIn(), headers = {} } = {}) {
  const text = JSON.stringify(body), all = { cookie, "sec-fetch-site": "same-origin", "content-type": "application/json", "content-length": String(Buffer.byteLength(text)), ...headers };
  return new Request("https://opencities.dev/api/rules", { method: "POST", headers: Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined)), body: text });
}
let routes = 0;
/** A new copy of the route, with these settings and the stand-in where it finds GitHub. */
async function site(t, h, env = {}) {
  const was = { ...process.env };
  for (const [name, value] of Object.entries({ RULES: "on", GITHUB_TOKEN: "made-up", GITHUB_APP_CLIENT_ID: APP.id, GITHUB_APP_SECRET: APP.secret, SECOND_READ: undefined, ...env })) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  t.after(() => { process.env = was; });
  Object.assign(h, { sent: [], warned: [], renewal: () => Response.json({ access_token: "ghu_new", expires_in: 28800, refresh_token: "ghr_new" }), gate: null, who: "Noor", mine: null });
  t.mock.method(console, "warn", (words) => h.warned.push(words));
  t.mock.method(globalThis, "fetch", async (url, init) => {
    h.sent.push({ url: String(url), init });
    assert.ok(init.signal, "each with a time limit");
    if (url === "https://github.com/login/oauth/access_token") return h.renewal();
    const token = init.headers.Authorization;
    assert.match(token, /^Bearer (made-up|ghu_old|ghu_new)$/);
    if (url === "https://api.github.com/graphql") {
      const { query } = JSON.parse(init.body), theirs = token !== "Bearer made-up";
      if (theirs && h.mine) return h.mine();
      let said;
      try { said = { data: h.graph(query, theirs ? h.who : undefined) }; } catch (e) { said = { errors: [{ message: e.message.replace("GitHub answered: ", "") }] }; }
      if (h.gate && query.includes("taken-back")) { const gate = h.gate; h.gate = null; await gate; }
      return Response.json(said);
    }
    assert.ok(url.startsWith(API), `nothing is written anywhere else: ${url}`);
    assert.notEqual(token, "Bearer made-up", "the site's own token writes nothing");
    const { status } = h.post(url.slice(API.length), JSON.parse(init.body), h.who);
    return new Response("{}", { status });
  });
  return import(`../src/app/api/rules/route.ts?${++routes}`);
}

/** What a page that only reads sends. */
const reading = (cookie = "") => new Request("https://opencities.dev/api/rules", { headers: cookie ? { cookie } : {} });
test("with RULES off somebody who is signed in sees them, marked as off, and still changes nothing", async (t) => {
  const h = hub(), { GET, POST } = await site(t, h, { RULES: "off" });
  // A sign-in without a token is somebody who isn't in Who can merge.
  for (const cookie of [signedIn(), signedIn({ token: undefined, may: false, writes: false })]) {
    const r = await GET(reading(cookie)), said = await r.json();
    assert.deepEqual([r.status, r.headers.get("cache-control"), said.off, said.rules.kinds.map.on, said.everything], [200, "no-store", true, false, ["noor", "sam"]]);
  }
  assert.equal((await POST(request({ kind: "map", on: true }))).status, 404);
  assert.deepEqual(h.wrote, []);
  assert.equal((await (await site(t, hub(), { RULES: "off", GITHUB_APP_SECRET: undefined })).GET(reading(signedIn()))).status, 404, "and without a sign-in there is nobody");
  const on = await site(t, hub());
  assert.equal("off" in await (await on.GET(reading(signedIn()))).json(), false);
});

test("with RULES off there is nothing here for anybody else, and GitHub isn't asked", async (t) => {
  for (const RULES of [undefined, "", "off", "true"]) {
    const h = hub(), { GET, POST } = await site(t, h, { RULES });
    for (const r of [await GET(reading()), await GET(reading("__Host-opencities-user=made-up")), await GET(reading(signedIn({ since: Date.now() - 8 * 24 * 3600_000 }))), await POST(request({ kind: "map", on: true }, { cookie: ending() }))]) assert.deepEqual([r.status, await r.text()], [404, ""], String(RULES));
    assert.deepEqual(h.sent, []);
  }
  const bare = await site(t, hub(), { GITHUB_TOKEN: undefined });
  assert.deepEqual([(await bare.GET()).status, (await bare.POST(request({ kind: "map", on: true }))).status], [503, 503]);
});

test("only our own page, for somebody signed in, can send a change", async (t) => {
  const h = hub(), { POST } = await site(t, h), map = { kind: "map", on: true };
  const cases = [
    [403, request(map, { headers: { "sec-fetch-site": "cross-site" } })], [403, request(map, { headers: { "sec-fetch-site": undefined } })], [403, request(map, { headers: { "content-type": "text/plain" } })],
    [401, request(map, { cookie: "" })], [401, request(map, { cookie: signedIn({ token: undefined }) })],
    [413, request(map, { headers: { "content-length": undefined } })], [413, request({ known: 5, words: "x".repeat(2000) })],
    [400, request({ kind: "always", on: true }, { cookie: ending() })], [400, request({ kind: "code", on: true }, { cookie: ending() })],
  ];
  for (const [status, sent] of cases) assert.equal((await POST(sent)).status, status);
  assert.deepEqual(h.sent, [], "and nothing is asked, renewed or written for any of them");
  const off = await POST(request({ kind: "code", on: false }));
  assert.equal(off.status, 200, "code can always be turned off");
  const second = hub(), allowed = await site(t, second, { SECOND_READ: "on" }), r = await allowed.POST(request({ kind: "code", on: true })), said = await r.json();
  assert.deepEqual([said.secondRead, said.rules.kinds.code.on, r.headers.get("cache-control")], [true, true, "no-store"]);
  assert.deepEqual(second.paths(), ["statuses/rules"]);
  const none = await site(t, hub(), { GITHUB_APP_SECRET: undefined });
  assert.equal((await none.POST(request(map))).status, 503);
});

test("the renewed cookie goes with every answer, also a refusal", async (t) => {
  const h = hub({ 6: { state: "CLOSED" } }), { POST } = await site(t, h);
  const renewed = async (body, set = () => {}) => {
    h.guide = GUIDE; h.access.Noor = "ADMIN"; h.refuse = () => 0; h.mine = null; set();
    const r = await POST(request(body, { cookie: ending() })), text = await r.text();
    assert.equal(sessionOf(new Request(RULES_URL, { headers: { cookie: r.headers.get("set-cookie").split(";")[0] } }), APP).token, "ghu_new", text);
    assert.doesNotMatch(text, /gh[ur]_/);
    return [r.status, JSON.parse(text).why ?? "done"];
  };
  assert.deepEqual(await renewed({ kind: "map", on: true }), [200, "done"]);
  assert.equal(h.sent.find((s) => s.url.startsWith(API)).init.headers.Authorization, "Bearer ghu_new", "written as the person");
  assert.deepEqual(await renewed({ first: 6, on: true }), [200, "closed"]);
  assert.deepEqual(await renewed({ kind: "words", on: true }, () => { h.refuse = () => 401; }), [200, "signin"]);
  assert.deepEqual(await renewed({ kind: "words", on: true }, () => { h.access.Noor = "READ"; }), [200, "role"]);
  assert.deepEqual(await renewed({ kind: "words", on: true }, () => { h.mine = () => new Response(null, { status: 401 }); }), [200, "signin"]);
  assert.deepEqual(await renewed({ kind: "words", on: true }, () => { h.mine = () => new Response(null, { status: 500 }); }), [200, "github"]);
  assert.deepEqual(await renewed({ kind: "words", on: true }, () => { h.guide = ""; }), [200, "github"]);
  assert.ok(h.warned.every((words) => !/gh[ur]_|made-up/.test(words)));
  assert.equal((await POST(request({ kind: "map", on: false }))).headers.get("set-cookie"), null, "a token that lasts needs no new cookie");
  const before = h.wrote.length;
  for (const [status, renewal] of [[401, () => Response.json({ error: "bad_refresh_token" })], [503, () => new Response(null, { status: 502 })]]) {
    h.renewal = renewal;
    assert.equal((await POST(request({ kind: "tests", on: true }, { cookie: ending() }))).status, status);
  }
  assert.equal(h.wrote.length, before);
});

test("visitors share one question, whose answer is kept for 30 seconds", async (t) => {
  let clock = START;
  t.mock.method(Date, "now", () => clock);
  const h = hub({ 5: {} }), { GET, POST } = await site(t, h), map = async () => (await (await GET()).json()).rules.kinds.map.on;
  const all = await Promise.all([GET(), GET(), GET()]);
  assert.deepEqual(all.map((r) => [r.status, r.headers.get("cache-control")]), Array(3).fill([200, "no-store"]));
  const one = h.sent.length;
  assert.equal(one, 3, "the table, the rules and what was taken back");
  clock += 29_000; await GET(); assert.equal(h.sent.length, one);
  clock += 2_000; await GET(); assert.equal(h.sent.length, 2 * one);
  // A change is shown at once, and a question from before it can't bring the old answer back.
  let open;
  clock += 31_000;
  h.gate = new Promise((done) => { open = done; });
  const slow = GET();
  while (h.gate) await new Promise(setImmediate);
  assert.equal((await (await POST(request({ kind: "map", on: true }))).json()).rules.kinds.map.on, true);
  open();
  assert.equal((await (await slow).json()).rules.kinds.map.on, false);
  const asked = h.sent.length;
  assert.equal(await map(), true); assert.equal(h.sent.length, asked);
  h.lose = true;
  assert.equal((await (await POST(request({ first: 5, on: true }))).json()).why, "github");
  assert.deepEqual((await (await GET()).json()).rules.first, [5], "one that GitHub took without saying so shows at once");
});

test("write access without the table only makes more ask, and clears nothing at Submit", async (t) => {
  const h = hub(), { POST } = await site(t, h), cookie = signedIn({ id: IDS.ana, login: "ana", may: false });
  h.who = "ana";
  assert.deepEqual([await (await POST(request({ kind: "map", on: true }, { cookie }))).json(), h.wrote], [{ why: "role" }, []]);
  assert.equal((await (await POST(request({ kind: "small", on: false }, { cookie }))).json()).rules.kinds.small.on, false);
  const tools = { me: "ana", id: IDS.ana, ask: async () => ({ repository: { page: { text: GUIDE }, main: null, p1: { state: "OPEN" } }, user: { databaseId: IDS.ana } }), write: () => assert.fail("nothing is written") };
  assert.deepEqual(await undo({ number: 1, sha: "a".repeat(40), what: "back" }, tools), { number: 1, why: "role" });
});

test("an answer that GitHub can't give is a 503 without details, and isn't asked for again at once", async (t) => {
  let clock = START;
  t.mock.method(Date, "now", () => clock);
  const h = hub(), { GET } = await site(t, h);
  h.guide = "";
  for (const r of await Promise.all([GET(), GET()])) assert.deepEqual([r.status, await r.text()], [503, ""]);
  assert.match(h.warned[0], /^\/api\/rules: GitHub didn't give Who can merge$/);
  h.guide = GUIDE;
  clock += 4_000; assert.equal((await GET()).status, 503); assert.equal(h.sent.length, 1);
  clock += 2_000; assert.equal((await GET()).status, 200);
});

test("one that nothing lands goes to a person after two hours, and at once when the second read says no", () => {
  const T = 1_800_000_000_000, H = 3600_000, on = (at) => ({ on: true, by: "sam", at });
  const now = (kinds) => ({ everything: ["sam"], back: [], secondRead: true, rules: { kinds, first: [], known: [] } }), p = (more) => ({ author: "sam", kinds: ["words"], since: T, second: false, ...more });
  assert.deepEqual([1.9, 2.1].map((h) => stopped(p(), now({ words: on(T - H) }), T + h * H)), [null, "slow"]);
  assert.equal(stopped(p({ since: T - 9 * H }), now({ words: on(T) }), T + H), null, "an old one has two hours from when its kind was chosen");
  assert.equal(stopped(p({ kinds: ["words", "code"], second: true }), now({ words: on(T), code: on(T) }), T), "second");
  assert.equal(stopped(p({ second: true }), now({ words: on(T) }), T), null, "only code needs that read");
  assert.equal(stopped(p({ since: null }), now({ words: on(T) }), T), null, "nobody knows since when it waits");
});
test("a conflict with main brings one to a person, also when a rule covers it", () => {
  const now = { everything: ["sam"], back: [], secondRead: true, rules: { kinds: { words: { on: true, by: "sam", at: 0 } }, first: [], known: [] } };
  const one = (more) => ({ number: 1, author: "sam", kinds: ["words"], claude: "pass", checks: [], why: [], since: 0, state: "reviewer", tab: "person", ask: { k: "kind" }, ...more });
  assert.equal(rulesTab(one(), now, 1).tab, "auto");
  const i = one({ why: [{ k: "conflicts" }] });
  assert.equal(rulesTab(i, now, 1), i);
});
test("a choice says that it lets in only what would land right away", () => {
  const off = { on: false, by: null, at: null }, now = { everything: ["sam"], back: [], secondRead: true, rules: { kinds: { words: off, code: off }, first: [5], known: [] } };
  const one = (number, more) => ({ number, author: "sam", kinds: ["code"], claude: "pass", checks: ["places", "tests", "build"].map((name) => ({ name, result: "pass" })), second: false, ...more });
  const list = [one(1), one(2, { second: true }), one(3, { kinds: ["code", "words"] }), one(4, { author: "mia" }), one(5), one(6, { claude: "unsure" }), one(7, { checks: [] }), one(8, { state: "hold" }), one(9, { helper: "noor" }), one(10, { why: [{ k: "conflicts" }] })];
  assert.deepEqual([letsIn(list, now, ["code"]), letsIn(list, now, ["code", "words"]), letsIn(list, now, ["words"])], [[1], [1, 3], []]);
  assert.deepEqual(letsIn(list, { ...now, secondRead: false }, ["code"]), []);
  // While nothing is on yet, the page says what code would let in once it has its second read.
  const shown = (more) => wouldLetIn(list, { ...now, secondRead: false, ...more }, ["code", "words"]).map((i) => i.number);
  assert.deepEqual([shown(), shown({ off: true })], [[], [1, 3]]);
});
test("the question before a choice names the pull requests as GitHub has them now, not as the page was opened", async () => {
  const one = (number, more) => ({ number, author: "sam", kinds: ["words"], claude: "pass", checks: ["places", "tests", "build"].map((name) => ({ name, result: "pass" })), second: false, state: "reviewer", why: [], card: null, ...more });
  const b = { queue: { at: "2027-01-15T08:00:00Z" }, items: [one(1), one(2), one(3), one(4, { claude: null })] };
  const now = { everything: [], back: [], secondRead: false, rules: { kinds: { words: { on: false, by: null, at: null } }, first: [], known: [] } };
  const says = (at, pulls) => async () => Response.json({ at, pulls }), named = async (get) => letsIn(await itemsNow(b, get), now, ["words"]);
  const pulls = { 2: { state: "train", why: [] }, 3: { landing: { sha: "a", at: "" } }, 4: { claude: "pass" } };
  assert.deepEqual(await named(says("2027-01-15T08:01:00Z", pulls)), [1, 4]);
  assert.deepEqual(await named(says("2027-01-15T07:59:00Z", pulls)), [1, 2, 3], "an answer from before the page was read");
  for (const get of [async () => new Response(null, { status: 503 }), async () => { throw new Error("offline"); }]) assert.deepEqual(await named(get), [1, 2, 3]);
  assert.deepEqual(await itemsNow(null, says("2027-01-15T08:01:00Z", pulls)), []);
});

test("one that the rules bring to a person keeps the section that says what others wrote", () => {
  const T = 1_800_000_000_000, H = 3600_000, on = { on: true, by: "sam", at: T };
  const now = (kinds, first = []) => ({ everything: ["sam"], back: [], secondRead: true, rules: { kinds, first, known: [] } });
  const item = (more) => ({ number: 7, author: "sam", kinds: ["words"], since: T, second: false, small: false, state: "ready", claude: "pass", checks: [], tab: "person", section: "go", ask: { k: "kind" }, ...more });
  const at = (i, rules, when = T) => { const { tab, section, ask, ruleAsk } = rulesTab(i, rules, when); return [tab, section, ask?.k ?? null, ruleAsk ?? null]; };
  assert.deepEqual(at(item(), null), ["person", "go", "kind", null], "without the rules nothing moves");
  assert.deepEqual(at(item(), now({ words: on })), ["auto", "go", null, null]);
  assert.deepEqual(at(item(), now({ words: on }), T + 3 * H), ["person", "go", "slow", null]);
  assert.deepEqual(at(item({ kinds: ["code"], second: true }), now({ code: on })), ["person", "decide", "kind", "second"], "the second read's no isn't under Claude's go");
  assert.deepEqual(at(item({ kinds: ["code"], second: true, section: "answered" }), now({ code: on })), ["person", "answered", "kind", "second"]);
  assert.deepEqual(at(item({ tab: "auto", ask: null, small: true }), now({ words: on }, [7])), ["person", "go", "kind", "first"]);
  assert.deepEqual(at(item({ state: "hold", tab: "author", ask: null }), now({ words: on })), ["author", "go", null, null]);
});

test("a Go stays on its card only when the box appears beside it", () => {
  const now = { everything: ["sam"], back: [], secondRead: true, rules: { kinds: { words: { on: false, by: null, at: 0 } }, first: [], known: [] } }, p = (more) => ({ number: 7, author: "sam", kinds: ["words"], small: false, state: "ready", claude: "pass", checks: [], tab: "person", ...more });
  assert.equal(offersRule(p(), now, true), true);
  assert.equal(offersRule(p({ kinds: ["always"] }), now, true), false, "nobody can turn that kind on");
  assert.equal(offersRule(p({ kinds: ["always"], claude: "unsure" }), now, true), true, "a sentence for Claude");
  assert.equal(offersRule(p(), null, true), false, "the rules are off");
  assert.equal(offersRule(p({ claude: "unsure" }), now, false), false, "somebody who can't choose");
});
