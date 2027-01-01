// Builds gates and the node-mapped Prasanna Krishnaswamy Temple at Mysuru Palace. Run after npm run new.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry } from "./masonry.mjs";

const STONE = "stone #d1b47e";
const TRIM = "stone #e7dbbf";
const CAP = "stone #ad9063";
const by = "vaibhavchiware26-pixel";
const gates = [
  {
    building: "n992731044", name: "Jayamarthanda Gate", at: [12.304963, 76.65783], turn: -86,
    source: "https://commons.wikimedia.org/wiki/File:Entrance_gate,_the_Mysuru_Palace.jpg",
    portals: [{ x: 0, width: 13.7, high: 18.3, depth: 7 }],
    walls: [{ x: -23, width: 27 }, { x: 23, width: 27 }],
    notes: "The central opening uses the published 45-foot span and 60-foot height. Placement is from OpenStreetMap. Side walls and trim are estimated from the exterior photograph.",
  },
  {
    building: "w367404536", name: "Jayarama and Balarama Gates", at: [12.307365, 76.655543], turn: 7,
    source: "https://commons.wikimedia.org/wiki/File:Mysuru_Palace_-_North_Gates_-_2.jpg",
    portals: [{ x: -19.7, width: 8.1, high: 10.9, depth: 12 }, { x: 19.7, width: 8.1, high: 10.9, depth: 12 }],
    walls: [{ x: 0, width: 29 }],
  },
  {
    building: "w367404532", name: "Varaha Gate", at: [12.303503, 76.655318], turn: 5,
    source: "https://commons.wikimedia.org/wiki/File:Entry_Gate_of_Mysore_Palace.jpg",
    portals: [{ x: 0, width: 6.5, high: 8.8, depth: 6 }],
    walls: [{ x: -24, width: 41 }, { x: 15.5, width: 24 }],
  },
  {
    building: "w367404539", name: "Amba Vilas Gate", at: [12.303608, 76.65446], turn: 5,
    source: "https://visitmysuru.in/grandeur-of-palace-gateways/",
    portals: [{ x: 0, width: 6.4, high: 7.6, depth: 7 }],
    walls: [{ x: -9.5, width: 10 }, { x: 9.5, width: 10 }],
    notes: "Placement follows the mapped south-front footprint west of Varaha Gate. The gate exterior and dimensions are approximate.",
  },
  {
    building: "w367404538", name: "Karikallu Thotti Gate", at: [12.303969, 76.653083], turn: 113,
    source: "https://starofmysore.com/eyesore-near-palace/",
    portals: [{ x: 0, width: 4.2, high: 5.3, depth: 5.5 }],
    walls: [],
    notes: "Placement follows the mapped covered passage on Sayyaji Rao Road near the municipal offices. The exterior and dimensions are approximate.",
  },
  {
    building: "w367406855", name: "Brahmapuri Gate", at: [12.306318, 76.653041], turn: 102,
    source: "https://starofmysore.com/palace-board-takes-up-repair-works-of-brahmapuri-gate/",
    portals: [{ x: 0, width: 5.0, high: 6.1, depth: 7.5 }],
    walls: [{ x: -7.3, width: 6.5 }, { x: 7.3, width: 6.5 }],
    notes: "Placement follows the northern mapped west-front footprint on Sayyaji Rao Road. The exterior and dimensions are approximate.",
  },
];

