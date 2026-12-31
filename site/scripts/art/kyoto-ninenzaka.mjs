// The stone slabs and steps of Ninenzaka, a lane of old shops below Kiyomizu-dera in Kyoto.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/kyoto-ninenzaka.mjs
// Drawn after openly licensed photos, listed in places/jp/kyoto/SOURCES.md.
import { along, paver } from "./paving.mjs";
import { picture, ribbon, roll, wrap } from "./ribbon.mjs";

const place = paver("places/jp/kyoto", "kyoto-ninenzaka.mjs"), HALF = 2.5, SLABS = 2.05, UP = 0.08, LONG = 7.6, ROW = 0.38, STEPS = 17;
// OpenStreetMap's line, from the north to the foot of the steps, and up them.
const line = along([[1660, -415.5], [1660.7, -428.9], [1661.2, -438.4], [1667.9, -459.9], [1669.2, -467.4], [1670.1, -475], [1671.4, -489.6], [1672.6, -511.7], [1673.4, -538.6]]), stairs = along([[1673.4, -538.6], [1672.7, -544.4], [1671.9, -547.4], [1669.9, -554.1]]);

// Where a street meets the lane or the top of the steps, its sidewalk lies up to 19 cm over the ground. The stones rise over that, gently: at the side street 60 m from the north, and before the foot of the steps, which all lie that much higher.
const RISE = 0.2, soft = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); }, lift = (y) => 0.16 * Math.min(soft((-456 - y) / 10), soft((y + 497) / 10)) + RISE * soft((-524 - y) / 13);

/** The joints across one row of slabs, 45 to 95 cm apart. The same for the same row, and with an end at both sides. */
const joints = Array.from({ length: 20 }, (_, row) => { const out = [0]; for (let k = 0; out.at(-1) < 2 * SLABS - 0.5; k++) out.push(out.at(-1) + 0.45 + 0.5 * roll(row * 3 + 1, k + 2)); return [...out.slice(0, -1), 2 * SLABS]; });
function color(s, v) {
  const u = v - HALF, off = Math.abs(u), grain = 0.9 + 0.2 * roll(Math.floor(s * 130), Math.floor(v * 130));
  // A curb of long stones on both sides, and a strip of dark gravel concrete between it and the houses.
  if (off > SLABS + 0.16) return [104, 103, 100].map((c) => c * grain);
  if (off > SLABS) return [160, 158, 152].map((c) => c * (off < SLABS + 0.012 || wrap(s, 0.95) < 0.014 ? 0.6 : grain));
  const row = Math.floor(s / ROW) % 20, at = u + SLABS, one = joints[row].findIndex((e) => e > at), near = Math.min(at - joints[row][one - 1], joints[row][one] - at, wrap(s, ROW), ROW - wrap(s, ROW));
  const tone = 0.82 + 0.3 * roll(row + 7, one * 5), warm = 6 * roll(one, row + 31);
  return [146 + warm, 144 + warm / 2, 140].map((c) => c * (near < 0.008 ? 0.55 : near < 0.02 ? 0.88 * tone : tone * grain));
}
const look = await picture({ long: LONG, wide: 2 * HALF, pixels: [1024, 672], color });
await place.model({
  at: line.at(75, 0), id: "ninenzaka", name: "Ninenzaka", building: "w338983388",
  notes: "The lane of Ninenzaka, about 125 m of granite slabs with a curb on both sides, and its stone steps. The look is from openly licensed photos. The size of the slabs, 38 cm by 45 to 95 cm, and the width of the lane are estimated from people in them. No source gives the number of steps: 17 is a guess, and each is only 8 cm high, as the map's ground rises just 1.4 m there. Left out: gutters, manhole covers, lamps and the shops' own steps.",
}, (to) => {
  ribbon({ ...to, put: (x, y, h) => to.put(x, y, h + lift(y)) }, line, look, { from: 0, to: line.long, u0: -HALF, u1: HALF, up: UP, across: 2, edge: "stone #8d8b86", plain: "stone #8f8d88" });
  const deep = stairs.long / STEPS, { near, far, put } = to, ground = (s, u) => place.up(...stairs.at(s, u)), tread = (i) => Math.max(...[-1, 0, 1].map((k) => ground((i + 1) * deep, k * HALF))) + 0.04 + RISE, at = (s, u, top) => put(...stairs.at(s, u), top - ground(s, u));
  for (let i = 0; i < STEPS; i++) {
    const [a, b] = [i * deep, (i + 1) * deep], top = tread(i), below = i ? tread(i - 1) : ground(0, 0) + UP + RISE - 0.02, face = (stone, p, q, r, t) => { near.tri(stone, p, q, r); near.tri(stone, p, r, t); };
    for (let k = 0; k < 4; k++) {
      const [u, v] = [k, k + 1].map((n) => -HALF + (n * HALF) / 2), stone = ["stone #9a9892", "stone #918f8a", "stone #a19f98"][Math.floor(3 * roll(i, k))];
      face(stone, at(a, u, top), at(a, v, top), at(b, v, top), at(b, u, top));
      face("stone #7c7a75", at(a, u, below), at(a, v, below), at(a, v, top), at(a, u, top));
    }
    for (const [u, turn] of [[-HALF, 1], [HALF, 0]]) { const [p, q, r, t] = [at(a, u, top), at(b, u, top), at(b, u, ground(b, u) - 0.05), at(a, u, ground(a, u) - 0.05)]; if (turn) face("stone #7c7a75", p, q, r, t); else face("stone #7c7a75", q, p, t, r); }
    far.tri("stone #8f8d88", at(a, -HALF, top + 0.06), at(a, HALF, top + 0.06), at(b, HALF, top + 0.06)); far.tri("stone #8f8d88", at(a, -HALF, top + 0.06), at(b, HALF, top + 0.06), at(b, -HALF, top + 0.06));
  }
});
// The lane tilts sideways, up to 28 cm from its middle to its edge. Strips that run across it, one behind the other, follow that. One along it would let shoes sink on the high side.
for (let i = 0; i <= 100; i++) {
  const s = ((line.long - 1) * i) / 100, steep = Math.abs(place.up(...line.at(s + 1, 0)) - place.up(...line.at(s - 1, 0))) / 2;
  place.hold({ at: (u) => line.at(s, u) }, -HALF + 0.4, HALF - 0.4, 0, 1.8, UP + 0.02 - 1.2 * steep + lift(line.at(s, 0)[1]));
}
// Each step is level from side to side, and lies this high over the middle of the map's slope, give or take half a step.
place.hold(stairs, 1, stairs.long - 1, 0, HALF, 0.15 + RISE);
place.finish("Paving and steps of Ninenzaka");
