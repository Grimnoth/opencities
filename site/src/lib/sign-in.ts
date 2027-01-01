import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { mergersOf } from "../../scripts/clearing.mjs";
import { SITE } from "./brand.ts";

// "Sign in with GitHub", for the whole site, with the GitHub App "OpenCities Decisions". Only the project's own pages show it for now.
// There is no database: who somebody is, and what the site needs to act for them on GitHub, is in one cookie in their own browser. It is encrypted, scripts can't read it, and only our own pages send it.
// GitHub lets the app do only what both the app and that person may do, and only on this repository. The app can't push or merge.
// It is off unless GITHUB_APP_CLIENT_ID and GITHUB_APP_SECRET are set, so forks, local copies and previews have no sign-in and need none. Never log or send a token, a code or a secret.

export type App = { id: string; secret: string };
/** Who is signed in. Only somebody with something to do here has a `token`. `may` says that they were in "Who can merge", and `writes` that they could write to the repository on GitHub. Both are kept only while the rules of lib/rules.ts are on. */
export type Session = { id: number; login: string; since: number; token?: string; until?: number; refresh?: string; may?: boolean; writes?: boolean };
type Ask = typeof fetch;

export const appOf = (env: Record<string, string | undefined> = process.env): App | null => (env.GITHUB_APP_CLIENT_ID && env.GITHUB_APP_SECRET ? { id: env.GITHUB_APP_CLIENT_ID, secret: env.GITHUB_APP_SECRET } : null);
/** How long somebody stays signed in, in seconds. GitHub's own token lasts 8 hours, so it is renewed when somebody submits after that. */
const WEEK = 7 * 24 * 3600, MINUTES = 10 * 60;
/** Browsers take a cookie with this start only over https, for this very address and every page of it. */
const USER = "__Host-opencities-user", TRIP = "__Host-opencities-sign-in";
export const CALLBACK = `${SITE}/api/auth/callback`;
const REPOSITORY = "1509440451", API = "https://api.github.com", QUIET = { "Cache-Control": "no-store" };

/** The app's own secret makes the key, so there is no second secret to keep, and a new one signs everybody out. */
const keyOf = (app: App, name: string) => Buffer.from(hkdfSync("sha256", app.secret, "opencities.dev", name, 32));
function seal(app: App, name: string, value: unknown): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyOf(app, name), iv), text = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), text]).toString("base64url");
}
/** What `seal` closed under the same name, or null for anything that was changed, cut or made by somebody else. */
function unseal(app: App, name: string, sealed: string | null): unknown {
  try {
    const all = Buffer.from(sealed ?? "", "base64url"), d = createDecipheriv("aes-256-gcm", keyOf(app, name), all.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(all.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(all.subarray(28)), d.final()]).toString("utf8"));
  } catch { return null; }
}
const cookieOf = (request: Request, name: string) => request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? null;
const cookie = (name: string, value: string, seconds: number, same: "Strict" | "Lax") => `${name}=${value}; Path=/; Max-Age=${Math.max(0, Math.floor(seconds))}; HttpOnly; Secure; SameSite=${same}`;
/** The cookie that keeps somebody signed in. It ends 7 days after they signed in, however often it is written again. */
export const keep = (app: App, s: Session, now = Date.now()) => cookie(USER, seal(app, USER, s), (s.since - now) / 1000 + WEEK, "Strict");
const FORGET = cookie(USER, "", 0, "Strict"), ARRIVED = cookie(TRIP, "", 0, "Lax");

