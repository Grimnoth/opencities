// Two flights from Elizabeth Street. The bottom follows the street's
// crossfall and the landing meets the foot of the cathedral's west door.
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";

export const front = -33.46, crest = -29.98, landing = 0.115;
export const atChurch = [-27.468664, 153.02894], churchAngle = -48.8;
export function walkChurch(place) {
  const [x, y] = place.flat(atChurch), a = churchAngle * Math.PI / 180;
  const foot = Math.round(10 * groundFrom(place.scene.hills)([x * 2, y * 2])) / 10;
  const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.cos(a) * v + Math.sin(a) * u];
  const level = (u, v) => place.up(...at(u, v));
  const hold = (start, end, v, r, height) => place.hold({ at }, start, end, v, r, u => height(u) - level(u, v));
  for (let i = 0; i <= 16; i++) {
    const v = -18.84 + i * 2.3, low = level(front, v) + 0.14;
    const to = Math.abs(v) < 8.8 ? -25.86 : -9.74;
    hold(front, to, v, 1.8, u => u < crest ? low + (foot + landing - low) * (u - front) / (crest - front) :
      Math.max(level(u, v) + 0.1, foot + landing - (u - crest) * 0.014));
  }
  hold(-26.08, -24.98, 0, 3.12, u => foot + landing + (u + 26.08) * 0.34);
}
