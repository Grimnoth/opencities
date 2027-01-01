// node site/scripts/art/angers-hopital.mjs places/fr/angers
// Omit the folder to write just the .glb for inspection.
// Hôpital Saint-Jean. Metres along the hall towards the east garden and
// towards the chapel. Origin 47.478108, -0.557744. See places/fr/angers/SOURCES.md.
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { box, sides, lift } from "./masonry.mjs";
import { spot } from "./rouen.mjs";
import { church, pale, trim, shade, iron, dark, door } from "./rouen-gothic.mjs";

const { k, s, arch, beam, band, row, rod, ridge } = church();
const schist = "stone #938373", ashlar = "ashlar #dfd2b7", slate = "slate #484e5c";
const lead = "lead #5b6271", pane = "lamp #454545", footing = -3.2;
const both = [-1, 1];

// Recessed round-headed windows with pale surrounds in the darker schist.
function light(f, u, width, lo, hi, narrow = false) {
  const r = width / 2;
  arch(pale, f, u, width, lo, hi - r, r, 0.1, narrow ? 0.12 : 0.28);
  k.block(trim, f, u - r - 0.22, u + r + 0.22, lo - 0.18, lo, -0.02, 0.23);
  return k.hole(f, { u, w: width, y0: lo, y1: hi, rise: r }, 0.39, (w, depth) => {
    k.face(narrow ? dark : pane, f, k.arched(u, width, lo, hi, r), depth);
    if (narrow) return;
    for (const v of row(3, width / 4, u)) rod(iron, f, v, lo, hi - 0.13, depth + 0.06, 0.045);
    for (let h = lo + 0.53; h < hi - r; h += 0.53)
      k.block(iron, f, u - r, u + r, h, h + 0.04, depth, depth + 0.07);
  });
}

function wall(f, bottom, top, gaps = [], material = schist) {
  k.wall(material, f, -f.long / 2, f.long / 2, bottom, top, 0, gaps);
}

// Stone gable in two courses, with three narrow upper openings.
function gable(f, low, top, openings) {
  const r = f.long / 2, cut = low + (top - low) * 0.39, inner = 0.61 * r;
  const windows = row(openings, (inner * 2) / openings).map((u) =>
    light(f, u, 0.52, low + 0.9, cut - 0.47, true));
  k.wall(ashlar, f, -inner, inner, low, cut, 0, windows);
  k.slab(ashlar, f, [[-inner, cut], [inner, cut], [0, top]], -0.39, 0);
  for (const e of both) {
    k.slab(ashlar, f, [[e * inner, low], [e * r, low], [e * inner, cut]], -0.39, 0);
    beam(lead, f.at(e * r, low, 0.04), f.at(0, top, 0.04), 0.15);
  }
  k.block(trim, f, -inner, inner, cut - 0.12, cut + 0.05, 0, 0.12);
}

function hall() {
  const plan = box(-31.25, 31.52, -15.08, 11.68);
  const [south, front, north, back] = sides(plan);
  for (const f of [south, north]) {
    const gaps = [];
    for (const u of row(8, 7.61)) {
      if (f === north && u > 22) continue;
      gaps.push(light(f, u, 1.77, 5.37, 10.77));
    }
    wall(f, footing, 12.21, gaps);
    for (const u of row(9, 7.61))
      k.buttress(schist, trim, f, u, 1.23, footing, [[4.7, 1.04], [9.51, 0.78], [12.16, 0.54]]);
    k.row(trim, f, -30.4, 30.4, 0.82, 0.24, 11.54, 11.97, 0, 0.21);
  }
  for (const f of [front, back]) {
    const openings = row(3, 7.6).map((u) => light(f, u, 1.89, 6.62, 10.54));
    wall(f, footing, 12.21, openings);
    gable(f, 12.18, 25.69, 3);
    for (const e of both) {
      k.buttress(schist, trim, f, e * 12.36, 1.92, footing, [[9.02, 1.18], [12.32, 0.89]]);
      const u = e * 3.91;
      k.buttress(schist, trim, f, u, 2.26, footing, [[8.81, 1.33], [12.39, 1.01]]);
      k.block(ashlar, f, u - 1.1, u + 1.1, 12.12, 16.65, -0.05, 0.98);
      k.slab(lead, f, [[u - 1.13, 16.56], [u + 1.13, 16.56], [u + 1.13, 16.77], [u - 1.13, 16.77]], -0.06, 1.12);
      for (let j = 0; j < 9; j++)
        k.block(shade, f, u - 1.11, u + 1.11, 16.65 + j * 0.27, 16.94 + j * 0.27, 0, 1.01 - j * 0.11);
    }
    const p = spot(f, 0, -0.18);
    k.turned(trim, ...p, [[0.38, 25.3], [0.14, 26.42], [0.29, 26.64], [0.03, 27]], 8);
    k.block(trim, f, -13.31, 13.31, 6.31, 6.5, 0, 0.19);
  }
  band(trim, plan, 12.21);
  ridge(-31.13, 31.4, -1.7, 13.49, 12.07, 25.39, slate, lead);
  for (const u of [-7.44, 0, 7.44]) {
    k.face(door, front, k.arched(u, 2.47, -1.01, 4.65, 1.24), 0.04);
    arch(trim, front, u, 2.47, -0.95, 3.41, 1.24, 0.17, 0.21);
    for (const v of row(10, 0.22, u)) rod(dark, front, v, -0.8, 3.53, 0.086, 0.032);
  }
}

