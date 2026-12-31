import { mirror } from "./mirror.ts";
import { fog, foliage, grass, skylight, sunlight } from "./shaders.ts";

export const nearVaryings = /* glsl */ `
  varying vec3 vPos; varying vec3 vNear; varying vec3 vNormal2; varying vec4 vColor2; varying vec2 vPicture; varying float vDist; flat varying int vKind; flat varying int vSpot;
`;

export const nearVertex = /* glsl */ `
  attribute vec4 aColor; attribute vec2 aPicture; attribute float aKind;
  ${nearVaryings}
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vPos = at.xyz; vNear = position * modelMatrix[0][0]; vNormal2 = normal; vColor2 = aColor; vPicture = aPicture * 32.0;
    int kind = int(aKind + 0.5);
    vKind = kind & 15; vSpot = kind >> 4;
    vec4 mv = viewMatrix * at;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

/** 0 stone blocks, 1 smooth stone, 2 brick, 3 slate and lead, 4 paint, 5 metal, 6 gold, 7 dull things, 8 glass, 9 lamps, 10 a picture that is lit after dark, 11 any other picture, 12 neon, which glows in its own color, 13 stone blocks in white floodlight after dark, 14 lawn, 15 planting. */
export const nearFragment = /* glsl */ `
  #define OWN_LIGHT
  ${fog}
  ${sunlight}
  ${skylight}
  ${grass}
  ${foliage}
  uniform vec3 uTone[4]; uniform float uHelp; uniform float uStorm; uniform vec3 uSky;
  ${mirror}
  uniform sampler2D uSheet; uniform sampler2D uOwnMap; uniform mat4 uOwnView; uniform float uOwnCell; uniform float uFoot;
  ${nearVaryings}
  uniform vec4 uSpots[16];
  #ifdef BLADES
  varying vec4 vTuft; varying float vEdge;
  #endif
  float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // A folded leaf over a darker layer. Keep its tip inside the cell even when turned.
  float leafLayer(vec2 p, float below, float blur) {
    p.x += 0.5 * floor(p.y);
    float seed = hash(vec3(floor(p), 7.0));
    vec2 axis = vec2(cos(seed * 6.283185), sin(seed * 6.283185));
    vec2 q = (fract(p) - 0.5 - 0.07 * axis) * mat2(axis, vec2(-axis.y, axis.x));
    float edge = q.x * q.x + abs(q.y) * 0.94;
    return mix(below, 1.16 + 0.4 * (seed - 0.5) + 0.12 * smoothstep(-blur, blur, q.y),
               1.0 - smoothstep(0.16 - blur, 0.16 + blur, edge));
  }
  // One layer of short strokes lying across each other, dark in the gaps between them.
  float turfLayer(vec2 p, float below, float blur) {
    float column = floor(p.x), a = dots(vec2(column, 3.0)), y = p.y + a * 5.0, b = dots(vec2(column, floor(y) + 9.0));
    vec2 q = vec2(fract(p.x) - 0.5, fract(y));
    q.x += (b - 0.5) * (q.y - 0.5) * 0.7;
    return mix(below, 0.8 + 0.2 * q.y + 0.24 * b, 1.0 - smoothstep(-blur, blur, abs(q.x) - 0.38 * (1.0 - q.y * q.y) * step(0.25, b)));
  }
  float turf(vec2 p, float px) {
    // Bent a little, so no two patches lie the same way.
    p += 0.03 * vec2(soft(p * 7.0), soft(p * 7.0 + 31.0)) + 0.016 * vec2(soft(p * 41.0), soft(p * 41.0 + 11.0));
    float blur = clamp(px * 80.0, 0.08, 0.6);
    float low = turfLayer(p * mat2(0.6, 0.8, -0.8, 0.6) * vec2(125.0, 27.0), 0.74, blur);
    low = turfLayer(p * mat2(0.94, -0.34, 0.34, 0.94) * vec2(115.0, 24.0), low, blur);
    return turfLayer(p * mat2(0.26, 0.97, -0.97, 0.26) * vec2(105.0, 22.0), low, blur);
  }
  float own(vec3 p, vec3 n) {
    vec3 s = (uOwnView * vec4(p + n * uOwnCell * 1.6, 1.0)).xyz * 0.5 + 0.5;
    // Paving can reach far beyond the light shape that the shadow picture covers. Nothing there is in the landmark's own shadow.
    if (max(abs(s.x - 0.5), abs(s.y - 0.5)) > 0.495 || s.z > 1.0) return 1.0;
    vec2 size = vec2(textureSize(uOwnMap, 0)), at = s.xy * size - 0.5, f = fract(at);
    #ifdef BLADES
    // Tufts cover each other many times over, so they look the shadow up once.
    return step(s.z - 0.0006, texture2D(uOwnMap, s.xy).r);
    #endif
    float open = 0.0;
    for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) open += (i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0) * (j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0) * step(s.z - 0.0006, texture2D(uOwnMap, (floor(at) + 0.5 + vec2(float(i), float(j))) / size).r);
    return open / 9.0;
  }
  void main() {
    float cover = 1.0;
    #ifdef BLADES
    float blade = 1.0;
    {
      // Blades stand side by side along the card. Each has its own height, lean and shade.
      float x = vTuft.x * 85.0, fine = max(fwidth(x), 0.001), y = vTuft.y, shade = 1.0;
      cover = 0.0;
      for (int i = -1; i <= 1; i++) {
        float one = floor(x) + float(i), a = dots(vec2(one, vTuft.w)), b = dots(vec2(one + 0.5, vTuft.w + 3.0));
        float up = y / (0.55 + 0.45 * a), half2 = 0.46 * (1.0 - up * up);
        float much = clamp((half2 - abs(x - one - 0.5 - (b - 0.5) * (0.5 + 1.8 * y * y))) / fine + 0.5, 0.0, 1.0) * step(up, 1.0) * step(a * 0.999, vTuft.z) * step(0.3 * b - 0.05, y);
        // Too small to see one by one, so let part of the ground through.
        much = min(much, mix(1.0, 2.0 * half2, smoothstep(0.7, 2.0, fine)));
        if (much > cover) { cover = much; shade = 0.84 + 0.32 * b; }
      }
      if (cover < 0.05) discard;
      // Toward the edge of the patch, tufts take the color of the lawn beyond them.
      blade = mix(1.02, (0.82 + 0.36 * y) * shade, vEdge);
    }
    #endif
    vec3 n = normalize(vNormal2), eye = normalize(cameraPosition - vPos), paint = vColor2.rgb;
    // Which way the triangle itself faces decides which side is seen.
    vec3 flat2 = normalize(cross(dFdx(vPos), dFdy(vPos)));
    if (dot(flat2, eye) < 0.0) flat2 = -flat2;
    #ifdef BLADES
    paint *= blade;
    flat2 = vec3(0.0, 1.0, 0.0);
    #else
    if (dot(n, flat2) < 0.0) n = -n;
    #endif
    float open = clamp(vColor2.a * 255.0 / 248.0, 0.0, 1.0), px = max(length(dFdx(vNear)), length(dFdy(vNear))), rough = 0.9, shine = 0.0, lamp = 0.0;
    bool wall = abs(n.y) < 0.6;
    vec2 along = normalize(vec2(-n.z, n.x) + 1e-5), at = vec2(dot(vNear.xz, along), vNear.y);
    float clump = 0.5;
    // The model's broad patches stay visible after the close grass detail fades.
    bool weathered = vKind <= 3 || vKind == 7 || vKind == 13;
    if (weathered || vKind == 14) {
      float broad = noise(vNear * 0.21) * 0.6 + noise(vNear * 0.9) * 0.4;
      paint *= 0.95 + 0.2 * broad;
      // Some tufts are yellower and some darker, as in a real lawn.
      if (vKind == 14 && vDist < 30.0) paint *= mix(vec3(1.0), mix(vec3(0.88, 0.95, 0.9), vec3(1.13, 1.05, 0.96), soft(vNear.xz * 5.0) * 0.6 + soft(vNear.xz * 23.0) * 0.4), 1.0 - smoothstep(8.0, 30.0, vDist));
    }
    #ifndef BLADES
    if (vKind == 14) {
      if (vDist < 160.0 && !wall) {
        paint *= 1.0 + 0.38 * grassDetail(vPos.xz, vDist);
        if (px < 0.025) {
          vec2 p = vNear.xz * mat2(0.8, 0.6, -0.6, 0.8);
          float grain = (soft(p * 38.0) - 0.5) * (1.0 - smoothstep(0.008, 0.025, px));
          grain += (soft(vNear.xz * 97.0) - 0.5) * (1.0 - smoothstep(0.003, 0.01, px));
          paint *= 1.0 + 0.18 * grain;
          if (px < 0.018) paint *= mix(1.0, turf(vNear.xz, px), 1.0 - smoothstep(0.005, 0.018, px));
        }
      }
    } else if (vKind == 15) {
      // Keep the local plants' own colors. Smaller sprays break up the sides as well as the top.
      if (vDist < 160.0) {
        float close = 1.0 - smoothstep(20.0, 160.0, vDist);
        clump = mix(0.5, noise(vPos * 5.3), close);
        paint *= leafShade(clump, 1.0);
        if (px < 0.12) paint *= leafShade(noise(vPos * 17.0), close * (1.0 - smoothstep(0.03, 0.12, px)));
        if (px < 0.03) {
          vec2 p = abs(n.y) > 0.6 ? vNear.xz : abs(n.x) > abs(n.z) ? vNear.zy : vNear.xy;
          float blur = clamp(px * 5.0, 0.012, 0.09);
          float low = leafLayer(p * 16.0, 0.89, blur);
          float high = leafLayer(p * mat2(0.8, 0.6, -0.6, 0.8) * 12.0 + 0.37, low, blur);
          paint *= mix(1.0, high, close * (1.0 - smoothstep(0.006, 0.03, px)));
        }
      }
    #ifndef SOLID
    } else if (vKind == 10 || vKind == 11) {
      // A picture can repeat. From far away it stays inside its own spot on the sheet.
      vec4 spot = uSpots[vSpot]; vec2 dx = dFdx(vPicture), dy = dFdy(vPicture); float wide = max(1.0, 8.0 * max(length(dx), length(dy)));
      vec4 c = textureGrad(uSheet, spot.xy + fract(vPicture) * spot.zw, dx * spot.zw / wide, dy * spot.zw / wide);
      // Smaller than that, a pattern would shimmer, so it fades to its average.
      float blur = smoothstep(1.0, 3.0, wide);
      if (blur > 0.0) {
        vec4 all = vec4(0.0);
        for (int i = 0; i < 16; i++) { vec4 one = textureGrad(uSheet, spot.xy + (vec2(float(i % 4), float(i / 4)) + 0.5) * 0.25 * spot.zw, vec2(spot.z * 0.125, 0.0), vec2(0.0, spot.w * 0.125)); all += vec4(one.rgb * one.a, one.a); }
        c = mix(c, vec4(all.rgb / max(all.a, 0.001), all.a / 16.0), blur);
      }
      // Up close the edge of a cutout is sharp. Far away a mesh lets part of the light through.
      cover = mix(clamp((c.a - 0.5) / max(fwidth(c.a), 0.001) + 0.5, 0.0, 1.0), c.a, max(blur, smoothstep(0.02, 0.1, max(length(dx), length(dy)))));
      if (cover < 0.05) discard;
      paint *= c.rgb; rough = 0.5; lamp = 0.9;
    #endif
    } else if (weathered) {
      float grain = 1.0 - smoothstep(0.03, 0.12, px);
      // Limestone is warmer than the open sky makes it look.
      if (vKind < 2 || vKind == 13) paint = pow(paint, vec3(0.86)) * vec3(1.03, 1.0, 0.94);
      if (wall) paint *= 1.0 - 0.12 * smoothstep(0.55, 0.85, noise(vNear * vec3(1.1, 0.1, 1.1)));
      if (grain > 0.0) paint *= 1.0 + (noise(vNear * 11.0) - 0.5) * 0.16 * grain;
      if (wall && (vKind == 0 || vKind == 2 || vKind == 13)) {
        vec2 block = vKind != 2 ? vec2(1.1, 0.42) : vec2(0.225, 0.075);
        float row = floor(at.y / block.y), sharp = 1.0 - smoothstep(block.y * 0.16, block.y * 0.5, px);
        if (sharp > 0.0) {
          vec2 q = vec2(at.x / block.x + mod(row, 2.0) * 0.5, at.y / block.y), f = fract(q), gap = min(f, 1.0 - f) * block;
          float joint = 1.0 - smoothstep(0.0, max(block.y * 0.06, px * 1.2), min(gap.x, gap.y)), one = hash(vec3(floor(q.x), row, 5.0));
          paint *= 1.0 + (one - 0.5) * (vKind != 2 ? 0.13 : 0.36) * sharp;
          paint *= 1.0 - joint * 0.26 * sharp;
        }
      }
      if (vKind == 3) {
        float seam = fract(at.x / 0.6), sharp = 1.0 - smoothstep(0.08, 0.3, px);
        paint *= 1.0 - 0.2 * sharp * (1.0 - smoothstep(0.03, 0.09, min(seam, 1.0 - seam)));
        rough = 0.6; shine = 0.12;
      }
    } else if (vKind == 4) { rough = 0.35; shine = 0.14; paint *= 0.95 + 0.1 * noise(vNear * 0.8); }
    else if (vKind == 5) { rough = 0.4; shine = 0.4; }
    else if (vKind == 6) { rough = 0.3; shine = 0.55; paint *= 0.9 + 0.2 * noise(vNear * 1.3); }
    else if (vKind == 8) { rough = 0.08; shine = 0.5; vec3 room = floor(vNear * vec3(0.62, 0.3, 0.62) + n * 0.01); lamp = step(0.55, hash(room)) * (0.4 + 0.6 * hash(room + 7.0)); }
    else { lamp = 1.0; if (vKind == 12) paint = mix(min(paint * 1.65, vec3(1.0)), paint, uNight); }
    #endif
    if (weathered || vKind == 14) paint *= mix(vec3(0.88, 0.86, 0.82), vec3(1.0), smoothstep(0.05, 0.5, open));
    paint = mix(paint, vec3(dot(paint, vec3(0.3, 0.59, 0.11))), 0.12);
    if (vKind == 15) paint = leafSnow(paint, n.y, clump, vPos.y);
    else if (n.y > 0.35) paint = mix(paint, vec3(1.1), frostAt(vPos.y) * 0.9 * open * smoothstep(0.35, 0.7, n.y));

    vec3 tone = uTone[3];
    paint = mix(paint, tone, uHelp * 0.6);

    float facing = max(dot(n, uSun), 0.0), sun = facing * (1.0 - uStorm * 0.75);
    if (sun > 0.0) {
      sun *= own(vPos, flat2);
      #ifdef PHOTO
      // Other buildings' shadows, looked up a little way out so the plain shape doesn't shade the detailed one.
      if (sun > 0.0) sun *= reached(vPos + uSun * 6.0, n);
      #endif
    }
    float sky = mix(0.5, 1.24, sqrt(open));
    vec3 ambient = uShade * skylight(n) * sky;
    // Light the ground sends back up warms the underside of ledges.
    ambient += uBeam * vec3(0.10, 0.085, 0.06) * (0.5 - 0.5 * n.y) * open;
    vec3 lit = paint * (ambient + uBeam * sun * 0.74);
    // Pale stone in full sun keeps its joints and carving instead of turning white.
    lit = mix(lit, 0.72 + 0.3 * (1.0 - exp(-(lit - 0.72) / 0.3)), step(0.72, lit));
    if (shine > 0.0) {
      vec3 r = reflect(-eye, n), seen = r.y > 0.0 ? skyIn(r) : streetIn(r);
      #ifdef MIRROR
      // A little way out, past the plain shape that the picture of the roofs holds.
      if (vKind == 8 && vDist < 1500.0) seen = mirrored(vPos + n * 4.0, r, uFoot, 1.0 - smoothstep(180.0, 450.0, vDist));
      #endif
      float graze = pow(1.0 - max(dot(n, eye), 0.0), 4.0), much = clamp(shine + (1.0 - shine) * graze * (1.0 - rough), 0.0, 1.0) * mix(0.4, 1.0, open);
      bool metal = vKind == 5 || vKind == 6;
      lit = mix(lit, seen * (metal ? paint * 1.35 : vec3(0.85)), much * (metal ? 0.8 : 0.7));
      lit += uGlare * (metal ? paint : vec3(1.0)) * pow(max(dot(r, normalize(uDisc)), 0.0), mix(160.0, 12.0, rough)) * step(0.001, sun) * shine * 1.3 * (1.0 - uStorm);
    }
    float over = vPos.y - uFoot;
    lit *= mix(0.82, 1.0, smoothstep(0.0, 8.0, over));
    // After dark: lit windows and lamps, and floodlights from below.
    float night = uNight, within = 1.0;
    #ifdef TUNNELED
    vec4 inside = tunnelAt(vPos, n);
    within = inside.a;
    lit = lit * within + paint * inside.rgb;
    // Lamps burn in a tunnel at any hour.
    night = max(night, 1.0 - within);
    #endif
    if (night > 0.0) {
      vec3 warm = vec3(1.0, 0.76, 0.46);
      if (vKind == 10) lit = mix(lit, paint * vec3(1.0, 0.95, 0.82), night * lamp);
      else if (vKind == 9) lit = mix(lit, mix(paint, warm, 0.42) * (0.78 + 0.37 * abs(n.x * 0.8 + n.z * 0.6)), night);
      // Lamps on the ground all around, so what faces up or hides in a corner stays darker and every ledge shows.
      else if (vKind == 13) lit = mix(lit, paint * vec3(0.98, 1.0, 1.03) * (0.64 + 0.36 * abs(n.x * 0.8 + n.z * 0.6)) * mix(0.38, 1.0, open) * (1.0 - 0.45 * max(n.y, 0.0)) * (0.9 + 0.22 * exp(-max(over, 0.0) / 16.0)), night);
      else if (vKind == 12) lit = mix(lit, paint * (0.80 + 0.22 * abs(n.x * 0.8 + n.z * 0.6) + 0.16 * n.y + 0.22 * exp(-max(over, 0.0) / 5.0)), night);
      else if (vKind == 8) lit += warm * lamp * night * 0.7;
      else lit += paint * vec3(1.0, 0.72, 0.42) * night * within * (0.22 + 0.5 * exp(-max(over, 0.0) / 22.0)) * mix(0.35, 1.0, open) * (0.65 - 0.35 * n.y) + paint * spilledOn(vPos, n, over) * within;
    }
    gl_FragColor = vec4(haze(lit, vDist, vPos), cover);
  }
`;