// The front and rear faces share the same openings. The arch vault connects them.
function gateway(gate) {
  const m = masonry();
  const { s } = m;
  for (const { x, width, high, depth } of gate.portals) {
    const r = width / 2, pier = Math.max(1.25, width * 0.19), span = width + 2 * pier;
    const spring = high * 0.71, rise = high - spring, deck = high + pier * 0.55;
    for (const side of [-1, 1]) {
      const cheek = x + side * (r + pier / 2);
      s.box(STONE, cheek, 0, pier, depth, 0, deck);
      s.box(TRIM, cheek, 0, pier + 0.42, depth + 0.38, 0, 0.45);
      s.box(TRIM, cheek, 0, pier + 0.48, depth + 0.38, spring - 0.13, spring + 0.13);
      s.box(STONE, cheek, 0, pier * 0.56, pier * 0.72, deck + 0.6, deck + 2.15);
      m.turned(CAP, cheek, 0, [[pier * 0.39, deck + 2.15], [pier * 0.34, deck + 2.48], [0.08, deck + 3.06]], 10);
    }
    for (let i = 0; i < 18; i++) {
      const a = Math.PI * (1 - i / 18), b = Math.PI * (1 - (i + 1) / 18);
      const u = x + r * Math.cos(a), v = x + r * Math.cos(b);
      const y = spring + rise * Math.sin(a), z = spring + rise * Math.sin(b);
      const near = depth / 2 + 0.04, far = -near;
      s.quad(CAP, [u, y, far], [v, z, far], [v, z, near], [u, y, near]);
      for (const d of [near, far]) {
        const arch = [[u, y, d], [v, z, d], [v, z + 0.37, d], [u, y + 0.37, d]];
        const wall = [[u, y + 0.37, d], [v, z + 0.37, d], [v, deck, d], [u, deck, d]];
        s.quad(TRIM, ...(d > 0 ? arch : arch.reverse()));
        s.quad(STONE, ...(d > 0 ? wall : wall.reverse()));
      }
    }
    s.box(TRIM, x, 0, span + 0.9, depth + 1.28, deck - 0.04, deck + 0.42);
    s.box(STONE, x, 0, span * 0.38, depth * 0.78, deck + 0.42, deck + 1.75);
    m.turned(TRIM, x, 0, [[span * 0.19, deck + 1.75], [span * 0.15, deck + 2.24], [0.17, deck + 3.0]], 14);
    for (let u = x - span / 2 + 0.6; u < x + span / 2; u += 0.8) {
      for (const d of [-1, 1]) s.box(TRIM, u, d * depth * 0.46, 0.27, 0.34, deck + 0.42, deck + 1.14);
    }
  }
  for (const { x, width } of gate.walls) {
    s.box(STONE, x, 0, width, 2.4, 0, 4.55);
    s.box(TRIM, x, 0, width + 0.25, 2.66, 4.25, 4.64);
    for (let u = x - width / 2 + 0.52; u < x + width / 2; u += 0.92) {
      s.box(TRIM, u, 0, 0.29, 1.68, 4.64, 5.17);
    }
  }
  return m.save();
}

function krishnaswamy() {
  const m = masonry(), { s } = m;
  s.box(STONE, 0, 0, 21, 12, 0, 0.4);
  s.box(STONE, 0, -5.8, 21, 0.48, 0.4, 3.1);
  s.box(STONE, 0, 5.8, 21, 0.48, 0.4, 3.1);
  s.box(STONE, -10.3, 0, 0.48, 12, 0.4, 3.1);
  for (const z of [-3.95, 3.95]) s.box(STONE, 10.3, z, 0.48, 3.7, 0.4, 3.1);
  for (const x of [-6.6, 0, 6.6]) {
    s.box(STONE, x, -1.0, 3.8, 4.7, 0.4, 3.0);
    m.square(TRIM, x, 1, [[2.1, 3.0], [2.1, 3.2], [1.68, 3.4], [1.68, 3.73], [1.22, 4.0], [1.22, 4.35], [0.8, 4.58], [0.38, 5.15]]);
    m.turned(CAP, x, 1, [[0.21, 5.14], [0.28, 5.42], [0.06, 5.7]], 8);
  }
  return m.save();
}

function passages(gate) {
  const [lat, lon] = gate.at, angle = gate.turn * Math.PI / 180;
  const wide = 111320 * Math.cos(lat * Math.PI / 180);
  return gate.portals.map(({ x, width, high, depth }) => ({
    width: width - 0.35,
    height: high * 0.69,
    ends: [-depth - 2, depth + 2].map((z) => [
      lat - (x * Math.sin(angle) + z * Math.cos(angle)) / 111320,
      lon + (x * Math.cos(angle) - z * Math.sin(angle)) / wide,
    ]),
  }));
}

const scratch = mkdtempSync(join(tmpdir(), "mysuru-gates-"));
try {
  const file = join(scratch, "gate.glb");
  for (const gate of gates) {
    writeFileSync(file, gateway(gate));
    await addLandmark(process.argv[2] ?? "places/in/mysuru", file, {
      ...gate, by, license: "MIT", gates: passages(gate),
      notes: gate.notes ?? "Original reconstruction from the mapped footprint and an exterior reference. Arch and trim dimensions are estimated.",
    }, console.log);
  }
  writeFileSync(file, krishnaswamy());
  await addLandmark(process.argv[2] ?? "places/in/mysuru", file, {
    building: "n11704288314", name: "Prasanna Krishnaswamy Temple", by, license: "MIT",
    at: [12.304612, 76.654161], turn: -4,
    source: "https://commons.wikimedia.org/wiki/File:Prasanna_Krsihnaswami_Temple_in_the_Mysore_Palace_grounds.JPG",
    notes: "The OpenStreetMap point fixes the position. The enclosure and shrine roof profiles are approximate exterior shapes based on photographs.",
  }, console.log);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
