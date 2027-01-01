// Pictures of named buildings, and of a place's opening view, for the picture judge (william-wei-zhu/opencities review trial).
// A copy of realism/shoot.mjs that reads its list from TARGETS and also takes id "view": the place's opening view.
// node shoot.mjs ROOT OUT place1 place2 ...   (ROOT holds site/public after prepare.mjs)
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
// Poses to take again exactly, from an earlier run: {"place/id": [{facing, pose}]}, so before and after share one camera.
const fixedPoses = process.env.POSES ? JSON.parse(readFileSync(process.env.POSES, "utf8")) : {};

const [root, out, ...places] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const list = JSON.parse(readFileSync(process.env.TARGETS, "utf8"));
const only = process.env.ONLY ? process.env.ONLY.split(" ") : null;
mkdirSync(out, { recursive: true });

const TYPES = { ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".html": "text/html", ".bin": "application/octet-stream" }, kept = new Map();
const server = await new Promise((done) => {
  const s = createServer((q, r) => {
    const path = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (path === "/blank.html") return void r.writeHead(200, { "content-type": "text/html" }).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">');
    const file = join(root, "site/public", path);
    let hit = kept.get(file);
    if (!hit) {
      let body; try { body = readFileSync(file); } catch { return void r.writeHead(404).end(); }
      const type = TYPES[extname(file)] ?? "application/octet-stream", small = /json|javascript|wasm/.test(type);
      if (file.endsWith("place.json")) body = JSON.stringify({ ...JSON.parse(body), beside: undefined });
      kept.set(file, hit = { type, small, body: small ? gzipSync(body) : body });
    }
    r.writeHead(200, { "content-type": hit.type, "content-length": hit.body.length, ...(hit.small && { "content-encoding": "gzip" }) }).end(hit.body);
  }).listen(0, "127.0.0.1", () => done(s));
});
const site = `http://127.0.0.1:${server.address().port}`;
const args = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"] : ["--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args });
const meta = [];
for (const place of places) {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  const page = await ctx.newPage();
  let busy = 0, last = Date.now();
  page.on("request", () => { busy++; last = Date.now(); });
  for (const e of ["requestfinished", "requestfailed"]) page.on(e, () => { busy--; last = Date.now(); });
  page.on("pageerror", (e) => console.log(place, "pageerror", e.message));
  const quiet = async (max = 20000) => { const t = Date.now(); while (Date.now() - t < max) { if (busy <= 0 && Date.now() - last > 1200) break; await page.waitForTimeout(250); } await page.waitForTimeout(1500); };
  await page.goto(`${site}/blank.html`);
  const ok = await page.evaluate(async (place) => {
    document.body.style.margin = "0";
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const { mountCity } = await import("/opencities.js");
    return await new Promise((done) => {
      mountCity("#city", { place, base: "/places", onReady: (c) => { window.city = c; c.complete().then(() => done(true), (e) => done(String(e))); }, onError: (e) => done(String(e?.message ?? e)) });
    });
  }, place);
  if (ok !== true) { console.log(place, "failed", ok); await ctx.close(); continue; }
  await page.evaluate(() => { document.querySelector("#city a")?.parentElement?.remove(); window.city.time("afternoon"); });
  for (const lm of list.filter((l) => l.place === place && (!only || only.includes(`${l.place}/${l.id}`)))) {
    if (lm.id === "view") {
      const view = JSON.parse(readFileSync(join(root, "site/public/places", place, "place.json"), "utf8")).view;
      await page.evaluate((p) => window.city.setCamera(p), view); await page.waitForTimeout(400); await quiet();
      const file = `${place.replace("/", "_")}__view__${lm.tag ?? "x"}.jpg`;
      try { await page.screenshot({ path: join(out, file), type: "jpeg", quality: 85, timeout: 240000 }); meta.push({ ...lm, views: [{ file, pose: view }] }); }
      catch (e) { console.log(place, "view shot failed", String(e).slice(0, 120)); meta.push({ ...lm, missing: true }); }
      continue;
    }
    const info = await page.evaluate((id) => ({ spot: window.city.spotOf(id), box: window.city.boxOf?.(id) ?? null }), lm.id);
    if (!info.spot && lm.at) info.spot = lm.at; // A spot that the comment names, when the map has no building by that id
    if (!info.spot) { console.log(place, lm.id, "no spot"); meta.push({ ...lm, missing: true }); continue; }
    const views = [];
    for (const facing of fixedPoses[`${place}/${lm.id}`]?.map((v) => v.facing) ?? lm.facings ?? [0, 90, 180, 270]) {
      let pose;
      const fixed = fixedPoses[`${place}/${lm.id}`]?.find((v) => v.facing === facing)?.pose;
      if (fixed) pose = fixed;
      else if (info.box && process.env.FRAME) {
        // Fit the whole box in view, then search for a pose that sees most of the landmark: higher first for low ones, closer, then a small turn.
        const [lo, hi, w, d] = info.box, h = hi - lo, r = 0.5 * Math.hypot(w, d, h);
        const probe = async (p) => { await page.evaluate((q) => window.city.setCamera(q), p); return await page.evaluate((id) => window.city.framingOf(id), lm.id); };
        const first = { at: info.spot, facing, rise: 0.3, distance: 200, height: lo + h * 0.45 };
        await page.evaluate((p) => window.city.setCamera(p), first); await page.waitForTimeout(300); await quiet(15000);
        const s0 = await probe(first), half = Math.atan(Math.tan(((s0?.fov ?? 45) * Math.PI) / 360) * Math.min(1, s0?.aspect ?? 1.6));
        const fit = Math.max(45, (1.15 * r) / Math.tan(half));
        const rises = h < 30 ? [0.35, 0.6, 0.9] : h < 80 ? [0.15, 0.35, 0.6, 0.9] : [0.1, 0.3, 0.6];
        let best = null;
        search: for (const turn of [0, -25, 25, -50, 50]) for (const rise of rises) for (const k of [1, 0.8, 1.3]) {
          const p = { at: info.spot, facing: (facing + turn + 360) % 360, rise, distance: fit * k, height: lo + h * 0.45 };
          const s = await probe(p); if (!s) continue;
          const score = (s.inside || s.behind ? -1 : s.frac) - (s.cut ? 0.15 : 0) - Math.abs(turn) / 400 - (rise - rises[0]) / 10;
          if (!best || score > best.score) best = { pose: p, score, seen: s };
          if (!s.inside && !s.behind && !s.cut && s.frac >= 0.7) break search;
        }
        pose = best?.pose ?? first;
        info.framing = [...(info.framing ?? []), { facing, ...best?.seen, score: best?.score }];
      } else if (info.box) {
        const [lo, hi, w, d] = info.box, h = hi - lo, wide = Math.max(w, d);
        const [R, D] = (process.env.POSE || "0.09,130").split(",").map(Number);
        pose = { at: info.spot, facing, rise: R, distance: Math.max(D, 2.3 * h, 1.7 * wide), height: lo + h * 0.4 };
      } else pose = { at: info.spot, facing, rise: 0.18, distance: 2500 };
      await page.evaluate((p) => window.city.setCamera(p), pose);
      await page.waitForTimeout(400);
      await quiet();
      const file = `${place.replace("/", "_")}__${lm.id}__${lm.tag ?? "x"}__${String(facing).padStart(3, "0")}.jpg`;
      const t0 = Date.now();
      try { await page.screenshot({ path: join(out, file), type: "jpeg", quality: 85, timeout: 240000 }); }
      catch (e) { console.log(place, lm.id, facing, "shot failed", String(e).slice(0, 120)); continue; }
      views.push({ facing, file, pose, ms: Date.now() - t0 });
      console.log(place, lm.id, facing, JSON.stringify(pose), JSON.stringify(info.framing?.at(-1) ?? null));
    }
    meta.push({ ...lm, ...info, views });
    writeFileSync(join(out, `meta-${places.join("+").replaceAll("/", "_")}.json`), JSON.stringify(meta, null, 1));
    console.log(place, lm.id, lm.name, info.box ? `h=${(info.box[1] - info.box[0]).toFixed(0)}` : "sight");
  }
  await ctx.close();
}
writeFileSync(join(out, `meta-${places.join("+").replaceAll("/", "_")}.json`), JSON.stringify(meta, null, 1));
await browser.close();
server.close();
