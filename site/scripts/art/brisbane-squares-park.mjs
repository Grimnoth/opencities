// The lower park, on the same axes as the stair and its two landings.
import { arc, box, london, mix, side } from "./london-kit.mjs";
import { shrub } from "./sao-paulo/plants.mjs";
import { palms } from "./brisbane-squares-palms.mjs";
import { origin, turn } from "./brisbane-squares-terrace.mjs";

const { PI, sin, cos, sqrt } = Math, sides = [-1, 1];
const brown = "stone #95785e", rim = "stone #d5b497", porphyry = "stone #ad826c";
const shadow = "metal #373332", bronze = "metal #383733", stone = "stone #bfa789";
const disc = (x, v, r, n) => arc([x, v], r, 0, 360, n).slice(0, -1);

export function axes(place) {
  const [x, y] = place.flat(origin), a = turn * PI / 180;
  const at = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)];
  const up = (u, v) => place.up(...at(u, v));
  return { at, up };
}

// The swell continues above the roots and tapers into the large forks.
// Short sprays around the outside keep the two crowns uneven in silhouette.
function bottle(d, far, u, v, z, seed) {
  const bark = "paint #806854", wood = "paint #745e47", dark = "paint #5a5147";
  const light = u > 0, tone = (light ? ["#566735", "#7a833f", "#8b934d", "#687e3a"] :
    ["#465834", "#566b37", "#6a7b42", "#566e3e"]).map(c => "planting " + c);
  const height = light ? 10.71 : 11.89;
  if (far) {
    d.turned(bark, u, v, [[1.06, z], [1.03, z + 2], [0.42, z + 5.9]], 7);
    d.turned(tone[1], u, v, [[1.2, z + 3.6], [4.85, z + 5.8], [4.63, z + height - 3.5], [1.6, z + height]], 8);
    return;
  }
  let state = seed;
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  d.turned("planting #71482e", u, v, [[2.57, z - 0.18], [2.6, z + 0.14]], 23);
  const P = (a, r, h) => [u + r * cos(a), v + r * sin(a), z + h];
  const profile = [[1.08, -0.18], [1.17, 0.24], [1.03, 1.29], [0.87, 2.4], [0.66, 3.2], [0.48, 4.48], [0.36, 5.41]];
  d.s.skin(bark, profile.map(([r, h]) => Array.from({ length: 17 }, (_, i) => {
    const [x, y] = P(i * PI * 2 / 17, r * (1 + 0.073 * sin(3.71 * i + h * 0.27)), h);
    return [x + 0.12 * sin(h), z + h, -y - 0.11 * h];
  })));
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    d.limb(i % 3 ? bark : dark, P(a, 0.83, 0.36), P(a + 0.17, 1.79 + random() * 0.7, 0.095), 0.255, 0.072);
  }
  function spray(x, y, h, r, t, i) {
    shrub(d, x, y, h - t * 0.41, r * 0.83, t * 0.82, tone[i % 2], seed + i);
    for (let j = 0; j < 130; j++) {
      const a = 2 * PI * random(), b = random() * 2 - 1, q = (0.78 + 0.33 * random()) * sqrt(1 - b * b);
      const u = x + cos(a) * r * q, v = y + sin(a) * r * q, z = h + b * t * 0.45;
      const mat = tone[Math.min(3, Math.floor(1.2 + b + random() * 1.78))];
      const span = 0.15 + random() * 0.31, root = [u, z - 0.12, -v];
      for (let k = 0; k < 3; k++) {
        const t = a + k * 2.094, dx = span * cos(t), dy = span * sin(t);
        const p = [u + dx - dy * 0.36, z + 0.12, -v - dy - dx * 0.36];
        const end = [u + dx * 1.23, z + random() * 0.41 - 0.23, -v - dy * 1.23];
        d.s.tri(mat, root, end, p);
        d.s.tri(mat, p, end, root);
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.399 + seed, base = 2.4 + i * 0.26, r = 3.6 + 0.76 * random() - i * 0.13;
    const h = 5.19 + (height - 7.54) * i / 10 + random() * 0.68;
    const root = P(a, 0.31, base), fork = P(a - 0.15, 1.56, base + 1.15);
    d.limb(i % 3 ? bark : wood, root, fork, 0.34, 0.205);
    for (const e of sides) {
      const end = P(a + e * 0.32, r + random() * 0.37, h + random() * 0.84);
      d.limb(bark, fork, end, 0.208, 0.045);
      spray(...end, 1.85 + random() * 0.51, 3.79, i);
    }
  }
  spray(u, v, z + height - 1.54, 2.18, 3.8, 7);
}

function memorials(d, far, up, stop) {
  const x = -0.47, v = -61.77, z = up(x, v), plinth = (r, t) => box(x - r, x + r, v - t, v + t);
  stop(plinth(0.89, 1.78));
  d.prism(brown, stone, plinth(1, 1.93), z - 0.29, z + 0.41);
  d.prism(stone, stone, plinth(0.78, 1.72), z + 0.4, z + 3.01);
  d.prism(rim, brown, plinth(0.88, 1.86), z + 2.92, z + 3.17);
  if (!far) {
    d.prism(rim, rim, plinth(0.88, 1.83), z + 0.38, z + 0.57);
    for (const e of sides) {
      const u = x + e * 0.8;
      // A blank recessed bronze plate with a bevel on all four sides.
      const f = side([u,v-1.48*e],[u,v+1.48*e]);
      const metal = "metal #80766e", p = (inset, out) => [
        f.at(inset,z+0.76+inset,out), f.at(2.96-inset,z+0.76+inset,out),
        f.at(2.96-inset,z+2.72-inset,out), f.at(inset,z+2.72-inset,out),
      ];
      d.k.block("metal #534c44", f, 0, 2.96, z+0.76, z+2.72, -0.06, 0.086);
      const edge = [p(0,0.09),p(0.046,0.146),p(0.098,0.146),p(0.198,0.093)];
      for (let j=1; j<edge.length; j++) for (let i=0; i<4; i++) {
        const a=edge[j-1], b=edge[j], n=(i+1)%4;
        d.s.quad(j===2 ? "metal #a19a90" : metal, a[i],a[n],b[n],b[i]);
      }
      d.k.pane("metal #584f45",f,0.2,2.76,z+0.96,z+2.52,0.09);
      for (const y of [0.63,1.57,2.78]) d.k.pane("stone #928577",f,-0.225,3.185,z+y,z+y+0.019,-0.012);
    }
  }
  // A plain mounted silhouette for the South African War memorial.
  const foot = z + 3.18, at = (a, b, h) => [x + a - b * 0.51, v + b + a * 0.51, foot + h];
  d.box(bronze, x - 0.49, x + 0.49, v - 1.27, v + 1.27, foot - 0.04, foot + 0.09);
  d.limb(bronze, at(0, -0.61, 1.43), at(0, 0.67, 1.34), 0.34, 0.37, 8);
  d.limb(bronze, at(0, -0.51, 1.37), at(0, -0.83, 2.33), 0.315, 0.158, 8);
  d.limb(bronze, at(0, -0.83, 2.35), at(0, -1.27, 1.99), 0.192, 0.113, 7);
  for (const e of sides) {
    d.limb(bronze, at(e * 0.086, -0.86, 2.43), at(e * 0.112, -0.9, 2.64), 0.062, 0.015, 5);
    for (const f of sides) {
      const leg = h => at(e * 0.224, f * 0.56, h);
      d.limb(bronze, leg(1.36), leg(0.09), 0.105, 0.065, 6);
      if (!far) d.limb(bronze, leg(0.16), leg(0.058), 0.067, 0.091);
    }
  }
  d.limb(bronze, at(0, 0.04, 1.57), at(0, 0.01, 2.52), 0.189, 0.249);
  d.turned(bronze, x, v, [[0.106, foot + 2.49], [0.163, foot + 2.61], [0.156, foot + 2.81]], 8);
  d.turned(bronze, x, v, [[0.35, foot + 2.78], [0.36, foot + 2.83], [0.18, foot + 2.86], [0.148, foot + 3]], 10);
  if (!far) {
    for (const e of sides) {
      d.limb(bronze, at(e * 0.185, 0.01, 2.42), at(e * 0.225, -0.34, 2.09), 0.079, 0.056);
      d.limb(bronze, at(e * 0.26, 0.06, 1.72), at(e * 0.37, -0.12, 1.03), 0.104, 0.062);
    }
    d.limb(bronze, at(0, 0.65, 1.51), at(0, 1.05, 0.52), 0.118, 0.067);
  }

  // Later memorials have their footprints and bases only.
  for (const [u, y, r, t] of [[16.6, -29.4, 1.09, 1.15], [19.6, -38.6, 1.05, 1.46],
    [-17.5, -29.6, 1.12, 1.41], [-20.4, -39.5, 1.11, 1.25], [22.7, -6.3, 1.4, 1.33]]) {
    const h = up(u, y) + (y > -10 ? 0.52 : -0.12), base = box(u - r, u + r, y - t, y + t);
    const cap = box(u - r + 0.18, u + r - 0.18, y - t + 0.18, y + t - 0.18);
    if (y > -10) stop(cap);
    const dark = y > -35 ? "stone #514b48" : "stone #a39e91";
    d.prism(dark, dark, base, h - 1.09, h + 0.57);
    d.prism("stone #484647", "stone #585753", cap, h + 0.57, h + 0.76);
    if (!far) {
      d.k.ledge("stone #b6aba0", base, [[0.09,h+0.07],[0.07,h+0.18],[0,h+0.21]]);
      d.k.ledge("stone #454447", cap, [[0.045,h+0.73],[0.05,h+0.78],[0,h+0.81]]);
    }
  }
}

function planters(d, far, up, stop) {
  // Two pink tuff beds leave a passage between their rounded ends.
  for (const e of sides) {
    const x = -0.66 + e * 2.91, v = -74.61, z = up(x, v), P = disc(x, v, 1.22, 14);
    stop(disc(x, v, 1.14, 14));
    d.prism(porphyry, rim, P, z - 0.32, z + 1.12);
    if (!far) {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 19; j++) {
        const p = k => {
          const a = 2 * PI * (k + (i % 2) * 0.5) / 19;
          return [x + 1.26 * cos(a), v + 1.26 * sin(a)];
        };
        const f = side(p(j), p(j + 1));
        d.curb([porphyry, "stone #9d7a65", "stone #bc9481", "stone #c1a47c"][(i * i + j * 3) % 4],
          f, 0.014, f.long, z + i * 0.22, z + i * 0.22 + 0.209, -0.1, 0.061);
      }
      for (let i = 0; i < 19; i++) {
        const a = i * PI * 2 / 19;
        shrub(d, x + 0.79 * cos(a), v + 0.79 * sin(a), z + 1.01, 0.52, 0.38, "planting #5f7436", i + e);
      }
    }
    d.prism("stone #ebbb90", "planting #526331", disc(x, v, 1.31, 19), z + 1.085, z + 1.22);
    // Tuff walls run outwards from the rounded ends. The return on the
    // pavement side steps down to the path and the beds have a clipped hedge.
    const a = x+e*0.84, b = x+e*2.61, run = (l,r) => box(Math.min(l,r),Math.max(l,r),v-0.36,v+0.84);
    stop(run(a,b));
    d.prism(porphyry,rim,run(a,b),z-0.16,z+1.1);
    d.prism(rim,rim,run(a,b),z+1.1,z+1.2);
    if (!far) {
      for (let j=0;j<5;j++) {
        const lo=z+j*0.214;
        d.prism(j%2 ? "stone #e0ae88":"stone #c48970",rim,run(a,b+e*0.09*(5-j)).map(([u,w])=>[u,w+0.06]),lo,lo+0.2);
      }
      for (let j=0;j<7;j++) shrub(d,x+e*(j-2)*0.42,v+0.15,z+1.09,0.54,0.48,"planting #667c3a",j+5);
    }
  }
  // The stairwell is dark inside. Facing Adelaide Street the back of
  // the same wall has masonry and a narrow cap under the railing.
  const u = -0.66, v = -73.31, h = up(u, v), front = -71.81, end = -75.25;
  const tile = "stone #cead90", black = "paint #201e1e", steel = "metal #c3c1b9";
  d.prism(porphyry, rim, box(u - 1.69, u + 1.69, end - 0.24, end), h - 0.17, h + 0.96);
  d.prism(black, shadow, box(u - 1.59, u + 1.59, end, end + 0.04), h - 0.14, h + 0.93);
  d.prism(rim, tile, box(u - 1.73, u + 1.73, end - 0.3, end + 0.04), h + 0.94, h + 1.03);
  if (!far) for (let i = 0; i < 4; i++) {
    const a = u - 1.68, b = u + 1.68, y = h + 0.06 + 0.22 * i;
    for (let x = a - (i % 2) * 0.32; x < b; x += 0.68) {
      const paint = (i + Math.round((x-a) * 1.5)) % 3 ? "stone #b49a82" : "stone #bf9e84";
      d.prism(paint, rim, box(Math.max(x, a), Math.min(x + 0.66, b), end - 0.26, end - 0.2), y, y + 0.21);
    }
  }
  stop(box(u - 1.59, u + 1.59, end - 0.22, end));
  d.prism(black, black, box(u - 1.61, u + 1.61, end, front), h - 0.12, h + 0.128);
  d.bar(shadow, [u - 1.63, end + 0.08, h + 0.81], [u + 1.63, end + 0.08, h + 0.81], 0.17, 0.29);
  d.bar(steel, [u - 1.71, end, h + 1.8], [u + 1.71, end, h + 1.8], 0.069);
  if (!far) {
    d.prism("metal #565451","metal #aaa59a",box(u-1.64,u+1.64,end+0.04,end+0.12),h+0.84,h+1.19);
    for (let i = 0; i <= 21; i++) {
      const x = u - 1.66 + i * 3.32 / 21;
      d.bar(steel, [x, end, h + 0.9], [x, end, h + 1.82], 0.034);
    }
    for (let i = 0; i < 3; i++) {
      const y = front - i * 0.33;
      d.prism(shadow, i === 0 ? tile : "stone #73635a", box(u - 1.64, u + 1.64, y - 0.33, y), h - 0.17, h + 0.49 - i * 0.128);
    }
    // Gently rise to the lip and return to ground beside the planters.
    for (let i = 0; i < 6; i++) {
      const a = mix(-66, front, i / 6), b = mix(-66, front, (i + 1) / 6);
      const P = (x, y) => [x, y, up(x, y) + 0.121 + (-y - 66) * 0.069 * Math.min(1, (8 - Math.abs(x)) / 4)];
      for (const [x, y] of [[-8, -4], [-4, 4], [4, 8]]) {
        d.roof(tile, P(x, a), P(x, b), P(y, b), P(y, a));
      }
    }
  }
  for (const e of sides) {
    const x = u + e * 1.66, p = box(x - 0.116, x + 0.116, end - 0.18, front);
    stop(p);
    d.prism("concrete #615c56", "stone #b39982", p, h - 0.2, h + 0.96);
    if (!far) {
      const bar = (y, z) => [x, y, h + z];
      for (let i = 0; i <= 17; i++) {
        const y = mix(end, front, i / 17);
        d.bar(steel, bar(y, 0.91), bar(y, 1.8), 0.035);
      }
      d.bar(steel, bar(end, 1.8), bar(front, 1.8), 0.064);
      d.bar(rim, [x - e * 0.21, end, h + 0.11], [x - e * 0.21, front, h + 0.94], 0.058);
      d.prism(tile, tile, box(x - 0.131, x + 0.131, front - 0.44, front + 0.16), h - 0.11, h + 0.94);
    }
  }
}

