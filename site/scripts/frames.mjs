// Times a fixed route, including the wait for the graphics chip. Not presented fps.
//   node site/scripts/frames.mjs fr/paris gb/london                   this checkout, after `npm run prepare-data -w site`
//   B=../other-checkout node site/scripts/frames.mjs fr/paris         this checkout against another one, taking turns
//   RUNS=7 PHONE=1 OUT=frames.json node site/scripts/frames.mjs fr/paris
//   WALK=1 also walks. Each checkout needs avatars/a.glb and avatars/clips/{idle,run,jump}.glb from the site in its own site/public.
//   NIGHT=1 takes the same route after dark.
//   ANGLE=swiftshader COUNTS=1 RUNS=1 STEPS=12 to count without painting. RAF=1 for the browser's own frame intervals.
//   ANGLE=vulkan CHROMIUM=/usr/bin/chromium on Asahi Linux. It stops unless Chrome's sandbox and the M2's graphics chip are in use.
//   VISIT_SECONDS=300 is how long one visit may take.
// It serves the finished files itself, compressed like the real site. Compare two versions on the same computer, never two computers.
// For untrusted builds use the isolated butter worker, not this CLI alone. Pages can fake their own numbers.
import { closeSync, constants, fstatSync, openSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { deadProxy, fence, isM2Vulkan, proveSandbox, within } from "./frame-sandbox.mjs";
import { middle, paired, percentile, round, spread } from "./frame-stats.mjs";

const here = fileURLToPath(new URL("../..", import.meta.url)), runs = Number(process.env.RUNS ?? 5), phone = Boolean(process.env.PHONE);
const sides = [["a", resolve(process.env.A ?? here)], ...(process.env.B ? [["b", resolve(process.env.B)]] : [])];
/** How many steps each part of the route takes, and how many at its start don't count. */
const STEPS = Number(process.env.STEPS ?? 120), WARM = Math.min(12, STEPS), walk = !!process.env.WALK, raf = !!process.env.RAF;
const angle = process.env.ANGLE ?? (process.platform === "darwin" ? "metal" : "default");
const countsOnly = !!process.env.COUNTS, visitSeconds = Number(process.env.VISIT_SECONDS ?? 300);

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
        body = plain(folder, path);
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
 * `part`, if given, hears the name of each timed part as its clock starts, and "" as it stops, with the time on this program's clock.
 */
async function visit(browser, site, place, part) {
  const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: false, ...(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } }) });
  const page = await context.newPage(), wire = await context.newCDPSession(page), problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => { if (/THREE.WebGLProgram|WebGL: INVALID|Street sign font:/.test(m.text())) problems.push(m.text()); });
  await page.addInitScript((skip) => {
    // London's map squares can fill the default list before the first street request.
    performance.setResourceTimingBufferSize(4000);
    const m = (window.measured = { triangles: 0, draws: 0, plate: false }), GL = WebGL2RenderingContext.prototype;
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
  const due = ["opens", "turn", "low", "across", ...(walk ? ["walk"] : [])].flatMap((name) => [name, ""]);
  let heard = 0, ahead, trip = Infinity;
  if (part) {
    wire.on("Runtime.bindingCalled", ({ name, payload }) => {
      // After a problem no part is judged, so a low chip can't turn it into a retry.
      if (name !== "timedPart" || problems.length) return;
      const now = performance.now(), [, mark, at] = /^(\w*) (\d+(?:\.\d+)?)$/.exec(payload) ?? [], when = Number(at) + ahead;
      // Nothing is heard before it happens. Chrome rounds its clock, so allow a millisecond.
      if (mark === undefined || mark !== due[heard] || !(when <= now + 1)) return problems.push(`A timed part came as "${payload.slice(0, 80)}", not "${due[heard]}" by ${now - ahead}`);
      heard++;
      part(mark, Math.min(when + (mark ? 0 : trip), now));
    });
    // Without this, Chrome tells this wire nothing. Playwright's own wire has it on for every page already.
    await wire.send("Runtime.enable");
    await wire.send("Runtime.addBinding", { name: "timedPart" });
  }
  await page.goto(`${site}/blank.html`);
  if (phone) await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  // Both clocks run steadily from a start of their own. The quickest of five answers says best how far apart they are.
  // The page looked at its clock at some moment during that answer. So a start is taken as early as it can have been, and an end as late.
  for (let i = 0; part && i < 5; i++) {
    const asked = performance.now(), there = await page.evaluate(() => performance.now()), took = performance.now() - asked;
    if (took < trip) { trip = took; ahead = asked - there; }
  }
  if (part && !(trip < 20)) throw Error(`The page's clock can't be compared: an answer took ${trip} ms`);
  const result = await page.evaluate(async ({ place, STEPS, WARM, raf, walk, night }) => {
    document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
    const tell = window.timedPart, mark = (name) => tell?.(`${name} ${performance.now()}`);
    delete window.timedPart;
    const { mountCity } = await import("/opencities.js"), m = window.measured;
    const request = requestAnimationFrame.bind(window), frame = () => new Promise(request);
    // During each timed pass the same amount of game time goes by, even on a slower chip.
    let queue = null, next = 0, clock = performance.now();
    const cancel = cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => queue ? (queue.set(--next, fn), next) : request(raf ? fn : () => fn(clock));
    window.cancelAnimationFrame = (id) => id < 0 ? queue?.delete(id) : cancel(id);
    mark("opens");
    const from = performance.now();
    const city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", trafficUrl: "/drive/traffic", onReady: done, onError: fail }));
    const opens = performance.now() - from;
    mark("");
    await city.complete?.();
    if (night) city.time("night");
    await new Promise((r) => setTimeout(r, 4000));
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
      const times = [], counts = [], startAt = walker?.at.clone();
      if (!raf) queue = new Map();
      let before = await frame();
      for (let i = -WARM; i < STEPS; i++) {
        if (i === 0) mark(name);
        m.draws = m.triangles = 0;
        const start = performance.now();
        if (walker) { if (i >= 0) pose(); }
        else city.setCamera(pose(Math.max(0, i) / STEPS));
        if (raf) {
          const now = await frame();
          if (i >= 0) times.push(now - before);
          before = now;
        } else {
          const batch = queue;
          queue = new Map();
          clock += 1000 / 30;
          for (const draw of batch.values()) draw(clock);
          // Reading one pixel makes Chrome wait for this picture, not just queue the work.
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          if (i >= 0) times.push(performance.now() - start);
        }
        if (!m.draws || gl.isContextLost()) throw Error(`Missing frame: ${name} ${i}`);
        if (i >= 0) counts.push([m.draws, m.triangles]);
      }
      mark("");
      if (queue) { const batch = queue; queue = null; for (const draw of batch.values()) requestAnimationFrame(draw); }
      const mean = (k) => counts.reduce((n, c) => n + c[k], 0) / STEPS;
      parts[name] = { times, draws: mean(0), triangles: mean(1), counts, meters: walker?.at.distanceTo(startAt) };
    }
    const assets = performance.getEntriesByType("resource").filter((r) => /\/(street|signs|road-facts)\.json$/.test(r.name) && r.decodedBodySize && r.responseStatus === 200).map((r) => r.name.split("/").pop());
    return { opens, chip, parts, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], assets, plate: m.plate };
  }, { place, STEPS, WARM, raf, walk, night: Boolean(process.env.NIGHT) });
  if (part) {
    // An answer on the same wire comes after every mark sent before it.
    await wire.send("Runtime.evaluate", { expression: "0" });
    if (!problems.length && heard !== due.length) throw Error(`Only ${heard} of ${due.length} starts and stops of timed parts came`);
  }
  await context.close();
  if (problems.length) throw Error(problems.join("; "));
  if (angle !== "swiftshader" && /swiftshader|llvmpipe/i.test(result.chip)) throw Error(`Software renderer: ${result.chip}`);
  if (angle === "vulkan" && !isM2Vulkan(result.chip)) throw Error(`Not the M2 through Vulkan: ${result.chip}`);
  return result;
}

