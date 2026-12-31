// Times a fixed route, including the wait for the graphics chip. Not presented fps.
//   node site/scripts/frames.mjs fr/paris gb/london                   this checkout, after `npm run prepare-data -w site`
//   B=../other-checkout node site/scripts/frames.mjs fr/paris         this checkout against another one, taking turns
//   RUNS=7 PHONE=1 OUT=frames.json node site/scripts/frames.mjs fr/paris
//   WALK=1 also walks. Each checkout needs avatars/a.glb and avatars/clips/{idle,run,jump}.glb from the site in its own site/public.
//   AVATARS=folder takes those files from there instead, for both checkouts. NIGHT=1 takes the same route after dark.
//   FIRST=1 opens each place as someone's first visit, when the graphics chip knows none of the shaders yet.
//   ANGLE=swiftshader COUNTS=1 RUNS=1 STEPS=12 to count without painting. RAF=1 for the browser's own frame intervals.
//   VISIT_SECONDS=300 is how long one visit may take.
// It serves the finished files itself, compressed like the real site. Compare two versions on the same computer, never two computers.
// A place that only one of the two checkouts has is visited there alone. Pages can fake their own numbers.
import { closeSync, constants, existsSync, fstatSync, openSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { deadProxy, fence, within } from "./frame-sandbox.mjs";
import { middle, paired, percentile, round, slower, spread } from "./frame-stats.mjs";
import { newShaders } from "./new-shaders.mjs";

const here = fileURLToPath(new URL("../..", import.meta.url)), runs = Number(process.env.RUNS ?? 5), phone = Boolean(process.env.PHONE);
const sides = [["a", resolve(process.env.A ?? here)], ...(process.env.B ? [["b", resolve(process.env.B)]] : [])];
/** How many steps each part of the route takes, and how many at its start don't count. */
const STEPS = Number(process.env.STEPS ?? 120), WARM = Math.min(12, STEPS), walk = !!process.env.WALK, raf = !!process.env.RAF;
const angle = process.env.ANGLE ?? (process.platform === "darwin" ? "metal" : "default");
const countsOnly = !!process.env.COUNTS, first = !!process.env.FIRST, avatars = process.env.AVATARS, visitSeconds = Number(process.env.VISIT_SECONDS ?? 300);

const TYPES = { ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".html": "text/html" };
const LONGEST = 2048, LARGEST = 256 * 1024 * 1024;

/** Reads a plain file in a folder. Anything reached through a link, or that isn't a file, throws. */
function plain(folder, path) {
  const file = join(folder, path);
  if (realpathSync(file) !== file) throw Error("A link");
  // Without waiting, so a named pipe can't hold us up.
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.nlink > 1 || info.size > LARGEST) throw Error("Not a plain file");
    return readFileSync(fd);
  } finally { closeSync(fd); }
}

