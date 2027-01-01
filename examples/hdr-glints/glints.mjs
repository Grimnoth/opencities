import * as T from "three";
import { buildingFragment, streetFragment } from "../../packages/opencities/src/engine/shaders.ts";

// Keep the color premultiplied: the browser supplies the uncovered fraction from the plate.
const highlight = /* glsl */ `
  uniform vec3 uGlints;
  vec4 highlight(vec4 base, float energy) {
    if (energy < 0.001) return base;
    float coverage = 1.0 - smoothstep(0.13, 1.08, energy);
    vec3 color = min(vec3(1.0), base.rgb + vec3(1.35, 1.16, 0.86) * energy);
    return vec4(color * coverage, coverage);
  }
`;

// Fail visibly if the engine no longer exposes the reflection we need.
function patch(shader, edits) {
  for (const [anchor, replacement] of edits) {
    if (!anchor.test(shader)) throw Error(`Missing glint shader hook: ${anchor}`);
    shader = shader.replace(anchor, replacement);
  }
  return highlight + shader;
}

const glass = patch(buildingFragment, [
  [/vec3 seen = vec3\(0\.0\);/, `$& float solar = 0.0;`],
  [/vec3 out2 = reflect[^;]+;/, `$&
    if (front && sun > 0.0) {
      vec3 ray = out2 - uDisc;
      float e = dot(ray, ray);
      solar = pane * open * (1.0 - uStorm) * (1.0 - uNight) * (1.13 * exp2(-1640.0 * e) + 0.27 * exp2(-315.0 * e));
    }`],
  [/gl_FragColor = vec4\(haze\(lit,[^;]+;/, `$&
    gl_FragColor = highlight(gl_FragColor, solar * uGlints.z);`],
]);

const wet = patch(streetFragment, [
  [/vec3 mirror\(/, `float roadSpark = 0.0;
  $&`],
  [/vec3 seen = blurred\(r\);/, `$&
    vec3 delta = r - uDisc;
    float e = dot(delta, delta);
    roadSpark = (1.0 - uNight) * (1.0 - uStorm) *
      (rain.y * (1.38 * exp2(-1030.0 * e) + 0.32 * exp2(-150.0 * e)) +
       damp * (0.48 * exp2(-340.0 * e) + 0.12 * exp2(-80.0 * e)));`],
  [/c \+= (uNight \* lamplight[^;]+);/, `{
      vec3 streak = $1;
      c += streak;
      roadSpark += streak.r * (1.6 + 0.8 * rain.y);
    }`],
  [/c \+= (reflectedLights[^;]+);/, `{
      vec3 reflected = $1;
      c += reflected;
      roadSpark += reflected.g * (0.75 + 1.25 * rain.y);
    }`],
  // Distance fade cannot share alpha with highlights. Dither only the far edge.
  [/gl_FragColor = vec4\(haze\(c, vDist, vPos\), 1\.0 - smoothstep\(210\.0, 270\.0, vDist\)\);/,
    `if (vDist > 210.0 && hash(gl_FragCoord.xy) < smoothstep(210.0, 270.0, vDist)) discard;
    gl_FragColor = highlight(vec4(haze(c, vDist, vPos), 1.0), roadSpark * uGlints.y);`],
]);

export function streetGlints(scene, gain) {
  const materials = new Set();
  scene.traverse(({ material }) => {
    if (material?.fragmentShader === buildingFragment || material?.fragmentShader === streetFragment) materials.add(material);
  });
  for (const material of materials) {
    material.uniforms.uGlints = gain;
    material.fragmentShader = material.fragmentShader === buildingFragment ? glass : wet;
    material.blending = T.NoBlending;
  }
}

// Detailed traffic arrives as one group, after the initial scene.
export function carGlints(scene, gain) {
  const cars = new Set();
  let halo;
  scene.traverse(({ material, geometry }) => {
    if (material?.uniforms?.uLamps && material.uniforms.uHalf) cars.add(material);
    if (geometry?.attributes.head && geometry.attributes.tail && geometry.attributes.corner) halo = material;
  });
  if (!cars.size || !halo) return false;
  for (const material of cars) {
    material.uniforms.uGlints = gain;
    material.fragmentShader = patch(material.fragmentShader, [
      [/gl_FragColor = vec4\(haze\(c, vDist, at\), 1\.0\);/, `
        vec3 delta = r - uDisc;
        float e = dot(delta, delta);
        float flash = spark * vOpen * within * (1.0 - uStorm) * (1.0 - uNight) *
          (1.44 * exp2(-475.0 * e) + 0.33 * exp2(-73.0 * e));
        if (part == 7.0) flash += front * night * (0.48 + 0.72 * facing);
        gl_FragColor = highlight(vec4(haze(c, vDist, at), 1.0), flash * uGlints.x);`],
    ]);
  }
  // Add the halo without filling in the headlight's alpha mask.
  halo.blending = T.CustomBlending;
  halo.blendSrc = T.SrcAlphaFactor;
  halo.blendDst = T.OneFactor;
  halo.blendSrcAlpha = T.ZeroFactor;
  halo.blendDstAlpha = T.OneFactor;
  return true;
}
