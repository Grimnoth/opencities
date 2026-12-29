// Phatthalung, on a plain with steep limestone hills. Most of its houses are missing from OpenStreetMap. Bare ground from GEDTM30 keeps its streets even, but takes the tops off the hills, so those keep the world's usual heights.
import { GEDTM, townGround } from "../gedtm.mjs";
import { METERS } from "../geo.mjs";
import { worldHeights } from "../ground.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const STEEP = 1.3;

/** Ground heights inside a box of [south, west, north, east], as a function of latitude and longitude. */
export async function phatthalungGround([s, w, n, e], say = () => {}, ways = [], options) {
  const town = await townGround([s, w, n, e], say, ways, options);
  say("Reading the hills...");
  const lat0 = (s + n) / 2, lon0 = (w + e) / 2, kx = METERS * Math.cos((lat0 * Math.PI) / 180), half = Math.max(((n - s) / 2) * METERS, ((e - w) / 2) * kx) + 100, across = Math.round((2 * half) / 15) + 1, cell = (2 * half) / (across - 1);
  const up = await worldHeights([lat0, lon0], half, across);
  const at = (list, lat, lon) => {
    const x = Math.min(across - 1.001, Math.max(0, ((lon - lon0) * kx + half) / cell)), y = Math.min(across - 1.001, Math.max(0, (half - (lat - lat0) * METERS) / cell)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    return (list[j * across + i] * (1 - u) + list[j * across + i + 1] * u) * (1 - v) + (list[(j + 1) * across + i] * (1 - u) + list[(j + 1) * across + i + 1] * u) * v;
  };
  // The world's heights count trees and roofs as ground, so they only shape the hills above 60 m.
  const ground = (lat, lon) => { const z = at(up, lat, lon), low = town(lat, lon) ?? z; return Math.max(0, low + (z - low) * Math.min(1, Math.max(0, (z - 35) / 40))); };
  // Where the two meet, a hill would end in a wall. No slope gets steeper than STEEP, or the shadows of its trees shoot into the sky.
  const foot = Float32Array.from({ length: across * across }, (_, k) => ground(lat0 + (half - Math.floor(k / across) * cell) / METERS, lon0 + ((k % across) * cell - half) / kx));
  const spread = (from, to, step) => { for (let k = from; k !== to; k += step) for (const [i, j] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const x = (k % across) - i * step, y = Math.floor(k / across) - j * step; if (x >= 0 && x < across && y >= 0 && y < across) foot[k] = Math.max(foot[k], foot[y * across + x] - STEEP * cell * Math.hypot(i, j)); } };
  spread(0, across * across, 1); spread(across * across - 1, -1, -1);
  return (lat, lon) => { const own = ground(lat, lon), wide = at(foot, lat, lon); return own + (wide - own) * Math.min(1, Math.max(0, (wide - 12) / 10)); };
}

export default {
  box: [7.585, 100.043, 7.65, 100.109], ground: phatthalungGround, groundSource: GEDTM, outlines: overturePieces, houses: unmapped, mountains: true,
  greenery: { day: "S2B_MSIL2A_20260405T033539_R061_T47NPJ_20260405T072236", cover: "ESA_WorldCover_10m_2021_v200_N06E099", source: { name: "ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland, and where wild trees stand" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
