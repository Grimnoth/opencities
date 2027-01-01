// Ground below the Shrine of Remembrance. Distances run across the square
// and back towards the station, with heights above the map's zero.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { arc, around, box, london, mix, side } from "./london-kit.mjs";

export const origin = [-27.4663338, 153.0264735], turn = 40.35;
const { PI, cos, sin, round, min, max } = Math, a = turn * PI / 180;
const sides = [-1, 1], disk = (r, n = 48) => arc([0, 0], r, 0, 360, n).slice(0, -1);
const low = 13.08, landing = 16.23, high = 19.09, floor = 19.6;
const toe = -17.8, breakAt = -10.12, half = 2.15;
const wall = "ashlar #c39770", coping = "stone #dbb38d", step = "stone #9d9386", rail = "metal #4d4339";
const band = "stone #b3865f", bronze = "metal #403c36";
const level = v => high - max(0, v - 10) * 0.079;
const forecourt = [[-12.6, 0], [11.4, 0], [11.6, 7], [14.7, 10.3], [27.8, 10.7],
  [27.8, 17.3], [-36, 17.7], [-36, 9.7], [-16, 10], [-12.9, 6.7]];
const plinth = disk(5.56, 36);
// The same centers place the round capitals in brisbane-heritage-sections.
// A gap faces the stairs so the flame is visible from the square.
export const capitals = arc([0, 0], 4.41, -180, 180, 18).slice(0, -1);

// Both upper flights start on the flat landing. Their ends are radial,
// except for the first joint where the landing has straight sides.
function bend(e, r, t) {
  const angle = mix(Math.asin(half / r), PI / 2, t);
  return [e * r * sin(angle), -r * cos(angle)];
}

// Strips under the visible steps follow the noses, including both turns.
// Match the three circular steps too, so a walk can start inside the ring.
export function walkTerrace(place) {
  const [x, y] = place.flat(origin);
  const at = (u, v) => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v];
  const hold = (p, start, end, width, h) => {
    const line = { at: t => at(...p(t)) };
    place.hold(line, start, end, 0, width, t => h(t) - place.up(...line.at(t)));
  };
  hold(v => [0, v], -20.95, toe, half, v => place.up(...at(0, v)) + 0.1);
  hold(v => [0, v], toe, -7.29, half, v => mix(low + 0.08, landing, min(1, (v - toe) / (breakAt - toe))));
  for (const e of sides) {
    hold(s => bend(e, 7.51, s / 9.6), 0, 9.6, 1.98, s => mix(landing + 0.07, high, s / 9.6));
    hold(u => [u * e, -7.33], 0, half, 1.8, () => landing);
  }
  for (const [r, h] of [[5.34, 19.25], [5.06, 19.41], [4.73, floor]]) {
    hold(t => [t, 0], -0.024, 0.024, r, () => h);
  }
  for (let x = -10.9; x <= 10; x += 1.6) hold(v => [x, v], 1.7, 16, 1.8, level);
  for (const e of sides) {
    for (let x = 11; x < (e > 0 ? 27 : 35); x += 2.6) hold(v => [x * e, v], 12, 16, 1.9, level);
  }
}