// A strip of small arches standing on paired shafts. Built on a low sill
// so daylight can pass through, with solid blocks at both ends.
function arcade(f, from, to, count, h, sill) {
  const pitch = (to - from) / count, w = pitch - 0.29, spring = h - w / 2 - 0.23;
  k.block(schist, f, from, to, footing, sill, -0.62, 0);
  k.block(trim, f, from, to, sill - 0.06, sill + 0.11, -0.69, 0.07);
  for (let j = 0; j <= count; j++) {
    const u = from + pitch * j;
    for (const d of [-0.13, -0.47]) {
      k.turned(trim, ...spot(f, u, d), [
        [0.18, sill + 0.08], [0.18, sill + 0.21], [0.12, sill + 0.3],
        [0.12, spring - 0.25], [0.19, spring - 0.11], [0.19, spring]
      ], 8);
    }
    k.block(pale, f, u - 0.21, u + 0.21, spring - 0.12, spring + 0.03, -0.64, 0.05);
    if (j === count) continue;
    const c = u + pitch / 2;
    arch(pale, f, c, w, spring, spring, w / 2, 0.05, 0.11, 8);
    k.wall(ashlar, f, u, u + pitch, spring, h, 0, [
      { u0: c - w / 2, u1: c + w / 2, y0: spring, y1: spring + w / 2, arch: true, open: true, deep: 0.59 }
    ]);
  }
  k.block(trim, f, from, to, h - 0.14, h + 0.04, -0.64, 0.11);
}

function porch() {
  const f = sides(box(31.52, 36.03, -15.08, 11.68))[1];
  k.shed(schist, slate, [[31.52, -15.08, 5.68], [36.03, -15.08, 4.17],
    [36.03, 11.68, 4.17], [31.52, 11.68, 5.68]], footing, { skip: [1, 3], over: 0.06 });
  for (const [a, b] of [[-13.22, -9.03], [-5.92, -1.54], [1.54, 5.92], [9.03, 13.22]])
    arcade(f, a, b, 4, 4.14, 0.8);
  for (const u of [-7.47, 0, 7.47]) {
    for (const e of both) {
      const x = u + e * 1.33;
      k.block(trim, f, x - 0.25, x + 0.25, footing, 4.18, -0.68, 0.15);
    }
    k.slab(ashlar, f, [[u - 1.56, 4.07], [u + 1.56, 4.07], [u + 0.36, 5.67],
      [u + 0.11, 7.36], [u - 0.11, 7.36], [u - 0.36, 5.67]], -0.53, 0.17);
    k.face(shade, f, k.arched(u, 2.18, 4.07, 4.91, 0.84), 0.195);
    arch(pale, f, u, 2.18, footing, 3.7, 1.21, 0.27, 0.18, 14);
    for (const e of both) {
      beam(trim, f.at(u + e * 1.53, 4.12, 0.23), f.at(u + e * 0.38, 5.7, 0.23), 0.16);
      beam(trim, f.at(u + e * 0.38, 5.7, 0.23), f.at(u + e * 0.09, 7.38, 0.23), 0.16);
    }
  }
}

