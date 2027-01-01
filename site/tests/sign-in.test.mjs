import assert from "node:assert/strict";
import test from "node:test";
import { appOf, arrive, CALLBACK, fresh, keep, leave, ownPage, pageOf, sessionOf, signOut, whoIs } from "../src/lib/sign-in.ts";

const APP = { id: "Iv23test", secret: "made-up-secret" }, NOW = Date.parse("2026-12-30T10:00:00Z"), DAY = 24 * 3600_000, SITE = "https://opencities.dev";
const GUIDE = "## Who can merge\n\n| **Andy** (`andyszy`) | Everything |\n\n## Next\n";
const request = (path, cookies = "", headers = {}) => new Request(`${SITE}${path}`, { headers: { cookie: cookies, "sec-fetch-site": "same-origin", ...headers } });
/** What a browser would send back of these cookies. */
const jar = (r) => r.headers.getSetCookie().filter((c) => !/Max-Age=0/.test(c)).map((c) => c.split(";")[0]).join("; ");
/** GitHub, as far as signing in needs it. It keeps what it was asked. */
function hub(answers = {}) {
  const asked = [];
  const ask = async (url, init = {}) => {
    const path = new URL(url).pathname, what = `${init.method ?? "GET"} ${path}`;
    asked.push({ what, body: init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body, headers: init.headers });
    const a = Object.entries(answers).find(([k]) => what.startsWith(k))?.[1] ?? (path === "/login/oauth/access_token" ? { access_token: "ghu_one", expires_in: 28800, refresh_token: "ghr_one" } : path === "/user" ? { id: 3219015, login: "andyszy" } : null);
    if (a instanceof Error) throw a;
    return typeof a === "number" || !a ? new Response(null, { status: a || 204 }) : Response.json(a);
  };
  return { ask, asked };
}
/** Goes to GitHub and comes back, as a browser does. `rules` is the variable RULES. */
async function visit(h, { to = "/dev/approvals-queue", query, cookies, rules = false, now = NOW } = {}) {
  const out = leave(request(`/api/auth/sign-in?to=${encodeURIComponent(to)}`), APP), url = new URL(out.headers.get("location"));
  return { url, out, back: await arrive(request(`/api/auth/callback?${query ?? `code=abc&state=${url.searchParams.get("state")}`}`, cookies ?? jar(out)), APP, async () => GUIDE, rules, h.ask, now) };
}

test("somebody who may merge comes back signed in, with a token that only the cookie holds", async () => {
  const h = hub(), { url, out, back } = await visit(h);
  assert.equal(url.origin + url.pathname, "https://github.com/login/oauth/authorize");
  assert.deepEqual([url.searchParams.get("client_id"), url.searchParams.get("redirect_uri"), url.searchParams.get("code_challenge_method")], [APP.id, CALLBACK, "S256"]);
  assert.ok(!out.headers.get("location").includes(APP.secret));
  assert.equal(back.headers.get("location"), "/dev/approvals-queue");
  const s = sessionOf(request("/", jar(back)), APP, NOW);
  assert.deepEqual([s.login, s.id, s.token, s.refresh, s.until], ["andyszy", 3219015, "ghu_one", "ghr_one", NOW + 28800_000]);
  for (const c of back.headers.getSetCookie()) { assert.match(c, /; HttpOnly; Secure; SameSite=(Strict|Lax)$/); assert.ok(!c.includes("ghu_one") && !c.includes("andyszy")); }
  assert.deepEqual(whoIs(request("/", jar(back)), APP, false, NOW), { on: true, who: { login: "andyszy", id: 3219015, may: true, writes: false } }, "and a page learns no more than this");
  assert.equal(h.asked[0].body.repository_id, "1509440451", "the token is for this repository only");
});

test("anybody else is signed in without a token, and theirs is ended at once", async () => {
  const h = hub({ "GET /user": { id: 5, login: "ana" } }), { back } = await visit(h), s = sessionOf(request("/", jar(back)), APP, NOW);
  assert.deepEqual(s, { id: 5, login: "ana", since: NOW });
  assert.equal(h.asked.at(-1).what, `DELETE /applications/${APP.id}/grant`);
  assert.equal(whoIs(request("/", jar(back)), APP, false, NOW).who.may, false);
  const stuck = await visit(hub({ "GET /user": { id: 5, login: "ana" }, DELETE: 500 }));
  assert.equal(stuck.back.headers.get("location"), "/dev/approvals-queue?sign-in=failed", "nobody keeps a token that couldn't be ended");
});

