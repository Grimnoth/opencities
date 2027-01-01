/** Persistent material variation, before weather and lighting. The city's existing
 * surface map holds plaster noise in green and concrete aggregate in blue. */
export const concrete = /* glsl */ `
  uniform sampler2D uSurfaces;
  uniform bool uSurfacesReady;

  // Explicit mip levels: these samples are inside material and distance branches.
  vec2 pores(vec2 p, float pixel) {
    return textureLod(uSurfaces, p, log2(max(1.0, pixel * 256.0))).gb - 128.0 / 255.0;
  }
  float seamShade(float d, float pixel) {
    return (1.0 - smoothstep(0.004, 0.016 + pixel, d)) * (1.0 - smoothstep(0.018, 0.085, pixel));
  }
  #ifdef LIGHT_CAST
  const float CAST_END = 54.0;
  #else
  const float CAST_END = 105.0;
  #endif
  float castWeight(float d) { return 1.0 - smoothstep(CAST_END * 0.30, CAST_END, d); }
  // p is in meters on the face. foot is height above grade (large if suspended),
  // drop is distance below the lip. A soffit has neither splash nor rain runs.
  vec3 castFace(vec3 color, vec2 p, vec2 form, float pixel, float show, float foot, float drop, bool sheltered) {
    const vec2 size = vec2(2.4, 1.2);
    vec2 d = abs(fract(form / size + 0.5) - 0.5) * size;
    float seam = seamShade(min(d.x, d.y), pixel);
    if (sheltered) {
      vec2 grain = pores(p * 0.19, pixel * 0.19);
      float dirt = 0.05 + 0.13 * seam - grain.x - 1.2 * grain.y + 0.16 * (1.0 - smoothstep(0.0, 0.55, foot));
      return color * (1.0 - show * dirt);
    }
    #ifdef LIGHT_CAST
    vec2 runs = pores(p * vec2(0.19, 0.038), pixel * 0.19);
    vec2 grit = runs.yx * 0.55;
    #else
    vec2 grit = pores(p * 0.31, pixel * 0.31);
    vec2 runs = pores(p * vec2(0.19, 0.026), pixel * 0.19);
    #endif
    float mottling = clamp(0.48 + 7.0 * runs.y + 5.0 * grit.x, 0.0, 1.0);
    float dust = 0.008 + 0.098 * mottling - 1.23 * grit.y - 1.04 * grit.x + 0.13 * seam;
    float streak = smoothstep(0.31, 0.96, 13.0 * runs.x + 0.5 * mottling + 1.8 * grit.x);
    float drip = (1.0 - smoothstep(0.04, 0.26 + 3.1 * mottling, drop)) * (0.045 + 0.23 * streak);
    vec3 wash = drip * vec3(-0.09, 0.01, 0.10);
    dust += drip + 0.025 * streak;
    if (foot < 1.3) {
      float splash = 1.0 - smoothstep(0.02, 0.22 + 0.82 * mottling, foot - 2.3 * grit.x);
      dust += (0.09 + 0.12 * mottling) * splash;
      float moss = splash * smoothstep(0.82, 1.14, mottling + 5.0 * grit.x + 5.0 * grit.y);
      wash += moss * vec3(0.19, 0.09, 0.30);
    }
    return color * (1.0 - show * clamp(vec3(dust) + wash, -0.09, 0.52));
  }
  vec2 onFace(vec3 p, vec3 n) {
    return abs(n.y) > 0.5 ? p.xz : vec2(dot(p.xz, vec2(n.z, -n.x)), p.y);
  }
`;
