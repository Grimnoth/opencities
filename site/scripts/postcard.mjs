// Takes a "postcard" of what a merged pull request changed, for its certificate, from the live site.
//   node site/scripts/postcard.mjs OUT_FOLDER 985 987
//   SITE=http://localhost:3517 node site/scripts/postcard.mjs OUT_FOLDER 985
//   node site/scripts/postcard.mjs OUT_FOLDER due         pull requests merged in the last three days that have no postcard at POSTCARDS_URL
//   node site/scripts/postcard.mjs --due                  only prints those numbers. It needs no browser and no npm install
//   node site/scripts/postcard.mjs --send OUT_FOLDER      sends what OUT_FOLDER holds to R2 under postcards/, with the same R2_* keys as maps.mjs
// For each pull request it writes <number>.<version>.jpg, the picture, and <number>.<version>.json, which the site reads beside it:
// the place, the credit that the map showed, the headline, subtitle and subject it was taken for, and when. Neither ever changes.
// <number>.json, a copy of the newest, is sent last and names it. It also writes <number>.log.json, which says why there is no
// picture when there is none. When the words name nothing that one picture can show, it writes <number>.none.json, so it isn't
// tried again. Anything that may pass, such as a site that isn't up to date yet, is tried again in the next run.
// The site shows a postcard only while the certificate's headline, subtitle and subject are still the ones it was taken for.
// It runs nothing from the pull request: it reads what the live certificate says the picture should show, and the place
// from the live site. A pull request that isn't live yet gets no postcard, so the picture never shows the map before it.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = process.env.SITE ?? "https://opencities.dev", root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const REPO = "william-wei-zhu/opencities", W = 600, H = 630;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => {
  const r = await fetch(url, { headers: { accept: "application/json", ...(process.env.GITHUB_TOKEN && url.startsWith("https://api.github.com/") && { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
};

/** The certificate's headline and what its picture should show, as the live site says them. A site from before postcards has no
 * `/certificates/USER/NUMBER.json`, so then they are worked out here with the site's own `tell()`, from the files GitHub lists and the
 * live site's list of places and works. That can differ from the certificate only for a branch that brought in others' new places. */
export async function wordsOf(user, number, pull) {
  const r = await fetch(`${site}/certificates/${user}/${number}.json`, { signal: AbortSignal.timeout(30_000) }).catch(() => null);
  if (r?.ok && r.headers.get("content-type")?.includes("json")) return { ...(await r.json()), from: "site" };
  const { tell } = await import("../src/lib/pull.ts"), files = [];
  for (let p = 1; p < 40; p++) {
    const page = await get(`https://api.github.com/repos/${REPO}/pulls/${number}/files?per_page=100&page=${p}`);
    files.push(...page.map((f) => ({ filename: f.filename, status: f.status })));
    if (page.length < 100) break;
  }
  const [works, places] = await Promise.all([get(`${site}/places/works.json`), get(`${site}/places/index.json`)]), t = tell(user, pull.title, files, works, places);
  return { title: t.title, made: t.made, picture: places.find((p) => p.id === t.place)?.picture ? t.place : null, shows: t.shows, subject: subjectOf(t.shows), from: "here" };
}

/** What a certificate's picture is of, as the site's `subjectOf()` says it: one work's file, or one place. */
export const subjectOf = (shows) => (shows && "place" in shows ? (shows.work ?? shows.place) : null);

/** Where the camera goes, from what the certificate says its picture should show. Null, with the reason, when nothing can show it. */
export async function planFor(shows, { works, place: placeOf }) {
  if (!shows) return { why: "the certificate names no picture" };
  // A change across many places, or one whose words name a place but not what changed in it, has nothing in particular to picture. The card stays as it is.
  if ("places" in shows) return { why: shows.places.length ? `its words name nothing that one picture can show (${shows.places.length} places)` : "it changed no place" };
  const place = await placeOf(shows.place);
  if (!shows.work) return { kind: "place", place: shows.place, camera: place.view ?? { at: place.center, facing: 0, distance: 900, rise: 0.35 } };
  const work = works[shows.work], kind = shows.work.split("/")[2];
  if (!work) return { why: `${shows.work} isn't on the live site yet`, later: true };
  if (kind === "buildings" || kind === "models") return { kind: "building", place: shows.place, id: work.id };
  // A bridge can be framed only when the map can open it, as a landmark with a shape.
  if (kind === "bridges" && place.landmarks?.some((l) => l.id === work.id && l.shape)) return { kind: "building", place: shows.place, id: work.id };
  return { why: `the map can't frame ${kind === "businesses" ? "a business" : `the bridge ${work.name}`} on its own` };
}

async function small(png) {
  const { default: sharp } = await import("sharp");
  return sharp(png).resize(60, 63, { fit: "fill" }).grayscale().raw().toBuffer();
}

/** Opens the place as the site does, frames the plan, and waits until the view stands still and shows the map. */
async function take(browser, plan, { isStill, isBlank }) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const page = await context.newPage(), broke = [];
  page.on("pageerror", (e) => broke.push(e.message));
  try {
    await page.goto(`${site}/places/index.json`);
    await page.evaluate(async (place) => {
      document.body.innerHTML = '<div id="city" style="position:fixed;inset:0;background:#dfe6ea"></div>';
      const { mountCity } = await import("/opencities.js");
      window.city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", onReady: done, onError: fail }));
      await window.city.complete?.();
    }, plan.place);
    // A building as the tour shows a landmark: framed at its own height from a side that nothing hides, with no highlight or label.
    // Opening its page instead frames it for the panel beside it, and on a slope it left the building at the edge, under a yellow outline.
    if (plan.kind === "building") {
      const at = await page.evaluate((id) => { const at = window.city.spotOf(id); if (at) window.city.show({ id, name: "", at }); return at; }, plan.id);
      if (!at) return { why: `the map has no ${plan.id}` };
    } else await page.evaluate((c) => window.city.setCamera(c), plan.camera);
    // The same test as the review pictures: four looks in a row alike, and not an empty map.
    const looks = [], t0 = Date.now();
    while (Date.now() - t0 < 120_000) {
      await wait(1500);
      looks.push(await small(await page.screenshot({ type: "png" })));
      if (!isStill(looks) || isBlank(looks.at(-1), undefined, 60)) continue;
      // The card prints the credit itself, in full, so it is read from the map and then hidden from the picture.
      const credit = await page.evaluate(() => { const box = document.querySelector("#city a")?.parentElement; const said = box?.textContent?.replace(/\s+/g, " ").trim(); if (box) box.style.visibility = "hidden"; return said; });
      if (!credit?.startsWith("OpenCities")) return { why: "the map showed no credit" };
      return { png: await page.screenshot({ type: "png" }), credit, seconds: Math.round((Date.now() - t0) / 1000) };
    }
    return { why: `never stood still${broke.length ? `: ${broke[0]}` : ""}` };
  } finally { await context.close(); }
}

/** The commit that the site runs now, or null. */
const deployed = () => fetch(`${site}/api/version`, { cache: "no-store", signal: AbortSignal.timeout(10_000) }).then((r) => (r.ok ? r.json() : null)).then((v) => (/^[0-9a-f]{40}$/.test(v?.commit ?? "") ? v.commit : null), () => null);

/** Files of a place that no picture shows: what the building panel says, notes and the card's own still. */
const UNSEEN = ["facts.json", "about.json", "road-facts.json", "layers.json", "LESSONS.md", "SOURCES.md", "preview.jpg", "preview-small.webp"];
/** The files whose change after the merge could put something else in the picture: the whole place's folder, except what no picture shows.
 * So a later change to the work itself, a model of it or beside it, its neighbours, the map, its ground, trees or aerial photos, all count. Nothing for a picture of no place.
 * This misses some postcards when a place changes soon after the merge, and never pictures a later change by mistake. */
export function picturedFiles(shows) {
  if (!shows || !("place" in shows)) return [];
  const at = `places/${shows.place}/`;
  return shows.work ? [at, ...UNSEEN.map((f) => `:(exclude)${at}${f}`)] : [at];
}
/** 0 when none of them changed between the merge and the commit the site runs, 1 when one did, else git's own code. */
async function keptOf(shows, merge, live, helpers) {
  const files = picturedFiles(shows);
  return files.length ? (await helpers.run("git", ["diff", "--quiet", merge, live, "--", ...files], { cwd: root, timeout: 30_000 })).code : 0;
}

/** One pull request: whether it is live, what to picture, and the picture. */
async function postcard(number, out, browser, helpers) {
  const pull = await get(`https://api.github.com/repos/${REPO}/pulls/${number}`);
  if (!pull.merged_at) return { why: "it isn't merged" };
  // One deploy throughout: the commit the site runs now must contain the merge, and must still be running when anything is written down.
  const before = await deployed(), live = before ? await helpers.isLive(pull.merge_commit_sha, root, { site, ask: async () => Response.json({ commit: before }) }) : "unknown";
  if (live !== "live") return { why: `it isn't on ${site} yet (${live})`, later: true };
  const same = async () => { const after = await deployed(); return after === before ? null : { why: `${site} changed from ${before} to ${after} meanwhile`, later: true }; };
  const told = await wordsOf(pull.user.login, number, pull), placeOf = (id) => get(`${site}/places/${id}/place.json`);
  // What it pictures must be on the site as this pull request left it. A revert, or a later change to the same thing, would show something else.
  const kept = await keptOf(told.shows, pull.merge_commit_sha, before, helpers);
  if (kept !== 0 && kept !== 1) return { title: told.title, why: "git couldn't compare the merge with the site", later: true };
  const plan = kept === 1 ? { why: `what it pictures changed again after this pull request` } : await planFor(told.shows, { works: await get(`${site}/places/works.json`), place: placeOf });
  if (plan.later) return { title: told.title, words: told.from, ...plan };
  if (plan.why) {
    const moved = await same();
    if (moved) return { title: told.title, ...moved };
    writeFileSync(join(out, `${number}.none.json`), JSON.stringify({ title: told.title, why: plan.why, taken: new Date().toISOString().replace(/\.\d+Z$/, "Z") }));
    return { title: told.title, words: told.from, ...plan };
  }
  const shot = await take(browser, plan, helpers);
  if (!shot.png) return { title: told.title, plan, ...shot, later: true };
  // Otherwise the picture is dropped and taken again later.
  const moved = await same();
  if (moved) return { title: told.title, plan, ...moved };
  const { default: sharp } = await import("sharp"), taken = new Date().toISOString().replace(/\.\d+Z$/, "Z"), version = taken.replace(/\D/g, "").slice(0, 14);
  const { MOST } = await import("../src/lib/postcard.ts");
  // The site reads no picture larger than MOST.jpg, so a busy view is saved a little softer, or not at all.
  let jpg = null;
  for (const quality of [82, 72, 62]) if ((jpg = await sharp(shot.png).jpeg({ quality, mozjpeg: true }).toBuffer()).length <= MOST.jpg) break;
  if (jpg.length > MOST.jpg) return { title: told.title, plan, why: `its picture weighs ${jpg.length} bytes, more than the site reads`, later: true };
  const about = { place: plan.place, credit: shot.credit, title: told.title, made: told.made, subject: told.subject ?? subjectOf(told.shows), taken };
  if (JSON.stringify(about).length > MOST.json) return { title: told.title, plan, why: "its description is longer than the site reads" };
  writeFileSync(join(out, `${number}.${version}.jpg`), jpg);
  writeFileSync(join(out, `${number}.${version}.json`), JSON.stringify(about));
  writeFileSync(join(out, `${number}.json`), JSON.stringify(about));
  return { ...about, words: told.from, plan, merge: pull.merge_commit_sha, seconds: shot.seconds };
}

/** The newest pull requests merged in the last three days with neither a postcard nor a note that there is nothing to picture. Without POSTCARDS_URL, all of them.
 * A postcard counts only once `<number>.json` is there, which is sent last, so one that was only half sent is taken again. */
export async function due(now = Date.now(), most = 20) {
  const since = new Date(now - 3 * 86_400_000).toISOString().slice(0, 10), from = process.env.POSTCARDS_URL?.replace(/\/$/, "");
  const found = await get(`https://api.github.com/search/issues?q=${encodeURIComponent(`repo:${REPO} is:pr is:merged merged:>=${since}`)}&per_page=100`);
  // A merged pull request closed when it merged.
  const numbers = found.items.sort((a, b) => String(b.closed_at).localeCompare(String(a.closed_at))).map((i) => String(i.number));
  if (!from) return numbers.slice(0, most);
  const has = (file) => fetch(`${from}/${file}`, { method: "HEAD", signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
  const there = await Promise.all(numbers.map(async (n) => (await has(`${n}.json`)) || has(`${n}.none.json`)));
  // The newest first, and at most this many in one run, so a busy day can't outlast the job. The next hour takes the rest.
  return numbers.filter((_, i) => !there[i]).slice(0, most);
}

/** When the postcard that the site names now was taken, or null. */
async function taken(n) {
  const from = process.env.POSTCARDS_URL?.replace(/\/$/, "");
  if (!from) return null;
  const r = await fetch(`${from}/${n}.json`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw new Error(`storage answered ${r.status} for ${n}.json`);
  const t = (await r.json())?.taken;
  return typeof t === "string" ? t : null;
}

/** Whether a picture reads in full, at 1200 x 1260. */
async function whole(jpg) {
  try {
    const { default: sharp } = await import("sharp"), { info } = await sharp(jpg, { failOn: "error" }).raw().toBuffer({ resolveWithObject: true });
    return info.width === W * 2 && info.height === H * 2;
  } catch { return false; }
}

/** Sends each postcard to R2: the picture first, then what it shows, which never change, and last the copy that names the newest,
 * which is what makes the site use it. Then each note that there is nothing to picture. Only this needs a key. */
export async function send(out, bucket, newest = taken) {
  const sent = [], { aboutOf, MOST } = await import("../src/lib/postcard.ts"), weighs = (f) => statSync(f).size;
  for (const f of readdirSync(out).filter((f) => /^\d{1,7}\.none\.json$/.test(f))) {
    await bucket.put(`postcards/${f}`, readFileSync(join(out, f)), "application/json", "public, max-age=300");
    sent.push(f.slice(0, -10) + " (nothing to picture)");
  }
  for (const f of readdirSync(out).filter((f) => /^\d{1,7}\.json$/.test(f))) {
    // Only a description that the site would read, both copies the same, and a picture that reads in full at the postcard's size, each within the weight that the site reads. Anything else isn't sent, so the next run takes it again.
    let about = null;
    try { about = weighs(join(out, f)) <= MOST.json ? aboutOf(JSON.parse(readFileSync(join(out, f), "utf8"))) : null; } catch { /* Not a postcard. */ }
    const n = f.slice(0, -5), version = about?.taken.replace(/\D/g, "").slice(0, 14) ?? "", picture = join(out, `${n}.${version}.jpg`), named = join(out, `${n}.${version}.json`);
    const jpg = about && existsSync(picture) && existsSync(named) && weighs(picture) <= MOST.jpg && readFileSync(named, "utf8") === readFileSync(join(out, f), "utf8") ? readFileSync(picture) : null;
    if (!jpg || !(await whole(jpg))) { console.log(`Not sending ${n}: its picture or description isn't whole`); continue; }
    await bucket.put(`postcards/${n}.${version}.jpg`, jpg, "image/jpeg", "public, max-age=31536000, immutable");
    await bucket.put(`postcards/${n}.${version}.json`, readFileSync(join(out, `${n}.${version}.json`)), "application/json", "public, max-age=31536000, immutable");
    // An older run sent again never replaces a newer postcard.
    const now = await newest(n);
    if (now && now >= about.taken) { console.log(`Not naming ${n}.${version}: ${now} is there already`); continue; }
    await bucket.put(`postcards/${n}.json`, readFileSync(join(out, f)), "application/json", "public, max-age=300");
    sent.push(n);
  }
  return sent;
}

if (import.meta.url === `file://${process.argv[1]}` && process.argv[2] === "--due") {
  console.log((await due()).join(" "));
} else if (import.meta.url === `file://${process.argv[1]}` && process.argv[2] === "--send") {
  const { bucketOf } = await import("./maps.mjs"), bucket = bucketOf();
  if (!bucket) { console.log("No R2 key, so the postcards stay in the folder."); process.exit(0); }
  console.log(`Sent postcards: ${(await send(process.argv[3], bucket)).join(" ") || "none"}`);
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const [out, ...asked] = process.argv.slice(2), numbers = asked.join(" ") === "due" ? await due() : asked;
  console.log(`Pull requests: ${numbers.join(" ") || "none"}`);
  if (!out || !asked.length || numbers.some((n) => !/^\d{1,7}$/.test(n))) { console.log("node site/scripts/postcard.mjs OUT_FOLDER NUMBER... | due"); process.exit(1); }
  mkdirSync(out, { recursive: true });
  const [{ chromium }, helpers] = await Promise.all([import("playwright-core"), import("./pull-request.mjs")]);
  const browser = await chromium.launch({ channel: process.env.CHANNEL, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  for (const n of numbers) {
    const started = Date.now(), said = await postcard(n, out, browser, helpers).catch((e) => ({ why: e.message.split("\n")[0], later: true }));
    const log = { number: Number(n), site, ...said, wall: Math.round((Date.now() - started) / 1000) };
    writeFileSync(join(out, `${n}.log.json`), JSON.stringify(log, null, 2));
    console.log(JSON.stringify(log));
  }
  await browser.close();
}
