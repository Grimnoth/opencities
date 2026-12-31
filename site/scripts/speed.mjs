// Measures how quickly places open and how much memory they take, with the site running.
//   node site/scripts/speed.mjs fr/paris gb/london      as a phone with a slow processor
//   SLOW=1 node site/scripts/speed.mjs fr/paris         and on a phone connection, 9 megabits a second
//   DESKTOP=1 node site/scripts/speed.mjs fr/paris      as this computer
//   FIRST=1 node site/scripts/speed.mjs fr/paris        as someone's first visit, when the graphics chip knows none of the shaders yet
//   TOUR=1 node site/scripts/speed.mjs fr/paris        with a pin on each landmark, as the site itself has them
//   WALK=1 node site/scripts/speed.mjs fr/paris        only how long the page freezes when someone starts to walk 1.5 seconds after it opened. Goes together with FIRST=1 and DESKTOP=1, and needs avatars/a.glb and avatars/clips/{idle,run,jump}.glb from the site in site/public
//   SIZES=out.json node site/scripts/speed.mjs fr/paris  writes only the numbers to a file, on a computer without a graphics card. sizes.mjs uses it
// One page at a time, so the numbers are fair. Compare two versions on the same computer, never two computers.
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { arch, cpus, release, type } from "node:os";
import { chromium } from "playwright-core";