// Two colours of square flagstones. Keep the same joints across the
// pavement and the raised circle. The centre is a simple coloured star.
async function paving(d) {
  const tiles = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">' +
    '<rect width="160" height="160" fill="#67696b"/><path d="M1 1h78v78H1zM81 81h78v78H81z" fill="#e2cfb2"/>' +
    '<path d="M1 81h78v78H1zM81 1h78v78H81z" fill="#899299"/></svg>')).png().toBuffer();
  const sheet = d.addPicture(tiles, "stone", false);
  const pave = (P, z) => d.picture(sheet, { at: (x, v) => [x, z(x, v), -v] }, [0, 0], 0, P, [1.34, 1.34]);
  pave(box(-12.6, 11.4, 0, 10), () => high);
  for (const [x, y] of [[-36, 0], [0, 27.8]]) pave(box(x, y, 10, 17.45), (_, v) => level(v));
  // A single plane keeps the star and the flags level on phones too.
  const rays = Array.from({ length: 16 }, (_, i) =>
    `<path transform="rotate(${i * 22.5})" d="M-22 -64L0 -241L22 -64Z" fill="${i % 2 ? "#9e4539" : "#cf7b2d"}"/>`);
  const face = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="-472 -472 944 944">' +
    '<defs><pattern id="flags" width="96" height="96" patternUnits="userSpaceOnUse">' +
    '<rect width="96" height="96" fill="#817869"/><path fill="#d1b99f" d="M1 1h46v46H1zM49 49h46v46H49z"/>' +
    '<path fill="#636769" d="M1 49h46v46H1zM49 1h46v46H49z"/></pattern></defs>' +
    '<rect x="-472" y="-472" width="944" height="944" fill="url(#flags)"/>' +
    '<circle r="266" fill="#374640"/><circle r="260" fill="none" stroke="#a79969" stroke-width="8" stroke-dasharray="11 3"/>' +
    '<circle r="248" fill="#8a867d"/>' + rays.join("") +
    '<circle r="78" fill="#ab4934"/><circle r="63" fill="#654f44"/></svg>')).png().toBuffer();
  d.picture(d.addPicture(face, "stone", false), { at: (x, v) => [x, floor, -v] }, [0, 0], 0, disk(4.72), [9.44, 9.44]);
}

function retaining(d, far) {
  // The long courses in the front wall are much larger than ashlar joints.
  const blocks = ["#c59c77", "#c9a685", "#d5b391", "#c09872", "#d0ab82"].map(c => "stone " + c);
  function face(f, top, bottom = 12.3) {
    d.pane(wall, f, 0, f.long, bottom, top, 0);
    if (far) return;
    for (let j = 0, z = bottom; z < top - 0.035; j++, z += 0.53) {
      for (let i = 0, x = (j % 2) * -0.64; x < f.long; i++, x += 1.28) {
        const u = max(0, x), v = min(f.long, x + 1.28);
        if (v - u > 0.03) d.pane(blocks[(i * 7 + 3 * j + i * j) % 5], f, u + 0.008, v - 0.008, z, min(z + 0.513, top), 0.026);
      }
    }
  }
  for (const e of sides) {
    const x = e < 0 ? -29.7 : 28.1, a = e < 0 ? -12.6 : 11.4;
    const span = (u, v, y, h) => {
      const f = side([min(u, v), y], [max(u, v), y]);
      face(f, h);
      d.curb(coping, f, 0, f.long, h - 0.16, h + 0.06, -0.66, 0.11);
      if (!far) d.curb(band, f, 0, f.long, h - 0.35, h - 0.16, -0.45, 0.055);
    };
    span(a, x, 0.17, high - 0.25);
    span(e * 9.4, a, -0.12, high + 0.47);
    d.box(wall, min(x, a), max(x, a), 0.19, 10.5, 12.45, high - 0.34);
    if (!far) {
      d.box("planting #556034", min(x, a) + 0.4, max(x, a) - 0.4, 1.18, 7.89, high - 0.35, high + 0.26);
      for (const t of [0, 0.38, 0.73, 1]) {
        const u = mix(a, x, t);
        d.box(wall, u - 0.36, u + 0.36, -0.25, 0.42, 12.5, high - 0.15);
      }
    }
  }
  for (const f of around(forecourt)) {
    const end = u => level(f.plan(u)[1]) - 0.02;
    d.s.quad(wall, f.at(0, 12.64), f.at(f.long, 12.64), f.at(f.long, end(f.long)), f.at(0, end(0)));
  }
  d.prism(wall, coping, plinth, 12.62, high - 0.012);
  if (far) {
    d.deck(step, forecourt, [], high);
    return;
  }
  for (const f of around(plinth)) if (f.out[1] < -0.01) face(f, high - 0.08, landing - 0.13);
  d.ledge(coping, plinth, [[0, high - 0.27], [0.14, high - 0.17], [0.16, high - 0.03], [0, high]]);
  // Blank bronze tablet on the curved wall.
  const f = side([-0.35, -5.575], [0.49, -5.565]);
  d.curb(bronze, f, 0, f.long, 17.78, 18.76, -0.08, 0.064);
  d.curb("metal #544633", f, 0.055, f.long - 0.055, 17.84, 18.7, 0.064, 0.082);
}