/** With a schedule, each attempt gets its own browser, including warm-ups. Keep the servers and their gzip caches. */
export async function measure(places, capture, schedule) {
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
    if (angle === "vulkan") args.push("--enable-features=Vulkan");
    const launch = async () => {
      browser = await chromium.launch({ chromiumSandbox: true, timeout: 60_000, channel: process.env.CHANNEL, executablePath: process.env.CHROMIUM, headless: !process.env.HEADED, args });
      if (angle === "vulkan") await proveSandbox(browser);
    };
    if (!schedule) await launch();
    for (const place of places) {
      const seen = Object.fromEntries(sides.map(([side]) => [side, []]));
      // The first visit also compresses the files on the server. Leave it out of repeated tests.
      for (let run = runs > 1 ? -1 : 0; run < runs; run++) {
        // a b, then b a, so neither side always goes first on a computer that is warming up.
        const order = run % 2 ? [...sides.keys()].reverse() : [...sides.keys()];
        for (const i of order) {
          const go = (part) => within(visit(browser, `http://127.0.0.1:${servers[i].address().port}`, place, part), visitSeconds * 1000, `${place} ${sides[i][0]}`);
          const v = schedule ? await schedule(async (watch) => {
            await launch();
            try { return await watch(go, { name: `${place} ${sides[i][0]} ${run + 1}`, timed: run >= 0 }); }
            finally { await within(browser.close(), 10_000, "Closing the visit"); }
          }) : await go();
          if (run >= 0) seen[sides[i][0]].push(v);
          if (!countsOnly) console.error(place, sides[i][0], run + 1, Math.round(v.opens), Object.values(v.parts).map((p) => round(middle(p.times))));
        }
      }
      for (const [side] of sides) {
        const visits = seen[side], opens = visits.map((v) => v.opens);
        const row = { place, side, chip: visits[0].chip };
        if (!countsOnly) Object.assign(row, { "opens ms": Math.round(middle(opens)), "opens range %": round(spread(opens) * 100) });
        for (const part of Object.keys(visits[0].parts)) {
          const mids = visits.map((v) => middle(v.parts[part].times)), slow = visits.map((v) => percentile(v.parts[part].times, 0.95));
          const counts = new Set(visits.map((v) => JSON.stringify(v.parts[part].counts)));
          if (!countsOnly) Object.assign(row, { [`${part} ms`]: round(middle(mids)), [`${part} p95`]: round(middle(slow)), [`${part} range %`]: `${round(spread(mids) * 100)}/${round(spread(slow) * 100)}` });
          Object.assign(row, { [`${part} draws`]: round(middle(visits.map((v) => v.parts[part].draws))), [`${part} Mtri`]: round(middle(visits.map((v) => v.parts[part].triangles)) / 1e6), [`${part} count sets`]: counts.size });
        }
        rows.push(row);
        all.push({ place, side, visits: visits.map(({ parts, opens, ...v }) => ({
          ...v, opens: countsOnly ? undefined : opens,
          parts: Object.fromEntries(Object.entries(parts).map(([k, { times, ...p }]) => [k, countsOnly ? p : { middle: middle(times), p95: percentile(times, 0.95), p99: percentile(times, 0.99), ...p }])),
        })) });
      }
      if (sides.length === 2 && !countsOnly) for (const part of Object.keys(seen.a[0].parts)) {
        const times = (side, q) => seen[side].map((v) => percentile(v.parts[part].times, q)), delta = (q) => paired(times("a", q), times("b", q));
        const pairs = delta(0.5);
        console.error(`${place} ${part}: paired change p50 ${round(middle(pairs) * 100)}%, p95 ${round(middle(delta(0.95)) * 100)}%; B faster in ${pairs.filter((x) => x < 0).length}/${runs}`);
      }
      if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify({ when: new Date().toISOString(), seconds: (Date.now() - began) / 1000, browser: browser.version(), phone, raf, countsOnly, runs, steps: STEPS, results: all }));
    }
    if (capture) {
      if (schedule) await launch();
      await capture(browser, servers.map((server) => `http://127.0.0.1:${server.address().port}`));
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
