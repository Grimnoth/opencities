// The ground around Krabi, in Thailand. The world's heights come from space, 30 m apart, and blur the thinnest limestone towers away: the two of Khao Khanap Nam, about 100 m high, are 28 m there. This puts them back over those heights, and keeps the seabed at the sea.
import { METERS } from "./geo.mjs";
import { worldHeights } from "./ground.mjs";
import { woodsFrom } from "./landcover.mjs";

/** Each tower's middle, its height above the sea, and how far its flat top and its foot reach, in meters. */
export const TOWERS = [
  // The summit of the Tiger Cave Temple, 278 m up (https://en.wikipedia.org/wiki/Tiger_Cave_Temple, read December 26, 2026). The world's heights have that height 90 m further north, and 156 m here.
  { at: [8.12624, 98.92278], top: 278, flat: 42, foot: 150 },
  // Khao Khanap Nam, about 100 m high (https://th.wikipedia.org/wiki/เขาขนาบน้ำ, read December 26, 2026). The places are where the world's heights rise a little, which two openly licensed photos from the riverside confirm. The widths, and the lower height of the northern one, are estimated from the same photos. The northern one stands about 30 m west of its rise, so that it stays on the bank of the river as mapped.
  { at: [8.0803, 98.9204], top: 86, flat: 14, foot: 42 },
  { at: [8.0783, 98.92145], top: 100, flat: 16, foot: 52 },
  { at: [8.0782, 98.92105], top: 56, flat: 14, foot: 58 },
];

/** How high a tower stands at a distance from its middle: flat on top, then a wall that eases out at the foot. */
export const wall = ({ top, flat, foot }, far) => { const t = Math.min(1, Math.max(0, (far - flat) / (foot - flat))); return top * (1 - t * t * (3 - 2 * t)); };

/** Ground heights inside a box of [south, west, north, east], as a function of latitude and longitude. */
export async function krabiGround([s, w, n, e], say = () => {}) {
  say("Reading ground heights, and putting back the limestone towers they miss...");
  const lat0 = (s + n) / 2, lon0 = (w + e) / 2, kx = METERS * Math.cos((lat0 * Math.PI) / 180), half = ((n - s) / 2) * METERS + 100, across = Math.round((2 * half) / 15) + 1, cell = (2 * half) / (across - 1);
  const up = await worldHeights([lat0, lon0], half, across);
  return (lat, lon) => {
    const x = Math.min(across - 1.001, Math.max(0, ((lon - lon0) * kx + half) / cell)), y = Math.min(across - 1.001, Math.max(0, (half - (lat - lat0) * METERS) / cell)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const z = (up[j * across + i] * (1 - u) + up[j * across + i + 1] * u) * (1 - v) + (up[(j + 1) * across + i] * (1 - u) + up[(j + 1) * across + i + 1] * u) * v;
    return Math.max(0, z, ...TOWERS.map((t) => wall(t, Math.hypot((lon - t.at[1]) * kx, (lat - t.at[0]) * METERS))));
  };
}

/** The woods around Krabi, without the bare rock around the summit temple, where trees 12 m tall would hide its chedi. */
export const krabiWoods = (box, say, rock = () => false) => woodsFrom(box, say, (lat, lon) => rock(lat, lon) || Math.hypot((lat - TOWERS[0].at[0]) * METERS, (lon - TOWERS[0].at[1]) * METERS * Math.cos((lat * Math.PI) / 180)) < 75);
