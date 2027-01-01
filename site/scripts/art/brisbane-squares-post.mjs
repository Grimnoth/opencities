// The terraced lawn and the concrete footbridges over Adelaide Street.
import { writeFileSync, unlinkSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, london, mix, side } from "./london-kit.mjs";
import { axes } from "./brisbane-squares-park.mjs";
import { turn } from "./brisbane-squares-terrace.mjs";
import { shrub } from "./sao-paulo/plants.mjs";

const { min, max, ceil, PI, sin, cos, round } = Math, sides = [-1, 1];
const wall = "concrete #aa9b92", path = "stone #d6ab89", light = "concrete #c6b8a8";
const metal = "metal #57534a", dark = "concrete #635a50", trim = "stone #e4c7a1";
const grass = "lawn #83a451", hedge = "planting #516337", joint = "stone #9f8467";
const deck = 17.79, forecourt = 14.66, lawn = 15.17, step = 0.17;
const high = v => lawn - min(0.39, max(0, -v - 127) * 0.012);
const rect = (u, v, w, h = w) => box(u - w, u + w, v - h, v + h);
const upright = ([u, v, h]) => [u, h, -v];

function balustrade(d, a, b, open = false) {
  const f = side(a, b), bays = ceil(f.long / 2.3);
  const p = (i, h) => [...f.plan(f.long * i / bays), mix(a[2], b[2], i / bays) + h];
  for (const z of (open ? [0.13, 0.49, 0.94] : [0.85, 1.08])) d.bar(metal, p(0, z), p(bays, z), 0.065);
  for (let i = 0; i <= bays; i++) d.bar(metal, p(i, 0.02), p(i, open ? 0.94 : 1.06), 0.074);
  if (open) for (let i = 0; i < bays; i++) {
    for (const e of sides) d.bar("metal #886f43", p(i, 0.51 + e * 0.375), p(i + 1, 0.51 - e * 0.375), 0.033);
  }
}

