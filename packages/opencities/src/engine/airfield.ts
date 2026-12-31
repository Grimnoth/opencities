import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { fog } from "./shaders.ts";

/** Pavement and markings in drawing order. Each color starts a run of convex
 * patches. Each patch gives a count, then east and north in centimeters,
 * as differences from the previous corner of that color run. */
export type Airfield = [rgb: number, ...patches: number[]][];

/** The drawing is cut at terrain edges offline. Sampling each corner here
 * keeps the whole surface on its triangle, even at walking distance. */
export function airfieldGeometry(layers: Airfield, ground: Ground) {
  const position: number[] = [], color: number[] = [], index: number[] = [];
  for (const layer of layers) {
    const rgb = layer[0], red = rgb >> 16, green = (rgb >> 8) & 255, blue = rgb & 255;
    let east = 0, north = 0;
    for (let i = 1; i < layer.length;) {
      const count = layer[i++], first = position.length / 3;
      if (!Number.isInteger(count) || count < 3 || i + 2 * count > layer.length) throw new Error("Invalid airfield patch");
      for (let k = 0; k < count; k++) {
        const x = (east += layer[i++]) / 100, z = -(north += layer[i++]) / 100;
        position.push(x, ground(x, z) + 0.035, z);
        color.push(red, green, blue);
        if (k >= 2) index.push(first, first + k - 1, first + k);
      }
    }
  }
  return new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
    .setAttribute("aPaint", new THREE.Uint8BufferAttribute(color, 3, true))
    .setIndex(index);
}

/** One draw. Later markings cover the pavement without writing depth
 * between layers. Buildings and vehicles still hide the surface. */
export function airfield(layers: Airfield, ground: Ground, uniforms: Record<string, THREE.IUniform>) {
  const mesh = new THREE.Mesh(airfieldGeometry(layers, ground), new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute vec3 aPaint;
      varying vec3 vPaint;
      varying float vDist;
      varying vec3 vPos;
      void main() {
        vPaint = aPaint;
        vPos = (modelMatrix * vec4(position, 1.0)).xyz;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${fog}
      varying vec3 vPaint;
      varying float vDist;
      varying vec3 vPos;
      void main() {
        vec3 c = mix(vPaint, vec3(0.9, 0.92, 0.95), frostAt(vPos.y) * 0.6) * uGround;
        gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
      }`,
  }));
  mesh.renderOrder = 7;
  return mesh;
}