// The eighteen shafts stand on the edge of the top step. Their flared heads
// meet the capitals at about 24.1 m above the map's zero.
function rotunda(d, far) {
  const sand = "stone #cba47d", cream = "stone #dfbb91", iron = "metal #2e2924";
  for (const [x, v] of capitals) {
    const column = r => arc([x, v], r, 0, 360, far ? 5 : 8).slice(0, -1);
    d.slopes(sand, column(0.335), floor - 0.06, column(0.265), 23.89);
    d.slopes(cream, column(0.265), 23.89, column(0.46), 24.12);
  }
  if (far) return;
  // The fence follows the front of the ring, leaving both stairs clear.
  for (let i = 0; i < capitals.length / 2; i++) {
    const f = side(capitals[i], capitals[i + 1]);
    d.bar(iron, [...f.plan(0.29), 20.7], [...f.plan(f.long - 0.29), 20.7], 0.055);
    for (const u of [0.47, f.long / 2, f.long - 0.47]) {
      d.bar(iron, [...f.plan(u), floor], [...f.plan(u), 20.83], 0.039);
    }
  }
  // The ring stays plain. The disks and the crest of the real one are left out.
}

function stair(d, far) {
  const granite = "stone #79766f", nosing = "stone #c7b9a7";
  const depth = (breakAt - toe) / 19, run = (i) => toe + depth * i;
  const top = i => mix(low, landing, i / 19);
  // Nineteen straight treads and a common landing before the paths divide.
  for (let i = 0; i < 19; i++) {
    const h = top(i + 1);
    d.prism(granite, step, box(-half, half, run(i), run(i + 1)), top(i) - 0.11, h);
    if (!far) {
      d.box(nosing, -half, half, run(i) - 0.011, run(i) + 0.046, h - 0.035, h + 0.004);
      d.box(rail, -half, half, run(i) + 0.05, run(i) + 0.11, h - 0.012, h + 0.006);
    }
  }
  d.prism(wall, step, box(-half, half, breakAt, -5.05), 12.61, landing);
  for (const e of sides) {
    const x = e * half, f = side([x, toe], [x, breakAt]);
    const out = e > 0 ? [0, 0.47] : [-0.47, 0];
    d.slab(wall, f, [[0, 12.55], [f.long, 12.55], [f.long, landing + 0.8], [0, low + 0.88]], ...out);
    const t = x + 0.235 * e;
    d.bar(coping, [t, toe, low + 0.93], [t, breakAt, landing + 0.85], 0.62, 0.19);
    for (const [v, h] of [[toe, low], [breakAt, landing]]) {
      d.box(wall, t - 0.35, t + 0.35, v - 0.32, v + 0.32, 12.64, h + 1.06);
      d.box(coping, t - 0.4, t + 0.4, v - 0.37, v + 0.37, h + 1.05, h + 1.21);
    }
    if (!far) {
      const post = i => [x - e * 0.13, run(i), top(i) + 1.04];
      d.bar(rail, post(0), post(19), 0.062);
      for (const i of [0, 4, 8, 12, 16, 19]) d.bar(rail, post(i), [x - e * 0.13, run(i), top(i) - 0.04], 0.052);
    }
    // Eighteen fan-shaped treads climb around the cylinder on each side.
    const z = i => mix(landing, high, i / 18);
    // The outer edge has three straight runs. Each one spans six treads.
    function edge(i, r) {
      if (r < 9 || i % 6 === 0) return bend(e, r, i / 18);
      const a = i - i % 6, p = bend(e, r, a / 18), q = bend(e, r, (a + 6) / 18);
      return p.map((x, j) => mix(x, q[j], (i - a) / 6));
    }
    const pt = (i, r, h) => [...edge(i, r), z(i) + h];
    for (let i = 0; i < 18; i++) {
      const wedge = (r, s) => {
        const P = [edge(i, r), edge(i, s), edge(i + 1, s), edge(i + 1, r)];
        return e > 0 ? P : P.reverse();
      };
      d.prism(granite, step, wedge(5.48, 9.64), z(i) - 0.24, z(i + 1));
      if (i % 6 === 0) {
        const end = i + 6, f = side(edge(i, 9.79), edge(end, 9.79));
        d.slab(wall, f, [[0, 12.55], [f.long, 12.55], [f.long, z(end) + 0.88], [0, z(i) + 0.88]], -0.24, 0.24);
        d.bar(coping, pt(i, 9.79, 0.92), pt(end, 9.79, 0.92), 0.62, 0.23);
        const [u, v] = edge(i, 9.79);
        d.box(wall, u - 0.36, u + 0.36, v - 0.36, v + 0.36, 12.55, z(i) + 1.14);
        d.box(coping, u - 0.42, u + 0.42, v - 0.42, v + 0.42, z(i) + 1.14, z(i) + 1.26);
      }
      if (!far) {
        if (!(i % 6)) d.bar(rail, pt(i, 9.4, 1.05), pt(i + 6, 9.4, 1.05), 0.06);
        if (!(i % 3)) d.bar(rail, pt(i, 9.4, 0), pt(i, 9.4, 1.05), 0.055);
        d.bar(nosing, pt(i, 5.61, 0.161), pt(i, 9.57, 0.161), 0.055, 0.035);
      }
    }
  }
}

