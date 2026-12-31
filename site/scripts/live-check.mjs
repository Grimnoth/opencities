// Opens the live site in a real browser, says whether the maps draw, and keeps one issue about it. See docs/reviewing.md, "Watching the live site".
// It never undoes, merges or deploys anything, never judges speed, and clicks nothing, so nothing is looked up with Exa.
//   node site/scripts/live-check.mjs                                  says what it finds, and writes nothing
//   node site/scripts/live-check.mjs --site http://localhost:3517     the same for a local copy
//   --go writes the issue, and --dry says what it would write. --state FILE remembers the last run. --due only says whether it is time to look, and --wait first gives the version on "release" time to go live.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isBlank, must, REPO } from "./pull-request.mjs";
import { api, link, pages } from "./release.mjs";

export const MARK = "<!-- live-check ";
/** The home page and three cities. Chicago has no hills. */
export const PATHS = ["/", "/chicago", "/san-francisco", "/boston"];
/** How long a map may take to draw before it gives up. These are generous on purpose: GitHub's machines have no graphics card.
 *  The sharpest squares were asked for 16 seconds after the first view, so all has loaded only once nothing new came for `still`, or after `quiet`. */
const LIMITS = { open: 90_000, draw: 180_000, still: 30_000, quiet: 120_000, blank: 30_000 };
/** How often it looks again when no new version went live. */
export const EVERY = 4 * 3600_000;
/** How long it waits for the version on "release" to go live. Vercel builds it in 3 to 5 minutes, but a change to shared code makes every place again: that took 25 on December 30, 2026. Vercel stops a build after 45, so one that isn't here by then failed. The whole job may take 80. */
export const ARRIVES = 46 * 60_000;
/** After this many runs in a row that couldn't judge the site, the run fails, so somebody hears that nothing is watching. */
export const UNSURE = 3;
/** The files that a map can't do without: the places' own, wherever they are kept, and the site's code. */
const NEEDED = /\/(places|_next\/static)\//;
/** A place's large files in the file storage: its id, and a folder named after what is in them. `largeFiles` in maps.mjs makes these names. */
const STORED = /^\/[^/]+\/[^/]+\/[0-9a-f]{16}\/./;
/** Files that a place may not have. The viewer goes on without them. */
const OPTIONAL = /\/(edits-light|road-facts|sights|street)\.json$/;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Text from a page, safe inside an issue: in one line of code, where nobody is mentioned. */
export const quote = (text) => `\`${String(text).replace(/[`\s]+/g, " ").trim().slice(0, 300)}\``;

/** The browser asks only for the site's own pages and files, and for the places wherever they are kept. So it isn't counted as a visitor, and it uses nothing that costs money. */
export function wanted(url, method, site) {
  const u = new URL(url);
  if (method !== "GET" && method !== "HEAD") return false;
  if (u.origin === new URL(site).origin) return !u.pathname.startsWith("/api/");
  return u.pathname.includes("/places/") || STORED.test(u.pathname);
}
export const needed = (url) => [NEEDED, STORED].some((r) => r.test(new URL(url).pathname));
export const missing = (url, status) => status >= 400 && needed(url) && !(status === 404 && OPTIONAL.test(new URL(url).pathname));

/** What one look at one page comes to: "ok", "broken" for the site's fault, "unsure" for the machine's or the network's, and "slow" when no map came and nothing said why.
 *  @param {{ status?: number, no?: string, errors?: string[], lost?: string[], crashed?: boolean, said?: string | null, drawn?: boolean, blank?: boolean, online?: boolean }} seen
 *  @returns {{ kind: "ok" | "broken" | "unsure" | "slow", why: string[] }} */
