import * as THREE from "three";
import type { Time } from "./light.ts";

/** The color of the air in each direction, for the haze and for the sky where they meet. Needs uHorizon, uGlare and uDisc. */
export const horizon = /* glsl */ `
  uniform sampler2D uDome;
  /** How far the drawn sky shows: 0 before it has loaded, and in a storm. */
  uniform float uAir;
  vec3 film(vec3 x) {
    vec3 c = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
    return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  }
  vec3 airAt(vec3 d) {
    // The lowest row of the drawn sky is the horizon all around, without clouds. By night and with a low sun, the city's own color leads.
    vec3 c = uHorizon;
    float high = smoothstep(.08, .35, uDisc.y);
    if (uAir > 0.) c = mix(c, film(textureLod(uDome, vec2(atan(d.z, d.x) * .15915494 + .5, 0.), 0.).rgb * .74), mix(.25, .6, high * (1. - min(uNight * 4., 1.))) * uAir);
    // Air glows most where someone looks toward the sun, and a low sun leaves it orange.
    return c + (1. - min(c, 1.)) * uGlare * mix(uHorizon, vec3(1.), high) * pow(max(dot(d, uDisc), 0.), 6.) * mix(.25, .45, high) * uAir;
  }
`;

/** Comes after `horizon`. */
export const dome = /* glsl */ `
  uniform sampler2D uNextDome;
  uniform float uBlend;
  uniform mat3 uEquator;
  float grain(vec2 p) {
    vec3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float mist(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f *= f * (3. - 2. * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x),
               mix(grain(i + vec2(0, 1)), grain(i + 1.), f.x), f.y);
  }
  vec3 drawnSky(vec3 d, vec3 gradient, vec3 stars, float sun, float dusk) {
    vec2 at = vec2(atan(d.z, d.x) * .15915494 + .5, sqrt(asin(clamp(d.y, 0., 1.)) * .63661977));
    vec4 sky = mix(textureLod(uDome, at, 0.), textureLod(uNextDome, at, 0.), uBlend);
    float veil = sky.a;
    if (sun > .9) {
      float a = degrees(acos(min(sun, 1.)));
      float disc = 1. - smoothstep(.34, .42, a);
      float halo = .04 / (a * a + .5) * (1. - smoothstep(5., 30., a));
      sky.rgb += uGlare * (1. - uNight) * 100. * veil * (disc + halo);
    }
    vec3 c = mix(gradient, film(sky.rgb * .74), .84);
    if (dusk > 0.) {
      vec3 p = uEquator * d;
      float band = exp(-9. * abs(dot(p, vec3(-.867666, -.198076, .455984))));
      vec2 q = (p.xy + p.z * vec2(.4, .8)) * 11.;
      float m = .55 * mist(q) + .3 * mist(q * 2.) + .15 * mist(q * 4.);
      c += (stars + vec3(.55, .6, .8) * band * m * m * .22 * dusk * smoothstep(.04, .28, d.y)) * veil;
      c += uGlare * pow(sun, 180.) * .45 * veil;
      c = mix(c, vec3(.93, .94, .90), smoothstep(.99972, .9998, sun) * dusk * veil);
    }
    return c;
  }
`;

export function skyUniforms() {
  return {
    uDome: { value: null as THREE.Texture | null }, uNextDome: { value: null as THREE.Texture | null },
    uBlend: { value: 0 }, uDrawn: { value: 0 },
    uEquator: { value: new THREE.Matrix3() },
  };
}

/** Only the main view paints the dome. Adjacent cities borrow its uniforms. */
export function skyPictures() {
  let works: boolean | undefined;
  /** Whether the graphics chip can really draw the sky's pictures. Some say they can and don't. */
  const check = (renderer: THREE.WebGLRenderer) => {
    if (works !== undefined) return works;
    if (!renderer.extensions.has("EXT_color_buffer_float") && !renderer.extensions.has("EXT_color_buffer_half_float")) return (works = false);
    const small = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), was = renderer.getRenderTarget(), gl = renderer.getContext();
    renderer.setRenderTarget(small);
    works = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    renderer.setRenderTarget(was);
    small.dispose();
    if (!works) console.warn("Half-float sky target unavailable; keeping the gradient.");
    return works;
  };
  const uniforms = skyUniforms();
  let hour: Time = "afternoon", started = false, closed = false;
  let pictures: ReturnType<typeof import("./heaven.ts").heaven> | undefined;
  function reset() {
    pictures?.dispose();
    pictures = undefined;
    started = false;
    uniforms.uDrawn.value = 0;
    uniforms.uDome.value = uniforms.uNextDome.value = null;
  }
  return {
    uniforms, check,
    set(t: Time) { hour = t; },
    update(renderer: THREE.WebGLRenderer, dt: number, latitude: number, still: boolean, wake: () => void) {
      if (pictures) return pictures.update(hour, dt, latitude);
      if (started || closed) return;
      started = true;
      if (!check(renderer)) return;
      renderer.domElement.addEventListener("webglcontextrestored", reset);
      void import("./heaven.ts").then(({ heaven }) => {
        if (closed || pictures) return;
        pictures = heaven(renderer, uniforms, still, wake);
      }).catch((error) => console.warn("Could not load the sky; keeping the gradient.", error));
    },
    dispose(renderer: THREE.WebGLRenderer) {
      closed = true;
      renderer.domElement.removeEventListener("webglcontextrestored", reset);
      reset();
    },
  };
}