export function sessionOf(request: Request, app: App | null, now = Date.now()): Session | null {
  const s = app && (unseal(app, USER, cookieOf(request, USER)) as Session | null);
  return s && Number.isSafeInteger(s.id) && typeof s.login === "string" && s.since <= now && now < s.since + WEEK * 1000 ? s : null;
}
/** Whether one of our own pages asked. Every browser says so, and no page can change it. */
export const ownPage = (request: Request) => request.headers.get("sec-fetch-site") === "same-origin";
/** A page of ours to go back to, or the approvals queue. An address that starts with two slashes would lead to another site. */
export function pageOf(to: string | null): string {
  const url = to?.startsWith("/") ? URL.parse(to, SITE) : null;
  return url?.origin === SITE && !/^\/(?:\/|api\/)/.test(url.pathname) ? url.pathname : "/dev/approvals-queue";
}
const go = (to: string, ...cookies: string[]) => { const headers = new Headers({ ...QUIET, Location: to, "Referrer-Policy": "no-referrer" }); for (const c of cookies) headers.append("Set-Cookie", c); return new Response(null, { status: 302, headers }); };
const none = (status: number) => new Response(null, { status, headers: QUIET });

/** Sends somebody to GitHub, which asks them. What comes back has to match what this browser keeps for ten minutes. */
export function leave(request: Request, app: App | null): Response {
  if (!app) return none(404);
  const state = randomBytes(24).toString("base64url"), verifier = randomBytes(32).toString("base64url"), to = pageOf(new URL(request.url).searchParams.get("to"));
  const ask = new URLSearchParams({ client_id: app.id, redirect_uri: CALLBACK, state, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" });
  return go(`https://github.com/login/oauth/authorize?${ask}`, cookie(TRIP, seal(app, TRIP, { state, verifier, to }), MINUTES, "Lax"));
}

type Tokens = { access_token?: string; expires_in?: number; refresh_token?: string };
/** A token for somebody, or null when GitHub says no. It throws when GitHub doesn't answer. */
async function tokens(app: App, more: Record<string, string>, now: number, ask: Ask): Promise<Pick<Session, "token" | "until" | "refresh"> | null> {
  const r = await ask("https://github.com/login/oauth/access_token", { method: "POST", cache: "no-store", headers: { Accept: "application/json" }, body: new URLSearchParams({ client_id: app.id, client_secret: app.secret, ...more }), signal: AbortSignal.timeout(10_000) });
  if (r.status >= 500) throw new Error(`GitHub answered ${r.status}`);
  const t = (await r.json().catch(() => null)) as Tokens | null;
  return r.ok && t?.access_token ? { token: t.access_token, until: t.expires_in ? now + t.expires_in * 1000 : undefined, refresh: t.refresh_token } : null;
}
/** Ends what GitHub let the app do for this person, on every device. */
const end = (app: App, token: string, ask: Ask) => ask(`${API}/applications/${app.id}/grant`, { method: "DELETE", headers: { Accept: "application/vnd.github+json", Authorization: `Basic ${Buffer.from(`${app.id}:${app.secret}`).toString("base64")}` }, body: JSON.stringify({ access_token: token }), signal: AbortSignal.timeout(10_000) });

/** Whether GitHub says that this person can write to the repository, or null when it doesn't say. */
export async function canPush(token: string, ask: Ask): Promise<boolean | null> {
  try {
    const r = await ask(`${API}/repos/william-wei-zhu/opencities`, { cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
    return r.ok ? (await r.json() as { permissions?: { push?: boolean } }).permissions?.push === true : null;
  } catch { return null; }
}

/** Somebody comes back from GitHub. `page` reads docs/reviewing.md as it is on main now. With `rules`, whoever can write to the repository has something to do here too. */
export async function arrive(request: Request, app: App | null, page: () => Promise<string>, rules = false, ask: Ask = fetch, now = Date.now()): Promise<Response> {
  if (!app) return none(404);
  const q = new URL(request.url).searchParams, trip = unseal(app, TRIP, cookieOf(request, TRIP)) as { state: string; verifier: string; to: string } | null, to = pageOf(trip?.to ?? null), failed = () => go(`${to}?sign-in=failed`, ARRIVED);
  const state = Buffer.from(q.get("state") ?? ""), own = Buffer.from(trip?.state ?? ""), code = q.get("code");
  if (!own.length || state.length !== own.length || !timingSafeEqual(state, own)) return failed();
  // Whoever says no at GitHub knows that they did.
  if (q.get("error") === "access_denied") return go(to, ARRIVED);
  if (!code) return failed();
  try {
    const got = await tokens(app, { code, redirect_uri: CALLBACK, code_verifier: trip!.verifier, repository_id: REPOSITORY }, now, ask);
    if (!got?.token) return failed();
    const drop = () => end(app, got.token!, ask).then((r) => r.ok || r.status === 404, () => false);
    try {
      const r = await ask(`${API}/user`, { cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${got.token}` }, signal: AbortSignal.timeout(10_000) }), who = r.ok ? await r.json() as { id?: number; login?: string } : null;
      if (!Number.isSafeInteger(who?.id) || !/^[a-z\d-]+$/i.test(who?.login ?? "")) throw new Error(`GitHub answered ${r.status}`);
      const person = { id: who!.id!, login: who!.login!, since: now };
      const [table, push] = await Promise.all([page(), rules ? canPush(got.token, ask) : false]);
      // Without an answer, only somebody in "Who can merge" counts as able to write, as they all can. /api/rules asks again before it writes.
      const may = mergersOf(table).has(person.login.toLowerCase()), writes = push ?? may, needed = may || writes;
      // The site has no use for the token of anybody else, so it ends right here.
      if (!needed && !(await drop())) throw new Error("GitHub didn't end a token that isn't needed");
      return go(to, keep(app, needed ? { ...person, ...got, ...(rules && { may, writes }) } : person, now), ARRIVED);
    } catch (e) { await drop(); throw e; }
  } catch (e) { console.warn(`/api/auth/callback: ${(e as Error).message}`); return failed(); }
}

/** The person with a token that still works for a while, `renewed` when the cookie has to be written again, or null when GitHub doesn't renew it any more. Each renewal ends the one before, so only one page may ask at a time. */
export async function fresh(app: App, s: Session, ask: Ask = fetch, now = Date.now()): Promise<{ session: Session; renewed: boolean } | null> {
  if (!s.token) return null;
  if (!s.until || s.until - now > MINUTES * 1000) return { session: s, renewed: false };
  const got = s.refresh ? await tokens(app, { grant_type: "refresh_token", refresh_token: s.refresh }, now, ask) : null;
  return got && { session: { ...s, ...got }, renewed: true };
}

/** Signs somebody out here, and asks GitHub to end the app's access, so that a copy of the cookie stops working too. `ended` says whether GitHub confirmed that. Without it the page has to say so, because the copy may work until GitHub's own time is up. */
export async function signOut(request: Request, app: App | null, ask: Ask = fetch, now = Date.now()): Promise<Response> {
  if (!app) return none(404);
  if (!ownPage(request)) return none(403);
  const s = sessionOf(request, app, now);
  let ended = !s?.token;
  try {
    const f = s?.token ? await fresh(app, s, ask, now) : null;
    if (f) { const r = await end(app, f.session.token!, ask); ended = r.ok; if (!r.ok) throw new Error(`GitHub answered ${r.status}`); }
  } catch (e) { console.warn(`/api/auth/sign-out: ${(e as Error).message}`); }
  return Response.json({ ended }, { headers: { ...QUIET, "Set-Cookie": FORGET } });
}

/** What a page may know: whether there is a sign-in here, and who is signed in. `may` says whether they can submit, and `writes` whether they can choose what lands by itself, which nobody can while `rules` is off. The server asks GitHub again each time they do either. */
export function whoIs(request: Request, app: App | null, rules = false, now = Date.now()): { on: boolean; who: { login: string; id: number; may: boolean; writes: boolean } | null } {
  const s = sessionOf(request, app, now);
  // A sign-in that says neither has a token only for somebody in "Who can merge", and they can all write.
  return { on: !!app, who: s && { login: s.login, id: s.id, may: s.may ?? !!s.token, writes: rules && (s.writes ?? !!s.token) } };
}