/** Serves the finished files in a checkout's site/public, and nothing else. */
export function serve(root) {
  const folder = join(realpathSync(root), "site/public"), kept = new Map();
  if (realpathSync(folder) !== folder) throw Error(`${folder} is a link.`);
  const answer = (q, r) => {
    const no = (status) => void r.writeHead(status, { connection: "close" }).end();
    if (q.method !== "GET" && q.method !== "HEAD") return no(405);
    if (q.url.length > LONGEST) return no(414);
    if (q.headers["service-worker"]) return no(403);
    let path; try { path = decodeURIComponent(q.url.split(/[?#]/)[0]); } catch { return no(400); }
    if (!path.startsWith("/") || /[\\\0]|\/\/|\/\.{1,2}(?:\/|$)/.test(path)) return no(400);
    if (path === "/blank.html") return void r.writeHead(200, { "content-type": "text/html" }).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">');
    let hit = kept.get(path);
    if (!hit) {
      let body; try {
        body = avatars && path.startsWith("/avatars/") ? plain(realpathSync(avatars), path.slice("/avatars".length)) : plain(folder, path);
        // A place comes without its neighbors, so what is drawn doesn't depend on when they arrive.
        if (basename(path) === "place.json") body = JSON.stringify({ ...JSON.parse(body), beside: undefined });
      } catch { return no(404); }
      const type = TYPES[extname(path)] ?? "application/octet-stream", small = /json|javascript|wasm/.test(type);
      kept.set(path, hit = { type, small, body: small ? gzipSync(body) : body });
    }
    r.writeHead(200, { "content-type": hit.type, "content-length": hit.body.length, "x-content-type-options": "nosniff", ...(hit.small && { "content-encoding": "gzip" }) }).end(hit.body);
  };
  return new Promise((done, fail) => {
    const server = createServer({ maxHeaderSize: 16 * 1024, headersTimeout: 10_000, requestTimeout: 30_000 }, answer);
    server.maxConnections = 100;
    server.on("upgrade", (_, socket) => socket.destroy());
    server.once("error", fail).listen(0, "127.0.0.1", () => done(server));
  });
}

/**
 * One visit: open the place, wait until everything is in, then fly the route and time every frame.
 */
async function visit(browser, site, place) {
  const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: false, ...(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }) });
  const page = await context.newPage(), wire = await context.newCDPSession(page), problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => { if (/THREE.WebGLProgram|WebGL: INVALID|Street sign font:/.test(m.text())) problems.push(m.text()); });
  if (first) await page.addInitScript(newShaders, 1000 + Math.floor(Math.random() * 9e6));
  await page.addInitScript((skip) => {
    // London's map squares can fill the default list before the first street request.
    performance.setResourceTimingBufferSize(4000);
    const m = (window.measured = { triangles: 0, draws: 0, buffers: 0, tasks: [], plate: false }), GL = WebGL2RenderingContext.prototype;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => m.tasks.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
    // The shapes in the memory of the graphics chip, counted as speed.mjs counts them.
    const sizes = new WeakMap(), bound = {}, over = (name, before) => { const old = GL[name]; GL[name] = function (...a) { before(...a); return old.apply(this, a); }; };
    over("bindBuffer", (target, b) => { bound[target] = b; });
    over("bufferData", (target, d) => { const b = bound[target], n = d?.byteLength ?? d ?? 0; m.buffers += n - (sizes.get(b) ?? 0); if (b) sizes.set(b, n); });
    over("deleteBuffer", (b) => { m.buffers -= sizes.get(b) ?? 0; sizes.delete(b); });
    // Did the new Gerrard Street lettering actually reach the sign painter?
    const pen = CanvasRenderingContext2D.prototype, oldText = pen.fillText;
    pen.fillText = function (...a) { if (/爵|祿/.test(a[0])) m.plate = true; return oldText.apply(this, a); };
    for (const [name, at, many] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) {
      const old = GL[name];
      GL[name] = function (...a) {
        m.draws++;
        m.triangles += (a[at] * (many ? a[many] : 1)) / 3;
        if (!skip) return old.apply(this, a);
      };
    }
  }, countsOnly);
  await page.goto(`${site}/blank.html`);
  if (phone) await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const result = await page.evaluate(async ({ place, STEPS, WARM, raf, walk, night }) => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const { mountCity } = await import("/opencities.js"), m = window.measured;
    const request = requestAnimationFrame.bind(window), frame = () => new Promise(request);
    // During each timed pass the same amount of game time goes by, even on a slower chip.
    let queue = null, next = 0, clock = performance.now();
    const cancel = cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => queue ? (queue.set(--next, fn), next) : request(raf ? fn : () => fn(clock));
    window.cancelAnimationFrame = (id) => id < 0 ? queue?.delete(id) : cancel(id);
    // About a second after a page loads, Chrome cleans up after the empty one before it, and that would count as a freeze.
    await new Promise((r) => setTimeout(r, 2000));
    const from = performance.now();
    const city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", trafficUrl: "/drive/traffic", onReady: done, onError: fail }));
    const opens = performance.now() - from;
    await city.complete?.();
    if (night) city.time("night");
    await new Promise((r) => setTimeout(r, 4000));
    const freeze = Math.max(0, ...m.tasks.filter(([at]) => at >= from).map(([, long]) => long)), shapes = m.buffers;
    const gl = document.querySelector("#city canvas").getContext("webgl2"), names = gl.getExtension("WEBGL_debug_renderer_info");
    const chip = names ? gl.getParameter(names.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const home = city.place.view ?? {}, at = home.at ?? city.place.center, far = home.distance ?? Math.min(2400, city.place.reach * 0.55), facing = home.facing ?? 0, rise = home.rise ?? 0.34;
    const meter = 1 / 111320, wide = Math.cos((at[0] * Math.PI) / 180);
    // Three parts: a full turn at the opening view, a low and close turn among the buildings, and a straight flight across the center.
    const route = {
      turn: (t) => ({ at, facing: facing + 360 * t, rise, distance: far }),
      low: (t) => ({ at, facing: facing + 360 * t, rise: 0.12, distance: 260 }),
      across: (t) => ({ at: [at[0] + (t - 0.5) * 1600 * meter, at[1] + (t - 0.5) * 1600 * meter / wide], facing: facing + 45, rise: 0.3, distance: 600 }),
    };
    // Details up close come from the server when the camera gets near. Until they are in, two visits to one version draw different things.
    const settled = async () => {
      const now = () => `${performance.getEntriesByType("resource").length} ${m.buffers}`;
      for (let i = 0, quiet = 0, last = now(); i < 60 && quiet < 6; i++) {
        await new Promise((r) => setTimeout(r, 250));
        quiet = now() === last ? quiet + 1 : 0;
        last = now();
      }
    };
    const parts = {}, pixel = new Uint8Array(4);
    let walker;
    if (walk) route.walk = () => walker.held.add("up");
    for (const [name, pose] of Object.entries(route)) {
      if (name === "walk") {
        city.setCamera(route.turn(0));
        // Start by the bilingual plates on Gerrard Street, not a kilometre away at Westminster.
        walker = await city.explore("/avatars", "a", place === "gb/london" ? [51.51141, -0.13212] : undefined, 60);
        if (!walker) throw Error("Couldn't enter street mode.");
        await new Promise((r) => setTimeout(r, 2500));
      } else city.setCamera(pose(0));
      await settled();
      const times = [], counts = [], startAt = walker?.at.clone();
      if (!raf) queue = new Map();
      let before = await frame(), waits = 0;
      for (let i = -WARM; i < STEPS; i++) {
        m.draws = m.triangles = 0;
        const start = performance.now();
        if (walker) { if (i >= 0) pose(); }
        else city.setCamera(pose(Math.max(0, i) / STEPS));
        if (raf) {
          const now = await frame();
          if (m.draws) {
            if (i >= 0) times.push(now - before);
            before = now;
          }
        } else {
          const batch = queue;
          queue = new Map();
          clock += 1000 / 30;
          for (const draw of batch.values()) draw(clock);
          // Reading one pixel makes Chrome wait for this picture, not just queue the work.
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          if (i >= 0 && m.draws) times.push(performance.now() - start);
        }
        if (gl.isContextLost()) throw Error(`The graphics chip gave up: ${name} ${i}`);
        // The viewer leaves the last picture up while the chip takes in a photo, for 0.4 s at most, which is 12 steps here. So the same step comes again.
        if (!m.draws) {
          if (++waits > 40) throw Error(`Missing frame: ${name} ${i}`);
          await new Promise((r) => setTimeout(r, 20));
          i--;
          continue;
        }
        waits = 0;
        if (i >= 0) counts.push([m.draws, m.triangles]);
      }
      if (queue) { const batch = queue; queue = null; for (const draw of batch.values()) requestAnimationFrame(draw); }
      const mean = (k) => counts.reduce((n, c) => n + c[k], 0) / STEPS;
      parts[name] = { times, draws: mean(0), triangles: mean(1), counts, meters: walker?.at.distanceTo(startAt) };
    }
    const assets = performance.getEntriesByType("resource").filter((r) => /\/(street|signs|road-facts)\.json$/.test(r.name) && r.decodedBodySize && r.responseStatus === 200).map((r) => r.name.split("/").pop());
    return { opens, freeze, shapes, chip, parts, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], assets, plate: m.plate };
  }, { place, STEPS, WARM, raf, walk, night: Boolean(process.env.NIGHT) });
  await context.close();
  if (problems.length) throw Error(problems.join("; "));
  if (angle !== "swiftshader" && /swiftshader|llvmpipe/i.test(result.chip)) throw Error(`Software renderer: ${result.chip}`);
  return result;
}

