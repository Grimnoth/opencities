// What the San Francisco landmark scripts share when they put a drawing on the map: the height of the map's ground, and the credit.
import { readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const places = new URL("../../../places/us/san-francisco/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, places), "utf8"));
/** The height of the map's ground above the sea at [lat, lon]. */
export const groundAt = ([lat, lon]) => groundFrom(json("scene.json").hills)(project(json("place.json").center).exact({ lat, lon }));

export const drawingCredit = "3D drawings from the USGS 3D Elevation Program, OpenStreetMap and photos on Wikimedia Commons";

/** Options for `landmark`. `zero` is the height above the sea that the scan gives for the ground at `at`, when the map's ground is not used. */
export const sanFrancisco = ({ script, name, zero, ...rest }) => ({ name, zero: process.argv[2] === "--save" ? 0 : zero ?? groundAt(rest.at), terrainFit: true, by: "andyszy", source: `https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/${script}`, license: "MIT", credit: drawingCredit, ...rest });

/** Takes away what the map drew where a landmark now stands, in boxes `[u0, u1, v0, v1]` on its plan: plain blocks without a map id, and treetops that were really its roof. */
export function clear({ at, turn, boxes }) {
  const { center } = json("place.json"), [x, y] = project(center).to({ lat: at[0], lon: at[1] }), a = (turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const under = (px, py) => { const e = (px - x) / 2, n = (py - y) / 2, u = e * c + n * s, v = n * c - e * s; return boxes.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1); };
  const middle = (p, k) => { let sum = 0; for (let i = 10 + k; i < p.length; i += 2) sum += p[i]; return sum / ((p.length - 10) / 2); };
  const scene = json("scene.json"), parts = scene.parts.filter((p) => p[9] !== 0 || !under(middle(p, 0), middle(p, 1))), blocks = scene.parts.length - parts.length;
  if (blocks) writeFileSync(new URL("scene.json", places), JSON.stringify({ ...scene, parts }));
  const file = new URL("trees.bin", places), b = readFileSync(file), trees = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [];
  for (let i = 0; i < trees.length; i += 3) if (!under(trees[i], trees[i + 1])) kept.push(trees[i], trees[i + 1], trees[i + 2]);
  if (kept.length < trees.length) writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
  console.log(`Taken away: ${blocks} plain blocks and ${(trees.length - kept.length) / 3} trees`);
}
