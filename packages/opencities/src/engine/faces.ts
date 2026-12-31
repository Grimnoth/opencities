/** The faces a round screen can make, drawn and animated by the graphics chip. All of them are our own drawings. */
export const FACES = ["smile", "love", "cool", "wink", "boom", "party", "sleep", "jackpot", "cowboy", "alien", "rocker", "melt"] as const;
export type Face = (typeof FACES)[number];

/** `face(which, p, t)` colors a spot of the ball: `p` goes from -1 to 1, right and up, and `t` is seconds since the face came on. The ground hides everything below about -0.42. Nothing may repeat three times a second or more, because fast flashing can be dangerous for people with photosensitive epilepsy. */
export const facesShader = /* glsl */ `
  const vec3 INK = vec3(0.23, 0.12, 0.04);
  float edge(float d) { float w = max(fwidth(d), 0.0005); return 1.0 - smoothstep(-w, w, d); }
  float ovalAt(vec2 p, vec2 c, vec2 r) { return edge((length((p - c) / r) - 1.0) * min(r.x, r.y)); }
  float lineAt(vec2 p, vec2 a, vec2 b, float r) { vec2 q = p - a, d = b - a; return edge(length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r); }
  float boxAt(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return edge(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r); }
  /** Part of a ring: its middle, its radius, how thick, and how far it reaches to each side of straight down. */
  float bowAt(vec2 p, vec2 c, float R, float r, float half2) { vec2 q = p - c; float a = atan(q.x, -q.y), b = clamp(a, -half2, half2); return edge(length(q - R * vec2(sin(b), -cos(b))) - r); }
  float heartAt(vec2 p, vec2 c, float s) { vec2 q = (p - c) / s; q.y -= 0.1; q.x = abs(q.x); q.y += 0.55; float d = q.y + q.x > 1.0 ? sqrt(dot(q - vec2(0.25, 0.75), q - vec2(0.25, 0.75))) - 0.3536 : sqrt(min(dot(q - vec2(0.0, 1.0), q - vec2(0.0, 1.0)), dot(q - 0.5 * max(q.x + q.y, 0.0), q - 0.5 * max(q.x + q.y, 0.0)))) * sign(q.x - q.y); return edge(d * s); }
  vec2 spin(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
  float rand(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  /** The round skin, with light from above and warm cheeks. */
  vec3 skin(vec2 p, vec3 high, vec3 low) {
    float r = length(p - vec2(0.0, 0.12));
    vec3 c = mix(high, low, smoothstep(0.2, 1.12, r));
    return mix(c, vec3(1.0, 1.0, 0.9), 0.5 * (1.0 - smoothstep(0.0, 0.55, length((p - vec2(-0.3, 0.74)) * vec2(1.0, 1.7)))));
  }
  vec3 yellow(vec2 p) { return skin(p, vec3(1.0, 0.86, 0.20), vec3(1.0, 0.60, 0.04)); }
  vec3 blush(vec3 c, vec2 p, float much) { vec2 q = (vec2(abs(p.x), p.y) - vec2(0.58, 0.10)) / vec2(0.18, 0.12); return mix(c, vec3(1.0, 0.36, 0.26), much * (1.0 - smoothstep(0.15, 1.0, length(q)))); }
  /** An open, laughing mouth with teeth and a tongue. */
  vec3 laugh(vec3 c, vec2 p, float y, float w, float h) {
    vec2 q = (p - vec2(0.0, y)) / vec2(w, h); float in2 = edge((length(q) - 1.0) * h) * edge((q.y - 0.02) * h);
    vec3 m = mix(vec3(0.36, 0.05, 0.05), vec3(0.95, 0.32, 0.36), ovalAt(p, vec2(0.0, y - h * 0.98), vec2(w * 0.62, h * 0.52)));
    m = mix(m, vec3(1.0), edge((-q.y - 0.24) * h) * edge((abs(q.x) - 0.86) * w));
    return mix(c, m, in2);
  }
  float blinkAt(float t, float every) { float s = fract(t / every); return 1.0 - 0.94 * (1.0 - smoothstep(0.0, 0.035, abs(s - 0.5))); }

  vec3 smileFace(vec2 p, float t) {
    p -= vec2(0.08 * sin(t * 0.8), 0.03 * sin(t * 1.1)); vec3 c = blush(yellow(p), p, 0.35); float b = blinkAt(t, 3.1);
    float d = max(ovalAt(p, vec2(-0.29, 0.42), vec2(0.095, 0.17 * b)), ovalAt(p, vec2(0.29, 0.42), vec2(0.095, 0.17 * b)));
    d = max(d, bowAt(p, vec2(0.0, 0.34), 0.53, 0.036, 1.03)); d = max(d, max(ovalAt(p, vec2(-0.455, 0.067), vec2(0.055)), ovalAt(p, vec2(0.455, 0.067), vec2(0.055))));
    return mix(c, INK, d);
  }
  vec3 loveFace(vec2 p, float t) {
    // One beat at a time, because a double beat flashes red too often.
    float beat = exp(-pow((fract(t * 0.6) - 0.15) * 11.0, 2.0)); vec3 c = blush(yellow(p), p, 0.6);
    for (int i = 0; i < 9; i++) { float n = float(i), k = fract(t * 0.16 + rand(n)); vec2 at = vec2(rand(n + 3.0) * 1.8 - 0.9 + 0.07 * sin(t * 1.5 + n), -0.5 + 1.6 * k); c = mix(c, vec3(1.0, 0.25, 0.42), 0.55 * heartAt(p, at, 0.07 + 0.07 * rand(n + 9.0)) * sin(k * 3.1416)); }
    c = laugh(c, p, 0.12, 0.46, 0.44);
    for (int i = 0; i < 2; i++) { vec2 at = vec2(i == 0 ? -0.33 : 0.33, 0.45); float size = 0.40 * (1.0 + 0.16 * beat); c = mix(c, vec3(0.70, 0.02, 0.10), heartAt(p, at, size * 1.13)); c = mix(c, vec3(1.0, 0.12, 0.24), heartAt(p, at, size)); c = mix(c, vec3(1.0, 0.72, 0.76), 0.85 * ovalAt(spin(p - at, 0.6), vec2(-0.085, 0.085) * (1.0 + 0.16 * beat), vec2(0.055, 0.028))); }
    return c;
  }
  vec3 coolFace(vec2 p, float t) {
    p = spin(p - vec2(0.0, 0.1), 0.07 * sin(t * 1.4)) + vec2(0.0, 0.1); vec3 c = yellow(p);
    c = mix(c, INK, bowAt(p - vec2(0.1, 0.0), vec2(0.0, 0.42), 0.55, 0.036, 0.72));
    // The shades slide down into place.
    float drop = 1.3 * exp(-t * 2.4); vec2 q = p - vec2(0.0, 0.43 + drop);
    float glass = max(boxAt(q, vec2(-0.31, 0.0), vec2(0.27, 0.17), 0.10), boxAt(q, vec2(0.31, 0.0), vec2(0.27, 0.17), 0.10)), frame = max(glass, boxAt(q, vec2(0.0, 0.10), vec2(0.95, 0.045), 0.02));
    vec3 g = mix(vec3(0.02, 0.02, 0.05), vec3(0.20, 0.13, 0.42), smoothstep(0.15, -0.2, q.y)); float gleam = exp(-pow((q.x + q.y * 0.7 - (fract(t * 0.2) * 5.0 - 2.2)) * 9.0, 2.0));
    c = mix(c, vec3(0.02), frame); c = mix(c, g + vec3(0.9, 0.95, 1.0) * gleam, glass * 0.98);
    for (int i = 0; i < 2; i++) c = mix(c, vec3(1.0), 0.5 * glass * lineAt(q, vec2(i == 0 ? -0.46 : 0.16, 0.10), vec2(i == 0 ? -0.38 : 0.24, 0.10), 0.018));
    return c;
  }
  vec3 winkFace(vec2 p, float t) {
    p = spin(p - vec2(0.0, 0.1), 0.11 * sin(t * 1.6)) + vec2(0.0, 0.1); vec3 c = blush(yellow(p), p, 0.5); float wink = smoothstep(0.2, 0.6, sin(t * 1.6));
    c = laugh(c, p, 0.13, 0.46, 0.36);
    vec2 q = p - vec2(0.10 + 0.05 * sin(t * 3.0), -0.17); float tongue = max(boxAt(q, vec2(0.0, 0.0), vec2(0.155, 0.17), 0.15), 0.0); c = mix(c, vec3(0.98, 0.34, 0.42), tongue); c = mix(c, vec3(0.78, 0.18, 0.27), tongue * lineAt(q, vec2(0.0, 0.12), vec2(0.0, -0.06), 0.012));
    c = mix(c, INK, ovalAt(p, vec2(-0.29, 0.45), vec2(0.105, 0.18)) ); c = mix(c, vec3(1.0), ovalAt(p, vec2(-0.26, 0.52), vec2(0.034, 0.045)));
    float open2 = ovalAt(p, vec2(0.29, 0.45), vec2(0.105, 0.18)) * (1.0 - wink), shut2 = max(lineAt(p, vec2(0.17, 0.53), vec2(0.40, 0.45), 0.032), lineAt(p, vec2(0.17, 0.37), vec2(0.40, 0.45), 0.032)) * wink;
    return mix(c, INK, max(open2, shut2));
  }
  vec3 boomFace(vec2 p, float t) {
    float shake = 0.014 * sin(t * 7.0); vec2 q = p + vec2(shake, 0.0); vec3 c = yellow(q);
    float lid = 0.60 + 0.035 * sin(q.x * 21.0) + 0.02 * sin(q.x * 47.0);
    vec3 sky = mix(vec3(0.10, 0.04, 0.22), vec3(0.45, 0.10, 0.28), smoothstep(1.0, 0.5, p.y));
    c = mix(c, sky, edge(lid - q.y)); c = mix(c, vec3(1.0, 0.45, 0.08), edge(abs(q.y - lid) - 0.022));
    // The cloud: puffs that swell and turn from white-hot to pink.
    for (int i = 0; i < 16; i++) { float n = float(i), k = fract(t * 0.18 + rand(n)), up = 0.56 + 0.44 * k; vec2 at = vec2((rand(n + 5.0) - 0.5) * (0.42 + 1.25 * k * k), up); float r = 0.07 + 0.16 * sin(k * 2.8); vec3 puff = mix(vec3(1.0, 0.97, 0.72), mix(vec3(1.0, 0.62, 0.16), vec3(0.96, 0.42, 0.50), k), smoothstep(0.0, 0.7, k)); c = mix(c, puff * (0.86 + 0.24 * smoothstep(-r, r, p.y - at.y)), ovalAt(p, at, vec2(r)) * step(lid - 0.05, p.y) * (1.0 - k * k)); }
    for (int i = 0; i < 2; i++) { vec2 e = vec2(i == 0 ? -0.29 : 0.29, 0.30); c = mix(c, INK, ovalAt(q, e, vec2(0.172, 0.182))); c = mix(c, vec3(1.0), ovalAt(q, e, vec2(0.15, 0.16))); c = mix(c, INK, ovalAt(q, e + 0.014 * vec2(sin(t * 6.0), cos(t * 7.0)), vec2(0.05))); }
    return mix(c, vec3(0.36, 0.06, 0.05), ovalAt(q, vec2(0.0, -0.10), vec2(0.13, 0.15 + 0.03 * sin(t * 6.0))));
  }
  vec3 partyFace(vec2 p, float t) {
    vec2 q = spin(p - vec2(0.0, 0.1), 0.10 * sin(t * 1.5)) + vec2(0.0, 0.1); vec3 c = blush(yellow(q), q, 0.5);
    for (int i = 0; i < 2; i++) { float x = i == 0 ? -0.30 : 0.30; c = mix(c, INK, edge(abs(length(q - vec2(x, 0.33)) - 0.13) - 0.032) * step(0.36, q.y)); }
    // A paper horn that rolls out and back.
    float out2 = 0.18 + 0.40 * abs(sin(t * 0.75)); float horn = lineAt(q, vec2(0.02, -0.03), vec2(0.02 + out2, -0.10), 0.062); vec3 stripes = mix(vec3(0.15, 0.55, 1.0), vec3(1.0), step(0.5, fract((q.x + q.y * 0.3) * 5.0))); c = mix(c, stripes, horn); c = mix(c, vec3(1.0, 0.25, 0.5), ovalAt(q, vec2(0.05 + out2, -0.10), vec2(0.10))); c = mix(c, vec3(1.0, 0.7, 0.85), ovalAt(q, vec2(0.05 + out2, -0.10), vec2(0.052)));
    c = mix(c, INK, ovalAt(q, vec2(0.0, -0.02), vec2(0.055)));
    vec2 h = spin(q - vec2(-0.12, 0.66), -0.26); float cone = edge(abs(h.x) - 0.34 * (1.0 - (h.y + 0.02) / 0.42)) * step(-0.02, h.y); c = mix(c, mix(vec3(0.95, 0.16, 0.50), vec3(0.20, 0.85, 0.80), step(0.5, fract((h.y + h.x * 0.45) * 7.0))), cone); c = mix(c, vec3(1.0, 0.92, 0.3), max(ovalAt(h, vec2(0.0, 0.40), vec2(0.075)), lineAt(h, vec2(-0.33, 0.0), vec2(0.33, 0.0), 0.034)));
    for (int i = 0; i < 22; i++) { float n = float(i), k = fract(t * (0.07 + 0.05 * rand(n)) + rand(n + 2.0)); vec2 at = vec2(rand(n + 7.0) * 2.0 - 1.0 + 0.06 * sin(t * 3.0 + n), 1.05 - 1.6 * k), b = spin(p - at, t * 2.0 * (rand(n + 1.0) - 0.5) + n); vec3 hue = 0.55 + 0.45 * cos(6.2832 * (rand(n + 4.0) + vec3(0.0, 0.33, 0.67))); c = mix(c, hue, boxAt(b, vec2(0.0), vec2(0.036, 0.017) * vec2(1.0, 0.4 + 0.6 * abs(sin(t * 1.5 + n))), 0.003)); }
    return c;
  }
  float zed(vec2 p, float s) { p /= s; return max(max(lineAt(p, vec2(-0.5, 0.5), vec2(0.5, 0.5), 0.12), lineAt(p, vec2(0.5, 0.5), vec2(-0.5, -0.5), 0.12)), lineAt(p, vec2(-0.5, -0.5), vec2(0.5, -0.5), 0.12)); }
  vec3 sleepFace(vec2 p, float t) {
    float breath = sin(t * 1.5); vec2 q = p - vec2(0.0, 0.02 * breath); vec3 c = blush(skin(q, vec3(0.98, 0.80, 0.34), vec3(0.52, 0.40, 0.62)), q, 0.4);
    c = mix(c, INK, max(bowAt(q, vec2(-0.31, 0.42), 0.14, 0.03, 1.05), bowAt(q, vec2(0.31, 0.42), 0.14, 0.03, 1.05)));
    c = mix(c, vec3(0.33, 0.07, 0.07), ovalAt(q, vec2(0.0, 0.0), vec2(0.085 + 0.02 * breath, 0.075 + 0.035 * breath)));
    // The bubble grows with every breath.
    float R = 0.13 + 0.09 * breath; vec2 b = q - vec2(0.10 + R * 0.8, 0.13 + R * 0.35); float bub = edge(length(b) - R); c = mix(c, vec3(0.70, 0.90, 1.0), bub * (0.35 + 0.5 * smoothstep(R * 0.5, R, length(b)))); c = mix(c, vec3(1.0), 0.9 * ovalAt(b, vec2(-0.35, 0.4) * R, vec2(0.18, 0.12) * R));
    for (int i = 0; i < 3; i++) { float k = fract(t * 0.24 + float(i) / 3.0); vec2 at = vec2(0.36 + 0.34 * k + 0.05 * sin(k * 9.0), 0.40 + 0.52 * k); c = mix(c, vec3(1.0), zed(p - at, 0.09 + 0.15 * k) * sin(k * 3.1416)); }
    return c;
  }
  float seven(vec2 p) { return max(lineAt(p, vec2(-0.10, 0.14), vec2(0.10, 0.14), 0.030), lineAt(p, vec2(0.10, 0.14), vec2(-0.03, -0.15), 0.030)); }
  vec3 reel(vec2 p, float at) {
    // Sevens, cherries and bars go by, about one a second. Each is a few plain shapes, so a spot never blinks three times in a second.
    float y = p.y + at, n = floor(y / 0.44 + 0.5); vec2 q = vec2(p.x, y - n * 0.44); float which = mod(n, 3.0); vec3 c = vec3(1.0, 0.98, 0.92) * (1.0 - 0.45 * smoothstep(0.08, 0.24, abs(p.y)));
    if (which < 0.5) return mix(c, vec3(0.90, 0.05, 0.10), seven(q));
    if (which < 1.5) { c = mix(c, vec3(0.10, 0.50, 0.15), max(lineAt(q, vec2(-0.06, -0.03), vec2(0.03, 0.15), 0.012), lineAt(q, vec2(0.07, -0.05), vec2(0.03, 0.15), 0.012))); return mix(c, vec3(0.88, 0.04, 0.12), max(ovalAt(q, vec2(-0.065, -0.07), vec2(0.07)), ovalAt(q, vec2(0.075, -0.09), vec2(0.07)))); }
    return mix(c, vec3(0.12, 0.12, 0.55), boxAt(q, vec2(0.0), vec2(0.15, 0.085), 0.02));
  }
  vec3 jackpotFace(vec2 p, float t) {
    // The reels wait until the face is on, because popping in is a flash too.
    t = max(t, 0.0);
    float won = smoothstep(3.0, 3.2, t); vec2 q = p + vec2(0.012 * sin(t * 3.0), 0.0) * won * step(t, 6.0); vec3 c = yellow(q);
    // The rays stand still, and the coins are few, slow and of one color, so a spot never blinks more than three times in a second.
    c = mix(c, vec3(1.0, 0.95, 0.5), won * 0.35 * step(0.5, fract(atan(p.y - 0.2, p.x) * 3.82)));
    for (int i = 0; i < 2; i++) {
      vec2 e = vec2(i == 0 ? -0.31 : 0.31, 0.42); float stop2 = i == 0 ? 2.2 : 3.0, go = 0.44 * (t < stop2 ? (stop2 - t) * 0.42 + 0.05 * (stop2 - t) * (stop2 - t) : 0.0);
      c = mix(c, vec3(0.62, 0.36, 0.02), boxAt(q, e, vec2(0.27, 0.27), 0.08)); c = mix(c, vec3(1.0, 0.80, 0.25), boxAt(q, e, vec2(0.25, 0.25), 0.07)); c = mix(c, reel(q - e, go), boxAt(q, e, vec2(0.20, 0.215), 0.04));
      for (int j = 0; j < 8; j++) { float a = float(j) * 0.7854 + 0.39; vec2 b = e + 0.27 * clamp(vec2(cos(a), sin(a)) * 1.35, -0.93, 0.93); c = mix(c, mix(vec3(1.0, 0.35, 0.2), vec3(1.0, 1.0, 0.75), step(0.5, fract(t * 1.2 + float(j) * 0.5))), ovalAt(q, b, vec2(0.02))); }
    }
    c = laugh(c, q, 0.05, 0.44, 0.22 + 0.16 * won);
    for (int i = 0; i < 8; i++) { float n = float(i), k = fract(t * 0.12 + n / 8.0), out2 = won * smoothstep(0.05, 0.2, k); vec2 at = vec2((fract(n * 0.618) - 0.5) * 2.3 * k, -0.02 + 1.1 * k - 1.55 * k * k); c = mix(c, vec3(0.80, 0.50, 0.04), out2 * ovalAt(p, at, vec2(0.07 * max(abs(cos(t + n)), 0.15), 0.07))); }
    return c;
  }
  vec3 cowboyFace(vec2 p, float t) {
    float tip = 0.10 * smoothstep(0.3, 0.8, sin(t * 1.1)); vec3 c = blush(yellow(p), p, 0.35); float b = blinkAt(t, 2.7);
    c = mix(c, INK, max(ovalAt(p, vec2(-0.28, 0.27), vec2(0.085, 0.145 * b)), ovalAt(p, vec2(0.28, 0.27), vec2(0.085, 0.145 * b))));
    c = mix(c, INK, bowAt(p, vec2(0.05, 0.36), 0.52, 0.034, 0.80)); c = mix(c, vec3(0.86, 0.72, 0.42), lineAt(p, vec2(0.38, -0.02), vec2(0.62 + 0.02 * sin(t * 5.0), 0.05 + 0.05 * sin(t * 5.0)), 0.016));
    vec2 h = spin(p - vec2(0.0, 0.58), 0.05 * sin(t * 1.1)) - vec2(0.0, tip); vec3 felt = mix(vec3(0.62, 0.36, 0.16), vec3(0.36, 0.18, 0.07), smoothstep(0.35, -0.1, h.y));
    float crown = edge(max(abs(h.x) - 0.42 + 0.20 * h.y, max(-h.y, h.y - 0.44 + 0.10 * exp(-h.x * h.x * 40.0)))); c = mix(c, felt * 1.08, crown); c = mix(c, vec3(0.80, 0.16, 0.12), crown * edge(abs(h.y - 0.09) - 0.05)); c = mix(c, vec3(1.0, 0.84, 0.3), ovalAt(h, vec2(0.0, 0.09), vec2(0.055)));
    float curl = h.y - 0.20 * h.x * h.x + 0.02; return mix(c, felt * (0.9 + 0.5 * smoothstep(-0.07, 0.05, curl)), edge(max(abs(curl) - 0.065 * (1.0 - 0.5 * h.x * h.x), abs(h.x) - 1.0)));
  }
  vec3 alienFace(vec2 p, float t) {
    vec3 c = skin(p, vec3(0.62, 1.0, 0.42), vec3(0.06, 0.48, 0.30)); float b = blinkAt(t, 4.3);
    c = mix(c, vec3(0.10, 0.45, 0.22), 0.35 * max(ovalAt(p, vec2(-0.62, 0.55), vec2(0.09, 0.07)), max(ovalAt(p, vec2(0.66, 0.40), vec2(0.07, 0.055)), ovalAt(p, vec2(0.50, 0.70), vec2(0.05, 0.04)))));
    for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec2 e = spin(p - vec2(0.35 * s, 0.36), 0.52 * s); float eye = ovalAt(e, vec2(0.0), vec2(0.27, 0.165 * b)); vec3 deep = mix(vec3(0.01, 0.01, 0.05), vec3(0.18, 0.05, 0.42), smoothstep(0.1, -0.16, e.y)); vec2 st = floor((e + t * 0.012) * 34.0); deep += step(0.93, fract(sin(dot(st, vec2(12.99, 78.23))) * 43758.5)) * 0.8 * (0.5 + 0.5 * sin(t * 1.2 + st.x)); c = mix(c, deep, eye); c = mix(c, vec3(1.0), eye * ovalAt(e, vec2(-0.09 * s, 0.07), vec2(0.05, 0.028))); }
    c = mix(c, vec3(0.03, 0.22, 0.12), bowAt(p, vec2(0.0, 0.12), 0.20, 0.022, 0.75)); c = mix(c, vec3(0.03, 0.22, 0.12), max(ovalAt(p, vec2(-0.035, 0.10), vec2(0.012, 0.02)), ovalAt(p, vec2(0.035, 0.10), vec2(0.012, 0.02))));
    // A beam sweeps by, and rings of light go up.
    return c + vec3(0.25, 1.0, 0.65) * 0.32 * exp(-pow((p.y - (fract(t * 0.35) * 2.2 - 0.8)) * 9.0, 2.0));
  }
  vec3 rockerFace(vec2 p, float t) {
    p = spin(p - vec2(0.0, 0.0), 0.06 * sin(t * 2.4)); vec3 c = blush(yellow(p), p, 0.25);
    float side = edge(abs(abs(p.x) - 0.80) - 0.13 + 0.10 * smoothstep(0.3, -0.12, p.y)) * step(-0.10, p.y); vec3 black = mix(vec3(0.03, 0.03, 0.05), vec3(0.22, 0.24, 0.40), 0.7 * exp(-pow((p.y - 0.80 - 0.12 * sin(p.x * 4.0)) * 9.0, 2.0)));
    float wave = 0.62 + 0.10 * sin(p.x * 3.4 + 0.6) + 0.05 * sin(p.x * 9.0); c = mix(c, black, max(side, edge(wave - p.y)));
    vec2 k = p - vec2(0.16, 0.56 + 0.012 * sin(t * 4.8)); c = mix(c, vec3(0.03, 0.03, 0.05), bowAt(vec2(k.x, k.y), vec2(-0.06, 0.12), 0.17, 0.034, 1.5));
    float lens = max(ovalAt(p, vec2(-0.30, 0.34), vec2(0.235, 0.185)), ovalAt(p, vec2(0.30, 0.34), vec2(0.235, 0.185))), rim = max(max(ovalAt(p, vec2(-0.30, 0.34), vec2(0.275, 0.225)), ovalAt(p, vec2(0.30, 0.34), vec2(0.275, 0.225))), boxAt(p, vec2(0.0, 0.42), vec2(0.85, 0.028), 0.01));
    c = mix(c, vec3(0.98, 0.76, 0.22) * (0.8 + 0.4 * sin(p.x * 20.0 + t * 3.0)), rim); c = mix(c, mix(vec3(0.55, 0.20, 0.03), vec3(0.98, 0.62, 0.16), smoothstep(0.52, 0.16, p.y)) + 0.5 * exp(-pow((p.x + p.y - (fract(t * 0.3) * 4.0 - 1.8)) * 10.0, 2.0)), lens);
    float curl = 0.05 * sin(t * 2.1); c = mix(c, INK, max(lineAt(p, vec2(-0.24, -0.09), vec2(0.10, -0.07), 0.032), lineAt(p, vec2(0.10, -0.07), vec2(0.30, 0.02 + curl), 0.032)));
    for (int i = 0; i < 4; i++) { float n = float(i), u = fract(t * 0.22 + n * 0.25); vec2 at = vec2(-0.75 + 1.5 * rand(n + floor(t * 0.22 + n * 0.25)), -0.2 + 1.1 * u); vec2 q = p - at; c = mix(c, vec3(0.75, 0.10, 0.85), 0.9 * sin(u * 3.1416) * max(ovalAt(q, vec2(0.0), vec2(0.042, 0.032)), max(lineAt(q, vec2(0.036, 0.0), vec2(0.036, 0.15), 0.009), lineAt(q, vec2(0.036, 0.15), vec2(0.09, 0.11), 0.013)))); }
    return c;
  }
  vec3 meltFace(vec2 p, float t) {
    // It is 115 degrees out, and everything slides.
    float hot = smoothstep(0.5, 6.0, t), sag = hot * (0.10 * sin(p.x * 5.0 + 1.0) + 0.07 * sin(p.x * 11.0) + 0.16) * smoothstep(0.9, -0.4, p.y); vec2 q = vec2(p.x + 0.02 * sin(p.y * 14.0 + t * 3.0) * hot, p.y + sag); vec3 c = mix(yellow(q), skin(q, vec3(1.0, 0.70, 0.18), vec3(0.98, 0.32, 0.05)), hot);
    float drip = 0.0; for (int i = 0; i < 7; i++) { float n = float(i), x = -0.75 + n * 0.25, k = fract(t * 0.13 + rand(n)); drip = max(drip, lineAt(p, vec2(x, 0.95), vec2(x, 0.80 - 0.75 * k * hot), 0.030 + 0.02 * rand(n)) + ovalAt(p, vec2(x, 0.80 - 0.75 * k * hot), vec2(0.055, 0.07))); }
    c = mix(c, c * vec3(1.0, 1.12, 1.2) + 0.10, clamp(drip, 0.0, 1.0) * hot * 0.8);
    c = mix(c, INK, max(ovalAt(q, vec2(-0.30, 0.46), vec2(0.09, 0.15)), ovalAt(q, vec2(0.30, 0.40 - 0.05 * hot), vec2(0.09, 0.15)))); c = mix(c, INK, bowAt(q, vec2(0.0, 0.34), 0.50, 0.035, 0.95));
    for (int i = 0; i < 3; i++) { float n = float(i), k = fract(t * 0.4 + n * 0.37); vec2 at = vec2(i == 0 ? -0.62 : i == 1 ? 0.60 : 0.40, 0.62 - 0.6 * k); vec2 s = p - at; c = mix(c, vec3(0.55, 0.85, 1.0), hot * (1.0 - k) * ovalAt(vec2(s.x * (1.0 + max(s.y, 0.0) * 9.0), s.y), vec2(0.0), vec2(0.045, 0.065))); }
    return c;
  }
  vec3 face(float which, vec2 p, float t) {
    if (which < 0.5) return smileFace(p, t); if (which < 1.5) return loveFace(p, t); if (which < 2.5) return coolFace(p, t); if (which < 3.5) return winkFace(p, t);
    if (which < 4.5) return boomFace(p, t); if (which < 5.5) return partyFace(p, t); if (which < 6.5) return sleepFace(p, t); if (which < 7.5) return jackpotFace(p, t);
    if (which < 8.5) return cowboyFace(p, t); if (which < 9.5) return alienFace(p, t); if (which < 10.5) return rockerFace(p, t); return meltFace(p, t);
  }
`;