const REPO = "GET /repos/william-wei-zhu/opencities", ANA = { id: 5, login: "ana" };
/** Somebody signs in with the rules on: what the cookie keeps, what a page learns, and what GitHub was asked. */
async function signs(answers, rules = true) {
  const h = hub(answers), { back } = await visit(h, { rules }), cookies = jar(back);
  assert.equal(back.headers.get("location"), "/dev/approvals-queue");
  const { who } = whoIs(request("/", cookies), APP, rules, NOW);
  return { s: sessionOf(request("/", cookies), APP, NOW), who: [who.may, who.writes], asked: h.asked.map((a) => a.what), h };
}

test("with the rules on, who can write to the repository keeps a token, which lets them submit nothing", async () => {
  const { s, who, asked, h } = await signs({ "GET /user": ANA, [REPO]: { permissions: { push: true } } });
  assert.deepEqual([s.token, s.may, s.writes, who], ["ghu_one", false, true, [false, true]]);
  assert.ok(!asked.some((what) => what.startsWith("DELETE")));
  assert.equal(h.asked.find((a) => a.what === REPO).headers.Authorization, "Bearer ghu_one", "asked with their own token");
});

test("with the rules on, somebody who can't write still has their token ended at once", async () => {
  for (const answer of [{ permissions: { push: false, pull: true } }, {}, 403, 500, new Error("timeout")]) {
    const { s, who, asked } = await signs({ "GET /user": ANA, [REPO]: answer });
    assert.deepEqual([s, who, asked.at(-1)], [{ ...ANA, since: NOW }, [false, false], `DELETE /applications/${APP.id}/grant`], String(answer.message ?? JSON.stringify(answer)));
  }
});

test("somebody in Who can merge can choose only when GitHub lets them write", async () => {
  const no = await signs({ [REPO]: { permissions: { push: false } } });
  assert.deepEqual([no.s.token, no.who], ["ghu_one", [true, false]]);
  const silent = await signs({ [REPO]: 500 });
  assert.deepEqual([silent.s.token, silent.who], ["ghu_one", [true, true]], "without an answer they count as able to, and /api/rules asks again");
});

test("with the rules off, GitHub isn't asked more, and nobody else keeps a token", async () => {
  const { s, who, asked } = await signs({ "GET /user": ANA, [REPO]: { permissions: { push: true } } }, false);
  assert.deepEqual([s, who], [{ ...ANA, since: NOW }, [false, false]]);
  assert.deepEqual(asked, ["POST /login/oauth/access_token", "GET /user", `DELETE /applications/${APP.id}/grant`]);
  const kept = await signs({}, false);
  assert.deepEqual(Object.keys(kept.s).sort(), ["id", "login", "refresh", "since", "token", "until"]);
  // Switched off again, what a cookie says about writing shows nothing.
  const cookies = keep(APP, { ...ANA, since: NOW, token: "t", may: false, writes: true }, NOW).split(";")[0];
  assert.equal(whoIs(request("/", cookies), APP, false, NOW).who.writes, false);
});

test("a sign-in from before counts as before: a token meant Who can merge, whose people all write", () => {
  const who = (more) => whoIs(request("/", keep(APP, { ...ANA, since: NOW, ...more }, NOW).split(";")[0]), APP, true, NOW).who;
  assert.deepEqual([who({ token: "t" }), who({})].map((w) => [w.may, w.writes]), [[true, true], [false, false]]);
});

test("an answer that this browser didn't ask for signs nobody in", async () => {
  for (const how of [{ query: "code=abc&state=wrong" }, { query: "code=abc" }, { cookies: "" }, { cookies: "__Host-opencities-sign-in=AAAA" }]) {
    const h = hub(), { back } = await visit(h, how);
    assert.match(back.headers.get("location"), /^\/dev\/approvals-queue\?sign-in=failed$/);
    assert.equal(jar(back), ""); assert.equal(h.asked.length, 0, "and GitHub isn't asked");
  }
  const down = await visit(hub({ "POST /login": new Error("timeout") }));
  assert.equal(down.back.headers.get("location"), "/dev/approvals-queue?sign-in=failed");
  const out = leave(request("/api/auth/sign-in"), APP), state = new URL(out.headers.get("location")).searchParams.get("state");
  const no = await arrive(request(`/api/auth/callback?error=access_denied&state=${state}`, jar(out)), APP, async () => GUIDE, false, hub().ask, NOW);
  assert.equal(no.headers.get("location"), "/dev/approvals-queue", "somebody who said no needs no error");
});