export function verdict({ status, no, errors = [], lost = [], crashed, said, drawn, blank, online = true }) {
  const is = (kind, ...why) => ({ kind, why });
  if (crashed) return is("unsure", "The browser's page crashed.");
  if (no) return online ? is("broken", `The page didn't answer: ${quote(no)}`) : is("unsure", `This machine can't reach the network: ${quote(no)}`);
  if (status === 403 || status === 429) return is("unsure", `The site turned this machine away (${status}).`);
  if (status >= 400) return is("broken", `The page answered ${status}.`);
  if (!online) return is("unsure", "This machine lost the network.");
  // The map asks three times for a file, and when the storage is down every file is missing. The first few say enough.
  const few = (list, what) => { const all = [...new Set(list)]; return [...all.slice(0, 5).map((x) => `${what}: ${quote(x)}`), ...(all.length > 5 ? [`And ${all.length - 5} more.`] : [])]; };
  const why = [...few(errors, "An error was thrown"), ...few(lost, "A file didn't load")];
  if (said) why.push(`The page says: ${quote(said)}`);
  if (drawn && blank) why.push("The map stayed blank.");
  if (why.length) return is("broken", ...why);
  return drawn ? is("ok") : is("slow", "No map was drawn, and nothing said why.");
}

/** Two looks at one page. It is broken only when both say so. */
export function twice(first, second) {
  if (first.kind === "ok") return first;
  if (second.kind === "ok") return second;
  if (first.kind === second.kind) return second;
  return { kind: "unsure", why: [...first.why, ...second.why] };
}

/** All the pages together. A map that never came is the site's fault only when this machine drew another one. */
export function overall(results) {
  const drew = results.some((r) => r.kind === "ok");
  const all = results.map((r) => r.kind === "slow" ? { ...r, kind: drew ? "broken" : "unsure" } : r);
  const of = (kind) => all.filter((r) => r.kind === kind);
  return of("broken").length ? { kind: "broken", failed: of("broken") } : of("unsure").length ? { kind: "unsure", failed: of("unsure") } : { kind: "ok", failed: [] };
}

/** Whether to open the browser: for a new version, a few times a day, and every time while something is wrong. */
export const due = (state, live, now = Date.now(), every = EVERY) =>
  !state.at || !live || live !== state.checked || Boolean(state.failing) || Boolean(state.unsure) || now - state.at >= every;

/** The last version that worked, as the open issue remembers it. */
export const goodIn = (body) => /^<!-- live-check ([0-9a-f]{40}) -->/.exec(body ?? "")?.[1] ?? null;
const version = (sha) => sha ? link(sha) : "not known";

