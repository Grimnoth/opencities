/**
 * Moving water a few hands deep. It works out how high the water stands on a square of small cells that goes along with
 * whoever walks through it. Waves run at the speed that real ones have at that depth, the root of gravity times depth,
 * and they come back from the walls of the pool.
 */
const G = 9.8;
/** One step of the water, in seconds. More steps than `MOST` in one frame would only make a slow device slower. */
const STEP = 1 / 60, MOST = 3;
/** Cells along the edge of the square where waves die out, because the water goes on beyond it. */
const SOFT = 9;

export type Ripples = ReturnType<typeof ripplesOf>;

/** `depthAt` gives the depth of the water at a spot in meters, and 0 where there is none. */
export function ripplesOf(cells: number, cell: number, depthAt: (x: number, z: number) => number) {
  const n = cells, all = n * n, size = n * cell;
  let high = new Float32Array(all), pace = new Float32Array(all), foam = new Float32Array(all), deep = new Float32Array(all), left = 0, i0 = NaN, j0 = NaN, wet = false, stirred = 0;
  let spare = [new Float32Array(all), new Float32Array(all), new Float32Array(all), new Float32Array(all)];
  /** How much of a wave goes on at each distance from the edge of the square. */
  const keep = new Float32Array(all).map((_, k) => { const i = k % n, j = (k / n) | 0, edge = Math.min(i, j, n - 1 - i, n - 1 - j); return 1 - 0.35 * Math.max(0, 1 - edge / SOFT) ** 2; });
  const step = () => {
    const pull = (G * STEP) / (cell * cell), calm = Math.exp(-0.55 * STEP), fade = Math.exp(-1.5 * STEP);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, d = deep[k];
      if (!d) continue;
      const h = high[k];
      // A wall gives the wave back, as if the water beyond it stood just as high.
      const a = i && deep[k - 1] ? high[k - 1] : h, b = i < n - 1 && deep[k + 1] ? high[k + 1] : h, c = j && deep[k - n] ? high[k - n] : h, e = j < n - 1 && deep[k + n] ? high[k + n] : h;
      pace[k] = (pace[k] + pull * d * (a + b + c + e - 4 * h)) * calm * keep[k];
    }
    for (let k = 0; k < all; k++) if (deep[k]) {
      const most = deep[k] * 0.8;
      high[k] = Math.max(-most, Math.min(most, (high[k] + pace[k] * STEP) * keep[k]));
      foam[k] *= fade;
    }
  };
  /** Adds to a round patch of the water, soft at its edge. */
  const each = (x: number, z: number, r: number, add: (k: number, much: number) => void) => {
    if (!wet) return;
    const u = x / cell - i0, v = z / cell - j0, w = (r / cell) * 2;
    for (let j = Math.max(0, Math.floor(v - w)); j <= Math.min(n - 1, v + w); j++) for (let i = Math.max(0, Math.floor(u - w)); i <= Math.min(n - 1, u + w); i++) {
      const k = j * n + i;
      if (deep[k]) add(k, Math.exp(-(((i + 0.5 - u) ** 2 + (j + 0.5 - v) ** 2) / (r / cell) ** 2) * 1.6));
    }
  };
  return {
    cells: n, cell, size, get high() { return high; }, get foam() { return foam; }, get deep() { return deep; },
    /** The square's west and north edge, in meters. */
    get x() { return i0 * cell; }, get z() { return j0 * cell; },
    /** Whether any of the square is water, and whether it still moves. */
    get wet() { return wet; }, get moving() { return stirred > 0; },
    /** Puts the middle of the square near a spot. It moves by whole cells, so the waves in it stay where they are. */
    center(x: number, z: number) {
      const i1 = Math.round(x / cell - n / 2), j1 = Math.round(z / cell - n / 2);
      if (Number.isFinite(i0) && Math.abs(i1 - i0) < 6 && Math.abs(j1 - j0) < 6) return;
      const di = i1 - i0, dj = j1 - j0, [h, p, f, d] = spare;
      wet = false;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, a = i + di, b = j + dj;
        if (a >= 0 && b >= 0 && a < n && b < n) { const o = b * n + a; h[k] = high[o]; p[k] = pace[o]; f[k] = foam[o]; d[k] = deep[o]; }
        else { h[k] = p[k] = f[k] = 0; d[k] = depthAt((i1 + i + 0.5) * cell, (j1 + j + 0.5) * cell); }
        if (d[k]) wet = true;
      }
      spare = [high, pace, foam, deep];
      [high, pace, foam, deep] = [h, p, f, d];
      i0 = i1; j0 = j1;
    },
    /** Presses the water down (less than 0) or lifts it at a spot, in meters. What goes down in the middle comes up around it, so no water is lost. */
    push(x: number, z: number, r: number, much: number, white = 0) {
      stirred = 6;
      let sum = 0, area = 0;
      each(x, z, r, (_, m) => { sum += m; }); each(x, z, r * 1.7, (_, m) => { area += m; });
      if (!area) return;
      each(x, z, r, (k, m) => { high[k] += much * m; foam[k] = Math.min(1, foam[k] + white * m); });
      each(x, z, r * 1.7, (k, m) => { high[k] -= (much * m * sum) / area; });
    },
    /** Something `r` wide goes through the water from one spot to the next. It leaves room behind it and piles water up ahead. `deeper` is how deep a furrow it cuts, for something faster than the waves, which would close behind it unseen. */
    wade(x0: number, z0: number, x1: number, z1: number, r: number, much: number, white = 0, deeper = 0) {
      stirred = 6;
      // Every bit of the way adds its share, so the furrow is the same at any number of pictures a second.
      if (deeper) this.push((x0 + x1) / 2, (z0 + z1) / 2, r, (-deeper * Math.hypot(x1 - x0, z1 - z0)) / (2.8 * r));
      each(x0, z0, r, (k, m) => { high[k] -= much * m; });
      each(x1, z1, r, (k, m) => { high[k] += much * m; foam[k] = Math.min(1, foam[k] + white * m); });
    },
    /** How high the water stands above its calm level at a spot, in meters. */
    at(x: number, z: number) { const i = Math.floor(x / cell - i0), j = Math.floor(z / cell - j0); return i >= 0 && j >= 0 && i < n && j < n ? high[j * n + i] : 0; },
    /** Lets the water move on. Returns whether anything changed. */
    step(dt: number) {
      if (!wet || !stirred) { left = 0; return false; }
      left = Math.min(left + dt, MOST * STEP);
      let some = false;
      while (left >= STEP - 1e-6) { step(); left -= STEP; some = true; }
      stirred = Math.max(0, stirred - dt);
      return some;
    },
    /** Everything the picture needs of each cell: how the water leans east and south, its foam, and how much it bundles light on the floor. Values are half floats. */
    paint(to: Uint16Array, half: (v: number) => number) {
      const slope = 0.5 / cell, bend = 1 / (cell * cell), nothing = half(0);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, o = k * 4;
        if (!deep[k]) { to[o] = to[o + 1] = to[o + 2] = to[o + 3] = nothing; continue; }
        const h = high[k], a = i && deep[k - 1] ? high[k - 1] : h, b = i < n - 1 && deep[k + 1] ? high[k + 1] : h, c = j && deep[k - n] ? high[k - n] : h, e = j < n - 1 && deep[k + n] ? high[k + n] : h;
        to[o] = half((b - a) * slope); to[o + 1] = half((e - c) * slope); to[o + 2] = half(foam[k]); to[o + 3] = half((a + b + c + e - 4 * h) * bend * deep[k]);
      }
    },
  };
}