function elevated(d, far) {
  // Both arms are level above the road and rise gently towards Ann Street.
  function span(a, b, half, open) {
    const f = side(a, b);
    const p = (i, x, h) => [...f.plan(i * f.long, x), (i ? b : a)[2] + h];
    const rim = (e, h) => [p(0, e * half, h), p(1, e * half, h)];
    d.bar(light, p(0, 0, -0.33), p(1, 0, -0.33), half * 2, 0.66);
    if (far) return;
    for (const e of sides) {
      d.bar(dark, ...rim(e, -0.61), 0.09, 0.16);
      d.bar(wall, ...rim(e, -0.27), 0.17, 0.52);
      if (!open) d.bar(light, ...rim(e, 0.32), 0.18, 0.66);
      balustrade(d, ...rim(e, 0), open);
    }
  }
  for (const e of sides) {
    const x = e > 0 ? 30.6 : -31.5, y = e < 0 ? -95.4 : -94.1;
    const z = v => deck + max(0, v + 69) * 0.009;
    span([x, y - 1.58, deck], [x, -69, deck], 1.92);
    span([x, -69, deck], [x, 12, z(12)], 1.92);
    span([x, y, deck], [16.2 * e, y, deck], 1.6);
    for (const v of [-93.3, -71, -53, -35, -17, -2]) {
      d.prism(wall, null, rect(x, v, 0.53, 0.43), 10.6, z(v) - 0.56);
      if (!far) d.box(dark, x - 1.75, x + 1.75, v - 0.46, v + 0.46, z(v) - 1.01, z(v) - 0.66);
    }
    d.prism(wall, light, rect(e * 16, -96.03, 1.85, 3.02), deck - 0.69, deck);
    for (const u of [15.9, 8.8]) d.prism(wall, null, rect(e * u, -96.3, 0.53, 0.55), 11.5, deck - 0.52);

    // Two return flights by the corners of the park.
    if (!far) {
      const x0 = e * 27.82, x1 = e * 29.34, z0 = e > 0 ? 11.21 : 11.72;
      const v0 = e > 0 ? -68 : -62.5, n = e > 0 ? 14 : 10, w = e > 0 ? 4.92 : 4.15;
      const land = v0 + w, level = (deck + z0) * 0.5;
      const a = (j, i) => [j ? x1 : x0, j ? land - w * i / n : v0 + w * i / n,
        mix(z0, deck, (j + i / n) / 2)];
      d.prism(wall, light, rect((x0 + x1) / 2, land + 0.64, 1.49, 0.69), level - 0.28, level);
      for (const j of [0, 1]) {
        d.bar(wall, a(j, 0), a(j, n), 1.47, 0.23);
        for (let i = 0; i < n; i++) {
          const [u, v, h] = a(j, i + 0.5);
          d.prism(wall, light, rect(u, v, 0.73, w / n / 2), h - 0.21, h + 0.1);
        }
        const end = i => {
          const [u, v, z] = a(j, i);
          return [u + e * (j ? 0.68 : -0.68), v, z];
        };
        balustrade(d, end(0), end(n), true);
      }
    }
  }
  // The central opening gives a view of the underpass steps below.
  for (const e of sides) {
    span([e * 16, -97.44, deck], [e * 6.75, -97.44, deck], 1.58);
    if (far) continue;
    d.prism(wall, hedge, rect(e * 8.6, -95.68, 1.53, 0.91), deck - 0.23, deck + 0.49);
    for (let i = 0; i < 13; i++) {
      const x = 7.1 + i / 4, h = 0.48 + 0.29 * sin(18 * i);
      shrub(d, e * x, -95.98, deck + 0.36, 0.65, h, "planting #77834d", i);
      for (let j = 0; j < 11; j++) {
        const a = i + j * 2.4;
        d.bar("planting #8d9658", [e * x, -96, deck + 0.51], [e * x + cos(a) * 0.49, -96 + sin(a) * 0.51, deck + h + 0.55], 0.044);
      }
    }
  }
  // Curve the rear edge in plan. The public footway below stays at street level.
  const n = far ? 4 : 16;
  const edge = (i, back) => {
    const t = i / n, bow = sin(PI * t);
    return [mix(-6.75, 6.75, t), back ? -99.02 + 2.66 * bow : -95.86 + 2.82 * bow, deck];
  };
  for (let i = 0; i < n; i++) {
    const P = [edge(i, true), edge(i + 1, true), edge(i + 1, false), edge(i, false)];
    d.prism(wall, light, P, deck - 0.34, deck);
    if (far) continue;
    d.face(dark, [0, -1, 0], ...P.map(([x, v]) => [x, deck - 0.34, -v]));
    balustrade(d, P[3], P[2], true);
    const p = (a, h) => [a[0], a[1], deck + h];
    for (const h of [0.04, 0.34, 0.68]) d.bar(metal, p(P[0], h), p(P[1], h), 0.054);
  }
}

function curvingSteps(d, far, x, v, radius, level, start, n, rz, spread) {
  const point = (i, j) => {
    const a = (2 * j / n - 1) * spread;
    return [x + radius * sin(a), v + (radius * cos(a) - i * 0.41) * rz];
  };
  for (let i = 0; i < 3; i++) {
    const h = level + (i + 1) * step;
    for (let j = 0; j < n; j++) {
      const p = point(i, j), q = point(i, j + 1);
      const P = [[p[0], start], [q[0], start], q, p];
      d.prism(joint, path, rz > 0 ? P : P.reverse(), level - 0.09, h);
      if (!far) {
        d.bar(trim, [...p, h - 0.03], [...q, h - 0.03], 0.039, 0.075);
        d.bar(joint, [...p, h - 0.118], [...q, h - 0.118], 0.025, 0.054);
      }
    }
  }
}