function borders(d, up) {
  // Thin stone edges to the two lawns on the axis of the memorial.
  for (const e of sides) {
    const x = e > 0 ? 2.57 : -3.01;
    for (let i = 0; i < 18; i++) {
      const v0 = -63.12 + i * 2.23, v1 = v0 + 2.23;
      const pt = v => [x + 0.31 * e * (i / 18), v, up(x, v) + 0.21];
      d.bar(i % 3 ? porphyry : "stone #a37a69", pt(v0), pt(v1), 0.23, 0.344);
      if (i === 17) d.bar(rim, [x, v1, up(x, v1) + 0.29], [x + e * 3.26, v1 + 0.61, up(x + e * 3, v1) + 0.29], 0.68, 0.52);
    }
    const arc = t => [e * (4.93 + 5.66 * t), -13.77 + 10.21 * t - 0.94 * sin(PI * t)];
    for (let i = 0; i < 22; i++) {
      const [x, v] = arc(i / 22), [u, w] = arc((i + 1) / 22);
      const a = up(x, v), b = up(u, w);
      d.bar(rim, [x, v, a + 0.21], [u, w, b + 0.21], 0.32, 0.38);
      shrub(d, x - 0.41 * e, v + 0.41, a + 0.12, 0.58, i % 3 ? 0.57 : 0.47, "planting #566438", i);
    }
  }
}

