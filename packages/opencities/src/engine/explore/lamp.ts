import * as THREE from "three";
import type { buildLight } from "../light.ts";
import type { Under } from "../tunnel-light.ts";

/** The light on people and what they ride. The city has its own. There is one for everybody, because every light falls on everything around it. */
export function lampOf(light: ReturnType<typeof buildLight>["uniforms"]) {
  const group = new THREE.Group(), sky = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), shade = new THREE.Vector3(), beam = new THREE.Vector3();
  group.add(sky, sun, sun.target);
  const off = () => { sky.intensity = sun.intensity = 0; };
  return {
    group,
    /** No light, while nobody is there. It stays in the scene. */
    off,
    /** The car reflects its surroundings too, so it needs less light from above and more from the sun. */
    step(car: boolean, /** Where they are, for a place with tunnels. */ here?: Under) {
      const day = here?.day ?? 1, n = light.uNight.value * day, s = shade.copy(light.uShade.value).multiplyScalar(day), b = beam.copy(light.uBeam.value).multiplyScalar(day);
      if (car) {
        sky.color.setRGB(s.x * 0.66 + n * 0.12, s.y * 0.74 + n * 0.11, s.z * 0.85 + n * 0.1); sky.groundColor.setRGB(s.x * 0.47 + n * 0.3, s.y * 0.44 + n * 0.22, s.z * 0.42 + n * 0.14); sky.intensity = 1.7;
        sun.intensity = 2.6;
      } else {
        sky.color.setRGB(s.x * 0.68 + n * 0.3, s.y * 0.71 + n * 0.24, s.z * 0.77 + n * 0.12);
        // After dark, the light from streets and shops comes from below.
        sky.groundColor.setRGB(s.x * 0.44 + n * 0.45, s.y * 0.45 + n * 0.32, s.z * 0.48 + n * 0.2);
        sky.intensity = Math.PI;
        sun.intensity = Math.PI * 0.32;
      }
      // Under the lamps of a tunnel, light comes from the ceiling at any hour.
      if (here?.tube) { const t = here.tube.tint, much = (1 - day) * 0.95; sky.color.r += t.r * much; sky.color.g += t.g * much; sky.color.b += t.b * much; sky.groundColor.r += t.r * much * 0.3; sky.groundColor.g += t.g * much * 0.3; sky.groundColor.b += t.b * much * 0.3; }
      sun.color.setRGB(b.x, b.y, b.z);
      sun.position.copy(light.uSun.value);
    },
    dispose() { group.removeFromParent(); sky.dispose(); sun.dispose(); },
  };
}
