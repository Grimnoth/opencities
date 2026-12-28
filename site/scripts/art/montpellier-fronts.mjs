// Straightens the city's own street photos into flat pictures of house fronts, for montpellier.mjs.
// The photos are Montpellier Méditerranée Métropole's 360° pictures of 2021 on Panoramax (Licence Ouverte 2.0), which blurs faces and number plates.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const CACHE = new URL("../../../.cache/fronts/", import.meta.url).pathname, SEARCH = "https://api.panoramax.xyz/api/search", RAD = Math.PI / 180, EYE = 2.6;
mkdirSync(CACHE, { recursive: true });
async function kept(name, url) {
  const file = CACHE + name;
  if (!existsSync(file)) { const r = await fetch(url, { signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${url} answered ${r.status}`); writeFileSync(file, Buffer.from(await r.arrayBuffer())); }
  return readFileSync(file);
}

/** The city's photos within about 40 m of a spot. */
export async function photosNear(id, [lat, lon]) {
  const d = 0.0004, k = Math.cos(lat * RAD), { features } = JSON.parse(await kept(`${id}.json`, `${SEARCH}?limit=500&bbox=${[lon - d / k, lat - d, lon + d / k, lat + d].map((v) => v.toFixed(6))}`));
  return features.filter((f) => f.properties.license === "etalab-2.0" && f.providers?.some((p) => /^montpellier/i.test(p.name))).map((f) => ({ id: f.id, at: f.geometry.coordinates, turn: f.properties["view:azimuth"], url: f.assets.hd.href }));
}

/** One wall as a picture. `a` and `b` are its left and right ends as seen from the street, in meters east and north, `low` and `high` its heights above the street. */
export async function front(shot, cam, a, b, low, high, perMeter = 40) {
  const { data, info: { width: W, height: H } } = await sharp(await kept(`${shot.id}.jpg`, shot.url), { failOn: "none" }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const cut = (P, [yaw, pitch, roll]) => {
    const w = Math.round(long * P), h = Math.round((high - low) * P), o = Buffer.alloc(w * h * 3), [cp, sp, cr, sr] = [Math.cos(pitch * RAD), Math.sin(pitch * RAD), Math.cos(roll * RAD), Math.sin(roll * RAD)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = a[0] + ((b[0] - a[0]) * (x + 0.5)) / w - cam[0], n = a[1] + ((b[1] - a[1]) * (x + 0.5)) / w - cam[1], up = high - (y + 0.5) / P - EYE, t = Math.atan2(e, n) - (shot.turn + yaw) * RAD, r = Math.hypot(e, n);
      const X = r * Math.sin(t), Y = r * Math.cos(t) * cp - up * sp, Z = r * Math.cos(t) * sp + up * cp, X2 = X * cr - Z * sr, Z2 = X * sr + Z * cr;
      const u = Math.floor(((((Math.atan2(X2, Y) / (2 * Math.PI) + 0.5) % 1) + 1) % 1) * W), v = Math.max(0, Math.min(H - 1, Math.floor((0.5 - Math.atan2(Z2, Math.hypot(X2, Y)) / Math.PI) * H))), i = (v * W + u) * 3, k = (y * w + x) * 3;
      o[k] = data[i]; o[k + 1] = data[i + 1]; o[k + 2] = data[i + 2];
    }
    return { o, w, h };
  };
  // The camera's direction is only known roughly. Cornices and window frames line up in rows and columns when it is right.
  const score = (t) => { const { o, w, h } = cut(8, t), rows = new Float64Array(h), cols = new Float64Array(w); for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = (y * w + x) * 3 + 1; rows[y] += o[i] - o[i - w * 3]; cols[x] += o[i] - o[i - 3]; } return rows.reduce((s, v) => s + v * v, 0) / (w * w * h) + cols.reduce((s, v) => s + v * v, 0) / (h * h * w); };
  let best = [0, 0, 0], top = -1;
  const attempt = (t) => { const s = score(t); if (s > top) [top, best] = [s, t]; };
  for (let y = -30; y <= 30; y++) attempt([y, 0, 0]);
  for (const step of [1, 0.5, 0.25]) for (let again = 0; again < 4; again++) for (const i of [0, 1, 2]) for (const q of [-step, step]) { const t = [...best]; t[i] += q; if (Math.abs(t[1]) <= 4 && Math.abs(t[2]) <= 4) attempt(t); }
  const { o, w, h } = cut(perMeter, best);
  // The camera's height and distance are off by a little, so some sky can show over the cornice. The picture starts below it.
  let sky = 0;
  for (let y = 0; y < h * 0.4; y++) {
    let open = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 3, [r, g, b] = [o[i], o[i + 1], o[i + 2]]; if ((Math.min(r, g, b) > 236 || (b > r + 14 && b > 165)) && (x === 0 || Math.abs(g - o[i - 2]) < 14)) open++; }
    if (open > w * 0.5) sky = y + 1;
    // A wire or an aerial crosses the sky, but a cornice ends it.
    else if (y - sky > h * 0.02) break;
  }
  const whole = sharp(o, { raw: { width: w, height: h, channels: 3 } });
  return { best, top, sky: sky / h, picture: sky ? sharp(await whole.extract({ left: 0, top: sky, width: w, height: h - sky }).png().toBuffer()) : whole };
}

/** The long walls of an outline, each with the photo that looks at it most squarely. Meters east and north of `at`. */
export async function wallsOf(id, ring, at) {
  const kx = 111320 * Math.cos(at[0] * RAD), xy = ([lat, lon]) => [(lon - at[1]) * kx, (lat - at[0]) * 111320], r = ring.map(xy);
  if (Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.1) r.pop();
  if (r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) r.reverse();
  const middle = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]), shots = (await photosNear(id, [at[0] + middle[1] / 111320, at[1] + middle[0] / kx])).map((s) => ({ ...s, cam: xy([s.at[1], s.at[0]]) }));
  return r.flatMap((a, i) => {
    const b = r[(i + 1) % r.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], out = [u[1], -u[0]];
    if (long < 7 || long > 45) return [];
    const [best] = shots.map((s) => { const e = s.cam[0] - a[0], n = s.cam[1] - a[1]; return { s, far: e * out[0] + n * out[1], off: Math.abs(e * u[0] + n * u[1] - long / 2) }; }).filter((q) => q.far > 4 && q.far < 24 && q.off < 5 + long / 4).sort((p, q) => p.off + Math.abs(p.far - 12) - q.off - Math.abs(q.far - 12));
    return best ? [{ a, b, u, out, long, shot: best.s, spot: [at[0] + (a[1] + b[1]) / 2 / 111320, at[1] + (a[0] + b[0]) / 2 / kx] }] : [];
  });
}
