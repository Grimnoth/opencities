import * as THREE from "three";
import { picture } from "./detail.ts";

/** All ordinary buildings in a view share one texture. Keep its pixels for context restoration. */
export function buildingSurfaces() {
  const map = { value: null as THREE.Texture | null }, ready = { value: false };
  let closed = false;
  const release = (texture: THREE.Texture) => {
    texture.dispose();
    if (typeof ImageBitmap === "function" && texture.image instanceof ImageBitmap) texture.image.close();
  };
  return {
    uniforms: { uSurfaces: map, uSurfacesReady: ready },
    async load(base: string, wake: () => void) {
      let texture: THREE.Texture;
      try {
        texture = await picture(`${base}/surfaces.webp`);
      } catch (error) {
        if (!closed) console.warn("Using procedural building surfaces", error);
        return;
      }
      if (closed) return release(texture);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      map.value = texture;
      ready.value = true;
      wake();
    },
    dispose() {
      closed = true;
      if (map.value) release(map.value);
      map.value = null;
      ready.value = false;
    },
  };
}
