// Procedural 3D model of Pakistan Monument Museum (w472047473), Shakarparian Hills, Islamabad.
// Uses the exact OpenStreetMap footprint of w472047473. Heights are estimated from openly licensed photos
// of the low-profile stone heritage museum pavilion beside the Pakistan Monument (no published measured height found).
//   node site/scripts/art/islamabad-monument-museum.mjs .cache/monument-museum.glb
import { readFileSync } from "node:fs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Usage: node site/scripts/art/islamabad-monument-museum.mjs OUT.glb");

const data = JSON.parse(readFileSync(".cache/isb-osm.json", "utf8").replace(/^\uFEFF/, ""));
const outline = data.w472047473.outline;
const clat = outline.reduce((s, p) => s + p[0], 0) / outline.length;
const clon = outline.reduce((s, p) => s + p[1], 0) / outline.length;
const cosLat = Math.cos((clat * Math.PI) / 180);
const pts = outline.map(([la, lo]) => [(lo - clon) * 111320 * cosLat, (la - clat) * 111320]);

const k = kit();

// Deep-seated stepped sandstone/granite plinth (-5 m to 2.4 m so it sits firmly on Shakarparian Hill)
k.prism("stone #bfb29b", pts, -5.0, 1.8);
k.prism("stone #cfc2aa", pts, 1.8, 2.5);

// Slightly inset recessed glazed gallery level (dark glass behind sandstone wall fins + warm evening glow)
const glassRing = k.inset(pts, 1.9);
k.prism("glass #3c4f5d", glassRing, 2.5, 8.6);
// Warm interior glow recessed inside
const innerGlow = k.inset(pts, 2.6);
k.prism("lamp #f2d8a6", innerGlow, 2.7, 8.2);

// Solid stone exterior rhythm fins/piers around the perimeter (every edge gets subtle sandstone piers)
for (let i = 0; i < pts.length; i++) {
  const a = pts[i], b = pts[(i + 1) % pts.length];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const count = Math.max(1, Math.floor(len / 5.5));
  for (let j = 0; j <= count; j++) {
    const f = j / count;
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    k.box("stone #ddd0b9", x, y, 1.1, 1.1, 2.5, 9.2);
  }
}

// Broad overhanging sandstone fascia / cornice roof slab
k.prism("stone #e2d6c0", pts, 8.6, 10.1);
k.prism("concrete #c9bfad", k.inset(pts, 1.2), 10.1, 10.8);

// Low stepped skylight/gallery parapet rising above center of the museum roof
const core = k.inset(pts, 8.0);
k.prism("stone #d8cbb4", core, 10.8, 12.6);
k.prism("concrete #bdb3a2", k.inset(core, 0.8), 12.6, 13.1);

k.save(out);
console.log(`Monument Museum center for --at: "${clat.toFixed(6)}, ${clon.toFixed(6)}"`);
