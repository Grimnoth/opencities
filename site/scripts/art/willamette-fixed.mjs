// Fixed spans. See Portland's SOURCES.md for measurements and photo references.
// u follows the bridge from the west, v points left and z is metres NAVD88.
import { along, mix } from "./tools.mjs";

export function drawFixed({ id, g, point, deck, L, panels, metal, profile }) {
  const sides = [-1, 1],
    stone = "concrete #b4afa3",
    light = "concrete #dad6ca",
    dark = "#4b5558",
    lamp = "lamp #ffdfb6";
  const xyz = ([u, v, z]) => point([u, v, z - deck(u)]);
  const mat = (c) => (c.startsWith("#") ? "paint " + c : c);
  const beam = (a, b, width, c = metal, h = width) => g.bar(mat(c), xyz(a), xyz(b), width, h);
  const box = (u, v, z, l, w, h, c) => beam([u - l / 2, v, z], [u + l / 2, v, z], w, c, h);
  const post = (u, v, z, t, w, c) => beam([u, v, z], [u, v, t], w, c);
  const tie = (u, v, r, z, w, c, h) => beam([u, v - r, z], [u, v + r, z], w, c, h);
  const skin = (rows, c) =>
    g.skin(
      mat(c),
      rows.map((row) => row.map(xyz)),
      { base: true },
    );
  const ring = (u, v, z, l, w) => [
    [u - l, v - w, z],
    [u + l, v - w, z],
    [u + l, v + w, z],
    [u - l, v + w, z],
  ];
  const oval = (u, v, z, a, b, n = 16) =>
    Array.from({ length: n }, (_, i) => [u + a * Math.cos((2 * Math.PI * i) / n), v + b * Math.sin((2 * Math.PI * i) / n), z]);
  const road = (u, v, h = 0) => [u, v, deck(u) + h];
  // Split long surfaces at every change of grade, including the independent lower freeway.
  function segments(extra, run) {
    const stops = Array.from(new Set([0, L, ...profile.map((p) => p[0]), ...extra]))
      .filter((x) => x >= 0 && x <= L)
      .sort((a, b) => a - b);
    for (let i = 1; i < stops.length; i++) if (stops[i] - stops[i - 1] > 0.001) run(stops[i - 1], stops[i]);
  }
  function strip(a, b, left, right, z, h, c) {
    const row = (u) => {
      const x = Math.min(left(u), right(u)),
        y = Math.max(left(u), right(u)),
        t = z(u);
      return [
        [u, x, t - h],
        [u, y, t - h],
        [u, y, t],
        [u, x, t],
      ];
    };
    skin([row(a), row(b)], c);
  }
  function freewayLamp(u, v, z, height) {
    const d = Math.sign(v);
    post(u, v, z, z + height - 0.32, 0.16, dark);
    beam([u, v, z + height - 0.32], [u, v - d * 0.52, z + height], 0.12, dark);
    tie(u, v - 1.35 * d, 0.86, z + height, 0.11, dark);
    box(u, v - d * 2.22, z + height - 0.08, 0.36, 1.12, 0.19, lamp);
  }
  function sign(u, v, w, z, h) {
    // Thin sign backs and face panels. No route or destination text.
    for (const d of sides) {
      const y = v + d * w;
      post(u, y, z, z + h, 0.24, dark);
      box(u, y, z + 0.52, 0.56, 0.57, 1.35, stone);
      tie(u, v, w, z + h + 0.54 * d, 0.19, dark);
    }
    panels(v - w, v + w, 18, (a, b, i) => beam([u, a, z + h + (i % 2 ? 0.53 : -0.53)], [u, b, z + h + (i % 2 ? -0.53 : 0.53)], 0.106, dark));
    for (const d of sides) {
      box(u, v + d * w * 0.48, z + h, 0.23, w * 0.85, 2.55, "#889294");
      box(u - 0.14, v + d * w * 0.48, z + h, 0.08, w * 0.83, 2.38, "#276959");
    }
  }

  function laneDashes(level, offsets) {
    // Match the four-lane roads without changing the map's traffic data.
    panels(0, L, Math.round(L / 12.2), (a, b) => {
      const t = mix(a, b, 0.25);
      for (const v of offsets) beam([a, v, level(a) + 0.039], [t, v, level(t) + 0.039], 0.145, "#ebe7dd", 0.031);
    });
  }

  function marquam() {
    // The steel lies outside both roadways. Keep the shifted freeway lanes at their mapped heights.
    const center = (u) => -2.05 + 0.00065 * u,
      side = (u, d) => center(u) + d * 9.93;
    const lower = [
      [0, 41.8],
      [23.95, 41.8],
      [35.95, 42.2],
      [179.55, 44.2],
      [215.75, 43.6],
      [239.85, 43.6],
      [323.45, 41.5],
      [L, 41.1],
    ];
    const lo = (u) => along(lower, u),
      supports = [0, 92.05, 227.45, 319.55];
    laneDashes(deck, [-4.21, -0.61, 2.99]);
    laneDashes(lo, [-3.44, 0.16, 3.76]);
    segments([...lower.map((p) => p[0]), ...supports], (a, b) => {
      for (let top of [true, false]) {
        const level = top ? deck : lo;
        // Retain a continuous margin on both sides of the mapped lanes.
        strip(
          a,
          b,
          (u) => center(u) - 7.69,
          () => 8.36,
          (u) => level(u) - 0.21,
          0.79,
          stone,
        );
        for (let d of sides) {
          const edge = (u) => (d < 0 ? center(u) - 7.45 : 8.01);
          beam([a, edge(a), level(a) + 0.3], [b, edge(b), level(b) + 0.3], 0.38, light, 1.1);
          beam([a, edge(a), level(a) - 1.14], [b, edge(b), level(b) - 1.14], 0.49, dark, 1.26);
          if (a >= supports[3]) beam([a, edge(a), level(a) - 1.79], [b, edge(b), level(b) - 1.79], 0.56, "#667986", 2.3);
        }
        for (let j = -3; j <= 3; j++) beam([a, 2.14 * j - 0.7, level(a) - 1.15], [b, 2.14 * j - 0.7, level(b) - 1.15], 0.36, "#646c6c", 1.14);
      }
    });
    // Bottom chord centers in the two oblique scan strips. The haunch drops sharply at each main pier.
    const z = [
      36.7, 36.95, 37.16, 37.32, 37.6, 37.76, 37.94, 37.53, 37.04, 35.5, 32.95, 35.59, 38.04, 38.99, 39.14, 39.29, 39.3, 39.38, 39.35, 39.29,
      39.18, 39.12, 38.34, 35.56, 33, 35.39, 37.75, 38.56, 38.5, 38.14, 37.74, 37.38, 37.05, 36.85, 36.45,
    ];
    const nodes = z.map((_, i) => (i <= 10 ? i * 9.205 : i <= 24 ? 92.05 + ((i - 10) * 135.4) / 14 : 227.45 + (i - 24) * 9.21));
    const high = (u) => deck(u) - 0.64;
    for (let [i, u] of nodes.entries()) {
      const t = nodes[i + 1];
      tie(u, center(u), 10.16, lo(u) - 1.14, 0.48, dark, 0.92);
      tie(u, center(u), 10.16, deck(u) - 1.08, 0.47, "#787e79", 0.91);
      for (const d of sides) {
        const y = side(u, d),
          p = [u, y, high(u)],
          r = [u, y, z[i]];
        beam(p, r, i % 2 ? 0.26 : 0.42);
        if (t === undefined) continue;
        const v = side(t, d),
          q = [t, v, high(t)],
          s = [t, v, z[i + 1]];
        beam(p, q, 0.71, metal, 0.85);
        beam(r, s, 0.82, metal, 0.78);
        beam(i % 2 ? p : r, i % 2 ? s : q, 0.59, metal, 0.51);
        beam([u, y, lo(u) - 0.97], [t, v, lo(t) - 0.97], 0.39, "#747f7c", 0.64);
        beam(r, [t, side(t, -d), z[i + 1]], 0.32, "#78847c");
        beam([u, y, deck(u) - 1.46], [t, side(t, -d), deck(t) - 1.46], 0.21, dark);
        if (d > 0 && i % 2 === 0) tie(u, center(u), 10, z[i], 0.51, metal, 0.6);
      }
    }
    for (let [j, u] of supports.entries()) {
      const v = center(u),
        top = z[[0, 10, 24, 34][j]] - 1.35;
      for (let d of sides) {
        let y = side(u, d);
        skin([oval(u, y, -1, 3.8, 3.8), oval(u, y, 10.2, 3.68, 3.68)], "concrete #837e70");
        skin([oval(u, y, 9.18, 4.58, 4.58), oval(u, y, 11.14, 4.58, 4.58)], stone);
        skin([oval(u, y, 11.1, 1.96, 1.96), oval(u, y, top, 1.88, 1.88)], stone);
        box(u, y, top + 0.53, 2.39, 2.37, 1.07, dark);
        box(u, y, top + 1.02, 2.61, 2.48, 0.22, metal);
      }
      tie(u, v, 10, 10.13, 4.19, stone, 2.01);
      tie(u, v, 10, top - 1.27, 3.48, stone, 2.54);
    }
    for (let [u, d] of [
      [41.85, 1],
      [124.35, -1],
      [207.25, 1],
      [285.55, -1],
    ])
      freewayLamp(u, center(u) + d * 8.57, deck(u), 15.33);
    sign(101.95, -1.1, 9.04, deck(101.95), 10.78);
  }

  function ross() {
    // The two main trusses sit 30 ft apart, under a one-sided walk and four traffic lanes.
    const side = 321 * 0.3048,
      middle = 535 * 0.3048,
      span = side * 4 + middle,
      mid = span / 2;
    const bearings = [0, side, 2 * side, span - 2 * side, span - side, span];
    const axis = (u) => 0.49 - 0.00176 * u,
      rib = (u, d) => axis(u) + d * 4.572;
    const high = (u) => deck(u) - 1.53;
    const low = (u) => {
      const x = Math.min(u, span - u);
      if (x <= side * 1.5) return high(u) - 9.144;
      const depth = x < 2 * side ? 9.144 + 15.24 * ((x - side * 1.5) / (0.5 * side)) ** 2 : 2.032 + 22.352 * ((x - mid) / (0.5 * middle)) ** 2;
      return high(u) - depth;
    };
    laneDashes(deck, [-3.32, 3.32]);
    segments(bearings, (a, b) => {
      strip(
        a,
        b,
        (u) => axis(u) - 7.11,
        (u) => axis(u) + 8.71,
        (u) => deck(u) - 0.18,
        0.72,
        stone,
      );
      strip(
        a,
        b,
        (u) => axis(u) + 6.51,
        (u) => axis(u) + 8.68,
        (u) => deck(u) + 0.18,
        0.44,
        light,
      );
      for (let d of sides) {
        beam(road(a, 0.137 * d, 0.039), road(b, 0.137 * d, 0.039), 0.107, "#d6ac50", 0.031);
        let v = (u) => axis(u) + (d > 0 ? 8.57 : -6.94);
        beam(road(a, v(a), -0.8), road(b, v(b), -0.8), 0.39, dark, 0.5);
        beam(road(a, v(a), 0.09), road(b, v(b), 0.09), 0.33, stone, 0.54);
        beam(road(a, v(a), 1.13), road(b, v(b), 1.13), 0.36, light, 0.25);
        beam(road(a, v(a), 0.85), road(b, v(b), 0.85), 0.22, stone, 0.13);
        beam(road(a, v(a) - 0.38 * d, -1.22), road(b, v(b) - 0.38 * d, -1.22), 0.41, "#667575");
        if (a >= span) beam(road(a, rib(a, d), -1.68), road(b, rib(b, d), -1.68), 0.54, metal, 2.2);
      }
    });
    panels(0, L, Math.round(L / 4.08), (a, b) => {
      for (let d of sides) {
        const v = (u) => axis(u) + (d > 0 ? 8.57 : -6.94);
        box(a, v(a), deck(a) + 0.64, 0.56, 0.41, 1.33, stone);
        for (let j = 1; j < 6; j++) {
          const u = mix(a, b, j / 6);
          post(u, v(u), deck(u) + 0.31, deck(u) + 1.09, 0.13, light);
        }
      }
    });
    const shadow = "#203f5b";
    for (let i = 0; i < 5; i++) {
      const a = bearings[i],
        b = bearings[i + 1],
        n = i === 2 ? 40 : 24;
      panels(a, b, n, (u, t, k) => {
        tie(u, axis(u) + 0.78, 7.9, deck(u) - 1.18, 0.28, metal, 0.81);
        for (let d of sides) {
          const y = rib(u, d),
            v = rib(t, d),
            p = [u, y, high(u)],
            q = [t, v, high(t)],
            r = [u, y, low(u)],
            s = [t, v, low(t)];
          beam(p, q, 0.59, metal, 0.6);
          beam(r, s, 0.72, metal, 0.68);
          beam([u, y, high(u) - 0.47], road(u, axis(u) + (d > 0 ? 8.1 : -6.8), -0.89), 0.23, metal);
          if (Math.abs((u + t) / 2 - mid) < 12.21) {
            beam([u, y, high(u) - 1.016], [t, v, high(t) - 1.016], 0.49, metal, 2.03);
            post(u, y, low(u), high(u), 0.64, shadow);
            continue;
          }
          beam(p, r, k % 2 ? 0.22 : 0.36);
          if (k === n - 1) beam(q, s, 0.44);
          // One short triangular bay on each side of the six plate-girder bays.
          if (i === 2 && (k === 16 || k === 23)) {
            beam(k === 16 ? r : p, k === 16 ? q : s, 0.35);
            continue;
          }
          // Full Warren or Pratt diagonal over two short floor-beam bays. Half-panels brace the upper deck.
          if (k % 2 === 0) {
            const w = mix(a, b, (k + 2) / n),
              top = [w, rib(w, d), high(w)],
              bottom = [w, rib(w, d), low(w)];
            const up = i === 2 ? u < mid : k % 4 === 0;
            const knee = [t, v, (up ? r[2] + top[2] : p[2] + bottom[2]) / 2];
            if (i === 2 && (k === 0 || k === n - 2)) {
              beam(up ? p : top, knee, 0.39);
              beam(up ? r : bottom, knee, 0.39);
              beam(knee, up ? top : p, 0.32);
            } else {
              beam(up ? r : p, up ? top : bottom, 0.36);
              beam(up ? p : top, knee, 0.24, metal);
            }
            beam(r, [w, rib(w, -d), low(w)], 0.24, shadow);
            if (d > 0) tie(u, axis(u), 4.59, low(u), 0.36, metal, 0.42);
          }
        }
      });
    }
    for (let [i, u] of bearings.entries()) {
      const v = axis(u),
        heavy = i === 2 || i === 3,
        top = heavy ? 11.62 : low(u) - 1.16;
      // The two low channel piers have recessed faces and a narrow steel bearing below each spring.
      const w = heavy ? 7.21 : 6.53,
        r = heavy ? 2.43 : 1.74;
      skin([ring(u, v, -1, r + 0.33, w - 0.75), ring(u, v, top - 1.05, r - 0.21, w - 1.09)], "concrete #a19986");
      for (let d of sides) {
        const y = v + d * (w - 1.16);
        skin([ring(u, y, -1, r + 0.85, 1.76), ring(u, y, top - 1.1, r + 0.3, 1.43)], stone);
        const c = rib(u, d);
        box(u, c, top + 0.14, 2.45, 1.93, 0.32, shadow);
        box(u, c, (low(u) + top) / 2, 1.32, 1.41, low(u) - top, metal);
        box(u, c, low(u) - 0.38, 2.11, 1.74, 0.46, shadow);
      }
      box(u, v, top - 0.74, 2 * r + 1.22, w * 2 + 0.74, 1.07, stone);
      box(u, v, top - 0.19, 2 * r + 1.62, w * 2 + 1.06, 0.38, light);
    }
    for (let i = 0; i < 12; i++) {
      let u = [17.1, 63.2, 109.2, 155.3, 203.9, 248.85, 293.7, 340.15, 387.35, 431.95, 478.1, 524.35][i];
      freewayLamp(u, axis(u) + (i % 2 ? -6.94 : 8.57), deck(u), 10.54);
    }
    sign(271.21, 0.76, 7.22, deck(271.21), 6.21);
  }

  function tilikum() {
    const towers = [141.4, 378.94],
      center = 0.21;
    // Offsets to the path edges in the 2019 plan section, interpolated between survey cuts.
    const flare = [
      [0, 16.84],
      [3, 16.43],
      [7, 15.42],
      [10, 14.43],
      [15, 13.22],
      [21, 12.12],
      [27, 11.58],
      [31, 11.51],
    ];
    const width = (u) => along(flare, Math.min(...towers.map((x) => Math.abs(x - u))));
    const edge = (u, d) => center + d * (width(u) - 0.18);
    const intervals = Array.from({ length: 100 }, (_, i) => (i * L) / 100);
    const stops = [...intervals, ...towers.flatMap((t) => flare.flatMap(([x]) => [t - x, t + x]))];
    segments(stops, (a, b) => {
      strip(
        a,
        b,
        () => center - 5.32,
        () => center + 5.32,
        deck,
        1.77,
        "#979996",
      );
      for (let d of sides) {
        const inner = center + 5.31 * d;
        strip(
          a,
          b,
          () => inner,
          (u) => center + width(u) * d,
          (u) => deck(u) + 0.18,
          0.81,
          light,
        );
        beam(road(a, inner, -0.98), road(b, inner, -0.98), 1.24, stone, 2.16);
        beam(road(a, inner, 0.43), road(b, inner, 0.43), 0.31, stone, 0.77);
        beam(road(a, edge(a, d), -0.46), road(b, edge(b, d), -0.46), 0.42, light, 0.53);
        // The inner rail follows the cable plane, leaving the widened path unobstructed.
        const inside = (u) => center + d * (6.86 + 0.34 * (width(u) - 11.51));
        for (let h of [0.52, 0.87, 1.22, 1.54]) {
          beam(road(a, edge(a, d), h), road(b, edge(b, d), h), h > 1.4 ? 0.108 : 0.053, "#879297");
          if (h !== 0.87) beam(road(a, inside(a), h - 0.13), road(b, inside(b), h - 0.13), 0.065, "#7f8c8d");
        }
        const stripe = (u) => inside(u) + 2.57 * d;
        beam(road(a, stripe(a), 0.201), road(b, stripe(b), 0.201), 0.095, "#ebe6cf", 0.024);
      }
    });
    panels(0, L, 208, (a, b, i) => {
      for (let d of sides) {
        const y = edge(a, d),
          v = center + d * (6.86 + 0.34 * (width(a) - 11.51));
        beam(road(a, y + d * 0.22, -0.46), road(a, y, 1.56), 0.108, "#67787a");
        beam(road(a, v, 0.16), road(a, v, 1.43), 0.102, "#798889");
        if (i % 4 === 0) beam(road(a, center + 4.2 * d, -1.79), road(a, y, -0.54), 0.46, stone, 0.73);
      }
    });
    // Short end spans lead to the land piers. The two river piers have rounded footings.
    for (let u of [22.53, 497.81]) {
      for (let d of sides) box(u, center + d * 5.4, deck(u) / 2 - 1.3, 3.02, 3.75, deck(u) + 0.2, stone);
      tie(u, center, 9.55, deck(u) - 2.21, 3.81, stone, 1.89);
    }
    const ivory = "lamp #e2e3ce",
      cool = "lamp #bccdd5",
      stay = "lamp #e2e6dc";
    for (let u of towers) {
      const roadZ = deck(u);
      skin([oval(u, center, -1, 4.55, 14.95, 24), oval(u, center, 5.32, 4.55, 14.95, 24)], stone);
      tie(u, center, 6.6, 6.4, 3.38, light, 2.38);
      for (const d of sides) {
        const base = center + d * 6.17,
          tip = center + d * 5.1;
        const row = (z, y, l, w) => ring(u, y, z, l, w);
        skin([row(5.24, base, 2.44, 2.33), row(8.36, base, 2.18, 2.03), row(roadZ, base, 2, 1.82)], ivory);
        // Each tapered blade has a sloping crown and a single red warning light on the outer edge.
        const lower = row(roadZ, base, 2, 1.82),
          neck = row(41.45, center + d * 5.53, 1.77, 1.37),
          top = row(60.18, tip, 1.47, 0.98).map(([x, y, z]) => [x, y, z + d * (y - tip) * 0.89]);
        skin([lower, neck], cool);
        skin([neck, top], ivory);
        box(u, tip + d * 0.78, 61.18, 0.36, 0.34, 0.39, "lamp #fc6054");
        for (let dir of sides) {
          const inner = (dir === 1) === (u === towers[0]);
          // Each cable crosses a saddle. Fit the two slopes independently, since one leg runs downhill.
          const slopes = inner
            ? [1.054, 0.739, 0.582, 0.486, 0.423, 0.379, 0.346, 0.322, 0.303, 0.289]
            : [1.15, 0.834, 0.676, 0.582, 0.517, 0.473, 0.44, 0.413, 0.393, 0.376];
          for (const [i, slope] of slopes.entries()) {
            const z = (inner ? 43.34 : 43.48) + 1.51 * i;
            let distance = 18 + i * 9.35;
            for (let k = 0; k < 6; k++) distance = (z - deck(u + dir * distance) - 0.41) / slope;
            const x = u + dir * distance;
            const p = [u, center + d * (5.32 - 0.025 * i), z],
              q = road(x, center + d * 6.16, 0.41);
            const leg = (t) => p.map((v, j) => mix(v, q[j], t / distance));
            beam(p, q, 0.188, stay);
            beam(leg(1.34), leg(2.19), 0.36, dark);
            beam(leg(distance - 1.49), q, 0.33, "#949e9d");
            box(x, q[1], deck(x) + 0.34, 1.38, 0.72, 0.5, stone);
          }
        }
      }
    }
    // Curved twin lamps sit at the center of the transit deck. The rail layer supplies the train wires.
    for (let x of [
      2.7, 17.55, 37.4, 67.15, 96.92, 126.68, 156.36, 186.1, 215.73, 245.43, 260.24, 275.09, 304.83, 334.49, 364.16, 393.84, 423.59, 453.31,
      483.02, 512.7,
    ]) {
      const z = deck(x) + 9.31;
      post(x, center, deck(x), z, 0.174, "#747f7f");
      for (let d of sides) {
        beam([x, center, z - 0.51], [x, center + d * 1.18, z - 0.09], 0.111, dark);
        beam([x, center + d * 1.18, z - 0.09], [x, center + d * 2.57, z], 0.103, dark);
        box(x, center + d * 2.86, z, 0.33, 0.97, 0.12, lamp);
      }
    }
  }

  switch (id) {
    case "marquam":
      return marquam();
    case "ross-island":
      return ross();
    case "tilikum":
      return tilikum();
    default:
      throw new Error("Unknown fixed span " + id);
  }
}
