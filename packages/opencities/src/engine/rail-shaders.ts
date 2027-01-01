import { fog, photo, sunlight } from "./shaders.ts";
import { concrete } from "./concrete.ts";

/** Tracks, their beds and slopes, platforms, bridges and posts. aAbout: 256ths of a meter across, and a hundred times what it is, as in rails.ts. aAlong: meters along. */
export const railVertex = /* glsl */ `
  attribute vec2 aAbout; attribute float aAlong;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying float vDist;
  void main() {
    #ifdef MANY
    vec4 at = instanceMatrix * vec4(position, 1.0); vN = mat3(instanceMatrix) * normal;
    #else
    vec4 at = vec4(position, 1.0); vN = normal;
    #endif
    vPos = at.xyz; vAbout = vec3(aAbout.x / 256.0, aAlong, aAbout.y / 100.0);
    vec4 mv = modelViewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const railFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  ${photo}
  uniform float uStorm; uniform vec4 uLooks[LOOKS]; uniform vec3 uLand;
  #ifdef PAINTED
  uniform sampler2D uPaint; uniform float uHalf;
  #endif
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying float vDist;
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  // How much of a pixel this wide lies between a and b, so thin things fade instead of flickering.
  float cover(float x, float a, float b, float w) { w = max(w, 0.0001); return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }
  float upTo(float x, float a) { return floor(x) * a + min(fract(x), a); }
  #ifndef OVER
  ${concrete}
  vec3 lots(vec2 p) { p = mod(p, 289.0); vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lots(i).x, lots(i + vec2(1.0, 0.0)).x, f.x), mix(lots(i + vec2(0.0, 1.0)).x, lots(i + vec2(1.0, 1.0)).x, f.x), f.y); }
  // Crushed stone: each piece has its own shade and catches the light on one side, with dark gaps between them. Where a pixel covers several pieces, only their mean is left.
  vec3 gravel(vec2 p) {
    const float SIZE = 0.09; vec2 at = p / SIZE; float seen = 1.0 - smoothstep(0.4, 1.3, sqrt(length(dFdx(at)) * length(dFdy(at))));
    vec3 c = vec3(0.50, 0.468, 0.435) * (1.0 + 0.10 * (soft(p / 2.6) - 0.5) + 0.16 * (soft(p / 0.45) - 0.5) * (1.0 - smoothstep(40.0, 160.0, vDist)));
    if (seen <= 0.0) return c;
    vec2 cell = floor(at), side = vec2(0.0); float first = 9.0, second = 9.0; vec3 own = vec3(0.5);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec3 r = lots(cell + vec2(float(i), float(j))); vec2 d = cell + vec2(float(i), float(j)) + 0.1 + 0.8 * r.xy - at; float far = dot(d, d);
      if (far < first) { second = first; first = far; own = r; side = d; } else if (far < second) second = far;
    }
    float gap = smoothstep(0.02, 0.22, sqrt(second) - sqrt(first)), tone = (0.74 + 0.56 * own.z) * mix(0.48, 1.06, gap) * (1.0 - 0.32 * dot(side, normalize(uSun.xz + 0.001)));
    return c * mix(vec3(1.0), tone * mix(vec3(1.05, 1.0, 0.93), vec3(0.97, 1.0, 1.04), fract(own.z * 7.0)), seen);
  }
  // The ground as it is drawn beside the track, so a bank belongs to it.
  vec3 land() {
    vec3 c = uLand;
    #ifndef PAINTED
    // Match the flat layer's photo grain at the foot of a raised tunnel.
    if (vAbout.z > 18.5) {
    #ifdef PHOTO
      vec3 real = fromAbove(vPos.xz) * (1.0 + 0.07 * (grain(vPos.xz * 2.5) - 0.5) * (1.0 - smoothstep(150.0, 420.0, vDist)));
      float seen = uPhoto * (1.0 - smoothstep(0.89 * uWidth.z, 0.992 * uWidth.z, max(abs(vPos.x), abs(vPos.z))));
      c = mix(c, real, seen * (c.g > c.r * 1.05 ? 1.0 : uTown));
    #endif
      return c;
    }
    #else
    vec4 plain = texture2D(uPaint, vec2(vPos.x, -vPos.z) / (2.0 * uHalf) + 0.5); if (plain.a > 0.5) c = plain.rgb / plain.a;
    #endif
    #ifdef PHOTO
    c = mix(c, fromAbove(vPos.xz), uPhoto * mix(uTown, 0.4 + 0.6 * uTown, smoothstep(1.02, 1.12, c.g / max(c.r, 0.001))));
    #endif
    return c * (1.0 + 0.10 * (soft(vPos.xz / 0.7) - 0.5) * (1.0 - smoothstep(60.0, 200.0, vDist)));
  }
  #endif
  void main() {
    vec3 n = normalize(vN), c; float alpha = 1.0, close = 1.0 - smoothstep(60.0, 260.0, vDist);
    #ifdef OVER
    float w = fwidth(vAbout.x), side = abs(vAbout.x);
    if (vAbout.z > 19.5) {
      int all = int(vAbout.z - 19.5), only = all / 100, own = (all - only * 100) * 2; vec4 size = uLooks[own], sort = uLooks[own + 1];
      float every = size.w, l = fwidth(vAbout.y) / every, share = sort.x < 0.5 || sort.x > 3.5 ? 0.43 : 0.40, a = size.x - 0.01, b = size.x + 0.075;
      bool ties = only == 2; float railed = ties ? 0.0 : 1.0 - step(1.5, sort.z), rail = max(cover(side, a, b, w), size.y > 0.0 ? cover(vAbout.x, size.y - 0.01, size.y + 0.075, w) : 0.0) * railed;
      float tie = (upTo(vAbout.y / every + l * 0.5, share) - upTo(vAbout.y / every - l * 0.5, share)) / max(l, 0.0001), far = smoothstep(0.35, 1.4, w);
      if (sort.x > 2.5 && sort.x < 3.5) {
        // In a street only the tops of the rails show, each with a groove for the wheels on its inner side.
        float groove = cover(side, a - 0.045, a + 0.015, w); c = mix(vec3(0.16, 0.16, 0.17), vec3(0.66, 0.67, 0.68), rail / max(rail + groove, 0.001));
        alpha = min(1.0, groove + rail) * 0.9 * (1.0 - smoothstep(500.0, 1400.0, vDist));
      } else {
        // Wood is dark and concrete pale. On a slab the rails are only held by a row of clamps.
        bool slab = sort.x > 1.5 && sort.x < 2.5; vec3 under = slab ? vec3(0.36, 0.36, 0.36) : sort.x < 0.5 || sort.x > 3.5 ? vec3(0.37, 0.31, 0.26) * (0.9 + 0.2 * grain(vec2(floor(vAbout.y / every), 7.0))) : vec3(0.63, 0.615, 0.58);
        // The stones lie a little over the ends of the ties.
        float loose = (grain(vPos.xz / 0.07) - 0.5) * 0.12 * (1.0 - smoothstep(15.0, 60.0, vDist));
        tie *= only == 1 ? 0.0 : slab ? cover(side, a - 0.11, b + 0.11, w) * railed : ties ? 1.0 : cover(side, 0.0, size.z - 0.03 + loose, w);
        // The foot of a rail is wide and rusty, and its top is worn bright.
        float foot = max(cover(side, a - 0.045, b + 0.045, w), size.y > 0.0 ? cover(vAbout.x, size.y - 0.055, size.y + 0.12, w) : 0.0) * railed;
        c = mix(under, vec3(0.27, 0.20, 0.17), foot); c = mix(c, vec3(0.80, 0.81, 0.82), rail); alpha = max(foot, tie * 0.94);
        // Ways for tires, then what lies between the rails: a rack, the plate of a linear motor, or a rail that takes the current back.
        float way = sort.z > 0.5 ? cover(side, sort.z > 1.5 ? 0.68 : 0.90, sort.z > 1.5 ? 0.96 : 1.18, w) : 0.0; c = mix(c, sort.z > 1.5 ? vec3(0.72, 0.71, 0.69) : vec3(0.50, 0.49, 0.48), way);
        float between = sort.y < 0.5 ? 0.0 : sort.y < 1.5 ? cover(side, 0.0, 0.07, w) : sort.y < 2.5 ? cover(side, 0.0, 0.18, w) : cover(side, 0.0, 0.055, w); c = mix(c, sort.y < 1.5 ? vec3(0.24, 0.22, 0.21) : sort.y < 2.5 ? vec3(0.70, 0.71, 0.72) : vec3(0.40, 0.33, 0.29), between);
        if (ties) { way = 0.0; between = 0.0; } alpha = max(alpha, max(way, between));
        // From high above, two rails become one dark line.
        c = mix(c, slab ? vec3(0.42, 0.41, 0.40) : vec3(0.33, 0.28, 0.25), far); alpha = mix(alpha, slab ? 0.5 : 0.62, far) * (ties ? 1.0 - far : 1.0);
      }
    } else if (vAbout.z > 14.5) { c = vec3(0.10, 0.11, 0.14); alpha = 0.42 * (1.0 - smoothstep(0.45, 1.0, side)) * smoothstep(70.0, 180.0, vDist); } else { c = vec3(0.93, 0.74, 0.16); alpha = 1.0 - smoothstep(150.0, 500.0, vDist); }
    #else
    float kind = floor(vAbout.z + 0.5);
    float sloped = 1.0;
    vec3 footprint = fwidth(vPos);
    float pixel = max(footprint.x, max(footprint.y, footprint.z));
    bool detail = uSurfacesReady && vDist < CAST_END;
    if (kind > 19.5) {
      float bed = uLooks[int(kind - 19.5) * 2 + 1].x;
      c = vec3(1.0); if (bed < 1.5) c = gravel(vPos.xz) * mix(vec3(1.0), vec3(0.86, 0.80, 0.75), 1.0 - smoothstep(0.4, 1.5, abs(vAbout.x)));
      // Slabs of concrete 5 m long, a little darker where trains drip on them. Under an open bridge it is dark between the ties.
      if (bed > 1.5 && bed < 2.5) { float w = fwidth(vAbout.y) / 5.0; c = vec3(0.66, 0.65, 0.62) * (1.0 + (grain(vPos.xz * 3.0) - 0.5) * 0.08 * close) * (1.0 - 0.10 * (1.0 - smoothstep(0.2, 0.7, abs(vAbout.x)))) * (1.0 - 0.45 * clamp((upTo(vAbout.y / 5.0 + w * 0.5, 0.012) - upTo(vAbout.y / 5.0 - w * 0.5, 0.012)) / max(w, 0.0001), 0.0, 1.0)); }
      else if (bed > 3.5) c = vec3(0.17, 0.17, 0.17);
    }
    else if (kind > 18.5) c = land();
    else if (kind > 17.5) {
      // Concrete in tall panels, stained below its edge.
      vec2 on = abs(n.y) > 0.5 ? vPos.xz : vec2(dot(vPos.xz, normalize(vec2(n.z + 0.0001, -n.x))), vPos.y * 0.35);
      c = vec3(0.60, 0.59, 0.56) * (0.90 + 0.14 * soft(on / 1.9) + 0.06 * soft(on * 2.3)) * (1.0 + (soft(on * 19.0) - 0.5) * 0.10 * (1.0 - smoothstep(12.0, 60.0, vDist)));
    }
    else if (kind > 14.5 && kind < 15.5) {
      // The wall that holds a bank beside a bridge: rows of pale stone under a coping, lit by the sky where the sun doesn't reach it.
      float w = fwidth(vAbout.y) / 0.45, row = vAbout.y / 0.45, joint = (upTo(row + w * 0.5, 0.08) - upTo(row - w * 0.5, 0.08)) / max(w, 0.0001);
      c = vec3(0.61, 0.575, 0.515) * (0.93 + 0.14 * mix(0.5, grain(vec2(floor(row) * 3.0, floor(vAbout.x / 0.9 + 0.5 * mod(floor(row), 2.0)))), close)) * (1.0 - 0.25 * clamp(joint, 0.0, 1.0));
      c = mix(c, vec3(0.68, 0.65, 0.59), 1.0 - smoothstep(0.28, 0.32, vAbout.y)); n = normalize(n + vec3(0.0, 0.45, 0.0));
    }
    else if (kind > 15.5) c = kind < 16.5 ? vec3(0.79, 0.76, 0.66) : vec3(0.37, 0.31, 0.27);
    else if (kind < 1.5) {
      // Stones slide down over the top of the bank, and thin out before they reach its foot.
      float loose = 0.35 * soft(vPos.xz / 1.3) + 0.65 * soft(vPos.xz * mat2(0.8, -0.6, 0.6, 0.8) / 0.25) - 0.5, down = vAbout.x + 0.35 * loose, bare = max(smoothstep(0.25, 1.05, down), smoothstep(0.45, 1.0, vAbout.y + 0.2 * loose));
      c = bare > 0.99 ? land() : mix(gravel(vPos.xz), land(), bare); sloped = 0.6 * smoothstep(0.2, 2.5, vAbout.x);
    }
    else if (kind < 2.5) c = vec3(0.42, 0.45, 0.44);
    else if (kind < 3.5) {
      c = vec3(0.62, 0.60, 0.56);
      if (detail) {
        vec2 p = onFace(vPos, n);
        c = castFace(c, p, p, pixel, castWeight(vDist), 10.0, vAbout.x, vAbout.y > -0.5);
      }
    }
    else if (kind > 6.5) {
      // Viaducts: gray paint on riveted iron, cut stone, brick, glass and zinc.
      vec2 at = vAbout.xy; vec2 fine = max(fwidth(at), vec2(0.0001));
      vec3 paint = vec3(0.545, 0.575, 0.585);
      if (kind < 7.5) {
        c = paint;
        if (detail && abs(n.y) < 0.5 && pixel < 0.05) {
          // Only iron explicitly drawn with paint, never the platform safety line.
          vec2 face = onFace(vPos, n);
          vec2 flakes = pores(face * 0.64, pixel * 0.64);
          float worn = flakes.x + 0.7 * flakes.y;
          #ifndef LIGHT_CAST
          worn += pores(face * 0.092, pixel * 0.092).x;
          #endif
          c = mix(c, vec3(0.35, 0.25, 0.19), smoothstep(0.067, 0.10, worn) * (1.0 - smoothstep(0.012, 0.05, pixel)) * castWeight(vDist));
        }
      }
      else if (kind < 8.5) {
        // Rows of stone half a meter high, with deep joints between them.
        float row = at.y / 0.52, joint = (upTo(row + fine.y, 0.12) - upTo(row - fine.y, 0.12)) / (2.0 * fine.y);
        c = vec3(0.80, 0.755, 0.655) * (0.95 + 0.1 * mix(0.5, grain(vec2(floor(row) * 3.0, floor(at.x / 1.1 + 0.5 * mod(floor(row), 2.0)))), close)) * (1.0 - 0.38 * clamp(joint, 0.0, 1.0));
      } else if (kind < 9.5) {
        // Two colors of brick in a pattern of diamonds, as on the stations of 1906.
        float frame = max(cover(at.x, 0.62, 0.80, fine.x), cover(at.x, 3.5, 3.7, fine.x)), d = abs(fract(at.y / 1.25) - 0.5) + abs(fract((at.x - 0.8) / 1.35) - 0.5), w = fwidth(d) + 0.02;
        c = mix(vec3(0.66, 0.42, 0.33), vec3(0.80, 0.68, 0.54), smoothstep(0.5 - w, 0.5 + w, d) * 0.75);
        c *= 1.0 - 0.10 * close * step(0.82, fract(at.x / 0.075)); c = mix(c, paint, frame);
      } else if (kind < 10.5) {
        // Panes between narrow bars.
        float bars2 = max(upTo(at.y / 0.62 + fine.y, 0.14) - upTo(at.y / 0.62 - fine.y, 0.14), 0.0) / (2.0 * fine.y), cross2 = max(upTo(at.x / 1.4 + fine.x, 0.07) - upTo(at.x / 1.4 - fine.x, 0.07), 0.0) / (2.0 * fine.x);
        c = mix(vec3(0.46, 0.53, 0.55), paint * 0.85, clamp(max(bars2, cross2), 0.0, 1.0) * 0.8);
      } else if (kind < 11.5) c = vec3(0.60, 0.63, 0.65) * (1.0 - 0.13 * clamp((upTo(at.y / 0.65 + fine.y, 0.08) - upTo(at.y / 0.65 - fine.y, 0.08)) / (2.0 * fine.y), 0.0, 1.0));
      else if (kind < 12.5) {
        // Low vaults of brick between beams 1.2 m apart.
        float t = fract(at.y / 1.2), beam = clamp((upTo(at.y / 1.2 + fine.y, 0.2) - upTo(at.y / 1.2 - fine.y, 0.2)) / (2.0 * fine.y), 0.0, 1.0);
        c = mix(vec3(0.80, 0.55, 0.43) * (0.75 + 0.45 * sin((t - 0.2) / 0.8 * 3.14159) * close), paint * 0.9, beam);
      } else if (kind < 13.5) c = paint * mix(0.9, 0.68 + 0.42 * abs(sin(at.x * 3.14159 * 18.0)), close);
      else c = vec3(0.47, 0.46, 0.44) * (1.0 + (grain(vPos.xz * 3.0) - 0.5) * 0.12 * close);
      if (n.y < -0.5) c *= 0.62;
    }
    else if (kind > 5.5) c = n.y < -0.5 ? vec3(0.40, 0.40, 0.41) : vec3(0.72, 0.73, 0.74);
    else {
      c = vec3(0.70, 0.69, 0.66);
      float show = detail && n.y > 0.5 ? castWeight(vDist) : 0.0;
      if (show > 0.0) {
        // A worn, smoother path between the edges. Leave wetness to the shared
        // weather lighting: this pass cannot tell which slabs are under cover.
        vec2 p = vAbout.xy, grit = pores(vPos.xz * 0.19, pixel * 0.19);
        float walk = 1.0 - smoothstep(0.36, 1.22, abs(p.x + 3.0 * grit.x));
        // Only along is metric across long triangles on the inside of a bend.
        float seam = seamShade(abs(fract(p.y / 2.6 + 0.5) - 0.5) * 2.6, pixel);
        float dust = 0.105 - 0.13 * walk + 0.24 * seam - (1.0 - 0.55 * walk) * (1.6 * grit.y + grit.x);
        c *= 1.0 - show * dust;
      }
      if (show < 1.0) c *= 1.0 + (grain(vPos.xz * 2.0) - 0.5) * 0.08 * close * (1.0 - show);
    }
    #endif
    c = mix(c, vec3(0.90, 0.92, 0.95), frostAt(vPos.y) * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    // Lit like the ground around it.
    #ifdef OVER
    float sloped = 1.0;
    #endif
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.35, 1.4), 0.7 * sloped * (1.0 - uStorm * 0.6));
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    #ifndef OVER
    if (vAbout.z > 3.5 && vAbout.z < 4.5) c += uNight * vec3(0.34, 0.27, 0.17);
    // The halls glow through their glass, and lamps hang under the vaults.
    if (vAbout.z > 9.5 && vAbout.z < 10.5) c += uNight * vec3(0.46, 0.38, 0.25);
    if (vAbout.z > 11.5 && vAbout.z < 12.5) c += uNight * vec3(0.07, 0.05, 0.03);
    #endif
    // Deep in a tunnel there is no light but a little from its mouth. From outside its walls are as light as any, but far in only the tunnel beside it sees that side.
    float within = (vAbout.z - floor(vAbout.z + 0.5)) / 0.45; if (within > 0.02 && (within > 0.6 || dot(vN, cameraPosition - vPos) > 0.0)) c *= 1.0 - 0.95 * sqrt(min(within, 1.0));
    gl_FragColor = vec4(haze(c, vDist, vPos), alpha);
  }
`;
export const wireVertex = /* glsl */ `
  varying float vDist; varying vec3 vPos;
  void main() { vPos = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
export const wireFragment = /* glsl */ `
  ${fog}
  varying float vDist; varying vec3 vPos;
  void main() { gl_FragColor = vec4(haze(vec3(0.20, 0.21, 0.22) * (0.3 + 0.7 * uGround), vDist, vPos), 0.55 * (1.0 - smoothstep(120.0, 420.0, vDist))); }
