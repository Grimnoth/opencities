// The ground of Kurlandzki Boulevard in Kraków, between Piłsudski Bridge and the Father Bernatek Footbridge, in a frame that lies along the river: x downstream, y away from the water.
// Heights were read in GUGiK's open surface model (0.5 m), every 8 m along the bank, and the edges of walk, lawn and walls in GUGiK's open aerial photo.
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { along } from "./tools.mjs";

const { PI, cos, sin, min, max } = Math, coarse = groundAt("pl/krakow");
export const SPOT = [567700, 242573], TURN = 32.7;
const a = (TURN * PI) / 180;
export const grid = (x, y) => [SPOT[0] + x * cos(a) - y * sin(a), SPOT[1] + x * sin(a) + y * cos(a)], lonLat = (x, y) => fromGrid(...grid(x, y));
/** The map's own ground, which bends only every 32 m. */
export const map = (x, y) => coarse(...grid(x, y));
/** Lines along the bank: the quay's edge, both sides of the walk, the foot and top of the lower wall, the same of the upper wall, the pavement's edge, and the street's side. */
export const Y = [-19.6, -18, -11.5, 0.3, 0.5, 6.4, 6.6, 9.2, 12.3], X = Array.from({ length: 35 }, (_, i) => -108 + i * 7);
/** The cobbled ramp between the two walls. It climbs from the bridge to the street and goes down again. */
export const ramp = (x) => along([[-98, 200.45], [-82, 200.5], [-74, 200.9], [-66, 201.2], [-50, 202], [-34, 202.7], [-18, 203.6], [-2, 204.3], [10, 204.6], [22, 204.6], [38, 204.1], [54, 203.4], [70, 202.7], [86, 201.9], [102, 201], [118, 200.45]], x);
/** The street behind the upper wall. The map's street lies 1 to 3 m lower than the real one, so where the difference is larger the wall ends lower. */
const real = (x) => along([[-98, 207], [-82, 206.6], [-66, 206], [-50, 205.7], [-34, 205.2], [-18, 205], [6, 204.6], [30, 204.6], [46, 205.1], [62, 205.9], [78, 206.4], [94, 206.6], [130, 206.3]], x);
export const street = (x) => max(min(real(x), map(x, 12.3) + 1.6), ramp(x));
/** How far the bank follows the measured heights: at its two ends it runs into the map's own ground. */
export const share = (x) => min(1, max(0, (x + 108) / 10), max(0, (130 - x) / 14));
/** The height of the ground where the lines in X and Y cross. */
export const height = (x, j) => { const own = map(x, Y[j]) - 0.05; if (j === 8) return own; const h = [200.15, 200.2, 200.3, 200.55, ramp(x), ramp(x), street(x), street(x)][j], k = share(x); return own + (h - own) * k; };
/** The height anywhere on it. */
export const level = (x, y) => { let i = 0, j = 0; while (i < X.length - 2 && x > X[i + 1]) i++; while (j < Y.length - 2 && y > Y[j + 1]) j++; const u = (x - X[i]) / (X[i + 1] - X[i]), v = (y - Y[j]) / (Y[j + 1] - Y[j]), m = (p, q, t) => p + (q - p) * t; return m(m(height(X[i], j), height(X[i + 1], j), u), m(height(X[i], j + 1), height(X[i + 1], j + 1), u), v); };
