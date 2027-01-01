import * as THREE from "three";

const own = new THREE.Color();

/**
 * Makes the finished picture solid. Soft edges, such as those of leaves, leave their alpha in the canvas,
 * and the page behind the map would shine through them as pale specks, most of all at night.
 * One clear of only the alpha costs far less than blending every leaf, because leaves overlap many times.
 */
export function solid(renderer: THREE.WebGLRenderer) {
  const gl = renderer.getContext(), { color } = renderer.state.buffers;
  // three.js remembers the mask and the clear color, so change both through it and put both back.
  // Its own clear color comes from three.js, because asking WebGL can make the page wait for the graphics card.
  color.setMask(true);
  color.setClear(0, 0, 0, 1, false);
  gl.colorMask(false, false, false, true);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.colorMask(true, true, true, true);
  renderer.setClearColor(renderer.getClearColor(own), renderer.getClearAlpha());
}
