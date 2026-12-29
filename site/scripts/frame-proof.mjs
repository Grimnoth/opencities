// Shows that a change draws the same city: same static geometry bytes, same draw and triangle counts, and the same pictures
// once pixels that flicker on the base itself are masked. Nothing touches the disk, and the pages only run the origins' own files.
//   const { proof } = await import("./frame-proof.mjs"); await proof(browser, [baseOrigin, headOrigin], "gb/london")
// Each origin must serve /blank.html (as frames.mjs does) and /opencities.js, and be a secure context (127.0.0.1 is).

export const CALIBRATION = 12, LIMIT = 0.0005, SIZE = { width: 1200, height: 750 };
export const pictureTime = "2026-06-17T12:00:00.000Z";
export const VIEWS = [["opening", null], ["above", { distance: 2300, rise: 1.35 }]];

/** Runs in the page: fixed clock, seeded randomness, draw counts and a digest of every static buffer upload. */
export function install() {
  let seed = 12345;
  Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const m = (window.measured = { draws: 0, triangles: 0, bytes: 0, digests: [] }), GL = WebGL2RenderingContext.prototype;
  for (const [name, at, many] of [["drawElements", 1], ["drawArrays", 2], ["drawElementsInstanced", 1, 4], ["drawArraysInstanced", 2, 3]]) {
    const old = GL[name];
    GL[name] = function (...a) { m.draws++; m.triangles += (a[at] * (many ? a[many] : 1)) / 3; return old.apply(this, a); };
  }
  const old = GL.bufferData;
  GL.bufferData = function (target, data, usage, ...rest) {
    if (usage === this.STATIC_DRAW && data && typeof data !== "number") {
      const view = ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
      const kind = target === this.ELEMENT_ARRAY_BUFFER ? "i" : "a";
      m.bytes += view.byteLength;
      // digest() copies its input at call time, so later reuse of the array can't change the answer.
      m.digests.push(crypto.subtle.digest("SHA-256", view).then((d) => kind + view.byteLength + ":" + [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("")));
    }
    return old.call(this, target, data, usage, ...rest);
  };
}

/** Runs in the page: open the place, leave only our own frame stepping, and expose pose() and geometry(). */
export async function mount(place) {
  document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
  const { mountCity } = await import("/opencities.js"), m = window.measured;
  const request = requestAnimationFrame.bind(window), cancel = cancelAnimationFrame.bind(window);
  // The viewer starts from performance.now() and clamps negative deltas to zero.
  // A future timestamp can give the fine sky's first tile a 50 ms head start.
  let queue = null, next = 0, clock = 0;
  window.requestAnimationFrame = (fn) => (queue ? (queue.set(--next, fn), next) : request(() => fn(clock)));
  window.cancelAnimationFrame = (id) => (id < 0 ? queue?.delete(id) : cancel(id));
  const city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", trafficUrl: "/drive/traffic", onReady: done, onError: fail }));
  await city.complete?.();
  await new Promise((r) => setTimeout(r, 4000));
  const home = city.place.view ?? {}, at = home.at ?? city.place.center;
  const opening = { at, facing: home.facing ?? 0, rise: home.rise ?? 0.34, distance: home.distance ?? Math.min(2400, city.place.reach * 0.55) };
  queue = new Map();
  // Let the engine's last native callback schedule its successor in our queue.
  await new Promise(request);
  const step = (ms = 1000 / 30) => {
    const batch = queue;
    if (!batch.size) throw Error("Missing animation callback");
    queue = new Map();
    clock += ms;
    for (const draw of batch.values()) draw(clock);
  };
  // The photo and tree fades in detail.ts ease over time; capturing mid-fade differs between loads.
  for (let i = 0; i < 150; i++) step(50);
  window.__proof = {
    pose(extra, settle) {
      city.setCamera({ ...opening, ...extra });
      city.trains?.(90);
      for (let i = 0; i < settle; i++) step();
    },
    // Draws again at the frozen timestamp, so every frame of a pose sees the same animation time.
    repaint() {
      m.draws = m.triangles = 0;
      step(0);
      if (!m.draws) throw Error("Missing frame");
      return [m.draws, m.triangles];
    },
    async geometry() { return { bytes: m.bytes, digest: (await Promise.all(m.digests)).sort().join("\n") }; },
  };
}

async function digest(text) {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(text).digest("hex");
}

async function rgb(png) {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== SIZE.width || info.height !== SIZE.height) throw Error(`Picture is ${info.width}x${info.height}, not ${SIZE.width}x${SIZE.height}.`);
  return { data, pixels: info.width * info.height };
}