function gardens(d, far) {
  const porch = box(-16.41, 16.7, -105, -94.48);
  d.prism(wall, path, porch, 11.75, forecourt);
  d.prism(dark, light, box(-16.41, 16.7, -94.49, -94.2), 11.77, forecourt);
  // The wide flight below the bridge runs between two low cheeks.
  const stair = (i) => -89.95 - 4.32 * i / 16;
  for (let i = 0; i < 16; i++) {
    const h = mix(11.74, forecourt, (i + 1) / 16);
    d.prism(dark, path, box(-4.57, 4.57, stair(i + 1), stair(i)), h - 0.29, h);
  }
  for (const e of sides) {
    const u = e * 4.64;
    d.bar(wall, [u, -90.09, 11.94], [u, -94.46, forecourt + 0.28], 0.34, 0.58);
    if (!far) balustrade(d, [u, -90.09, 11.96], [u, -94.46, forecourt + 0.28], true);
  }
  // A shallow, curved fan of steps joins the centre to the broad lawn.
  curvingSteps(d, far, 0.26, -114.53, 16.08, forecourt, -105.04, far ? 6 : 31, 1, 0.74);
  for (const e of sides) {
    const x = e * 13.59;
    d.prism(wall, path, rect(x, -102.37, 2.79, 2.67), 11.61, lawn);
  }
  const strips = [[-105, -127], [-127, -159.5], [-159.5, -172.6]];
  for (const [a, b] of strips) {
    const p = (x, v) => [x, v, high(v)], wide = 16.34;
    for (const e of sides) {
      d.roof(light, p(e * 10, a), p(e * 10, b), p(e * wide, b), p(e * wide, a));
      d.face(wall, [e, 0, 0], ...[p(e * wide, a), p(e * wide, b), [e * wide, b, 11.77], [e * wide, a, 11.77]].map(upright));
      d.bar(trim, p(e * 10, a), p(e * 10, b), 0.23, 0.163);
    }
    d.roof(grass, p(-10, a), p(10, a), p(10, b), p(-10, b));
  }
  if (!far) {
    for (const e of sides) for (const v of [-112, -120, -129, -145, -153.2, -162, -170.6]) {
      const h = high(v), x = 12 * e;
      d.prism(light, hedge, rect(x, v, 1.06, 2.29), h - 0.09, h + 0.44);
      for (let i = 0; i < 8; i++) shrub(d, x, v + i * 0.55 - 1.96, h + 0.33, 0.63, 0.43 + (i % 3) / 10, hedge, i);
      d.prism(metal, "paint #58422e", rect(x - 1.4 * e, v, 0.26, 1.48), h + 0.36, h + 0.46);
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 2.5;
      d.bar(joint, [x, -94.88, forecourt + 0.022], [x, -98.47 - 0.028 * x * x, forecourt + 0.022], 0.016);
    }
  }
  // A bare charcoal plinth on the axis of the paths.
  const x = -0.1, v = -108.7, base = rect(x, v, 1.34, 1.26);
  d.prism(light, path, rect(x, v, 3.64, 3.76), lawn - 0.19, lawn + 0.035);
  d.prism("stone #5f5e59", "stone #a6a49e", rect(x, v, 1.93, 1.58), lawn + 0.03, lawn + 0.31);
  d.mansard("stone #47494b", "stone #686b67", base, lawn + 0.3, lawn + 2.38, 0.36);
  if (!far) {
    d.prism("stone #747677", "stone #747677", rect(x, v, 1.97, 1.62), lawn + 0.29, lawn + 0.38);
    for (let j = 1; j < 8; j++) for (const e of sides) {
      const p = j * 0.9 - 3.6;
      d.bar(joint, [x + p, v + e * 1.76, lawn + 0.044], [x + p, v + e * 3.68, lawn + 0.044], 0.021);
      d.bar(joint, [x + 2.1 * e, v + p, lawn + 0.044], [x + 3.64 * e, v + p, lawn + 0.044], 0.021);
    }
  }

  // Curved steps at Queen Street and the straight approaches on either side.
  const low = 14.27;
  d.prism(wall, light, box(-16.5, 16.67, -189.16, -172.51), 13.4, low);
  for (const e of sides) {
    const t = e * 12.84;
    d.prism(wall, light, rect(t, -176.39, 3.55, 3.82), 13.78, low + 0.51);
    for (let j = 0; j < 3; j++) {
      d.prism(dark, light, rect(t, -181.2 + j * 0.4, 3.55, 0.2), low, low + (j + 1) * 0.17);
    }
    if (!far) {
      d.prism(wall, hedge, rect(e * 8.66, -185.15, 2.45, 1.2), 13.9, low + 0.26);
      for (const x of [5.75, 8.67, 11.57]) {
        d.bar("metal #958c7d", [x * e, -183.7, low], [x * e, -183.7, low + 10.71], 0.073);
      }
    }
  }
  curvingSteps(d, far, 0.72, -163.54, 12.11, low, -172.5, far ? 6 : 34, -1, 0.708);
  curvingSteps(d, far, 0.72, -189.96, 10.12, low, -185.92, far ? 6 : 34, 1, 0.824);
  for (let i = 0; i < 3; i++) {
    d.prism(joint, light, rect(0.72, -186.16 - i * 0.39, 7.43, 0.202), low, low + 0.51 - 0.17 * i);
  }
  if (!far) {
    for (const x of [-2.18, 3.95, 6.97]) {
      const v = -179.91 - 0.051 * (x - 0.72) ** 2;
      d.bar(metal, [x, v + 0.6, low + 0.91], [x, v - 1.21, low + 1.53], 0.055);
      for (const j of [0, 1]) {
        const y = v + 0.59 - 1.8 * j;
        d.bar(metal, [x, y, low], [x, y, low + 0.91 + j * 0.62], 0.051);
      }
    }
  }
  for (const e of sides) {
    if (!far) balustrade(d, [e * 6.8, -172.57, high(-172)], [e * 6.8, -178.16, low], true);
  }
}