export async function measure(places) {
  if (!places.length || ![runs, STEPS].every((n) => Number.isInteger(n) && n > 0) || !(visitSeconds > 0)) throw Error("Give a place and positive RUNS, STEPS and VISIT_SECONDS.");
  const odd = places.find((place) => !/^[a-z]{2}\/[a-z0-9-]+$/.test(place));
  if (odd) throw Error(`Not a place: ${odd}`);
  const { chromium } = await import("playwright-core");
  const servers = [];
  const rows = [], all = [], began = Date.now();
  let browser, proxy;
  try {
    for (const [, root] of sides) servers.push(await serve(root));
    proxy = await deadProxy();
    // Let RAF mode run faster than the screen.
    const args = [...fence(proxy.address().port, servers.map((s) => s.address().port)), `--use-angle=${angle}`, "--enable-gpu", "--ignore-gpu-blocklist", "--disable-frame-rate-limit", "--disable-gpu-vsync"];
    if (angle === "swiftshader") args.push("--enable-unsafe-swiftshader", "--disable-dev-shm-usage");
    browser = await chromium.launch({ chromiumSandbox: true, timeout: 60_000, channel: process.env.CHANNEL, executablePath: process.env.CHROMIUM, headless: !process.env.HEADED, args });
    for (const place of places) {
      const here = sides.map(([, root], i) => [root, i]).filter(([root]) => existsSync(join(root, "site/public/places", place, "place.json"))).map(([, i]) => i);
      if (!here.length) throw Error(`Not prepared: ${place}`);
      const seen = Object.fromEntries(here.map((i) => [sides[i][0], []]));
      // The first visit also compresses the files on the server. Leave it out of repeated tests.
      for (let run = runs > 1 ? -1 : 0; run < runs; run++) {
        // a b, then b a, so neither side always goes first on a computer that is warming up.
        const order = run % 2 ? here.toReversed() : here;
        for (const i of order) {
          const v = await within(visit(browser, `http://127.0.0.1:${servers[i].address().port}`, place), visitSeconds * 1000, `${place} ${sides[i][0]}`);
          if (run >= 0) seen[sides[i][0]].push(v);
          if (!countsOnly) console.error(place, sides[i][0], run + 1, Math.round(v.opens), Object.values(v.parts).map((p) => round(middle(p.times))));
        }
      }
      for (const side of Object.keys(seen)) {
        const visits = seen[side], opens = visits.map((v) => v.opens);
        const row = { place, side, chip: visits[0].chip, "shapes MB": round(middle(visits.map((v) => v.shapes)) / 1e6, 1) };
        if (!countsOnly) Object.assign(row, { "opens ms": Math.round(middle(opens)), "opens range %": round(spread(opens) * 100), "freeze ms": Math.round(middle(visits.map((v) => v.freeze))) });
        for (const part of Object.keys(visits[0].parts)) {
          const mids = visits.map((v) => middle(v.parts[part].times)), slow = visits.map((v) => percentile(v.parts[part].times, 0.95));
          const counts = new Set(visits.map((v) => JSON.stringify(v.parts[part].counts)));
          if (!countsOnly) Object.assign(row, { [`${part} ms`]: round(middle(mids)), [`${part} p95`]: round(middle(slow)), [`${part} range %`]: `${round(spread(mids) * 100)}/${round(spread(slow) * 100)}` });
          Object.assign(row, { [`${part} draws`]: round(middle(visits.map((v) => v.parts[part].draws))), [`${part} Mtri`]: round(middle(visits.map((v) => v.parts[part].triangles)) / 1e6), [`${part} count sets`]: counts.size });
        }
        rows.push(row);
        all.push({ place, side, visits: visits.map(({ parts, opens, freeze, ...v }) => ({
          ...v, ...(!countsOnly && { opens, freeze }),
          parts: Object.fromEntries(Object.entries(parts).map(([k, { times, ...p }]) => [k, countsOnly ? p : { middle: middle(times), p95: percentile(times, 0.95), p99: percentile(times, 0.99), ...p }])),
        })) });
      }
      if (here.length === 2 && !countsOnly) for (const part of Object.keys(seen.a[0].parts)) {
        const times = (side, q) => seen[side].map((v) => percentile(v.parts[part].times, q)), delta = (q) => paired(times("a", q), times("b", q));
        const pairs = delta(0.5);
        console.error(`${place} ${part}: paired change p50 ${round(middle(pairs) * 100)}%, p95 ${round(middle(delta(0.95)) * 100)}%; B faster in ${pairs.filter((x) => x < 0).length}/${runs}${slower(times("a", 0.5), times("b", 0.5)) ? ". B is slower" : ""}`);
      }
      if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify({ when: new Date().toISOString(), seconds: (Date.now() - began) / 1000, browser: browser.version(), phone, first, raf, countsOnly, runs, steps: STEPS, results: all }));
    }
  } finally {
    // A page that hangs can keep Chrome from closing. Leaving this program then stops it.
    if (browser) await within(browser.close(), 10_000, "Closing the browser").catch((e) => console.error(e.message));
    for (const server of servers) { server.close(); server.closeAllConnections(); }
    proxy?.close();
  }
  return { rows, results: all };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  measure(process.argv.slice(2)).then(({ rows }) => console.table(rows), (e) => { console.error(e); process.exitCode = 1; });
}
