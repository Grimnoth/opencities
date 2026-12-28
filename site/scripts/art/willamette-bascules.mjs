// Closed bascules. Distances follow the mapped deck from the west, with positive
// offsets to the left and absolute elevations in metres NAVD88. See SOURCES.md.

export function drawBascule({ id, g, point, deck, L, panels, metal, profile }) {
  const broad = id === "broadway",
    burn = id === "burnside",
    sides = [-1, 1];
  // Broadway's last truss reaches the mapped joint beyond the landmark axis.
  const end = broad ? profile.at(-1)[0] : L,
    first = broad ? 270.55 : burn ? 79.92 : 78.32,
    last = broad ? 355.05 : burn ? 161.46 : 164.98;
  const mid = (first + last) / 2,
    center = broad ? -0.29 : burn ? -0.4 : -1.13,
    half = broad ? 10.65 : burn ? 13.15 : 14.02;
  const rib = broad ? 7.63 : burn ? 9.3 : 10.1,
    curb = broad ? 7.11 : burn ? 9.42 : 11.38;
  const stone = "#b8af9f",
    pale = "#d7cbb6",
    base = "#89847a",
    dark = "#494a47",
    glass = "#43565b",
    trim = broad ? "#cc7055" : burn ? "#877c68" : "#989da1";
  const red = "#ad4636",
    shadow = broad ? "#713528" : "#474d50",
    lamp = "lamp #ffda9f";
  const xyz = ([u, v, z]) => point([u, v, z - deck(u)]);
  const paint = (c) => ([stone, pale, base].includes(c) ? "concrete " + c : c.startsWith("#") ? "paint " + c : c);
  const beam = (p, q, w, c = metal, h = w) => g.bar(paint(c), xyz(p), xyz(q), w, h);
  const tie = (u, v, z, w, c, h) => beam([u, center - v, z], [u, center + v, z], w, c, h);
  const post = (u, v, z, t, w, c) => beam([u, v, z], [u, v, t], w, c);
  const box = (u, v, z, l, w, h, c) => beam([u - l / 2, v, z], [u + l / 2, v, z], w, c, h);
  const on = (u, v, h) => [u, v, deck(u) + h];
  const loft = (c, rows) =>
    g.skin(
      paint(c),
      rows.map((r) => r.map(xyz)),
      { base: true },
    );
  const rect = (x, y, z, a, b) => [
    [x - a, y - b, z],
    [x + a, y - b, z],
    [x + a, y + b, z],
    [x - a, y + b, z],
  ];
  function ring(x, y, z, r, n = 8) {
    return Array.from({ length: n }, (_, i) => {
      const angle = ((2 * i + 1) * Math.PI) / n;
      return [x + r * Math.cos(angle), y + r * Math.sin(angle), z];
    });
  }

  function roadway() {
    const bounds = burn ? [0, first - 1.04, first + 1.04, mid, last - 1.04, last + 1.04, end] : [0, first, mid, last, end];
    for (let j = 0; j < bounds.length - 1; j++) {
      const a = bounds[j],
        b = bounds[j + 1],
        moving = (a + b) / 2 > first && (a + b) / 2 < last;
      panels(a, b, Math.ceil((b - a) / 5.9), (u, t) => {
        const strip = (v, h, w, thick, c) => beam(on(u, v, h), on(t, v, h), w, c, thick);
        strip(0, -0.63, curb * 2, 0.87, "#868784");
        tie(u, half - 0.23, deck(u) - 1.24, 0.46, metal, 0.71);
        for (const d of sides) {
          const edge = center + d * half,
            inner = d * curb,
            v = edge - d * 0.14;
          strip((inner + edge) / 2, -0.09, Math.abs(edge - inner), 0.53, broad ? "#a19a8b" : "#c0b6a5");
          strip(inner, 0.23, 0.24, 0.4, broad ? dark : stone);
          strip(edge - d * 0.17, -0.53, 0.31, 0.52, metal);
          strip(center + d * rib, -1.12, 0.82, 1.26, shadow);
          beam(on(u, center + d * rib, -1.66), on(u, edge - d * 0.25, -0.64), 0.26, metal);
          if (burn && b - a < 3 && d === -1) continue;
          // The cast balustrade stops at the movable section on Burnside.
          if (burn && !moving) {
            strip(v, 1.21, 0.35, 0.19, base);
            strip(v, 0.31, 0.34, 0.24, base);
            box(u, v, deck(u) + 0.75, 0.54, 0.52, 1.23, base);
            panels(u + 0.33, t - 0.33, 10, (x, y) => {
              const m = (x + y) / 2,
                z = deck(m);
              loft(
                base,
                [
                  [0.41, 0.122],
                  [0.6, 0.145],
                  [0.94, 0.084],
                  [1.15, 0.139],
                ].map(([h, r]) => rect(m, v, z + h, r, r)),
              );
            });
          } else {
            const c = broad ? metal : burn ? trim : "#757c7a";
            strip(v, 1.34, 0.13, 0.12, c);
            strip(v, 0.44, 0.11, 0.1, c);
            panels(u, t, 2, (x, y) => {
              post(x, v, deck(x) + 0.13, deck(x) + 1.36, 0.125, c);
              if (broad || burn) for (const s of sides) beam(on(x, v, 0.89 + s * 0.43), on(y, v, 0.89 - s * 0.43), 0.068, c);
            });
            if (!broad && !burn) strip(v, 0.9, 0.088, 0.09, c);
          }
        }
      });
    }
    for (const u of [first, mid, last]) tie(u, half - 0.2, deck(u) - 0.27, 0.17, dark, 0.62);
    for (const d of sides) post(end, center + d * (half - 0.14), deck(end) + 0.13, deck(end) + 1.34, 0.14, metal);
  }

  function gates(u) {
    for (const d of sides) {
      const v = d * (curb + 0.36),
        z = deck(u);
      box(u, v, z + 0.84, 0.92, 0.64, 1.41, "#969a95");
      panels(1.4, broad ? 7.65 : 13, 15, (h, k, i) => post(u, v, z + h, z + k, 0.15, i % 2 ? red : "#e9e4d8"));
      box(u, v, z + 2.14, 0.32, 1, 0.44, dark);
      for (const s of sides) box(u, v + s * 0.27, z + 2.14, 0.36, 0.24, 0.24, "#9f3e32");
    }
  }
  function gantry(u, d) {
    const z = deck(u),
      span = curb + 0.22,
      h = z + 5.93;
    for (const side of sides) {
      const v = side * span;
      post(u, v, z, h + 0.7, 0.24, trim);
      for (const t of [-0.47, 0.47]) tie(u + t, span, h + side * 0.54, 0.125, trim);
      panels(-span, span, 14, (a, b) => {
        beam([u + 0.47 * side, a, h - 0.54], [u + 0.47 * side, b, h + 0.54], 0.1, trim);
        post(u + 0.47 * side, a, h - 0.54, h + 0.54, 0.105, trim);
      });
    }
    for (const v of [-curb * 0.78, -curb * 0.31, curb * 0.31, curb * 0.78]) {
      box(u, v, h, 0.95, 0.57, 1.36, dark);
      for (const k of [-1, 0, 1]) box(u + d * 0.51, v, h + k * 0.4, 0.16, 0.28, 0.28, k === -1 ? "#58836a" : "#282c2c");
    }
  }
  function streetlights() {
    for (const u of burn ? [3, 39, 76, 101, 141, 167, 202, 237] : [14, 46, 78.4, 104.2, 139, 165, 197, 229]) {
      for (const d of sides) {
        const v = burn ? d * (curb + 0.3) : center + d * (half - 0.37),
          h = deck(u) + (burn ? 8.12 : 8.45);
        const c = burn ? dark : trim;
        post(u, v, deck(u) + 0.1, h + 0.12, 0.155, c);
        beam([u, v, h - 1.1], [u, v - 1.04 * d, h - 0.29], 0.115, c);
        beam([u, v - 1.04 * d, h - 0.29], [u, v - 2.1 * d, h + 0.02], 0.115, c);
        beam([u, v - 2.1 * d, h + 0.02], [u, v - 3.04 * d, h + 0.11], 0.105, c);
        box(u, v - 3.07 * d, h + 0.06, 0.37, 0.73, 0.17, lamp);
      }
    }
  }

  function pier(u, large) {
    const crown = deck(u) - (broad ? 2.32 : 10.6),
      w = broad ? 9.04 : rib + 1.25,
      r = large ? 2.05 : 1.49;
    const course = (z, b) => rect(u, center, z, r + b, w + b);
    loft(base, [
      course(-1, 0.92),
      course(4.86, 0.92),
      course(5.4, 0.64),
      course(crown - 1.13, 0),
      course(crown - 0.73, 0.33),
      course(crown, 0.33),
    ]);
    for (const d of sides) box(u, center + d * rib, crown + 0.43, large ? 2.13 : 1.65, 1.51, 0.9, shadow);
    if (broad) {
      for (let z = 6; z < crown - 1.1; z += 1.53) {
        const r0 = 0.64 * (1 - (z - 5.4) / (crown - 6.53));
        box(u, center, z, 2 * (r + r0 + 0.06), 2 * (w + r0 + 0.06), 0.085, "#797369");
      }
    }
  }

  // The two bridges with counterweights below the road have deep pier wells.
  // LiDAR resolves their noses and projecting decks. The webs under the deck
  // are inferred from the river photographs.
  function well(u, d) {
    const r = burn ? 8.34 : 9.55,
      z = deck(u);
    const nose = burn ? -23.44 : -24.96,
      face = burn ? -11.25 : -13.17;
    const outline = (h, extra) => {
      const x = r + extra,
        south = face - extra,
        north = 11.28 + extra;
      return [
        [-x, south],
        [x, south],
        [x, north],
        [x * 0.82, north + 0.55],
        [-x * 0.82, north + 0.55],
        [-x, north],
      ].map(([a, v]) => [u + a, v, h]);
    };
    loft(base, [outline(-1, 0.54), outline(5.14, 0.54), outline(5.62, 0.12), outline(z - 1.21, 0)]);
    // Upstream fenders are pointed at Burnside and square-ended at Morrison.
    const cutwater = (h) =>
      (burn
        ? [
            [-r, face + 0.6],
            [-r, -14],
            [-4.2, -20.6],
            [-1.45, nose],
            [1.45, nose],
            [4.2, -20.6],
            [r, -14],
            [r, face + 0.6],
          ]
        : [
            [-r, face + 0.5],
            [-r, -21.8],
            [-r + 2, nose],
            [r - 2, nose],
            [r, -21.8],
            [r, face + 0.5],
          ]
      ).map(([x, v]) => [u + x, v, h]);
    const top = burn ? 10.02 : 10.31;
    loft(base, [cutwater(-1), cutwater(top)]);
    for (const [h, c, w] of [
      [6.4, "#939ea0", 1.45],
      [top - 0.45, "#736755", 0.76],
      [top + 0.03, stone, 0.19],
    ]) {
      const row = cutwater(h);
      for (let i = 1; i < row.length; i++) beam(row[i - 1], row[i], 0.23, c, w);
    }
    // Handrail and maintenance landing inside the fender.
    const outlineRail = cutwater(top + 1.11);
    for (let i = 1; i < outlineRail.length; i++) {
      const [x0, y0, h] = outlineRail[i - 1],
        [x1, y1] = outlineRail[i];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2.45);
      beam(outlineRail[i - 1], outlineRail[i], 0.095, dark);
      for (let k = 0; k < n; k++) post(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, top, h, 0.087, trim);
    }
    post(u + r, face + 0.5, top, top + 1.11, 0.087, trim);
    box(u, nose - 0.14, top - 1.22, burn ? 2.13 : 3.29, 0.15, 1.24, pale);
    for (const k of [-1, 0, 1]) box(u, nose - 0.24, top - 1.22 + k * 0.26, k === 1 ? 1.57 : 1.2, 0.07, 0.086, dark);
    if (burn) {
      for (const s of sides) {
        const v = s * 13.24;
        box(u, v, z - 2.24, 2 * r, 4.25, 2.55, stone);
        box(u, v, z - 3.52, 2 * r + 0.22, 4.47, 0.41, pale);
        for (let i = -3; i <= 3; i++) {
          const x = u + i * 2.37;
          beam([x, s * 10.85, z - 8.09], [x, s * 15.17, z - 3.42], 0.77, stone, 1.12);
          box(x, s * 11.31, z - 7.81, 1.14, 1.23, 0.7, pale);
          box(x, s * 15.35, z - 2.12, 0.76, 0.21, 0.99, base);
        }
      }
    } else {
      for (let i = -6; i <= 6; i++) {
        const x = u + i * 1.39;
        box(x, face, z - 7.5, 0.24, 0.37, 12.85, stone);
        // A fixed blue-green example of Morrison's changing LED pier lights.
        if (i !== 0 && Math.abs(i) < 6) {
          const light = Math.abs(i) < 3 ? "neon #528797" : "neon #4f719f";
          box(x, face - 0.185, z - 7.7, 0.19, 0.064, 11.96, light);
          box(x, face - 0.46, top + 0.33, 0.53, 0.51, 0.51, dark);
          box(x, face - 0.46, top + 0.61, 0.42, 0.42, 0.093, light);
        }
      }
      box(u, face - 0.35, 13.13, 1.31, 0.29, 3.87, dark);
    }
    for (const s of sides) box(u, s * 11.39, z - 1.62, 2 * r + 0.44, 3.42, 0.69, stone);
    // Access deck beside each house, toward the channel only at Burnside.
    const dir = burn ? -d : d,
      x = burn ? u : u - d * 7.35;
    const length = burn ? 4.65 : 9.24,
      y = burn ? -14.06 : -16.49;
    const a = x + dir * 1.15,
      b = a + dir * length,
      h = 27.64;
    box((a + b) / 2, y, h - 0.16, length, 2.58, 0.29, burn ? stone : trim);
    for (const v of [y - 1.12, y + 1.12]) {
      panels(a, b, burn ? 4 : 7, (p, q) => {
        post(q, v, burn ? h : deck(q) - 0.1, h + (burn ? 0.98 : 0), 0.115, burn ? dark : trim);
        if (burn) beam([p, v, h + 0.96], [q, v, h + 0.96], 0.11, dark);
      });
      if (burn) {
        post(b, v, z - 0.97, h, 0.22, stone);
        for (let i = 0; i < 16; i++) post(a + ((b - a) * i) / 16, v, h, h + 0.96, 0.057, dark);
      }
    }
    if (burn) beam([b, y - 1.12, h + 0.96], [b, y + 1.12, h + 0.96], 0.115, dark);
    if (!burn) box((a + b) / 2, y, z - 0.34, length, 2.85, 0.65, stone);
  }

  function burnsideHouse(x) {
    const y = -15.22,
      green = "#236858",
      eaves = "#397865",
      c = 27.56;
    const course = (z, r) => ring(x, y, z, r);
    loft(pale, [course(19.72, 1.44), course(20.84, 2.1), course(23.96, 2.1), course(24.29, 1.95), course(c, 1.95)]);
    for (const z of [20.88, 23.81, 24.9]) loft(stone, [course(z - 0.1, 2.15), course(z + 0.1, 2.15)]);
    loft(green, [course(c, 2.03), course(28.05, 2.24), course(30.04, 2.24), course(30.38, 2.43)]);
    for (let i = 0; i < 8; i++) {
      // The panels face the eight flats of the octagon.
      const a = (i * Math.PI) / 4,
        cos = Math.cos(a),
        sin = Math.sin(a);
      const at = (t, r, z) => [x + r * cos - t * sin, y + r * sin + t * cos, z];
      const panel = (r, z, w, h, depth, color) => beam(at(-w / 2, r, z), at(w / 2, r, z), depth, color, h);
      panel(2.085, 29.05, 1.45, 1.56, 0.09, pale);
      for (const s of sides)
        for (const k of sides)
          beam(
            at(s * 0.338 - 0.297, 2.15, 29.05 + k * 0.365),
            at(s * 0.338 + 0.297, 2.15, 29.05 + k * 0.365),
            0.064,
            k > 0 ? glass : "lamp #cba673",
            0.625,
          );
      panel(1.825, 26.94, 0.77, 0.53, 0.065, "#c6b89f");
      panel(2.22, 28.1, 1.68, 0.094, 0.18, eaves);
      if (i === 2) {
        panel(1.91, deck(x) + 1.25, 1.21, 2.39, 0.2, "#69503d");
        box(x, y + 1.88, deck(x) + 0.09, 1.64, 0.67, 0.16, stone);
      }
      if (i === 6) panel(1.97, 22.31, 0.51, 1.28, 0.08, glass);
    }
    loft(eaves, [course(30.32, 2.48), course(30.52, 2.43)]);
    loft("#ae5736", [course(30.5, 2.32), course(31.86, 0.135)]);
    for (let j = 1; j < 7; j++) {
      const z = 30.5 + j * 0.18,
        r = 2.36 - j * 0.289;
      g.skin(
        paint("#cf744a"),
        [course(z, r), course(z + 0.06, r - 0.11)].map((row) => row.map(xyz)),
        { cap: false },
      );
    }
    for (let i = 0; i < 8; i++) beam(course(30.5, 2.33)[i], course(31.86, 0.14)[i], 0.09, "#c77647");
    post(x, y, 31.77, 32.35, 0.135, green);
    box(x, y, 32.18, 0.26, 0.26, 0.19, eaves);
  }

  function morrisonHouse(x, d) {
    const y = -17.94;
    const step = (z, w) => rect(x, y, z, w, w);
    // The control box projects from the pier. There is daylight beneath it.
    loft(stone, [
      rect(x, -15.94, 13.12, 1.97, 2.94),
      rect(x, -16.54, 14.02, 1.97, 3.35),
      rect(x, -16.54, 24.78, 1.97, 3.35),
      step(25, 1.94),
      step(28.49, 1.94),
    ]);
    box(x, -19.94, 20.04, 0.82, 0.11, 5.74, pale);
    for (let i = 0; i < 4; i++) box(x, -20.02, 17.99 + i * 1.37, 0.62, 0.08, 1.21, glass);
    box(x, y, 28.49, 5.69, 5.69, 0.3, trim);
    box(x, y, 28.96, 4.36, 4.36, 0.94, stone);
    loft("glass #44606b", [step(29.36, 2.15), step(31.58, 2.7)]);
    for (const s of sides) {
      for (const swap of [true, false]) {
        const at = (i, r, z) => (swap ? [x + s * r, y + i, z] : [x + i, y + s * r, z]);
        for (const k of [-1, -0.5, 0, 0.5, 1]) {
          beam(at(k * 2.16, 2.19, 29.37), at(k * 2.7, 2.74, 31.57), 0.091, trim);
          beam(at(k * 2.78, 2.78, 28.5), at(k * 2.78, 2.78, 29.53), 0.08, dark);
        }
        for (const h of [29, 29.53]) beam(at(-2.78, 2.78, h), at(2.78, 2.78, h), 0.078, dark);
      }
      beam([x + s * 1.8, y, 27.5], [x + s * 2.7, y, 28.46], 0.14, dark);
    }
    box(x, y, 31.67, 5.81, 5.81, 0.29, "#b9b6ab");
    post(x + d * 1.1, y, 31.81, 34.04, 0.088, trim);
    beam([x + d * 1.1, y - 0.9, 33.36], [x + d * 1.1, y + 0.9, 33.36], 0.085, trim);
    box(x, y, 12.87, 1.76, 0.59, 0.31, dark);
    for (const s of sides) box(x + s * 0.51, y, 12.49, 0.42, 0.5, 0.61, shadow);
  }

  function deckTrusses() {
    const r = burn ? 8.34 : 9.55;
    for (const [a, b] of [
      [0, first - r],
      [last + r, end],
    ]) {
      panels(a, b, burn ? 7 : 9, (u, t, i) => {
        for (const d of sides) {
          const v = center + d * rib,
            p = on(u, v, -1.45),
            q = on(t, v, -1.45);
          const low = on(u, v, -9.76),
            high = on(t, v, -9.76);
          beam(low, high, 0.67, metal, 0.73);
          beam(p, q, 0.67, metal, 0.73);
          beam(p, low, 0.39);
          beam(i % 2 ? p : low, i % 2 ? high : q, 0.42);
          if (burn) beam(i % 2 ? low : p, i % 2 ? q : high, 0.36);
          if (t === b) beam(q, high, 0.44);
          beam(low, on(t, center - d * rib, -9.76), 0.21, shadow);
          box(u, v, deck(u) - 9.43, 1.08, 0.74, 1.03, metal);
        }
        tie(u, rib, deck(u) - 9.68, 0.33, metal, 0.48);
      });
    }
    // Two independent leaves taper into a shallow arch at the roadway joint.
    for (const [x, d] of [
      [first, -1],
      [last, 1],
    ]) {
      const start = x - d * (r - 0.54),
        tip = mid + d * 0.11;
      const bottom = (u) => deck(u) - 3.16 - 5.65 * ((u - mid) / (start - mid)) ** 2;
      panels(start, tip, 8, (u, t, i) => {
        for (const s of sides) {
          const v = center + s * rib;
          beam([u, v, bottom(u)], [t, v, bottom(t)], 0.73, metal, 0.81);
          beam(on(u, v, -1.35), on(t, v, -1.35), 0.6, metal, 0.69);
          beam(on(u, v, -1.33), [u, v, bottom(u)], 0.39);
          beam(i % 2 ? on(u, v, -1.43) : [u, v, bottom(u)], i % 2 ? [t, v, bottom(t)] : on(t, v, -1.43), 0.34);
          beam([u, v, bottom(u)], [t, center - s * rib, bottom(t)], 0.19, shadow);
        }
        tie(u, rib, bottom(u), 0.37, metal, 0.49);
      });
      tie(tip, rib, bottom(tip) + 0.74, 0.36, metal, 2.11);
      well(x, d);
      if (burn) burnsideHouse(x);
      else morrisonHouse(x - d * 7.35, d);
    }
    pier(0, false);
    pier(end, false);
    gantry(burn ? 46.57 : 53.64, -1);
    gantry(burn ? 189.43 : 189.68, 1);
    gates(burn ? 72.9 : 69.3);
    gates(burn ? 168.2 : 173.96);
    streetlights();
  }

  // Broadway. The Pennsylvania trusses have long diagonals subdivided at mid-height.
  // Read the vertices of the top chords from the longitudinal profile. The shorter
  // eastern Warren truss has a much flatter top and closer transverse frames.
  function through(a, b, heights, warren = false) {
    const n = heights.length - 1;
    panels(a, b, n, (u, t, i) => {
      const top = heights[i],
        next = heights[i + 1];
      const h = top ?? deck(u) - 0.39,
        k = next ?? deck(t) - 0.39;
      for (const d of sides) {
        const v = center + d * rib,
          p = [u, v, h],
          q = [t, v, k],
          r = on(u, v, -0.49),
          s = on(t, v, -0.49);
        beam(p, q, warren ? 0.6 : 0.82, metal, 0.67);
        beam(r, s, 0.63, metal, 0.85);
        if (top === null || next === null) continue;
        const full = i % 2 === 1 || warren;
        const m = full ? h : (h + deck(u)) / 2;
        beam(r, [u, v, m], full ? 0.38 : 0.24);
        if (i === n - 2) beam(s, q, 0.43);
        const reverse = i >= n / 2;
        if (warren) beam(i % 2 ? p : r, i % 2 ? s : q, 0.33);
        else {
          const node = full ? [t, v, (k + deck(t)) / 2] : [u, v, m];
          const fromTop = full !== reverse;
          beam(node, full ? (fromTop ? p : r) : fromTop ? q : s, 0.39);
          if (fromTop || Math.abs(i + 0.5 - n / 2) < 2) beam(node, full ? (fromTop ? r : p) : fromTop ? s : q, 0.23, trim);
        }
        if (i === 1 || i === n - 2) {
          const x = i === 1 ? u : t,
            z = i === 1 ? h : k;
          beam([x, v, z - 2.86], [x, center + d * 4.91, z - 0.18], 0.54);
        }
        if (i % 2 === 1 || warren) beam(p, [t, center - d * rib, k], 0.195, metal);
        else beam([u, center, h], q, 0.18, trim);
        box(u, v, deck(u) + 0.23, 0.98, 0.76, 0.97, metal);
      }
      if (top !== null) {
        tie(u, rib, h, 0.39, metal, 0.49);
        if (i % 2 === 1 || warren) {
          tie(u, rib, h - 1.29, 0.22, metal, 0.23);
          panels(-rib, rib, 8, (x, y, j) => beam([u, center + x, h - (j % 2 ? 0 : 1.29)], [u, center + y, h - (j % 2 ? 1.29 : 0)], 0.17));
        }
      }
    });
  }

  function cabin(u, d) {
    const y = center + d * 11.5,
      z = 34.09;
    box(u, y, z - 0.08, 5.44, 4.63, 0.36, shadow);
    box(u, y, 35.74, 4.93, 4.2, 3.32, metal);
    box(u, y, 37.48, 5.57, 4.72, 0.22, trim);
    post(u, y, 37.51, 38.65, 0.084, trim);
    box(u, center + d * rib, 31.58, 4.23, 0.52, 0.43, metal);
    for (const s of sides) {
      const x = u + s * 1.77;
      beam([x, center + d * 7.65, 31.57], [x, y, z - 0.12], 0.27, shadow);
      beam([x, center + d * 7.65, z - 0.22], [x, y + d * 2.2, z - 0.22], 0.3);
      box(u + s * 2.46, y, 35.83, 0.135, 1.89, 1.72, pale);
      box(u + s * 2.54, y, 35.83, 0.09, 1.68, 1.51, glass);
      box(u + s * 2.6, y, 36.13, 0.065, 1.69, 0.089, pale);
    }
    for (let k = -1; k <= 1; k++) {
      box(u + k * 1.5, y + d * 2.11, 35.76, 1.24, 0.12, 1.69, pale);
      box(u + k * 1.5, y + d * 2.18, 35.76, 1.05, 0.086, 1.48, k === 0 ? lamp : glass);
    }
    // Steps from the control room to the maintenance walk on the fixed side.
    panels(0, 1, 14, (t) => {
      box(u - d * (2.4 + 5.82 * t), center + d * 8.83, z + 4.31 * t, 0.49, 1.06, 0.14, trim);
    });
    for (const v of [8.34, 9.31]) {
      for (const h of [-0.16, 1.04]) beam([u - 2.36 * d, center + v * d, z + h], [u - 8.33 * d, center + v * d, z + 4.39 + h], 0.119);
      for (const t of [0, 0.25, 0.5, 0.75, 1]) post(u - d * (2.4 + 5.82 * t), center + v * d, z + 4.31 * t, z + 4.31 * t + 1.05, 0.101);
    }
  }

  function rall(u, d) {
    // d points into the channel. Counterweight, machinery and roller sit over
    // the fixed pier. Each cabin projects over a different outside walk.
    const x = (t) => u + t * d,
      back = x(-21.84);
    box(back, center, 42.76, 8.8, 12.17, 5.52, "#9b4937");
    box(back, center, 45.43, 9.26, 12.47, 0.42, trim);
    box(x(-8.72), center, 43.85, 5.11, 12.13, 6.35, "#b85842");
    box(x(-8.72), center, 47.06, 5.42, 12.51, 0.26, trim);
    for (const s of sides) {
      const v = center + s * rib;
      beam([x(-27), v, 44.47], [x(-6), v, 46.92], 0.64);
      beam([x(-6), v, 46.92], [x(8), v, 44.02], 0.53);
      beam([x(-18), v, 45.2], [x(-4), v, 34.94], 0.67);
      beam([x(-4), v, 34.94], [x(7.38), v, 43.99], 0.69);
      beam([x(-6), v, 46.92], [x(-6), v, 34.4], 0.61);
      beam([x(-16), v, 38.33], [x(3.55), v, 38.33], 0.57, metal, 0.75);
      box(x(-5), center + s * 7.94, 38.23, 15.4, 2.94, 0.33, metal);
      post(x(-4), v, deck(x(-4)), 38.46, 0.52);
      box(x(-14.9), center + s * 8.36, 35.64, 2.88, 1.44, 4.84, metal);
      const rim = (t) => [u + 1.53 * Math.cos(t), center + s * 7.89, 40.18 + 1.53 * Math.sin(t)];
      panels(0, Math.PI * 2, 20, (a, b, i) => {
        beam(rim(a), rim(b), 0.94, trim, 0.27);
        if (i % 2 === 0) beam([u, center + s * 7.89, 40.18], rim(a), 0.21, shadow);
      });
      beam([u, center + s * 6.78, 40.18], [u, center + s * 8.64, 40.18], 0.79);
      beam([x(-11.42), v, 44.21], [u, v, 40.18], 0.48);
      beam([x(-9.72), v, 35.45], [u, v, 40.18], 0.42);
      // The weight sits inside an open steel cradle, with a safety rail along the top.
      const guard = center + s * 6.04;
      beam([x(-26.2), guard, 46.48], [x(-17.48), guard, 46.48], 0.09);
      panels(-26.2, -17.48, 5, (a, b) => {
        post(x(a), guard, 45.46, 46.51, 0.104);
        post(x(a), center + s * 6.13, 40.03, 45.4, 0.128, shadow);
        beam([x(a), center + s * 6.13, 40.2], [x(b), center + s * 6.13, 45.37], 0.11);
      });
      post(x(-17.48), guard, 45.46, 46.51, 0.104);
      beam([x(-26.28), v, 40.06], [x(-17.4), v, 40.06], 0.48);
      beam([x(-12.5), v, 38.43], [x(-6), v, 42.45], 0.32, trim);
      box(x(-14.9), center + s * 9.09, 35.19, 0.76, 0.12, 1.29, shadow);
      for (const t of [-25.6, -21.8, -17.9]) beam([x(t), v, 45.12], [x(t), center + s * 5.98, 40.35], 0.33);
      for (const h of [38.41, 39.43]) beam([x(-12.6), center + s * 9.29, h], [x(2.66), center + s * 9.29, h], 0.098, metal);
      panels(-12.6, 2.66, 8, (t) => post(x(t), center + s * 9.29, 38.35, 39.45, 0.106));
    }
    tie(u, rib, 38.39, 0.66, metal, 0.76);
    for (const t of [-26.1, -17.54]) tie(x(t), rib, 40.03, 0.46, metal, 0.63);
    for (const t of [-10.79, -6.43]) tie(x(t), rib, 40.72, 0.46, metal, 0.61);
    tie(x(-6), rib, 46.82, 0.55);
    tie(x(-16), rib, 45.75, 0.5);
    cabin(u, d);
    gates(x(-18.05));
  }

  function broadway() {
    for (const u of [11.05, 92.62, 179.81, first, last, 445.57]) pier(u, u === first || u === last);
    through(11.36, 92.11, [null, 30.13, 32.24, 34.03, 35.22, 36.14, 36.53, 36.65, 36.11, 35.51, 34.22, 32.75, null]);
    through(93.06, 179.4, [null, 33.32, 35.33, 37.26, 38.41, 39.44, 39.72, 39.96, 39.3, 38.81, 37.48, 36.1, null]);
    through(180.15, first, [null, 36.64, 39.23, 41.64, 43.04, 44.07, 44.39, 44.59, 44.72, 44.81, 44.84, 44.88]);
    through(last, 445.23, [44.88, 44.84, 44.81, 44.72, 44.59, 44.39, 44.07, 43.04, 41.64, 39.23, 36.64, null]);
    through(446.07, end, [null, 35.86, 35.64, 35.37, 35.06, 34.79, 34.46, 34.19, null], true);
    // In the closed position the upper chord dips to 41 m at midspan.
    const z = [44.87, 44.12, 43.04, 42.14, 41.36, 40.94, 40.62];
    for (const [u, d] of [
      [first, 1],
      [last, -1],
    ]) {
      panels(u, mid - d * 0.13, 6, (p, q, i) => {
        for (const s of sides) {
          const v = center + s * rib,
            a = [p, v, z[i]],
            b = [q, v, z[i + 1]],
            low = on(p, v, -0.44),
            far = on(q, v, -0.44);
          beam(a, b, 0.74, metal, 0.66);
          beam(low, far, 0.69, metal, 0.83);
          beam(a, low, i === 0 ? 0.67 : 0.37);
          beam(i % 2 ? low : a, i % 2 ? b : far, 0.37);
          beam(a, [q, center - s * rib, z[i + 1]], 0.18);
          if (i === 5) beam(b, far, 0.48);
          if (i === 0 || i === 5) beam([p, v, z[i] - 2.61], [p, center + s * 5.01, z[i] - 0.33], 0.41);
        }
        tie(p, rib, z[i], 0.42, metal, 0.62);
        if (i === 5) tie(q, rib, z[6], 0.52, metal, 0.62);
      });
      rall(u, d);
    }
    // Shallow inlaid grooves follow the mapped road vertices. No change to the
    // transit data. Recheck if a future rail layer adds the Portland Streetcar.
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1][0],
        b = profile[i][0];
      for (const d of sides) {
        for (const s of sides) {
          const v = center + 1.84 * d + 0.7175 * s;
          beam(on(a, v, 0.034), on(b, v, 0.034), 0.128, shadow, 0.042);
        }
        const v = center + d * 0.142;
        beam(on(a, v, 0.036), on(b, v, 0.036), 0.102, "#c69744", 0.04);
      }
    }
    // Streetcar contact wires and their support spans. The map controls traffic.
    for (const d of sides) {
      panels(11, end, 33, (u, t) => {
        const y = center + d * 1.84;
        beam(on(u, y, 5.24), on(t, y, 5.24), 0.075, dark);
        if (d === 1) {
          tie(u, rib, deck(u) + 5.24, 0.08, dark);
          for (const s of sides) post(u, center + s * rib, deck(u) - 0.18, deck(u) + 5.27, 0.126);
        }
        const v = center + d * 8.05,
          z = deck(u);
        beam([u, center + d * rib, z + 3.27], [u, v + d * 0.43, z + 3.48], 0.118, metal);
        box(u, v + d * 0.43, z + 3.74, 0.312, 0.312, 0.5, lamp);
        box(u, v + d * 0.43, z + 4.02, 0.44, 0.44, 0.124, metal);
      });
    }
  }

  roadway();
  if (broad) broadway();
  else deckTrusses();
}