export function walkPostOfficeSquare(place) {
  const { at, up } = axes(place);
  const hold = (x, v0, v1, r, level) => place.hold({ at: v => at(x, v) }, v0, v1, 0, r, v => level(v) - up(x, v));
  // Paving floors describe ground level only. Keep the overhead links
  // clear of the footpaths and road underneath.
  hold(0, -94.27, -89.95, 4.57, v => mix(forecourt, 11.74, (v + 94.27) / 4.32));
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.9, back = -98.47 - 0.035 * min(x * x, 106);
    hold(x, -171.08, -95.96, 1.8, v => v < back - 0.94 ? high(v) : v > back ? forecourt : mix(forecourt, lawn, (back - v) / 0.94));
    const edge = Math.abs(x) > 8 ? -180.2 : -175.63 + 0.041 * x * x;
    const street = -179.88 - 0.052 * (x - 0.72) ** 2;
    hold(x, -187.47, -172.45, 1.8, v => {
      const rim = Math.abs(x) < 8 ? Math.min(1, Math.max(0, v + 187.12), Math.max(0, street - v)) : 0;
      return v < edge - 1.2 ? 14.27 + 0.51 * rim : v < edge ? mix(14.27, high(v), (v - edge + 1.2) / 1.2) : high(v);
    });
  }
}

export async function postOfficeSquare(place) {
  const id = "post-office-square", folder = "places/au/brisbane", { at } = axes(place);
  const [x, y] = at(0, -104), foot = round(10 * groundFrom(place.scene.hills)([x * 2, y * 2])) / 10;
  const lat = -27.469 + y / 111320, lon = 153.029 + x / (111320 * cos(-27.469 * PI / 180));
  const file = ".cache/" + id + ".glb", plain = ".cache/" + id + "-far.glb";
  for (const far of [false, true]) {
    const d = london();
    elevated(d, far);
    gardens(d, far);
    d.move(0, -foot, -104);
    d.turn(turn);
    writeFileSync(far ? plain : file, d.save());
  }
  try {
    await addLandmark(folder, file, {
      id, name: "Post Office Square", building: "w10103921", at: [lat, lon], by: "jernejk", license: "MIT",
      source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-squares.mjs",
      land: true, open: true, terrainFit: true, partly: true, plain,
      notes: "The lawn, memorial position, stairs and footbridges follow OpenStreetMap. Levels, railing shapes, concrete finishes and the plain plinth are estimates from street photos.",
    }, console.log);
  } finally {
    unlinkSync(file);
    unlinkSync(plain);
  }
}
