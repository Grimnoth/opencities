/** The moving pictures that a big screen can show, by name. Each is drawn in code, so none is anybody's film, and they need no download. */
export const SHOWS = ["chevrons", "nebula", "sky", "bubbles", "petals", "suits", "ribbons", "words", "stands", "shards", "glow", "tides", "surf", "flock"] as const;
export type ShowName = (typeof SHOWS)[number];

/** `show(m, size, t)`: `m` is a spot in meters from the screen's middle, along it and across it. `SHOW` picks which one, so the graphics chip only ever gets one at a time. */
export const showsShader = /* glsl */ `
  uniform sampler2D uBoard; uniform vec4 uWords;
  #define TAP(at) texture2D(uBoard, at, -1.0)
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0)), f.x), f.y); }
  float clouds(vec2 p) { return soft2(p) * 0.52 + soft2(p * 2.1 + 3.7) * 0.27 + soft2(p * 4.3 + 9.1) * 0.14 + soft2(p * 8.7 + 1.3) * 0.07; }
  vec3 rainbow(float x) { return 0.55 + 0.45 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
  float star5(vec2 p, float r) { float a = atan(p.x, p.y), k = 6.2832 / 5.0; a = mod(a + k * 0.5, k) - k * 0.5; vec2 q = length(p) * vec2(abs(sin(a)), cos(a)); return dot(q - vec2(0.0, r), normalize(vec2(0.72, 0.30))); }
  float heart(vec2 p) { p.y += 0.25; p.x = abs(p.x); if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.3536; return sqrt(min(dot(p - vec2(0.0, 1.0), p - vec2(0.0, 1.0)), dot(p - 0.5 * max(p.x + p.y, 0.0), p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }
  /** The four suits of a deck of cards. */
  float suit(vec2 p, float k) {
    if (k < 0.5) return heart(p * 1.05);
    if (k < 1.5) return (abs(p.x) * 1.25 + abs(p.y)) - 0.72;
    if (k < 2.5) return min(heart(vec2(p.x, -p.y + 0.12) * 1.1), max(abs(p.x) - 0.07 - 0.12 * max(0.0, -p.y - 0.35), abs(p.y + 0.55) - 0.28));
    vec2 q = vec2(abs(p.x), p.y); return min(min(length(q - vec2(0.27, -0.05)) - 0.25, length(p - vec2(0.0, 0.36)) - 0.25), max(abs(p.x) - 0.07, abs(p.y + 0.42) - 0.34));
  }
  vec3 show(vec2 m, vec2 size, float t) {
    vec2 s = m / size;
    #if SHOW == 0
      // Arrows of light that rush down the street.
      float v = m.x * 0.30 + abs(m.y) * 0.62 - t * 3.6, band = floor(v / 6.2832), line = smoothstep(0.72, 0.93, sin(v)), fine = smoothstep(0.90, 0.99, sin(v * 3.0 + 1.0)), side = smoothstep(0.24, 0.5, abs(s.y));
      vec3 base = mix(vec3(0.92, 0.02, 0.24), vec3(0.62, 0.05, 0.78), 0.5 + 0.5 * sin(m.x * 0.03 - t * 0.4)); base = mix(base, vec3(0.05, 0.45, 1.0), side * 0.75);
      return base * (0.72 + 0.28 * h21(vec2(band, 3.0))) + line * vec3(1.0, 0.94, 0.96) + fine * 0.35 * vec3(0.3, 0.95, 1.0);
    #endif
    #if SHOW == 1
      // A walk through deep space.
      vec2 p = vec2(m.x - t * 4.0, m.y) * 0.055; float a = clouds(p + vec2(t * 0.05, 0.0)), b = clouds(p * 1.4 + a * 2.4 + vec2(4.0, -t * 0.06)), c = clouds(p * 0.7 - b * 1.6 + 9.0);
      vec3 q = mix(vec3(0.01, 0.01, 0.09), vec3(0.42, 0.05, 0.62), smoothstep(0.35, 0.75, a)); q = mix(q, vec3(0.05, 0.34, 1.0), smoothstep(0.45, 0.85, b) * 0.85); q += vec3(1.0, 0.36, 0.10) * pow(smoothstep(0.42, 0.88, c), 2.2) * 1.5; q += vec3(1.0, 0.75, 0.55) * pow(smoothstep(0.62, 0.9, b * a * 1.8), 3.0);
      for (float k = 1.0; k < 3.5; k++) { vec2 g = vec2(m.x - t * 0.9 * k, m.y) * (0.75 / k), i = floor(g); float r = h21(i + k * 7.0); q += (0.7 + 0.3 * sin(t * 2.0 + r * 40.0)) * smoothstep(0.17, 0.02, length(fract(g) - 0.5 - 0.3 * (vec2(r, h21(i + 5.0)) - 0.5))) * step(0.86, r) * vec3(0.9, 0.95, 1.0); }
      return q;
    #endif
    #if SHOW == 2
      // Open sky between two rows of balloons.
      float edge = 0.17 + 0.05 * sin(m.x * 0.055 - t * 0.5), cloud = smoothstep(0.46, 0.72, clouds(vec2(m.x - t * 3.0, m.y * 1.3) * 0.075));
      vec3 sky = mix(mix(vec3(0.05, 0.22, 0.86), vec3(0.20, 0.52, 1.0), s.y + 0.5), vec3(1.0), cloud);
      vec2 g = vec2(m.x * 0.26 - t * 0.9, abs(m.y) * 0.42); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = fract(g) - 0.5; float puff = sqrt(max(0.0, 1.0 - dot(f, f) * 2.6));
      vec3 skin = (m.y > 0.0 ? vec3(0.42, 0.95, 0.10) : vec3(0.42, 0.12, 1.0)) * (0.25 + 0.95 * puff) + pow(puff, 14.0) * 0.5;
      return mix(sky, skin, smoothstep(edge - 0.012, edge + 0.012, abs(s.y)));
    #endif
    #if SHOW == 3
      // Glass balls that drift by, some near and some far.
      vec3 c = mix(vec3(0.01, 0.02, 0.16), vec3(0.03, 0.10, 0.42), s.y + 0.5);
      for (float k = 0.0; k < 4.0; k++) {
        float z = 0.055 + k * 0.035; vec2 g = vec2(m.x - t * (2.4 - k * 0.35), m.y + sin(t * 0.3 + k) * 2.0) * z + k * 5.3, i = floor(g); float r = h21(i + k * 3.1), big = 0.20 + 0.26 * h21(i + 8.0); vec2 f = fract(g) - 0.5 - (0.5 - big) * 0.9 * (vec2(r, h21(i + 2.0)) * 2.0 - 1.0); float d = length(f) / big;
        if (d < 1.0 && r > 0.22) { vec3 tone = mix(vec3(0.25, 0.85, 1.0), mix(vec3(1.0), vec3(0.45, 0.35, 1.0), step(0.6, r)), step(0.45, r)); float light = 0.22 + 0.75 * pow(d, 3.0) + 0.9 * smoothstep(0.34, 0.12, length(f / big - vec2(-0.35, 0.35))); c = mix(c, tone * light, smoothstep(1.0, 0.94, d) * 0.92); }
      }
      return c;
    #endif
    #if SHOW == 4
      // Leaves of fire on the wind.
      vec3 c = mix(vec3(0.42, 0.07, 0.01), vec3(1.0, 0.42, 0.05), clouds(vec2(m.x - t * 2.0, m.y) * 0.09));
      for (float k = 0.0; k < 5.0; k++) {
        float z = 0.10 + k * 0.045; vec2 g = vec2(m.x - t * (1.1 + k * 0.03), m.y + sin(m.x * 0.04 + t * 0.6 + k * 2.0) * 2.5) * z + k * 3.7, i = floor(g); float r = h21(i + k), a = r * 6.2832 + t * (r - 0.5) * 1.1; vec2 f = fract(g) - 0.5; f = mat2(cos(a), sin(a), -sin(a), cos(a)) * f;
        float leaf = length(vec2(f.x, f.y * (1.9 + 0.8 * sin(t * 1.2 + r * 9.0)))) - 0.36; vec3 tone = mix(vec3(1.0, 0.75, 0.12), mix(vec3(1.0, 0.30, 0.03), vec3(0.75, 0.05, 0.03), step(0.66, r)), step(0.33, r)); c = mix(c, tone * (0.7 + 0.25 * smoothstep(0.03, 0.0, abs(f.y)) + 0.3 * f.x), smoothstep(0.02, -0.02, leaf));
      }
      return c;
    #endif
    #if SHOW == 5
      // Hearts, diamonds, spades and clubs in neon.
      float w = 11.0; vec2 g = vec2(m.x - t * 2.6, m.y) / w + 0.5, i = floor(g), f = (fract(g) - 0.5) * 2.15; float k = mod(i.x + i.y * 2.0, 4.0), d = suit(f.yx * vec2(1.0, -1.0), k), beat = 0.65 + 0.35 * sin(t * 1.5 - i.x * 0.9);
      vec3 tone = k < 0.5 ? vec3(1.0, 0.08, 0.30) : k < 1.5 ? vec3(1.0, 0.60, 0.05) : k < 2.5 ? vec3(0.15, 0.65, 1.0) : vec3(0.35, 1.0, 0.35), c = vec3(0.03, 0.0, 0.07) + vec3(0.30, 0.0, 0.42) * (smoothstep(0.46, 0.5, abs(fract(g.x) - 0.5)) + smoothstep(0.46, 0.5, abs(fract(g.y) - 0.5))) * 0.8;
      return c + tone * beat * (exp(-abs(d) * 9.0) * 0.9 + smoothstep(0.07, 0.03, abs(d)) * 0.9) + tone * 0.22 * step(d, 0.0) + vec3(1.0) * smoothstep(0.03, 0.0, abs(d)) * 0.7 * beat;
    #endif
    #if SHOW == 6
      // Silk ribbons on black.
      vec3 c = vec3(0.01, 0.0, 0.05);
      for (float k = 0.0; k < 7.0; k++) { float y = (sin(m.x * (0.028 + k * 0.006) - t * (0.38 + k * 0.06) + k * 1.9) * 0.33 + sin(m.x * 0.071 + t * 0.4 + k * 4.0) * 0.10) * size.y, wide = 1.1 + 1.5 * (0.5 + 0.5 * sin(m.x * 0.05 + k * 2.3 + t)), d = abs(m.y - y); c += rainbow(k * 0.11 + m.x * 0.0022 - t * 0.05 + 0.78) * (exp(-d * d / (wide * wide)) * 0.8 + 0.20 * exp(-d * 0.35)); }
      return c;
    #endif
    #if SHOW == 7
      // The town's name flies by over a sunburst.
      float every = 92.0, x = m.x - t * 5.0, r = length(vec2(mod(x, every) - every * 0.5, m.y)), a = atan(m.y, mod(x, every) - every * 0.5), ray = step(0.5, fract(a * 16.0 / 6.2832 + t * 0.12)); vec3 c = mix(vec3(0.42, 0.02, 0.42), vec3(0.95, 0.18, 0.10), mix(0.5, ray, smoothstep(5.0, 13.0, r))) * (0.45 + 0.55 * smoothstep(40.0, 4.0, r));
      // It reads for people who look down the street, so each line runs across it.
      vec2 whole = vec2(textureSize(uBoard, 0)); float shape = uWords.z * whole.x / max(uWords.w * whole.y, 0.001); vec2 f = vec2(m.y / (size.y * 0.90) + 0.5, 0.5 - (mod(x, every) - every * 0.5) / (size.y * 0.90) * shape); if (uWords.z > 0.0 && f.x > 0.0 && f.x < 1.0 && f.y > 0.0 && f.y < 1.0) { vec4 w = TAP(vec2(uWords.x + f.x * uWords.z, 1.0 - (uWords.y + (1.0 - f.y) * uWords.w))); c = mix(c, w.rgb / max(w.a, 0.02), smoothstep(0.2, 0.6, w.a)); }
      return c;
    #endif
    #if SHOW == 8
      // Through the stadium's tall doors: the field, the stands, and a torch.
      float y = s.y + 0.5; vec3 c = mix(vec3(0.02, 0.03, 0.05), vec3(0.10, 0.13, 0.19), y);
      float row = m.y * 1.1 - abs(m.x) * 0.05; c += step(0.62, h21(floor(vec2(m.x * 1.4, row)))) * mix(vec3(0.62, 0.66, 0.74), vec3(0.2, 0.22, 0.28), h21(floor(vec2(m.x * 1.4, row)) + 4.0)) * smoothstep(0.24, 0.30, y) * (1.0 - smoothstep(0.62, 0.80, y)) * (0.35 + 0.65 * step(0.996, h21(floor(vec2(m.x * 1.4, row)) + floor(t * 2.5))) * 3.0);
      c = mix(c, mix(vec3(0.05, 0.42, 0.13), vec3(0.09, 0.62, 0.20), step(0.5, fract(m.x / 9.0))) + step(0.94, fract(m.x / 4.5)) * 0.4, 1.0 - smoothstep(0.17, 0.20, y)); c += vec3(0.75, 0.88, 1.0) * exp(-abs(y - 0.86) * 26.0) * (0.55 + 0.45 * step(0.4, fract(m.x / 3.2)));
      float flame = exp(-pow(m.x / (2.2 + 0.7 * sin(t * 7.0 + m.y)), 2.0)) * smoothstep(0.55, 0.62, y) * (1.0 - smoothstep(0.66, 0.88, y + 0.04 * sin(t * 9.0))); c = mix(c, vec3(0.16, 0.17, 0.20), step(abs(m.x), 2.6 - 1.4 * y) * step(y, 0.58)); return c + vec3(1.0, 0.55, 0.16) * flame * 1.6;
    #endif
    #if SHOW == 9
      // Silver blades that turn in a black wind, with the city's name.
      vec2 p = m * 0.055; float a = clouds(p * vec2(0.6, 1.0) + vec2(-t * 0.18, 0.0)), k = p.x * 1.3 + p.y * 2.2 - t * 0.35 + a * 1.2, blade = abs(fract(k) - 0.5) * 2.0; vec3 c = mix(vec3(0.015, 0.018, 0.03), vec3(0.72, 0.78, 0.90), pow(blade, 5.0)) + vec3(0.25, 0.32, 0.55) * pow(max(0.0, sin(m.x * 0.06 - t * 1.3)), 8.0) * 0.7;
      vec2 whole = vec2(textureSize(uBoard, 0)); float shape = uWords.z * whole.x / max(uWords.w * whole.y, 0.001); vec2 f = vec2(m.x / (size.x * 0.66) + 0.5, m.y / (size.x * 0.66) * shape + 0.5); if (uWords.z > 0.0 && f.x > 0.0 && f.x < 1.0 && f.y > 0.0 && f.y < 1.0) { vec4 w = TAP(vec2(uWords.x + f.x * uWords.z, 1.0 - (uWords.y + (1.0 - f.y) * uWords.w))); c = mix(c * (1.0 - 0.6 * smoothstep(0.02, 0.4, w.a)), vec3(1.05), smoothstep(0.2, 0.6, w.a)); }
      return c;
    #endif
    #if SHOW == 10
    // A clear roof with the lights on under it.
    float r = length(s) * 2.0, net = smoothstep(0.42, 0.5, abs(fract(m.x / 8.0) - 0.5)) + smoothstep(0.42, 0.5, abs(fract(m.y / 8.0) - 0.5));
    return mix(vec3(0.62, 0.74, 1.0), vec3(0.42, 0.36, 0.95), 0.5 + 0.5 * sin(t * 0.25 + r * 2.0)) * (0.50 - 0.30 * r * r) * (1.0 - 0.35 * min(net, 1.0)) * (0.88 + 0.12 * soft2(m * 0.12 + t * 0.1));
    #endif
    #if SHOW == 11
      // White light that swells, climbs and crosses, slow like the water under a bridge. It never repeats.
      float a = clouds(vec2(m.x * 0.010 - t * 0.16, m.y * 0.022 + t * 0.10)), swell = smoothstep(0.42, 0.72, a);
      float cross = pow(0.5 + 0.5 * sin(m.x * 0.017 + t * 0.55 + 1.4 * sin(m.y * 0.04 + t * 0.21)), 5.0) * smoothstep(0.35, 0.6, soft2(vec2(m.x * 0.004 + t * 0.05, 4.0)));
      float rise = fract(s.y * 0.8 - t * 0.11 + soft2(vec2(m.x * 0.013, 9.0)) * 1.7), climb = smoothstep(0.0, 0.10, rise) * smoothstep(0.55, 0.10, rise), turn = 0.5 + 0.5 * sin(t * 0.07);
      return vec3(0.94, 0.97, 1.0) * (0.07 + 0.95 * swell * mix(0.5, 1.0, turn) + 0.8 * cross + 0.85 * climb * (1.0 - 0.75 * turn));
    #endif
    #if SHOW == 12
      // Waves that roll in under an evening sky, soft and out of focus, all the way around a tower.
      vec2 ring = vec2(cos(s.x * 6.2832), sin(s.x * 6.2832)); float y = s.y + 0.5, shore = 0.42 + 0.05 * (soft2(ring * 2.0 + t * 0.10) - 0.5), deep = 1.0 / (1.25 - min(y, shore) * 2.0);
      float sky = clouds(ring * 1.6 + vec2(t * 0.05, y * 1.2)), swell = sin(deep * 9.0 + t * 0.8 + 5.0 * soft2(ring * 2.2 + t * 0.06)), foam = smoothstep(0.35, 1.0, swell) * smoothstep(0.25, 0.65, soft2(ring * 4.0 + vec2(t * 0.12, deep * 1.5)));
      vec3 air = mix(mix(vec3(0.95, 0.44, 0.26), vec3(0.62, 0.32, 0.55), smoothstep(0.40, 0.72, y)), vec3(0.18, 0.24, 0.58), smoothstep(0.60, 1.0, y)) * (0.45 + 0.75 * sky), sea = mix(mix(vec3(0.03, 0.12, 0.28), vec3(0.10, 0.28, 0.44), 0.5 + 0.5 * swell), vec3(0.70, 0.84, 0.90), foam);
      return mix(sea, air, smoothstep(shore - 0.10, shore + 0.10, y));
    #endif
    #if SHOW == 13
      // Birds that cross a pale sky, as large soft shapes.
      vec2 ring = vec2(cos(s.x * 6.2832), sin(s.x * 6.2832)); float y = s.y + 0.5, bird = 0.0, cells = max(4.0, floor(size.x / 20.0));
      vec3 c = mix(vec3(0.82, 0.58, 0.44), vec3(0.24, 0.42, 0.70), y) * (0.50 + 0.6 * clouds(ring * 1.8 + vec2(t * 0.06, y)));
      for (float k = 0.0; k < 2.0; k++) { float x = fract(s.x + 0.5 - t * (0.012 + 0.006 * k) + k * 0.37) * cells, i = floor(x), r = h21(vec2(i, k + 3.0)); vec2 f = vec2((fract(x) - 0.5) * size.x / cells, m.y - (r - 0.5) * size.y * 0.6 - sin(t * 0.5 + r * 9.0) * 2.0); float flap = sin(t * (2.6 + r) + r * 20.0) * 0.55, wing = abs(f.y - abs(f.x) * flap) - 2.3 * (1.0 - abs(f.x) / 8.0); bird = max(bird, smoothstep(1.3, -1.3, wing) * smoothstep(8.5, 6.5, abs(f.x)) * step(0.25, r)); }
      return mix(c, vec3(0.03, 0.04, 0.10), bird * 0.9);
    #endif
  }
`;