export function park(place, data, leaf) {
  const { up, at } = axes(place), shift = data.put(...at(0, 0), -up(0, 0));
  place.hold({ at: v => at(0, v) }, -71.76, -66, 0, 3.67, v => 0.1 - 0.069 * (v + 66));
  for (const far of [true, false]) {
    const d = london(), target = far ? data.far : data.near;
    const stop = P => { if (!far) data.stop(P.map(p => at(...p))); };
    for (const [x, v, seed] of [[-5.8, -27, 347], [5.9, -28, 61]]) {
      bottle(d, far, x, v, up(x, v), seed);
      stop(disc(x, v, 1.02, 10));
    }
    palms(d, data, leaf, far, up, at, stop);
    memorials(d, far, up, stop);
    planters(d, far, up, stop);
    // Close the gap between the mapped paving and the new lowest tread.
    if (!far) {
      borders(d, up);
      for (let v = -21.4; v < -15.9; v += 0.5) {
        d.roof("stone #cdc0aa", ...box(-3.84, 3.84, v, v + 0.5).map(([x, y]) => [x, y, up(x, y) + 0.14]));
      }
    }
    d.turn(turn);
    d.move(...shift);
    for (const [m, points] of d.s.sets) {
      if (!target.sets.has(m)) target.sets.set(m, []);
      const to = target.sets.get(m);
      for (const v of points) to.push(v);
    }
  }
}