function chapel() {
  const plan = box(-48.71, -30.18, 0.13, 19.52);
  const [south, east, north, west] = sides(plan);
  for (const f of [south, north]) {
    wall(f, footing, 12.77, row(4, 4.52).map((u) => light(f, u, 1.34, 5.65, 11.41)));
    for (const u of row(3, 4.52))
      k.buttress(schist, trim, f, u, 0.86, footing, [[8.9, 0.79], [12.52, 0.57]]);
  }
  for (const f of [west, east]) {
    wall(f, footing, 12.77, row(3, 4.79).map((u) => light(f, u, 1.78, 4.87, 11.36)));
    gable(f, 12.73, 22.56, 2);
    for (const e of both)
      k.buttress(schist, trim, f, e * 8.52, 1.26, footing, [[8.04, 0.85], [12.74, 0.59]]);
  }
  ridge(-48.56, -30.32, 9.83, 9.83, 12.64, 22.28, slate, lead);
  band(trim, plan, 12.67);
  k.shed(schist, slate, [[-30.21, 11.53, 7.7], [-22.1, 11.53, 7.7],
    [-22.1, 19.28, 4.35], [-30.21, 19.28, 4.35]], footing);
}

function cloister() {
  const cross = box(-48.75, -31.19, -5.83, 0.19);
  arcade(sides(cross)[0], -8.67, 8.67, 10, 3.32, 0.52);
  k.shed(schist, slate, [[-48.75, -5.83, 3.31], [-31.19, -5.83, 3.31],
    [-31.19, 0.19, 6.24], [-48.75, 0.19, 6.24]], footing, { skip: [0, 1, 2] });
  const gallery = box(-38.14, -31.19, -20.86, -5.82);
  arcade(sides(gallery)[3], -7.51, 7.51, 9, 3.33, 0.52);
  k.shed(schist, slate, [[-38.14, -20.86, 3.31], [-31.19, -20.86, 6.3],
    [-31.19, -5.82, 6.3], [-38.14, -5.82, 3.31]], footing, { skip: [0, 1, 2, 3] });
  k.shed(schist, slate, [[-31.84, -23.42, 8.19], [-30.3, -23.42, 6.37],
    [-30.3, -14.98, 6.37], [-31.84, -14.98, 8.19]], footing, { over: 0.08 });
  const wing = box(-49.49, -31.8, -27.37, -20.83);
  const fronts = sides(wing);
  for (const [i, f] of fronts.entries())
    wall(f, footing, 7.32, row(i % 2 ? 1 : 4, 3.83).map((u) => light(f, u, 1.03, 3.81, 6.29)));
  ridge(-49.6, -31.73, -24.1, 3.33, 7.24, 10.49, slate, lead);
  const turret = [[-36.72, -28.15], [-32.16, -29.8], [-31.08, -25.12], [-35.48, -23.92]];
  for (const f of sides(turret))
    wall(f, footing, 11.47, [light(f, 0, 0.55, 8.93, 10.63, true)]);
  band(trim, turret, 11.39);
  s.skin(slate, [lift(turret, 11.48), lift(box(-33.97, -33.8, -27.1, -26.92), 16.23)]);
}

hall();
porch();
chapel();
cloister();
k.place(0, 0, -14.37);
mkdirSync(".cache", { recursive: true });
const file = ".cache/angers-hopital.glb";
writeFileSync(file, k.save());
if (process.argv[2]) await addLandmark(process.argv[2], file, {
  name: "Hôpital Saint-Jean", building: "w1486263431", by: "Alexandrevbr", at: [47.478108, -0.557744],
  source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0", credit: "Alexandrevbr, using IGN LiDAR HD",
  notes: "Original model in site/scripts/art/angers-hopital.mjs. IGN LiDAR HD and OpenStreetMap give the roof lines and footprints of the hall, its eastern porch, the chapel and the cloister. The eastern finial is 27 m high. Secondary roof shapes, some windows, stonework and colours are estimates from open photographs. See SOURCES.md.",
}, console.log);