export async function terrace(folder, source) {
  const path = "places/au/brisbane", sceneFile = join(path, "scene.json");
  const read = name => JSON.parse(readFileSync(name)), { center } = read(join(path, "place.json"));
  const p = ([u, v]) => [origin[0] + (u * sin(a) + v * cos(a)) / 111320,
    origin[1] + (u * cos(a) - v * sin(a)) / (111320 * cos(center[0] * PI / 180))].map(x => +x.toFixed(7));
  const at = origin.map(x => +x.toFixed(6));
  const foot = round(10 * groundFrom(read(sceneFile).hills)([(at[1] - center[1]) * 222640 * cos(center[0] * PI / 180), (at[0] - center[0]) * 222640])) / 10;
  const id = "anzac-square-terrace", building = "w90745433", shrine = "n1548316448";
  const file = join(folder, id + ".glb"), plain = join(folder, id + "-far.glb");
  for (const far of [false, true]) {
    const d = london();
    retaining(d, far);
    if (!far) await paving(d);
    stair(d, far);
    rotunda(d, far);
    d.lower(foot);
    d.turn(turn);
    writeFileSync(far ? plain : file, d.save());
  }
  if (process.env.DRAW_ONLY) return;
  const model = await addLandmark(path, file, {
    id, name: "Anzac Square terrace", building, at, by: "jernejk", source, license: "MIT", plain,
    land: true, open: true, terrainFit: true, replaces: [shrine],
    notes: "The forecourt, paths and step counts follow OpenStreetMap. The levels, stairs, retaining walls, paving and slab colours are estimated from the map terrain and street photos.",
  }, console.log);
  model.houses = [{ building, outline: forecourt.map(p) }, { building: shrine, outline: plinth.map(p) }];
  saveModel(path, model);
  writeFileSync(sceneFile, JSON.stringify(addToScene(read(sceneFile), model, center)));
}
