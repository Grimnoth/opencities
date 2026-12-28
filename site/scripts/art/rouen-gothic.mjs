// Shared stonework for the two Gothic churches on the Rouen tour.
import { gothic } from "./gothic.mjs";
import { box, bow, lift, sides } from "./masonry.mjs";
import { beamFor, spot, times } from "./rouen.mjs";
const { PI, sin, cos, abs, min, max } = Math,
  both = [-1, 1];
export const wall = "ashlar #c9c1ad",
  warm = "ashlar #c6b392",
  pale = "stone #e6decb",
  trim = "stone #d7ccb4",
  shade = "stone #988e7c",
  deep = "stone #675f57",
  light = "lamp #dbcfb6";
export const slate = "slate #555d6e",
  lead = "lead #747d85",
  copper = "copper #61968a",
  patina = "copper #7ba496",
  iron = "metal #38363a",
  rib = "metal #574d49",
  gold = "gold #dfae4a",
  dark = "paint #26242a",
  glass = "glass #354354",
  blue = "glass #354766",
  wine = "glass #694153",
  door = "paint #693e30";

export function church() {
  const k = gothic(),
    { s, xyz } = k,
    beam = beamFor(s);
  const row = (count, pitch, centre = 0) => times(count, (i) => centre + (i - (count - 1) / 2) * pitch);
  const rod = (m, f, u, y0, y1, d, w) => k.block(m, f, u - w / 2, u + w / 2, y0, y1, d - w, d);
  const band = (m, plan, y, r = 0.34) =>
    k.ledge(m, plan, [
      [0, y - 0.48],
      [r, y - 0.23],
      [r, y],
      [0, y + 0.12],
    ]);
  const cone = (m, c, y, h, r) =>
    k.lathe(m, c, 4, [
      [r, y],
      [r * 0.9, y + h * 0.18],
      [0.025, y + h],
    ]);
  function finial(c, y, h, r, m = trim) {
    k.lathe(
      m,
      c,
      4,
      [
        [r, y],
        [r, y + h * 0.36],
        [r * 1.25, y + h * 0.4],
        [r * 0.72, y + h * 0.43],
        [0.03, y + h * 0.9],
        [r * 0.41, y + h * 0.94],
        [0.03, y + h],
      ],
      45,
    );
  }
  function cross(c, y, h, m = iron) {
    const [x, n] = c;
    s.box(m, x, -n, h * 0.045, h * 0.045, y, y + h);
    s.box(m, x, -n, h * 0.046, h * 0.5, y + h * 0.72, y + h * 0.77);
  }
  // Projecting stone ribs. Each course has a front and an inner reveal.
  function arch(m, f, u, w, bottom, spring, rise, d, t, n = 10) {
    const arc = (a, i, depth = d) => {
      const [x, y] = bow(w / 2 + a, rise + a * 1.15, i / n);
      return f.at(u + x, spring + y, depth);
    };
    for (let i = 0; i < n; i++) {
      const a = arc(0, i),
        b = arc(0, i + 1);
      s.quad(m, a, b, arc(t, i + 1), arc(t, i));
      s.quad(shade, arc(0, i, d - t), arc(0, i + 1, d - t), b, a);
    }
    if (spring > bottom) for (const e of both) rod(m, f, u + (e * (w + t)) / 2, bottom, spring, d, t);
  }
  function lancet(f, u, w, y0, y1, lights = 2, rise = 0.82 * w) {
    arch(trim, f, u, w, y0, y1 - rise, rise, 0.14, 0.16);
    return k.hole(f, { u, w, y0, y1, rise }, 0.36, (win, d) =>
      k.glazing(f, win, d, { glass, lights, bar: trim, thick: 0.135, cross: 2.1, ring: lights > 1 }),
    );
  }
  function niche(f, u, w, y0, y1, d, fill = dark, rise = 0.72 * w, m = trim) {
    k.face(fill, f, k.arched(u, w, y0, y1, rise, 8), d);
    arch(m, f, u, w, y0, y1 - rise, rise, d + 0.13, 0.13, 8);
  }
  function figure(f, u, y, d, h) {
    const base = f.at(u, y, d)[1],
      local = h / (f.scale ?? 1);
    const c = spot(f, u, d);
    const stack = (m, steps) =>
      k.lathe(
        m,
        c,
        5,
        steps.map(([r, a]) => [r * h, base + a * h]),
      );
    stack(trim, [
      [0.17, 0],
      [0.17, 0.08],
      [0.14, 0.11],
      [0.11, 0.58],
      [0.14, 0.7],
      [0.09, 0.77],
      [0.05, 0.8],
    ]);
    stack(pale, [
      [0.046, 0.78],
      [0.082, 0.85],
      [0.085, 0.94],
      [0.038, 1],
    ]);
    for (const e of both)
      beam(
        pale,
        f.at(u + e * local * 0.108, y + 0.72 * local, d),
        f.at(u + e * 0.047 * local, y + local * 0.49, d + 0.108 * local),
        h * 0.081,
      );
  }
  function railing(f, w, y, d, n) {
    for (const h of [y, y + 0.85]) k.block(trim, f, -w / 2, w / 2, h, h + 0.16, d - 0.23, d + 0.15);
    for (const u of row(n, w / n)) {
      const a = (w / n) * 0.47;
      for (const e of both) beam(trim, f.at(u + e * a, y + 0.14, d), f.at(u - e * a, y + 0.88, d), 0.108);
    }
  }
  function gable(f, u, w, y, h, d, t = 0.23) {
    for (const e of both) {
      beam(trim, f.at(u + (e * w) / 2, y, d), f.at(u, y + h, d), t);
      for (let i = 1; i <= 6; i++) {
        const p = spot(f, u + e * ((w * (1 - i / 7)) / 2 + t * 0.63), d);
        cone(pale, p, y + (h * i) / 7, t * 2, t * 0.69);
      }
    }
    finial(spot(f, u, d), y + h - 0.14, 1.25, t * 0.82, pale);
  }
  function rose(f, u, y, r, d, petals) {
    const ring = (m, R, offset, t) =>
      k.hoop(
        m,
        f,
        [u, y],
        [
          [R, d + offset],
          [R - t, d + offset],
        ],
        petals * 4,
      );
    k.hoop(
      shade,
      f,
      [u, y],
      [
        [r + 0.46, d],
        [r + 0.36, d + 0.31],
        [r - 0.02, d + 0.3],
        [r - 0.09, d + 0.01],
      ],
      petals * 4,
    );
    ring(pale, r + 0.28, 0.34, 0.15);
    ring(trim, r * 0.94, 0.13, 0.115);
    ring(trim, r * 0.35, 0.14, 0.13);
    ring(trim, r * 0.19, 0.16, 0.12);
    for (let i = 0; i < petals; i++) {
      const a = (2 * PI * i) / petals,
        delta = PI / petals;
      const polar = (q, t = 0) => [u + q * r * cos(a + t), y + q * r * sin(a + t)];
      k.face(i % 2 ? blue : glass, f, [[u, y], polar(1, -delta), polar(1.02), polar(1, delta)], d + 0.013);
      const centre = polar(0.77),
        rr = r * sin(delta) * 0.76;
      k.hoop(
        trim,
        f,
        centre,
        [
          [rr, d + 0.136],
          [rr - 0.09, d + 0.136],
        ],
        14,
      );
      for (const e of both) {
        const v = polar(0.35, e * delta),
          b = polar(0.76, e * delta);
        beam(trim, f.at(...v, d + 0.12), f.at(...b, d + 0.12), 0.108);
        beam(pale, f.at(...b, d + 0.12), f.at(...polar(0.955, e * delta * 0.54), d + 0.12), 0.09);
      }
      k.hoop(
        trim,
        f,
        polar(0.255),
        [
          [r * 0.049, d + 0.14],
          [r * 0.032, d + 0.14],
        ],
        8,
      );
    }
    k.hoop(
      wine,
      f,
      [u, y],
      [
        [r * 0.162, d + 0.15],
        [0, d + 0.15],
      ],
      20,
    );
    for (let i = 0; i < 6; i++)
      k.hoop(
        pale,
        f,
        [u + r * 0.089 * cos((i * PI) / 3), y + r * 0.089 * sin((i * PI) / 3)],
        [
          [r * 0.062, d + 0.18],
          [r * 0.045, d + 0.18],
        ],
        10,
      );
  }

  // Two pitches meet above the stone cornice. Each roof has a raised ridge
  // and standing seams, including the straight part of the eastern chapel.
  function ridge(x0, x1, n, r, y, h, m, seam) {
    const plan = box(x0, x1, n - r, n + r);
    s.skin(m, [lift(plan, y), lift(box(x0, x1, n - 0.065, n + 0.065), h)]);
    s.box(seam, (x0 + x1) / 2, -n, x1 - x0, 0.27, h - 0.1, h + 0.14);
    for (let x = x0 + 0.5; x < x1; x += 1.22)
      for (const e of both) beam(seam, [x, y + 0.018, -n - e * r], [x, h + 0.03, -n], 0.069);
  }
  function flyer(f, u, span, top, foot) {
    // The two edges of the arch have different radii. Its soffit curves
    // down to the outer pier. The straight coping drains away from the nave.
    const p = spot(f, u, 0),
      q = spot(f, u, span),
      side = sides([p, q])[0];
    const outline = times(11, (i) => {
      const t = i / 10;
      return [span * (t - 0.5), foot + (top - foot - 2.27) * Math.sqrt(1 - t * t)];
    });
    k.slab(wall, side, [...outline, [span / 2, foot + 3.1], [-span / 2, top]], -0.42, 0.42);
    beam(trim, side.at(-span / 2, top), side.at(span / 2, foot + 3.1), 0.98);
  }
  // The depth of each portal is built into the successive archivolts.
  // All distances below refer to the central portal, scaled for its neighbours.
  function portal(face, centre, scale = 1) {
    const f = { scale, at: (u, y, d) => face.at(centre + u * scale, y * scale, d * scale) };
    const rise = 4.8;
    k.face(deep, f, k.arched(0, 10.9, 0.05, 12.4, 6.1), 0.01);
    for (let i = 0; i < 6; i++) {
      const w = 6 + i * 0.82,
        h = rise + i * 0.36,
        d = 0.18 + i * 0.395;
      arch(i % 2 ? pale : trim, f, 0, w, 0.3, 5.9, h, d, 0.29, 18);
      if (i) {
        const path = (j, v) => {
          const [x, y] = bow(w / 2 - 0.17 * v, h - 0.17 * v, j / 18);
          return f.at(x, y + 5.9, d - 0.42 * v);
        };
        for (let j = 0; j < 18; j++) s.quad(shade, path(j, 1), path(j + 1, 1), path(j + 1, 0), path(j, 0));
        for (const sign of both) rod(shade, f, sign * (w / 2 + 0.24), 0.32, 5.91, d - 0.04, 0.51);
      }
      arch(shade, f, 0, w + 0.57, 0.3, 5.9, h + 0.32, d + 0.055, 0.132, 18);
      for (const e of both) {
        const u = e * (w / 2 + 0.18);
        k.lathe(trim, spot(f, u, d), 6, [
          [0.25 * scale, 0.14 * scale],
          [0.25 * scale, 1.3 * scale],
          [0.17 * scale, 1.45 * scale],
          [0.14 * scale, 5.68 * scale],
          [0.24 * scale, 5.98 * scale],
        ]);
        if (i % 2) figure(f, u, 2.1, d + 0.18, 2.05 * scale);
      }
      if (i % 2)
        for (let j = 1; j < 24; j++) {
          const [u, y] = bow(w / 2 + 0.14, h + 0.14, j / 24);
          k.lathe(
            pale,
            spot(f, u, d + 0.09),
            4,
            [
              [0.036 * scale, (5.72 + y) * scale],
              [0.156 * scale, (5.94 + y) * scale],
              [0.038 * scale, (6.16 + y) * scale],
            ],
            45,
          );
        }
    }
    k.face(shade, f, k.arched(0, 6, 0.1, 10.7, 4.8), 0.07);
    for (const u of [-1.46, 1.46]) {
      k.pane(door, f, u - 1.29, u + 1.29, 0.2, 5.31, 0.14);
      for (const v of row(8, 0.32, u)) rod(dark, f, v, 0.2, 5.29, 0.178, 0.028);
      for (const h of [0.48, 2.43, 4.95]) k.block(iron, f, u - 1.27, u + 1.27, h, h + 0.125, 0.145, 0.218);
      for (const e of both)
        k.hoop(
          gold,
          f,
          [u + e * 0.27, 2.25],
          [
            [0.113, 0.23],
            [0.066, 0.23],
          ],
          10,
        );
    }
    k.block(trim, f, -0.19, 0.19, 0, 5.52, 0.11, 0.73);
    k.block(pale, f, -2.98, 2.98, 5.28, 5.74, 0.1, 0.64);
    for (const [y, n] of [
      [5.8, 7],
      [7.16, 5],
      [8.52, 3],
    ]) {
      for (const u of row(n, 0.758)) figure(f, u, y, 0.25, 1.18 * scale);
      k.block(trim, f, -n * 0.375, n * 0.375, y - 0.15, y, 0.12, 0.43);
    }
    for (let i = 0; i < 3; i++) k.block(wall, f, -5.64, 5.64, 0, 0.33 - i * 0.1, 0.05, 2.84 + i * 0.29);
  }
  function arcade(f, c, w, count, y, h, d, statues) {
    const pitch = w / count;
    for (const u of row(count, pitch, c)) {
      niche(f, u, pitch * 0.78, y, y + h, d, statues ? shade : deep);
      if (statues) {
        figure(f, u, y + 0.21, d + 0.19, min(h * 0.76, pitch * 1.89));
        k.lathe(trim, spot(f, u, d + 0.09), 5, [
          [pitch * 0.18, y - 0.4],
          [pitch * 0.39, y + 0.05],
          [pitch * 0.37, y + 0.22],
        ]);
        for (const e of both)
          arch(
            pale,
            f,
            u + e * pitch * 0.18,
            pitch * 0.32,
            y + h - pitch * 0.56,
            y + h - pitch * 0.56,
            pitch * 0.27,
            d + 0.11,
            0.084,
            4,
          );
      } else rod(trim, f, u, y, y + h * 0.68, d + 0.13, 0.116);
    }
    k.block(trim, f, c - w / 2, c + w / 2, y - 0.21, y, d - 0.04, d + 0.27);
  }
  return {
    k,
    s,
    xyz,
    beam,
    row,
    rod,
    band,
    cone,
    finial,
    cross,
    arch,
    lancet,
    niche,
    figure,
    railing,
    gable,
    rose,
    ridge,
    flyer,
    portal,
    arcade,
  };
}
