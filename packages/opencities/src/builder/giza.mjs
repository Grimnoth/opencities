// The ground of Giza: a flat river plain with the city on it, and the desert plateau with the pyramids, from GEDTM30.
import { boxOf, inside, METERS } from "./geo.mjs";
import { bareGround } from "./gedtm.mjs";

export const GIZA = [29.93, 31.09, 30.07, 31.235];

/** The river plain, in meters above the sea. It really lies between about 17 and 20 m. Drawn as one level, so its streets stay sharp. */
const PLAIN = 19;
/** Squares of the working grid in meters, and how far around a spot decides whether it belongs to the plain. */
const CELL = 30, AROUND = 300, FALLS = [27, 36];

/**
 * Level ground under each pyramid, as its middle, half its side and its height above the sea. The model holds the pyramids themselves, blurred: a hill of about 100 m under Khufu's and 118 m under Khafre's.
 * Khufu's stands about 60 m above the sea, and Khafre's 10 m higher (https://en.wikipedia.org/wiki/Giza_Plateau and https://en.wikipedia.org/wiki/Pyramid_of_Khafre, read December 27, 2026). Menkaure's is the model's own height around it. The Sphinx lies in a hollow cut down to the height of the plain.
 */
const LEVELS = [
  { name: "Khufu", at: [29.97917, 31.13421], half: 122, up: 60 },
  { name: "Khafre", at: [29.97599, 31.13074], half: 114, up: 70 },
  { name: "Menkaure", at: [29.97251, 31.12826], half: 60, up: 73 },
  { name: "the Sphinx", at: [29.97528, 31.1379], half: 44, deep: 16, up: 20 },
];
/** How far beyond a pyramid's side the model still holds part of it, in meters. */
const BLUR = 45;

const median = (list) => list.sort((a, b) => a - b)[list.length >> 1];
const ease = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };

/** Bare ground around Giza, as an answer for a latitude and longitude in meters above the sea. `raw` is the world model's own. */
export function gizaLevels(raw, [s, w, n, e] = GIZA) {
  const kx = METERS * Math.cos((s * Math.PI) / 180), across = Math.ceil(((e - w) * kx) / CELL) + 1, down = Math.ceil(((n - s) * METERS) / CELL) + 1;
  const spot = (i, j) => [n - (j * CELL) / METERS, w + (i * CELL) / kx], grid = Array.from({ length: across * down }, (_, k) => raw(...spot(k % across, Math.floor(k / across))) ?? PLAIN);
  // Offsets from a level's middle, in meters, and how far outside its square a spot is.
  const beside = ({ at: [a, b], half, deep = half }, [lat, lon]) => Math.hypot(Math.max(0, Math.abs(lon - b) * kx - half), Math.max(0, Math.abs(lat - a) * METERS - deep));
  const patch = (from, c, r, reach, pick) => { const near = []; for (let y = Math.max(0, r - reach); y <= Math.min(down - 1, r + reach); y++) for (let x = Math.max(0, c - reach); x <= Math.min(across - 1, c + reach); x++) if (Math.hypot(x - c, y - r) <= reach && from[y * across + x] !== null) near.push(from[y * across + x]); return near.length ? pick(near) : null; };
  const over = (from, reach, pick) => from.map((_, k) => patch(from, k % across, Math.floor(k / across), reach, pick));
  // The pyramids leave holes, which are filled from their edges inward.
  let open = grid.map((v, k) => (LEVELS.some((l) => beside(l, spot(k % across, Math.floor(k / across))) < BLUR) ? null : v));
  while (open.includes(null)) { const next = over(open, 1, (l) => l.reduce((a, b) => a + b, 0) / l.length); open = open.map((v, k) => v ?? next[k]); }
  const calm = over(over(open, 1, median), 1, (l) => l.reduce((a, b) => a + b, 0) / l.length), wide = over(open, Math.round(AROUND / CELL), median);
  // Only the desert rises. Dense quarters look like low hills in the model, so ground counts as high only where it joins the plateau in the southwest.
  const desert = new Uint8Array(across * down), line = [(down - 1) * across];
  desert[line[0]] = 1;
  for (const k of line) { const c = k % across; for (const [q, ok] of [[k - 1, c > 0], [k + 1, c < across - 1], [k - across, k >= across], [k + across, k < across * (down - 1)]]) if (ok && !desert[q] && wide[q] > FALLS[0]) { desert[q] = 1; line.push(q); } }
  const done = calm.map((v, k) => (desert[k] ? PLAIN + Math.max(0, v - PLAIN) * ease((wide[k] - FALLS[0]) / (FALLS[1] - FALLS[0])) : PLAIN));
  return (lat, lon) => {
    const x = ((lon - w) * kx) / CELL, y = ((n - lat) * METERS) / CELL, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    if (i < 0 || j < 0 || i >= across - 1 || j >= down - 1) return undefined;
    let z = (done[j * across + i] * (1 - u) + done[j * across + i + 1] * u) * (1 - v) + (done[(j + 1) * across + i] * (1 - u) + done[(j + 1) * across + i + 1] * u) * v;
    for (const l of LEVELS) { const d = beside(l, [lat, lon]); if (d < BLUR) z = l.up + (z - l.up) * ease(d / BLUR); }
    return z < PLAIN + 0.6 ? PLAIN : z;
  };
}

export const gizaGround = async (box, say = () => {}) => { say("Reading bare ground from GEDTM30..."); return gizaLevels(await bareGround([GIZA[0] - 0.005, GIZA[1] - 0.005, GIZA[2] + 0.005, GIZA[3] + 0.005])); };
