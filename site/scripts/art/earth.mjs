// Cuts NASA's Blue Marble into the sharp squares that the contributors globe shows up close.
// Run it with the picture: node site/scripts/art/earth.mjs world.topo.bathy.200407.3x21600x10800.jpg
// It is "Blue Marble: Next Generation" with topography and bathymetry for July 2004, by NASA Earth Observatory, free to use with credit:
// https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/ (checked 2026-12-28)
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { ACROSS, DOWN } from "../../src/lib/pins.ts";

const file = process.argv[2], out = new URL("../../public/brand/earth/", import.meta.url).pathname;
if (!file) throw new Error("Name the picture from NASA");
const open = () => sharp(file, { limitInputPixels: false }), { width, height } = await open().metadata(), wide = width / ACROSS, high = height / DOWN;
if (width !== 21600 || height !== 10800) throw new Error(`Expected 21600 by 10800 pixels, and this has ${width} by ${height}`);
mkdirSync(out, { recursive: true });
const { data, info } = await open().removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let y = 0; y < DOWN; y++) {
  await Promise.all(Array.from({ length: ACROSS }, (_, x) => sharp(data, { raw: info, limitInputPixels: false })
    .extract({ left: x * wide, top: y * high, width: wide, height: high })
    // As bright as earth.webp, so nobody sees where a square begins.
    .linear(1.075, 0).webp({ quality: 70, effort: 5 }).toFile(`${out}${x}-${y}.webp`)));
}
console.log(`${ACROSS * DOWN} squares of ${wide} by ${high} pixels are in site/public/brand/earth`);