`;

/** One car of a train. uCar: half its length, the length of its nose, and 0 for a coach, 1 for a locomotive, 2 for an open wagon. */
export const trainVertex = /* glsl */ `
  varying vec3 vAt; varying vec3 vOwn; varying vec3 vN; varying vec3 vPos; varying float vDist;
  #ifdef TUNNEL_LIGHT
  attribute vec2 aTunnel; varying vec2 vTunnel;
  #endif
  #ifdef TRAIN_DOORS
  attribute vec2 aDoors; varying vec2 vDoors;
  #endif
  void main() {
    vec4 at = instanceMatrix * vec4(position, 1.0);
    vAt = position; vOwn = normal; vN = mat3(instanceMatrix) * normal; vPos = at.xyz;
    #ifdef TUNNEL_LIGHT
    vTunnel = aTunnel + vec2(position.z, -position.z);
    #endif
    #ifdef TRAIN_DOORS
    vDoors = aDoors;
    #endif
    vec4 mv = modelViewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
export const trainFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform vec3 uPaints[7]; uniform vec4 uCar; uniform float uStorm; uniform vec3 uSky;
  #ifdef TUNNEL_LIGHT
  varying vec2 vTunnel;
  #endif
  #ifdef CTA
  uniform vec3 uRoute;
  #endif
  varying vec3 vAt; varying vec3 vOwn; varying vec3 vN; varying vec3 vPos; varying float vDist;
  #ifdef TRAIN_DOORS
  varying vec2 vDoors;
  #endif
  float upTo(float x, float a) { return floor(x) * a + min(fract(x), a); }
  float part(float x, float a) { float w = max(fwidth(x), 0.0001); return (upTo(x + w * 0.5, a) - upTo(x - w * 0.5, a)) / w; }
  float between(float x, float a, float b) { float w = max(fwidth(x), 0.0001); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
  void main() {
    vec3 n = normalize(vN), own = normalize(vOwn), eye = normalize(cameraPosition - vPos);
    if (dot(n, eye) < 0.0) n = -n;
    float tip = uCar.x - vAt.z, nose = uCar.y > 0.0 ? clamp(1.0 - tip / uCar.y, 0.0, 1.0) : 0.0, y = vAt.y, glass = 0.0, lamp = 0.0;
    bool wall = abs(own.x) > 0.6, long2 = uCar.y > 3.0;
    vec3 c = uPaints[0];
    #ifdef TRAIN_DOORS
    float opening = 0.0;
    vec3 cabin = vec3(0.0);
    #endif
    if (uCar.z < 1.5) {
      bool lined = mod(uCar.w, 2.0) > 0.5;
      float hem = (lined ? 1.62 : 1.02) + (long2 ? 0.35 * nose : 0.0);
      c = mix(c, uPaints[2], 1.0 - smoothstep(hem - 0.04, hem + 0.04, y));
      if (lined) c = mix(c, uPaints[4], 1.0 - smoothstep(1.06, 1.14, y));
      c = mix(c, uPaints[1], between(y, 2.95, 3.35));
      if (own.y > 0.55 && nose < 0.02) c = uPaints[3];
      // The hood of a long nose, and its dark windscreen.
      if (long2 && nose > 0.0) { c = mix(c, uPaints[1], smoothstep(0.12, 0.3, nose) * step(1.0 + 0.5 * nose, y)); if (own.y > 0.2 || abs(vAt.x) < 0.7) glass = between(nose, 0.32, 0.66) * step(1.7, y) * (1.0 - smoothstep(0.95, 1.05, abs(vAt.x))); }
      else if (nose > 0.0) { if (uCar.w > 1.5) c = uPaints[5]; if (own.z > 0.35) { c = uCar.w > 1.5 ? uPaints[5] : mix(uPaints[1], mod(uCar.w, 2.0) > 0.5 ? uPaints[2] : uPaints[0], step(y, 1.5)); glass = between(y, 1.75, 2.75) * (1.0 - smoothstep(1.0, 1.1, abs(vAt.x))); } }
      #ifdef TRAIN_DOORS
      if (wall && y > 0.55) {
      #else
      if (wall && y > 1.0) {
      #endif
        if (uCar.z < 0.5) {
          float inside = step(1.2, uCar.x - abs(vAt.z)) * step(nose, 0.05), row = between(y, 1.72, 2.62), panes = part((vAt.z + uCar.x) / 2.2 + 0.15, 0.76), door = between(abs(abs(vAt.z) - uCar.x * 0.52), -1.0, 0.72);
          glass = max(glass, row * inside * max(panes, 0.0) * (1.0 - door));
          #ifdef TRAIN_DOORS
          // Two leaves slide into pockets. Their panes and rubber seals move with them.
          float slide = 0.69 * max(0.0, sign(vAt.x) * (vAt.z < 0.0 ? vDoors.x : vDoors.y));
          float edge = abs(abs(vAt.z) - uCar.x * 0.52), leaf = edge - slide, frame = door * inside * between(y, 0.66, 2.90);
          float seal = max(between(leaf, -0.025, 0.025), between(edge, 0.67, 0.73));
          c = mix(c, mix(uPaints[6] * 0.9, vec3(0.09, 0.10, 0.12), seal), frame);
          glass = max(glass, frame * between(leaf, 0.10, 0.60) * between(y, 1.65, 2.60) * 0.9);
          // Inside the recess, the opposite windows, handrails and the threshold stay still.
          opening = frame * between(leaf, -1.0, -0.02) * smoothstep(0.0, 0.04, slide);
          cabin = mix(vec3(0.28, 0.27, 0.24), vec3(0.82, 0.74, 0.57), uNight);
          cabin *= 1.0 - 0.72 * between(y, 1.55, 2.55) - 0.48 * between(y, 0.7, 1.04);
          cabin = mix(cabin, vec3(0.63, 0.60, 0.52), between(edge, 0.37, 0.41) * between(y, 1.04, 2.80));
          cabin *= 1.0 - 0.56 * smoothstep(0.48, 0.67, edge);
          #else
          c = mix(c, uPaints[6] * 0.9, door * inside * between(y, 1.05, 2.9) * 0.9); glass = max(glass, door * inside * between(y, 1.7, 2.6) * 0.8);
          #endif
        } else glass = max(glass, between(y, 1.9, 2.7) * step(uCar.x - 2.4, abs(vAt.z)) * step(abs(vAt.z), uCar.x - 1.3));
      }
      // Two lamps in front.
      if (nose > (long2 ? 0.8 : 0.6) && own.z > 0.3 && abs(vAt.x) > 0.42 && abs(vAt.x) < 0.95 && y > (long2 ? 0.95 : 1.05) && y < (long2 ? 1.35 : 1.42)) lamp = 1.0;
    } else { c = uPaints[0] * (0.9 + 0.2 * part(vAt.z / 1.8, 0.88)); if (own.y > 0.7) c = vec3(0.13, 0.12, 0.12); }
    if (y < 0.5) c = vec3(0.13, 0.13, 0.14);
    vec3 dark = mix(vec3(0.09, 0.11, 0.14), uSky, 0.18 + 0.4 * pow(1.0 - max(dot(n, eye), 0.0), 3.0));
    float sun = max(dot(n, uSun), 0.0) * (1.0 - uStorm * 0.75);
    #ifdef PHOTO
    if (sun > 0.0) sun *= reached(vPos, n);
    #endif
    c = mix(c, vec3(1.0), frostAt(vPos.y) * 0.7 * smoothstep(0.5, 0.9, n.y));
    vec3 lit = mix(c * (uShade * mix(vec3(0.50, 0.54, 0.62), vec3(0.64, 0.68, 0.75), 0.5 + 0.5 * n.y) + uBeam * sun * 0.66), dark * (0.35 + 0.65 * uShade), glass);
    lit += uGlare * pow(max(dot(reflect(-eye, n), normalize(uDisc)), 0.0), 40.0) * 0.35 * (1.0 - uStorm) * step(0.5, y);
    if (uCar.z < 0.5) lit = mix(lit, vec3(1.0, 0.84, 0.58), glass * uNight * 0.9 * step(nose, 0.05));
    lit = mix(lit, vec3(1.0, 0.96, 0.84), lamp * (0.45 + 0.55 * uNight));
    #ifdef CTA
    if (own.z > 0.6 && nose > 0.8) {
      float display = between(abs(vAt.x), -1.0, 0.66) * between(y, 2.49, 2.8);
      lit = mix(lit, uRoute * (1.1 + uNight * 0.4), display);
    }
    #endif
    #ifdef TRAIN_DOORS
    lit = mix(lit, cabin, opening);
    #endif
    #ifdef TUNNEL_LIGHT
    float depth = min(vTunnel.x, vTunnel.y);
    if (depth >= TUNNEL_LIGHT) discard;
    lit *= 1.0 - smoothstep(0.0, TUNNEL_LIGHT, depth);
    #endif
    gl_FragColor = vec4(haze(lit, vDist, vPos), 1.0);
  }
`;