test("signing in leads only to a page of ours", () => {
  assert.equal(pageOf("/boston/zh?x=1"), "/boston/zh");
  for (const to of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/.//evil.example", "/x/..//evil.example", "/api/auth/sign-out", "javascript:alert(1)"]) assert.equal(pageOf(to), "/dev/approvals-queue", String(to));
});

test("a sign-in lasts seven days, and a changed cookie or another secret ends it", () => {
  const s = { id: 1, login: "andyszy", since: NOW, token: "t" }, c = keep(APP, s, NOW), sent = c.split(";")[0], at = (app, text, now) => sessionOf(request("/", text), app, now);
  assert.match(c, /Max-Age=604800;/); assert.match(keep(APP, s, NOW + 2 * DAY), /Max-Age=432000;/, "writing it again adds no time");
  assert.equal(at(APP, sent, NOW + 7 * DAY - 1).login, "andyszy"); assert.equal(at(APP, sent, NOW + 7 * DAY), null);
  assert.equal(at({ ...APP, secret: "another" }, sent, NOW), null);
  assert.equal(at(APP, sent.slice(0, -2) + (sent.endsWith("AA") ? "BB" : "AA"), NOW), null); assert.equal(at(APP, "", NOW), null); assert.equal(at(null, sent, NOW), null);
  // A sign-in on its way can't be passed off as somebody who is signed in.
  assert.equal(at(APP, jar(leave(request("/api/auth/sign-in"), APP)).replace("sign-in=", "user="), Date.now()), null);
});

test("a token is renewed shortly before it ends, and never for somebody without one", async () => {
  const s = { id: 1, login: "andyszy", since: NOW, token: "old", until: NOW + 3600_000, refresh: "r1" }, h = hub();
  assert.deepEqual(await fresh(APP, s, h.ask, NOW), { session: s, renewed: false });
  const later = NOW + 3000_000, f = await fresh(APP, s, h.ask, later);
  assert.deepEqual([f.renewed, f.session.token, f.session.refresh, f.session.since], [true, "ghu_one", "ghr_one", NOW]);
  assert.equal(h.asked[0].body.refresh_token, "r1");
  assert.equal(await fresh(APP, s, hub({ "POST /login": { error: "bad_refresh_token" } }).ask, later), null);
  await assert.rejects(fresh(APP, s, hub({ "POST /login": 502 }).ask, later), "GitHub being away isn't a no");
  assert.equal(await fresh(APP, { id: 5, login: "ana", since: NOW }, h.ask, NOW), null);
  const theirs = await fresh(APP, { ...s, may: false, writes: true }, h.ask, later);
  assert.deepEqual([theirs.session.may, theirs.session.writes], [false, true], "what somebody may do stays with a new token, so it can't turn into more");
});

test("signing out ends it here and at GitHub, and only our own pages can ask", async () => {
  const sent = keep(APP, { id: 1, login: "andyszy", since: NOW, token: "t", until: NOW + 28800_000 }, NOW).split(";")[0], h = hub();
  assert.equal((await signOut(request("/api/auth/sign-out", sent, { "sec-fetch-site": "cross-site" }), APP, h.ask, NOW)).status, 403);
  const r = await signOut(request("/api/auth/sign-out", sent), APP, h.ask, NOW);
  assert.match(r.headers.getSetCookie()[0], /Max-Age=0/); assert.equal(h.asked[0].what, `DELETE /applications/${APP.id}/grant`); assert.deepEqual(await r.json(), { ended: true });
  // The cookie goes in any case, and the page says when GitHub didn't confirm its part.
  const old = keep(APP, { id: 1, login: "andyszy", since: NOW, token: "t", until: NOW, refresh: "r1" }, NOW).split(";")[0];
  for (const [cookie, answers] of [[sent, { DELETE: new Error("timeout") }], [sent, { DELETE: 404 }], [sent, { DELETE: 422 }], [sent, { DELETE: 500 }], [old, { "POST /login": { error: "bad_refresh_token" } }]]) {
    const left = await signOut(request("/", cookie), APP, hub(answers).ask, NOW);
    assert.match(left.headers.getSetCookie()[0], /Max-Age=0/); assert.deepEqual(await left.json(), { ended: false }, JSON.stringify(answers));
  }
  assert.deepEqual(await (await signOut(request("/", keep(APP, { id: 5, login: "ana", since: NOW }, NOW).split(";")[0]), APP, h.ask, NOW)).json(), { ended: true }, "somebody without a token has nothing to end");
  assert.ok(!ownPage(request("/", "", { "sec-fetch-site": "none" })));
});

test("without the two values there is no sign-in", async () => {
  assert.equal(appOf({}), null); assert.equal(appOf({ GITHUB_APP_CLIENT_ID: "x" }), null);
  assert.equal(leave(request("/api/auth/sign-in"), null).status, 404);
  assert.equal((await arrive(request("/api/auth/callback"), null, async () => GUIDE)).status, 404);
  assert.deepEqual(whoIs(request("/"), null), { on: false, who: null });
});
