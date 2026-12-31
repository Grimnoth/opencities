import * as THREE from "three";

/** How many squares there are on each side of the picture. */
const SIDE = 256;
/** Land this many meters high, this close to the water, makes a sea cliff. A beach or a low shore with houses stays below it. */
const HIGH = 45, NEAR = 100;

/** How high the land rises around each spot of a map, from 0 at the water to 1 at a sea cliff or higher. The first row is the north. */
export function sheer(up: ArrayLike<number>, across: number, half: number) {
  const top = new Float32Array(SIDE * SIDE), out = new Uint8Array(SIDE * SIDE), square = (i: number) => Math.min(SIDE - 1, Math.floor((i / (across - 1)) * SIDE));
  // A map with fewer heights than squares fills all the squares around each height.
  const more = Math.ceil(SIDE / (across - 1)) - 1;
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) {
    const h = up[j * across + i];
    for (let y = square(j); y <= Math.min(SIDE - 1, square(j) + more); y++) for (let x = square(i); x <= Math.min(SIDE - 1, square(i) + more); x++) if (h > top[y * SIDE + x]) top[y * SIDE + x] = h;
  }
  const reach = Math.max(1, Math.round((NEAR * SIDE) / (2 * half)));
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    let most = 0;
    for (let b = Math.max(0, y - reach); b <= Math.min(SIDE - 1, y + reach); b++) for (let a = Math.max(0, x - reach); a <= Math.min(SIDE - 1, x + reach); a++) most = Math.max(most, top[b * SIDE + a]);
    out[y * SIDE + x] = Math.round(255 * Math.min(1, most / HIGH));
  }
  return out;
}

/** The same as a picture for the ground's shader. */
export function sheerPicture(up: ArrayLike<number>, across: number, half: number) {
  const picture = new THREE.DataTexture(sheer(up, across, half), SIDE, SIDE, THREE.RedFormat);
  picture.minFilter = picture.magFilter = THREE.LinearFilter;
  picture.needsUpdate = true;
  return picture;
}