/** What a place may take, as a phone sees it. Times depend on the computer, so these allow for one a little slower than ours. */
const MOST = { "opens ms": 2000, "longest freeze ms": 200, "shapes MB": 250, "page MB": 150, "data to open MB": 2.5 };
const site = process.env.SITE ?? "http://localhost:3517", desktop = Boolean(process.env.DESKTOP), rows = [];
let chip = "unknown";
/** The page loads the engine that `prepare-data` built. After switching versions it is still the old one, and "before" and "after" would measure the same code. */
const source = new URL("../../packages/opencities/src/", import.meta.url), built = new URL("../public/opencities.js", import.meta.url);
if (/\/\/(localhost|127\.0\.0\.1)\b/.test(site) && existsSync(built)) {
  const newest = Math.max(...readdirSync(source, { recursive: true }).map((f) => statSync(new URL(f, source)).mtimeMs));
  if (newest > statSync(built).mtimeMs) console.warn("⚠ The built engine is older than the source, so this measures the old one. Run `npm run prepare-data -w site` first.");
}
/** A computer remembers every shader it has prepared, also for a new browser. This puts a number into each one that nobody used before, without changing what it draws. It notes what kind each shader is when the page makes it: asking the graphics chip later would stop the page until the chip is free, and that wait isn't the site's. */
function newShaders(n) {
  const GL = WebGL2RenderingContext.prototype, old = GL.shaderSource, make = GL.createShader, kinds = new WeakMap();
  GL.createShader = function (kind) { const shader = make.call(this, kind); if (shader) kinds.set(shader, kind); return shader; };
  window.newShaders = 0;
  GL.shaderSource = function (shader, code) {
    const line = kinds.get(shader) === this.FRAGMENT_SHADER ? `if (gl_FragCoord.x < -${n}.0) return;` : `if (gl_VertexID < -${n}) return;`;
    const next = code.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (start) => `${start} ${line}`);
    if (next !== code) window.newShaders++;
    return old.call(this, shader, next);
  };
}
// Playwright closes its browser on its way out, also after `npm run review` or `npm run ready` stopped this because it froze.
process.on("SIGTERM", () => process.exit(1));
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: [...(process.env.SIZES ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"] : ["--use-angle=metal", "--enable-gpu"]), "--ignore-gpu-blocklist", "--enable-precise-memory-info", "--js-flags=--expose-gc"] });
for (const place of process.argv.slice(2)) {
  const context = await browser.newContext(desktop ? { viewport: { width: 1200, height: 750 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage(), wire = await context.newCDPSession(page), names = new Map();
  let bytes = 0, total = 0;
  page.on("pageerror", (e) => console.log(place, e.message));
  if (process.env.FIRST) await page.addInitScript(newShaders, 1000 + Math.floor(Math.random() * 9e6));
  await page.addInitScript(() => {
    const m = (window.measured = { buffers: 0, triangles: 0, draws: 0, tasks: [] }), GL = WebGL2RenderingContext.prototype, sizes = new WeakMap(), bound = {};
    new PerformanceObserver((l) => l.getEntries().forEach((e) => m.tasks.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
    const over = (name, before) => { const old = GL[name]; GL[name] = function (...a) { before(...a); return old.apply(this, a); }; };
    over("bindBuffer", (target, b) => { bound[target] = b; });
    over("bufferData", (target, d) => { const b = bound[target], n = d?.byteLength ?? d ?? 0; m.buffers += n - (sizes.get(b) ?? 0); if (b) sizes.set(b, n); });
    over("deleteBuffer", (b) => { m.buffers -= sizes.get(b) ?? 0; sizes.delete(b); });
    for (const [name, at, many] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) over(name, (...a) => { m.draws++; m.triangles += (a[at] * (many ? a[many] : 1)) / 3; });
  });
  await page.goto(`${site}/places/index.json`);
  // A JSON document has no viewport tag. Without it Chrome lays out a desktop-sized page on mobile.
  const viewport = await page.evaluate((mobile) => {
    if (mobile) {
      const tag = document.createElement("meta");
      tag.name = "viewport"; tag.content = "width=device-width, initial-scale=1";
      document.head.append(tag);
    }
    return `${innerWidth}×${innerHeight}`;
  }, !desktop);
  if (viewport !== (desktop ? "1200×750" : "390×844")) throw new Error(`Unexpected speed test viewport: ${viewport}`);
  // Count completed startup transfers, not the navigation that created the test page.
  await wire.send("Network.enable");
  wire.on("Network.responseReceived", (e) => names.set(e.requestId, new URL(e.response.url).pathname));
  wire.on("Network.loadingFinished", (e) => {
    const path = names.get(e.requestId);
    if (!path) return;
    names.delete(e.requestId);
    total += e.encodedDataLength;
    // The map limit covers local JSON and the CDN's versioned city JSON, not the catalog or JS.
    if (/^(?:\/places\/|\/[a-z0-9-]+\/[a-z0-9-]+\/[a-f0-9]{16}\/).*\.json$/.test(path) && !path.endsWith("/index.json")) bytes += e.encodedDataLength;
  });
  if (process.env.SLOW) await wire.send("Network.emulateNetworkConditions", { offline: false, latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
  if (!desktop) await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(async ([place, tour]) => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const { mountCity } = await import("/opencities.js"), m = window.measured;
    m.from = performance.now();
    await new Promise((done, fail) => mountCity("#city", { place, base: "/places", onReady: (c) => { m.city = c; done(); if (tour) c.tour(c.place.landmarks ?? []); }, onError: fail }));
    m.ready = performance.now() - m.from;
  }, [place, Boolean(process.env.TOUR)]);
  if (process.env.WALK) {
    const r = await page.evaluate(async () => {
      const m = window.measured, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(1500);
      const from = performance.now(), walker = await m.city.explore("/avatars", "a"), until = performance.now();
      if (!walker) throw new Error("Nobody started to walk");
      // The first picture on foot may still freeze the page, so the walk is only there after it.
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))));
      const seen = performance.now() - from;
      await wait(4000);
      const stops = m.tasks.filter(([at, long]) => at + long > from).map(([, long]) => long);
      return { seen, until: until - from, longest: Math.max(0, ...stops), over: stops.reduce((sum, long) => sum + Math.max(0, long - 50), 0) };
    });
    rows.push({ place, "walking after ms": Math.round(r.until), "first picture on foot after ms": Math.round(r.seen), "longest freeze ms": Math.round(r.longest), "all freezes over 50 ms": Math.round(r.over) });
    await context.close();
    continue;
  }
  const opening = bytes, totalOpening = total;
  const r = await page.evaluate(async () => {
    const chipOf = (gl) => gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) ?? "unknown";
    const m = window.measured, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await m.city.complete?.();
    const whole = performance.now() - m.from;
    await wait(3500);
    const longest = Math.max(0, ...m.tasks.filter(([at]) => at >= m.from).map(([, long]) => long));
    gc();
    const heap = performance.memory.usedJSHeapSize;
    // A full turn, so a view that happens to be empty doesn't flatter the result.
    m.triangles = m.draws = 0;
    let frames = 0;
    for (let i = 0; i < 8; i++) { m.city.turn(); const t = performance.now(); while (performance.now() - t < 600) { await new Promise(requestAnimationFrame); frames++; } }
    return { ready: m.ready, whole, longest, heap, buffers: m.buffers, triangles: m.triangles / frames, draws: m.draws / frames, chip: chipOf(document.querySelector("#city canvas")?.getContext("webgl2")) };
  });
  chip = r.chip;
  const mb = (n) => Math.round(n / 1e6);
  rows.push({ place, viewport, "opens ms": Math.round(r.ready), "all in ms": Math.round(r.whole), "longest freeze ms": Math.round(r.longest), "shapes MB": mb(r.buffers), "page MB": mb(r.heap), "data to open MB": +(opening / 1e6).toFixed(2), "total to open MB": +(totalOpening / 1e6).toFixed(2), "M triangles": +(r.triangles / 1e6).toFixed(2), draws: Math.round(r.draws) });
  await context.close();
}
const about = `${cpus()[0]?.model.trim()}, ${type()} ${release()} ${arch()}, ${process.env.CHANNEL ?? "chromium"} ${browser.version()}, graphics: ${chip}`;
await browser.close();
console.table(rows);
// A time means nothing without the computer it was measured on. site/src/data/timings.json keeps this in `machines`.
console.log(`Measured on ${about}`);
if (process.env.SIZES) { writeFileSync(process.env.SIZES, JSON.stringify(rows)); process.exit(); }
if (!desktop && !process.env.SLOW && !process.env.WALK) for (const r of rows) {
  const over = Object.entries(MOST).filter(([k, most]) => r[k] > most);
  console.log(over.length ? `✗ ${r.place} is over the limit: ${over.map(([k, most]) => `${k} ${r[k]}, at most ${most}`).join("; ")}` : `✓ ${r.place} is within every limit`);
  if (over.length) process.exitCode = 1;
}
