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
/** Goes to GitHub and comes back, as a browser does. */
async function visit(h, { to = "/dev/queue", query, cookies, now = NOW } = {}) {
  const out = leave(request(`/api/auth/sign-in?to=${encodeURIComponent(to)}`), APP), url = new URL(out.headers.get("location"));
  return { url, out, back: await arrive(request(`/api/auth/callback?${query ?? `code=abc&state=${url.searchParams.get("state")}`}`, cookies ?? jar(out)), APP, async () => GUIDE, h.ask, now) };
}

test("somebody who may merge comes back signed in, with a token that only the cookie holds", async () => {
  const h = hub(), { url, out, back } = await visit(h);
  assert.equal(url.origin + url.pathname, "https://github.com/login/oauth/authorize");
  assert.deepEqual([url.searchParams.get("client_id"), url.searchParams.get("redirect_uri"), url.searchParams.get("code_challenge_method")], [APP.id, CALLBACK, "S256"]);
  assert.ok(!out.headers.get("location").includes(APP.secret));
  assert.equal(back.headers.get("location"), "/dev/queue");
  const s = sessionOf(request("/", jar(back)), APP, NOW);
  assert.deepEqual([s.login, s.id, s.token, s.refresh, s.until], ["andyszy", 3219015, "ghu_one", "ghr_one", NOW + 28800_000]);
  for (const c of back.headers.getSetCookie()) { assert.match(c, /; HttpOnly; Secure; SameSite=(Strict|Lax)$/); assert.ok(!c.includes("ghu_one") && !c.includes("andyszy")); }
  assert.deepEqual(whoIs(request("/", jar(back)), APP, NOW), { on: true, who: { login: "andyszy", id: 3219015, may: true } }, "and a page learns no more than this");
  assert.equal(h.asked[0].body.repository_id, "1509440451", "the token is for this repository only");
});

test("anybody else is signed in without a token, and theirs is ended at once", async () => {
  const h = hub({ "GET /user": { id: 5, login: "ana" } }), { back } = await visit(h), s = sessionOf(request("/", jar(back)), APP, NOW);
  assert.deepEqual(s, { id: 5, login: "ana", since: NOW });
  assert.equal(h.asked.at(-1).what, `DELETE /applications/${APP.id}/grant`);
  assert.equal(whoIs(request("/", jar(back)), APP, NOW).who.may, false);
  const stuck = await visit(hub({ "GET /user": { id: 5, login: "ana" }, DELETE: 500 }));
  assert.equal(stuck.back.headers.get("location"), "/dev/queue?sign-in=failed", "nobody keeps a token that couldn't be ended");
});

test("an answer that this browser didn't ask for signs nobody in", async () => {
  for (const how of [{ query: "code=abc&state=wrong" }, { query: "code=abc" }, { cookies: "" }, { cookies: "__Host-opencities-sign-in=AAAA" }]) {
    const h = hub(), { back } = await visit(h, how);
    assert.match(back.headers.get("location"), /^\/dev\/queue\?sign-in=failed$/);
    assert.equal(jar(back), ""); assert.equal(h.asked.length, 0, "and GitHub isn't asked");
  }
  const down = await visit(hub({ "POST /login": new Error("timeout") }));
  assert.equal(down.back.headers.get("location"), "/dev/queue?sign-in=failed");
  const out = leave(request("/api/auth/sign-in"), APP), state = new URL(out.headers.get("location")).searchParams.get("state");
  const no = await arrive(request(`/api/auth/callback?error=access_denied&state=${state}`, jar(out)), APP, async () => GUIDE, hub().ask, NOW);
  assert.equal(no.headers.get("location"), "/dev/queue", "somebody who said no needs no error");
});

test("signing in leads only to a page of ours", () => {
  assert.equal(pageOf("/boston/zh?x=1"), "/boston/zh");
  for (const to of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/.//evil.example", "/x/..//evil.example", "/api/auth/sign-out", "javascript:alert(1)"]) assert.equal(pageOf(to), "/dev/queue", String(to));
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