/** What the issue says when the site breaks. */
export function report({ site, live, good, failed, at, run }) {
  const back = good && good !== live ? `the deployment of ${version(good)}, or the closest one before it` : "the last deployment that worked";
  return `${MARK}${good ?? "none"} -->
${site} was opened in a real browser at ${new Date(at).toISOString()}, two times, and it didn't work.

- Live version: ${version(live)}
- Last version that worked: ${version(good)}${good && live && good !== live ? ` ([what changed since](https://github.com/${REPO}/compare/${good}...${live}))` : ""}
${good && good === live ? "- This version worked before, so the cause may be outside the code, such as the hosting or the file storage.\n" : ""}${run ? `- [The run that found it](${run})\n` : ""}
**What failed**
${failed.map((f) => `- ${quote(f.path)}: ${f.why.join(" ")}`).join("\n")}

**How to go back.** Nothing is undone by itself. A maintainer does it by hand:
1. Quickest: in Vercel, open the project, then "Deployments", choose ${back}, and press "Instant Rollback". On the Hobby plan only the deployment just before this one can be chosen. After a rollback, Vercel puts no new version live until somebody presses "Undo Rollback", so do that once the fix is in.
2. To fix it for good, revert the change on \`main\` with a pull request. See docs/reviewing.md, "When a change breaks main".

This issue closes by itself when the site works again.`;
}

/** What to do with the one issue. A machine that couldn't judge changes nothing. `said` is what was last written. */
export function issue(open, found, facts, said) {
  if (found.kind === "unsure") return null;
  if (found.kind === "ok") return open ? { close: open.number, comment: `The site works again, with version ${version(facts.live)}.` } : null;
  const now = [facts.live, ...found.failed.map((f) => f.path)].join(" ");
  if (!open) return { create: report({ ...facts, failed: found.failed }), said: now };
  return now === said ? null : { number: open.number, comment: report({ ...facts, failed: found.failed }).replace(/^<!--.*-->\n/, "Still broken. "), said: now };
}

/** The version the site says is live, or null when it can't be read. */
export async function liveVersion(site) {
  try {
    const r = await fetch(new URL("/api/version", site), { signal: AbortSignal.timeout(20_000), cache: "no-store" });
    const { commit } = await r.json();
    return /^[0-9a-f]{40}$/.test(commit) ? commit : null;
  } catch { return null; }
}
/** The version on the branch "release", which goes live next, or null when it can't be read. */
const nextVersion = () => must("git", ["ls-remote", `https://github.com/${REPO}.git`, "refs/heads/release"]).then((said) => /^[0-9a-f]{40}/.exec(said)?.[0] ?? null, () => null);
/** Waits until the version on "release" is live, and says whether it came. Both are asked each time, because "release" may move on meanwhile. */
export async function arrive(live, next, { most = ARRIVES, every = 20_000, now = Date.now, pause = wait } = {}) {
  for (const until = now() + most; ; await pause(every)) {
    const [is, will] = await Promise.all([live(), next()]);
    if (is && is === will) return true;
    if (now() >= until) return false;
  }
}
/** Whether this machine reaches the network at all, asked somewhere that isn't the site. */
const reaches = () => fetch("https://github.com", { method: "HEAD", signal: AbortSignal.timeout(20_000) }).then(() => true, () => false);

/** Whether a part of the page shows nothing, from a screenshot of it, as `npm run ready` tells it. */
async function blankness(browser, png) {
  const page = await browser.newPage();
  try {
    const look = await page.evaluate(async (data) => {
      const picture = await createImageBitmap(await (await fetch(data)).blob());
      const wide = 120, high = Math.max(1, Math.round(wide * picture.height / picture.width));
      const draw = new OffscreenCanvas(wide, high).getContext("2d");
      draw.drawImage(picture, 0, 0, wide, high);
      const { data: dots } = draw.getImageData(0, 0, wide, high);
      return Array.from({ length: wide * high }, (_, i) => Math.round((dots[i * 4] + dots[i * 4 + 1] + dots[i * 4 + 2]) / 3));
    }, `data:image/png;base64,${png.toString("base64")}`);
    return isBlank(look);
  } finally { await page.close(); }
}

/** Whether this machine can draw 3D at all: stripes that it draws itself must show. */
async function able(browser) {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  try {
    await page.setContent('<body style="margin:0"><canvas width="400" height="300" style="display:block"></canvas>');
    const drew = await page.evaluate(() => {
      const gl = document.querySelector("canvas").getContext("webgl2", { preserveDrawingBuffer: true });
      if (!gl) return false;
      gl.enable(gl.SCISSOR_TEST);
      for (let x = 0; x < 400; x += 20) { gl.scissor(x, 0, 10, 300); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      return true;
    });
    return drew && !await blankness(browser, await page.screenshot());
  } finally { await page.close(); }
}

/** The words the page shows while its map loads or when it couldn't, from the site's own English words. */
export function words(en = JSON.parse(readFileSync(new URL("../src/i18n/en.json", import.meta.url), "utf8"))) {
  const as = (key) => new RegExp(`^${en[key].replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace("{place}", ".*")}$`);
  return { loading: as("map.loading"), wrong: [as("map.failed"), as("map.no3d"), as("map.tilesFailed")] };
}

/** One look at one page, in a browser with nothing kept from before. */
async function visit(browser, site, path, say) {
  // With reduced motion the map holds still once drawn, as in `npm run ready`, so a machine without a graphics card can still take its picture.
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, serviceWorkers: "block", locale: "en-US", reducedMotion: "reduce" });
  const errors = [], lost = [], dropped = [], pending = new Set(), ours = new WeakSet();
  let crashed = false, asked = Date.now();
  try {
    await context.route("**/*", (route) => wanted(route.request().url(), route.request().method(), site) ? route.continue() : route.abort());
    context.setDefaultTimeout(LIMITS.draw);
    const page = await context.newPage(), { loading, wrong } = words();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("crash", () => { crashed = true; });
    page.on("request", (r) => { if (wanted(r.url(), r.method(), site)) { ours.add(r); pending.add(r); asked = Date.now(); } });
    page.on("requestfinished", (r) => pending.delete(r));
    page.on("requestfailed", (r) => { pending.delete(r); const how = r.failure()?.errorText ?? ""; if (ours.has(r) && needed(r.url()) && !/ERR_ABORTED/.test(how)) dropped.push(`${new URL(r.url()).pathname} (${how})`); });
    page.on("response", (r) => { if (ours.has(r.request()) && missing(r.url(), r.status())) lost.push(`${new URL(r.url()).pathname} (${r.status()})`); });
    let status, said = null, drawn = false, blank = false;
    try {
      status = (await page.goto(new URL(path, site).href, { waitUntil: "domcontentloaded", timeout: LIMITS.open })).status();
    } catch (e) {
      return verdict({ no: e.message.split("\n")[0], crashed, online: await reaches() });
    }
    for (const until = Date.now() + LIMITS.draw; status < 400 && !crashed && !errors.length && Date.now() < until; await wait(1000)) {
      const now = await page.evaluate(() => ({ said: [...document.querySelectorAll("p.label[role=status]")].map((p) => p.textContent.trim()), drawn: /** @type {HTMLElement | null} */ (document.querySelector("canvas[role=application]"))?.style.opacity === "1" }));
      said = now.said.find((s) => wrong.some((w) => w.test(s))) ?? null;
      drawn = now.drawn && !now.said.some((s) => loading.test(s));
      if (said || drawn) break;
    }
    if (drawn && !said) {
      // What the map asks for after its first view, so a file that is missing there shows too.
      for (const until = Date.now() + LIMITS.quiet; Date.now() < until && (pending.size || Date.now() - asked < LIMITS.still);) await wait(500);
      const canvas = page.locator("canvas[role=application]").first();
      await canvas.evaluate((c) => c.setAttribute("data-live-check", ""));
      for (const until = Date.now() + LIMITS.blank; ; await wait(3000)) {
        // Only the map itself, without the names and buttons that also show over an empty one.
        const png = await page.screenshot({ clip: await canvas.boundingBox(), timeout: LIMITS.draw, style: "* { visibility: hidden !important } [data-live-check] { visibility: visible !important }" });
        blank = await blankness(browser, png);
        if (!blank || Date.now() >= until) break;
      }
      said = (await page.locator("p.label[role=status]").allInnerTexts()).find((s) => wrong.some((w) => w.test(s.trim()))) ?? null;
    }
    // A request that got no answer at all is the site's fault only when this machine still reaches the network.
    const online = !dropped.length && !said && (drawn || errors.length) ? true : await reaches();
    return verdict({ status, errors, lost: [...lost, ...dropped], crashed, said, drawn, blank, online });
  } catch (e) {
    // The browser itself stopped answering. What the page had already shown still counts.
    say(`The browser failed on ${path}: ${e.message.split("\n")[0]}`);
    return errors.length || lost.length ? verdict({ errors, lost }) : { kind: "unsure", why: [`The browser failed: ${quote(e.message.split("\n")[0])}`] };
  } finally { await context.close().catch(() => {}); }
}

/** Looks at every page, and again at each one that didn't work. */
async function lookAt(site, paths, say) {
  const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright-core");
  const launch = () => chromium.launch({ channel: process.env.CHANNEL, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage", "--ignore-gpu-blocklist"] });
  const unsure = (why) => ({ kind: "unsure", failed: [{ path: "this machine", why: [why] }] });
  let browser;
  try {
    browser = await launch();
    if (!await able(browser)) return unsure("Its browser can't draw 3D.");
    const results = [];
    for (const path of paths) {
      const once = async () => {
        if (!browser.isConnected()) browser = await launch();
        const started = Date.now(), r = await visit(browser, site, path, say);
        say(`${path}: ${r.kind} after ${Math.round((Date.now() - started) / 1000)} s${r.why.length ? `. ${r.why.join(" ")}` : ""}`);
        return r;
      };
      const first = await once();
      results.push({ path, ...first.kind === "ok" ? first : twice(first, await once()) });
    }
    return overall(results);
  } catch (e) {
    return unsure(`The browser didn't run: ${quote(e.message.split("\n")[0])}`);
  } finally { await browser?.close().catch(() => {}); }
}

async function main() {
  const { values: o } = parseArgs({ options: { site: { type: "string", default: "https://opencities.dev" }, state: { type: "string" }, go: { type: "boolean" }, dry: { type: "boolean" }, due: { type: "boolean" }, force: { type: "boolean" }, wait: { type: "boolean" } } });
  const say = (line) => console.log(line);
  const out = (name, value) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
  let state = {};
  if (o.state) try { state = JSON.parse(readFileSync(o.state, "utf8")); } catch { /* the first run */ }
  if (o.wait && !await arrive(() => liveVersion(o.site), nextVersion)) {
    const late = 'The version on "release" isn\'t live yet, so this looks at the one that is.';
    say(late);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=A new version didn't go live::${late} Look at Vercel's last build of the branch slim.`);
  }
  let live = await liveVersion(o.site);
  if (o.due) {
    const yes = o.force || due(state, live);
    out("due", yes);
    return say(yes ? `Time to look at version ${live ?? "(not known)"}` : `Version ${live} was checked at ${new Date(state.at).toISOString()}`);
  }
  let found = await lookAt(o.site, PATHS, say);
  // A new version may have taken over halfway, and then some files of the old one are gone. So it looks once more.
  const after = await liveVersion(o.site);
  if (found.kind === "broken" && after && after !== live) {
    say(`Version ${after} went live during the check. Looking again.`);
    live = after;
    found = await lookAt(o.site, PATHS, say);
  }
  const unsure = found.kind === "unsure" ? (state.unsure ?? 0) + 1 : 0;
  const summary = found.kind === "ok" ? `The site works, with version ${live ?? "(not known)"}.` : `${found.kind === "broken" ? "The site is broken" : "GitHub's machine had a problem, so the site wasn't judged"} (version ${live ?? "not known"}).\n${found.failed.map((f) => `- ${f.path}: ${f.why.join(" ")}`).join("\n")}`;
  say(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  if (process.env.GITHUB_ACTIONS && found.kind !== "ok") console.log(`::warning title=${found.kind === "broken" ? "The site is broken" : "GitHub's machine had a problem"}::See the summary of this run`);
  let said = found.kind === "ok" ? undefined : state.said;
  if (o.go || o.dry) {
    const open = await pages((page) => api(`issues?state=open&creator=${encodeURIComponent("github-actions[bot]")}&per_page=100&page=${page}`));
    if (!open) throw new Error("There are too many open issues to find the one about this");
    const mine = open.find((i) => !i.pull_request && i.body?.startsWith(MARK));
    const run = process.env.GITHUB_RUN_ID && `https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}`;
    const what = issue(mine, found, { site: o.site, live, good: state.good ?? goodIn(mine?.body), at: Date.now(), run }, state.said);
    if (!o.go) say(what?.close ? `It would close issue ${what.close}.` : what?.number ? `It would add to issue ${what.number}.` : what?.create ? `It would open an issue:\n${what.create}` : "It would write nothing.");
    else if (what?.close) await must("gh", ["issue", "close", String(what.close), "-R", REPO, "--comment", what.comment]);
    else if (what?.number) await must("gh", ["issue", "comment", String(what.number), "-R", REPO, "--body", what.comment]);
    else if (what?.create) say(await must("gh", ["issue", "create", "-R", REPO, "--title", "The live site is broken", "--body", what.create]));
    if (o.go) said = what?.said ?? said;
  }
  if (o.state) {
    mkdirSync(dirname(o.state), { recursive: true });
    const judged = found.kind !== "unsure";
    writeFileSync(o.state, JSON.stringify({ at: Date.now(), checked: judged ? live : state.checked, good: found.kind === "ok" && live ? live : state.good, failing: judged ? found.kind === "broken" : state.failing, unsure, said }));
    out("saved", true);
  }
  // In the job the issue is the alarm, and a red run would only mark the newest commit of main. On a computer, the exit code is the answer.
  process.exitCode = !(o.go || o.dry) ? { ok: 0, broken: 1, unsure: 2 }[found.kind] : unsure >= UNSURE ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
