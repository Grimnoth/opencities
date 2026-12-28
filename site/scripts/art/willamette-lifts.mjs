// Closed lifts, from the 2019 profiles and the HAER records in Portland's SOURCES.md.
// u is station from the west, v is positive downstream, z is elevation in metres NAVD88.
// Keep the surveyed horizontal members level even where the mapped approach climbs.
import { along, mix } from "./tools.mjs";

export function drawLift({ g, point, deck, L, panels, metal, steel }) {
  const sides = [-1, 1],
    a = steel ? 85 : 75.6,
    b = steel ? 152.5 : 152.1,
    mid = (a + b) / 2;
  const rib = steel ? 5.35 : 3.51,
    edge = steel ? 11.55 : 11.2,
    walk = steel ? 1.83 : 3.05;
  const shadow = steel ? "#2d2b2b" : "#28564c",
    trim = steel ? "#695f54" : "#658f75";
  const wire = "#514e49",
    concrete = "#b4ac9d",
    rust = "#a34e38",
    rail = steel ? "#726d65" : rust;
  const xyz = ([u, v, z]) => point([u, v, z - deck(u)]);
  const material = (c) => (c === concrete ? "concrete " + c : c.startsWith("#") ? "paint " + c : c);
  const beam = (p, q, w, c = metal, h = w) => g.bar(material(c), xyz(p), xyz(q), w, h);
  const tie = (u, v, z, w, c, h) => beam([u, -v, z], [u, v, z], w, c, h);
  const box = (u, v, z, len, width, height, c) => beam([u - len / 2, v, z], [u + len / 2, v, z], width, c, height);
  const post = (u, v, lo, hi, w, c) => beam([u, v, lo], [u, v, hi], w, c);
  const road = (u, v, h) => [u, v, deck(u) + h];

  function pier(u, heavy) {
    // Chamfered noses, widened footings and a projecting cap at each bearing.
    const r = steel ? 4.15 : heavy ? 2.9 : 1.95,
      w = steel ? Math.max(8, railWidth(u) + 0.85) : heavy ? 7.9 : 6.25;
    const top = steel ? 8.35 : deck(u) - 2.24;
    function ring(z, x, y) {
      return [
        [x, y - x * 0.63],
        [x * 0.58, y],
        [-x * 0.58, y],
        [-x, y - x * 0.63],
        [-x, -y + x * 0.63],
        [-x * 0.58, -y],
        [x * 0.58, -y],
        [x, -y + x * 0.63],
      ].map(([dx, v]) => xyz([u + dx, v, z]));
    }
    g.skin(
      material(concrete),
      [
        ring(-1, r + 0.8, w + 0.8),
        ring(4.85, r + 0.8, w + 0.8),
        ring(5.45, r, w),
        ring(top - 1.65, r - 0.38, w - 0.48),
        ring(top - 0.65, r + 0.26, w + 0.3),
        ring(top, r + 0.26, w + 0.3),
      ],
      { base: true },
    );
    for (const d of sides) box(u, d * (steel ? railWidth(u) : rib), top + 0.44, heavy ? 3.4 : 2.1, 2.1, 1, shadow);
  }

  // Outside walkways cantilever past the traffic lanes and the two truss planes.
  function roadway() {
    panels(0, L, Math.ceil(L / 6), (u, t) => {
      const strip = (v, h, w, thick, c) => beam(road(u, v, h), road(t, v, h), w, c, thick);
      strip(0, -0.55, 2 * (edge - walk), 0.72, steel ? "#85817c" : "#777c76");
      tie(u, edge - 0.16, deck(u) - 1.09, 0.39, metal, 0.83);
      for (const d of sides) {
        const v = d * (edge - 0.13),
          inner = d * (edge - walk);
        strip(d * (edge - walk / 2), -0.03, walk, 0.48, "#c1baaa");
        strip(d * (edge - 0.33), -0.54, 0.38, 0.61, metal);
        strip(d * rib, -0.96, 0.85, 1.48, shadow);
        if (!steel || (u >= a - 6 && t <= b + 6)) {
          strip(d * rib, 0.17, steel ? 0.94 : 0.64, 0.68, metal);
          strip(d * rib, 0.56, steel ? 1.01 : 0.69, 0.11, trim);
        }
        beam(road(u, d * rib, -1.96), road(u, d * (edge - 1), -0.52), 0.26);
        strip(inner, 0.36, 0.23, 0.4, steel ? concrete : trim);
        strip(v, 1.41, 0.115, 0.125, rail);
        strip(v, 0.49, 0.115, 0.135, rail);
        panels(u, t, 2, (x, y) => {
          post(x, v, deck(x) + 0.15, deck(x) + 1.43, 0.135, rail);
          if (!steel) for (const s of sides) beam(road(x, v, 0.95 + s * 0.43), road(y, v, 0.95 - s * 0.43), 0.075, rail);
        });
        if (steel) strip(v, 0.94, 0.08, 0.08, rail);
      }
    });
    for (const d of sides) {
      post(L, d * (edge - 0.13), deck(L) + 0.15, deck(L) + 1.42, 0.15, rail);
      for (const u of steel ? [20, 54, 191, 223] : [41, 185, 234, 300, 364]) {
        const v = d * (edge - walk + 0.18),
          z = deck(u);
        post(u, v, z, z + 8.8, 0.17, trim);
        beam([u, v, z + 8.8], [u, v - 1.15 * d, z + 9.85], 0.14, trim);
        beam([u, v - 1.15 * d, z + 9.85], [u, v - 3.15 * d, z + 10], 0.125, trim);
        tieLamp(u, v - 3.12 * d, z + 9.94);
      }
      // Gates stand upright, out of the way of the outer traffic lanes.
      for (const x of [a - 6, b + 6]) {
        const v = d * (edge - walk + 0.28),
          h = deck(x);
        box(x, v, h + 0.78, 0.72, 0.56, 1.35, "#838887");
        for (let k = 0; k < 9; k++) post(x, v, h + 1.3 + k * 0.55, h + 1.85 + k * 0.55, 0.16, k % 2 ? rust : "#e5dccb");
        box(x, v, h + 2.2, 0.29, 0.87, 0.39, shadow);
        for (const s of sides) box(x, v + s * 0.23, h + 2.2, 0.32, 0.21, 0.21, "#9b3a2c");
      }
    }
  }
  function tieLamp(u, v, z) {
    box(u, v, z, 0.42, 0.88, 0.19, "lamp #ffdfad");
  }

  function hawthorne() {
    // Suggest the open grating with narrow dark slots on the level span.
    // Keep the existing street surfaces and their grades underneath.
    const stripe = (x, y, v, w, z, c) =>
      g.quad(
        material(c),
        ...[
          [x, v],
          [y, v],
          [y, w],
          [x, w],
        ].map(([u, r]) => xyz([u, r, z])),
      );
    for (let i = 0; i < 44; i++) {
      const v = (i - 21.5) * 0.36;
      stripe(a, b, v - 0.047, v + 0.047, 18.55, "#464d4c");
    }
    panels(a, b, 52, (x) => stripe(x, x + 0.09, -8.04, 8.04, 18.57, "#707773"));
    for (const d of sides) stripe(a, b, d * 0.16 - 0.055, d * 0.16 + 0.055, 18.6, "#d1aa59");
    // Eleven bays on each long span, nine on each short one. The lift ends
    // have vertical hangers instead of the sloping portals of the fixed spans.
    const joints = [0, a, b, 227.15, 291.95, 356.9, L];
    for (const u of joints) pier(u, u === a || u === b);
    for (let j = 0; j < 6; j++) {
      const lift = j === 1,
        x = joints[j] + (lift ? 1.15 : 0.57),
        y = joints[j + 1] - (lift ? 1.15 : 0.57),
        n = j < 3 ? 11 : 9;
      const height = (i) => {
        if (!lift && (i === 0 || i === n)) return -0.63;
        return (j < 3 ? 10.95 : 10.2) - (lift ? 4.95 : j < 3 ? 5.55 : 4.9) * ((2 * i) / n - 1) ** 2;
      };
      panels(x, y, n, (u, t, i) => {
        const h = height(i),
          k = height(i + 1);
        for (const d of sides) {
          const v = d * rib,
            p = road(u, v, h),
            q = road(t, v, k),
            lo = road(u, v, -0.62),
            end = road(t, v, -0.62);
          beam(p, q, 0.53, metal, 0.62);
          if (h > 0) {
            beam(lo, p, 0.31);
            box(u, v, deck(u) + h - 0.26, 0.77, 0.59, 0.65, trim);
          }
          if (i === n - 1 && lift) beam(end, q, 0.32);
          if (h <= 0 || k <= 0) continue;
          const forward = i < n / 2;
          beam(forward ? p : lo, forward ? end : q, 0.23, metal);
          if (Math.abs(i + 0.5 - n / 2) < 1.6) beam(forward ? lo : p, forward ? q : end, 0.14, trim);
          beam(p, road(t, -v, k), 0.145, trim);
          if (i === 1 || i === n - 2) {
            const at = i === 1 ? u : t,
              z = deck(at) + (i === 1 ? h : k);
            beam([at, v, z - 2.35], [at, v * 0.42, z - 0.22], 0.23);
          }
        }
        if (h > 0) tie(u, rib, deck(u) + h, 0.31, metal, 0.43);
      });
      if (lift) tie(y, rib, deck(y) + height(n), 0.28);
    }
  }

  // Aerial returns on the south walkway stay near 10.2 m while the road rises.
  // The lower trusses and walkway flare toward the east bank.
  const railWidth = (u) =>
    along(
      [
        [0, 6.18],
        [a, 5.78],
        [b, 5.78],
        [L, 10.88],
      ],
      u,
    );
  function lowerDeck() {
    for (const u of [0, a, b, L]) pier(u, u === a || u === b);
    for (const [start, end, n] of [
      [0, a, 10],
      [a, b, 14],
      [b, L, 10],
    ]) {
      const moving = start === a;
      panels(start, end, n, (u, t, i) => {
        const w = railWidth(u),
          r = railWidth(t),
          m = (u + t) / 2;
        const section = (x, v, z) => [
          [x, -v, z],
          [x, v, z],
        ];
        const [p, q] = section(u, w, 10.36),
          [l, k] = section(t, r, 10.36);
        const below = (v) => [v[0], v[1], 9.12];
        g.quad(material("#68605a"), ...[p, l, k, q].map(xyz));
        g.quad(material(shadow), ...[q, k, l, p].map(below).map(xyz));
        if (u === 0) g.quad(material(shadow), ...[p, q, below(q), below(p)].map(xyz));
        if (i === n - 1 && end === L) g.quad(material(shadow), ...[k, l, below(l), below(k)].map(xyz));
        for (const d of sides) {
          const foot = [u, d * w, 10],
            next = [t, d * r, 10];
          const top = road(u, d * w, -1.12),
            far = road(t, d * r, -1.12);
          beam(foot, next, 0.79, shadow, 1.65);
          beam(top, far, 0.77, metal, 1.46);
          if (moving) {
            // Telescoping posts below the lift. No diagonals tie the two levels together.
            beam(foot, top, i % 2 ? 0.21 : 0.4, metal);
            if (i % 2 === 0) box(u, d * w, deck(u) - 2.73, 0.65, 0.72, 3.1, trim);
          } else {
            beam(i % 2 ? foot : top, i % 2 ? far : next, 0.54);
            beam(foot, top, 0.4);
            if (i === n - 1) beam(next, far, 0.47);
            box(u, d * w, 10.42, 1.2, 0.92, 1.03, metal);
          }
          if (!moving) beam(road(u, d * w, -1.5), road(t, -d * r, -1.5), 0.29, shadow);
        }
        tie(u, w, 9.6, 0.41, metal, 0.92);
        // The Eastbank Esplanade connection is on the upstream side only.
        const line = (offset, h, width, color, thick) => beam([u, -w - offset, h], [t, -r - offset, h], width, color, thick);
        line(1.79, 10.04, 3.18, "#c1b8a7", 0.36);
        line(3.17, 9.79, 0.32, metal, 0.54);
        beam([u, -w, 9.35], [u, -w - 3.3, 9.75], 0.35, shadow);
        for (const offset of [0.43, 3.28]) {
          for (const z of [10.41, 10.68, 10.95, 11.22, 11.58]) line(offset, z, z === 11.58 ? 0.092 : 0.052, trim);
          panels(u, t, moving ? 2 : 3, (x) => post(x, -railWidth(x) - offset, 10.2, 11.62, 0.105, trim));
          if (i === n - 1 && end === L) post(t, -r - offset, 10.2, 11.62, 0.105, trim);
        }
        if (i % 2 === 0) {
          post(m, -railWidth(m) - 0.43, 10.2, 13.16, 0.135, shadow);
          const v = -railWidth(m) - 0.43;
          beam([m, v, 13.16], [m, v - 0.62, 13.41], 0.12, shadow);
          box(m, v - 0.95, 13.37, 0.36, 0.77, 0.19, metal);
          box(m, v - 0.95, 13.25, 0.29, 0.64, 0.08, "lamp #ffdfad");
        }
      });
    }
    const start = a + 1.65,
      end = b - 1.65,
      z = 44.19;
    // Seven bays. Transverse framing and maintenance paths lie just below the house.
    panels(start, end, 7, (u, t, i) => {
      for (const d of sides) {
        const v = d * rib,
          p = [u, v, z],
          q = [t, v, z],
          low = road(u, v, -0.63),
          high = road(t, v, -0.63);
        beam(p, q, 0.89, metal, 0.95);
        beam(low, p, i === 0 ? 0.85 : 0.46);
        if (i === 6) beam(high, q, 0.85);
        beam(i % 2 ? p : low, i % 2 ? high : q, 0.45);
        beam(i % 2 ? low : p, i % 2 ? q : high, 0.18, trim);
        beam(p, [t, -v, z], 0.26);
        beam([u, d * 6.37, 44.42], [t, d * 6.37, 44.42], 1.69, trim, 0.22);
        beam([u, d * 7.11, 45.5], [t, d * 7.11, 45.5], 0.11);
        for (const x of [u, (u + t) / 2, t]) post(x, d * 7.11, 44.4, 45.51, 0.11);
        box(u, v, z - 0.5, 1.6, 1.06, 1.18, shadow);
      }
      tie(u, 7.16, z, 0.57, metal, 0.65);
    });
    tie(end, 7.16, z, 0.57, metal, 0.65);
  }

  // Grooved sheaves represented by an open rim, spokes and a projecting axle.
  function wheel(u, v, z, r, depth) {
    const rim = (t) => [u + r * Math.cos(t), v, z + r * Math.sin(t)];
    panels(0, Math.PI * 2, 16, (p, q, i) => {
      beam(rim(p), rim(q), depth, trim, 0.16 * r);
      if (i % 2 === 0) beam([u, v, z], rim(p), 0.14 * r, metal);
    });
    beam([u, v - depth * 0.7, z], [u, v + depth * 0.7, z], r * 0.45, shadow);
  }

  function tower(u, d) {
    // Elevations of the main transoms read from the two longitudinal sections.
    const levels = steel ? [27, 33, 40, 51.4, 60.6, 69.9, 75.35, 81.5] : [26.4, 37, 47.05, 56.85, 66.95];
    const cap = levels.at(-1),
      back = (z) => u + d * mix(steel ? 16.1 : 13.65, steel ? 6.1 : 2.73, (z - levels[0]) / (cap - levels[0]));
    const pulley = steel ? 76.12 : 68.06,
      radius = steel ? 2.134 : 1.372;
    const wheelU = u + d * (steel ? -0.55 : 0.94),
      weightU = wheelU + d * radius;
    const high = steel ? 69.35 : 63.75,
      low = high - (steel ? 15.1 : 11.35),
      color = steel ? "#373331" : "#b45537";
    const weightWidth = steel ? 9.2 : 6.4,
      depth = steel ? 3.48 : 2.08;
    box(weightU, 0, (high + low) / 2, depth, weightWidth, high - low, color);
    for (const z of [low + 0.19, high - 0.19]) box(weightU, 0, z, depth + 0.15, weightWidth + 0.17, 0.38, steel ? trim : "#873b2c");
    for (const s of sides) {
      const v = s * rib;
      post(u, v, steel ? 9.8 : deck(u) - 1.5, cap, steel ? 1.02 : 0.68);
      beam([back(levels[0]), v, levels[0]], [back(cap), v, cap], steel ? 0.83 : 0.55);
      for (let i = 1; i < levels.length; i++) {
        const z = levels[i - 1],
          t = levels[i];
        beam([u, v, t], [back(t), v, t], steel ? 0.44 : 0.35);
        beam([back(z), v, z], [u, v, t], steel ? 0.32 : 0.23);
        if (steel || i > 1) beam([u, v, z], [back(t), v, t], steel ? 0.27 : 0.18);
        if (i > 1 || !steel) beam([back(z), v, z], [back(t), -v, t], steel ? 0.3 : 0.2);
        // The span must be able to travel between the two tower faces.
        if (z >= (steel ? 40 : 37)) beam([u, v, z], [u, -v, t], steel ? 0.29 : 0.19);
      }
      const sheaveV = s * (rib - (steel ? 0.39 : 0.56));
      wheel(wheelU, sheaveV, pulley, radius, steel ? 1.1 : 0.89);
      for (const dv of [-0.29, 0, 0.29]) {
        const y = sheaveV + dv;
        post(wheelU - d * radius, y, steel ? 44.12 : 26.3, pulley, 0.105, wire);
        post(weightU, y, high, pulley, 0.105, wire);
      }
      // Collect the descending ropes at a short transverse equalizer on the moving end post.
      const hook = wheelU - d * radius,
        end = u - d * (steel ? 1.65 : 1.15),
        z = steel ? 44.16 : 26.35;
      beam([hook, v, z], [hook, sheaveV - s * 0.48, z], 0.48, trim);
      beam([hook, v, z], [end, v, z], 0.55, metal);
      if (!steel) post(end, v, deck(end) + 5.85, z, 0.49, metal);
      if (steel) {
        // The smaller upper pair serves the independently retractable railroad deck.
        for (const x of [u + d * 0.54, u + d * 5.42]) wheel(x, s * 4.15, 82.37, 0.965, 0.67);
        beam([u + d * 0.54, s * 4.15, 83.33], [u + d * 5.42, s * 4.15, 83.33], 0.14, wire);
        post(u - d * 0.42, s * 4.15, 44.25, 82.37, 0.155, wire);
        post(u + d * 6.39, s * 4.15, 63.45, 82.37, 0.155, wire);
        box(u + d * 6.39, s * 3.93, 58.4, 1.45, 1.52, 10.15, shadow);
        wheel(u - d * 3.85, v, 44.69, 1.12, 0.58);
      }
    }
    for (const z of levels) {
      if (z >= (steel ? 40 : 37)) tie(u, rib, z, steel ? 0.52 : 0.38);
      if (z >= (steel ? 33 : 26)) tie(back(z), rib, z, steel ? 0.5 : 0.36);
    }
    const x = u + d * (steel ? 2.18 : 1.02),
      len = steel ? 9.08 : 4.31,
      w = steel ? 7.46 : 4.82;
    box(x, 0, cap, len, w * 2, 0.48, metal);
    post(x, 0, cap, cap + 1.43, 0.14, trim);
    if (steel) tie(u, w, 80.97, 0.49, shadow, 0.77);
    for (const s of sides) {
      const end = x + s * (len / 2 - 0.14);
      tie(end, w, cap + 1.33, 0.12, trim);
      beam([x - len / 2, s * w, cap + 1.33], [x + len / 2, s * w, cap + 1.33], 0.12, trim);
      for (const v of [-w, 0, w]) post(end, v, cap, cap + 1.34, 0.13, trim);
      post(x, s * w, cap, cap + 1.33, 0.14, trim);
    }
    box(x, 0, cap + 1.47, 0.35, 0.35, 0.29, "lamp #fe5939");
  }

  function machinery() {
    const wall = steel ? "#ded1b3" : "#50745f",
      roof = steel ? "#947859" : "#384d43";
    function cabin(x, z, len, w, h) {
      box(x, 0, z + h * 0.5, len, w, h, wall);
      const y = z + h * 0.62,
        glass = steel ? "#495558" : "#34484a";
      for (const d of sides) {
        for (const end of [false, true]) {
          const n = end ? 5 : steel ? 7 : 5,
            pitch = ((end ? w : len) - 1) / n;
          for (let i = 0; i < n; i++) {
            const s = (i - (n - 1) / 2) * pitch;
            box(
              x + (end ? (d * len) / 2 : s),
              end ? s : (d * w) / 2,
              y,
              end ? 0.12 : pitch - 0.19,
              end ? pitch - 0.19 : 0.12,
              h * 0.39,
              i === 1 || i === n - 2 ? "lamp #eac78f" : glass,
            );
          }
        }
      }
      box(x, 0, z + 0.09, len + 0.65, w + 0.65, 0.28, shadow);
    }
    const eave = steel ? 49.95 : 32.92,
      len = steel ? 16.5 : 10.65,
      w = steel ? 13.25 : 8.55;
    const x = steel ? mid : mid + 1.28;
    if (!steel) {
      // The operator's room hangs below the machinery floor on Hawthorne.
      cabin(mid, 26.38, 7.25, 5.86, 3.04);
      box(mid - 5.2, 0, 30.86, 2.16, 6.3, 2.96, metal);
      box(mid - 5.2, 0, 32.29, 2.55, 6.75, 0.19, roof);
      for (const v of [-2.2, 0, 2.2]) box(mid - 6.28, v, 30.97, 0.1, 1.7, 1.18, "#34484a");
    }
    cabin(x, steel ? 44.55 : 29.45, len - 1.48, w - 1.35, steel ? 5.4 : 3.47);
    box(x, 0, eave, len, w, 0.26, roof);
    const ring = (u, v, z) =>
      [
        [-u, -v],
        [u, -v],
        [u, v],
        [-u, v],
      ].map(([i, j]) => xyz([x + i, j, z]));
    g.skin(material(roof), [ring(len / 2, w / 2, eave), ring(steel ? 2.47 : 2.05, 0.16, steel ? 52.58 : 34.06)]);
    const mast = steel ? mid - 13.5 : mid - 6.9,
      y = steel ? -5.15 : -3.55,
      base = steel ? 44.38 : 29.4;
    post(mast, y, base, base + (steel ? 8.75 : 7.1), 0.135, trim);
    if (steel) beam([mast - 2.55, y, 53.1], [mast + 2.55, y, 53.1], 0.13, trim);
    for (const d of sides) {
      beam([mast, y, base], [mast + d * 2.8, y, base - 0.28], 0.31);
      if (steel && d > 0) beam([mast, y, 48], [mid - 7.45, y, 48.96], 0.22);
    }
  }

  roadway();
  if (steel) {
    lowerDeck();
    // The high returns over the opening are several drooping cable runs.
    for (const [v, sag] of [
      [-6.55, 3.45],
      [-2.62, 2.05],
      [-2.31, 2.47],
      [2.72, 1.92],
      [3.02, 2.51],
    ]) {
      const cable = (t) => [mix(a, b, t), v, 80.82 - 4 * t * (1 - t) * sag];
      panels(0, 1, 16, (x, y) => beam(cable(x), cable(y), 0.117, wire));
    }
  } else hawthorne();
  tower(a, -1);
  tower(b, 1);
  machinery();
}
