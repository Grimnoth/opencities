import * as THREE from "three";

/** How many random numbers there are on each side. The pattern repeats after that many. */
const SIDE = 256;
let picture: THREE.DataTexture | undefined;

/** Random numbers for the noise in the ground's shaders. The graphics chip blends between them by itself. Every map shares one picture of 64 KB, and it is the same on every visit. */
export function grains() {
  if (!picture) {
    const data = new Uint8Array(SIDE * SIDE);
    let n = 20261230;
    for (let i = 0; i < data.length; i++) {
      n = (n + 0x6d2b79f5) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      data[i] = (t ^ (t >>> 14)) >>> 24;
    }
    picture = new THREE.DataTexture(data, SIDE, SIDE, THREE.RedFormat);
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
    picture.minFilter = picture.magFilter = THREE.LinearFilter;
    picture.needsUpdate = true;
  }
  return { defines: { GRAINS: `${SIDE}.0` }, uniforms: { uGrains: { value: picture } } };
}