/** Pixels whose RGB differs, optionally ignoring those set in mask. */
export function differ(a, b, mask) {
  let n = 0;
  for (let p = 0, i = 0; i < a.length; p++, i += 3) {
    if ((a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) && !(mask && mask[p])) n++;
  }
  return n;
}

/** From the calibration frames: the pixels that ever differed from the first one, and the largest pairwise difference. */
export function calibrate(frames) {
  const mask = new Uint8Array(frames[0].length / 3);
  let max = 0;
  for (let i = 0; i < frames.length; i++) for (let j = i + 1; j < frames.length; j++) {
    max = Math.max(max, differ(frames[i], frames[j]));
    if (i === 0) for (let p = 0, k = 0; p < mask.length; p++, k += 3) if (frames[0][k] !== frames[j][k] || frames[0][k + 1] !== frames[j][k + 1] || frames[0][k + 2] !== frames[j][k + 2]) mask[p] = 1;
  }
  return { mask, max, size: mask.reduce((n, v) => n + v, 0) };
}

/** Raw drift may not exceed the base's own; whatever lies outside the mask must stay under the limit. */
export const passes = (v) => v.masked <= v.pixels * LIMIT && (v.raw <= v.pixels * LIMIT || v.raw <= v.max);

async function visit(browser, origin, place, frames, open) {
  const { page, close } = await open(browser, origin);
  const problems = [];
  try {
    page.on("pageerror", (e) => problems.push(e.message));
    // Shop hours use Date, independently of the animation timestamps we step below.
    await page.clock.setFixedTime(new Date(pictureTime));
    await page.goto(`${origin}/blank.html`);
    await page.evaluate(install);
    await page.evaluate(mount, place);
    const counts = [], shots = [];
    let stable = true;
    for (const [, extra] of VIEWS) {
      const list = [];
      await page.evaluate(([e, s]) => window.__proof.pose(e, s), [extra, 6]);
      let first;
      for (let i = 0; i < frames; i++) {
        const c = await page.evaluate(() => window.__proof.repaint());
        first ??= c;
        if (!same(c, first)) stable = false;
        list.push(await rgb(await page.screenshot({ type: "png" })));
      }
      counts.push(first);
      shots.push(list);
    }
    const geometry = await page.evaluate(() => window.__proof.geometry());
    if (problems.length) throw Error(problems.join("; "));
    return { counts, stable, shots, bytes: geometry.bytes, digest: await digest(geometry.digest) };
  } finally { await close(); }
}

const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

/**
 * sites = [baseOrigin, headOrigin]. options.open(browser, origin) is required and returns { page, close } from the caller's sandboxed context
 * (viewport exactly SIZE, device scale factor 1).
 * Order: twelve base frames per view, then a fresh base page (control) and a fresh head page.
 */
export async function proof(browser, sites, place, options = {}) {
  if (typeof options.open !== "function") throw Error("Give options.open, the sandboxed context helper.");
  const [base, head] = sites;
  const a = await visit(browser, base, place, CALIBRATION, options.open);
  const control = await visit(browser, base, place, 1, options.open);
  const b = await visit(browser, head, place, 1, options.open);
  await options.preview?.(a.shots[0][0].data, b.shots[0][0].data);
  const views = VIEWS.map(([name], v) => {
    const first = a.shots[v][0], { mask, max, size } = calibrate(a.shots[v].map((s) => s.data));
    const score = (s) => ({ raw: differ(first.data, s.data), masked: differ(first.data, s.data, mask) });
    const c = score(control.shots[v][0]), h = score(b.shots[v][0]);
    return { name, raw: h.raw, masked: h.masked, controlRaw: c.raw, controlMasked: c.masked, max, mask: size, pixels: first.pixels };
  });
  return { ...verdict(a, control, b, views), pictureTime };
}

/** Every check applies to the head page and to the fresh base control alike. */
export function verdict(a, control, b, views) {
  const sameGeo = (x) => a.bytes > 0 && x.bytes === a.bytes && x.digest === a.digest;
  return {
    sameGeometry: sameGeo(control) && sameGeo(b),
    sameCounts: [a, control, b].every((v) => v.stable) && same(a.counts, control.counts) && same(a.counts, b.counts),
    samePictures: views.every((v) => passes(v) && passes({ ...v, raw: v.controlRaw, masked: v.controlMasked })),
    bytes: a.bytes,
    views,
  };
}
