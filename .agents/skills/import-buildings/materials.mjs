// Gets somebody else's openly licensed .glb ready for `npm run landmark`. Its shape and colors stay. Its materials get the names that pick our surfaces, and its flags come off, because the site never shows a country's.
//   node .agents/skills/import-buildings/materials.mjs in.glb out.glb [names.json]
// names.json decides by hand, by their name: { "facade_A": "brick", "cloth": null }. null leaves that part out.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** What their name usually means. The first that fits decides. */
const USUAL = [
  [/flag(?!pole|stone)|emblem|banner/, null],
  [/^floodlit/, "flood"], [/^(led|beacon|floodlight|lamp)/, "lamp"], [/^(glass|window)/, "glass"], [/^(gold|crown|gilt)/, "gold"],
  [/^brick/, "brick"], [/^roof/, "roof"], [/^(metal|frame|lattice|rim|seam|louvre)/, "metal"], [/^(wall|trim|base|stone|floor|step|pave)/, "stone"],
];
/** Words that would pick a second surface when they stay in the rest of the name. */
const LOUD = /gold|glass|window|roof|metal|stone|brick|flood|led|lamp|crown/gi;

export function kindOf(name, own = {}) {
  if (Object.hasOwn(own, name)) return own[name];
  const hit = USUAL.find(([w]) => w.test(name.toLowerCase()));
  return hit ? hit[1] : "paint";
}

/** @param {Buffer} b the .glb @param {Record<string, string | null>} own */
export function rename(b, own = {}) {
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546c67) throw new Error("This isn't a .glb file");
  const size = b.readUInt32LE(12), g = JSON.parse(b.toString("utf8", 20, 20 + size)), rest = b.subarray(20 + size), said = [];
  const out = new Set();
  (g.materials ?? []).forEach((m, i) => {
    const old = m.name ?? "", kind = kindOf(old, own);
    said.push([old, kind]);
    if (kind === null) { out.add(i); return; }
    m.name = `${kind} ${old.replace(LOUD, "x")}`.trim();
    if (kind !== "lamp" && kind !== "flood") delete m.emissiveFactor;
  });
  for (const m of g.meshes ?? []) m.primitives = m.primitives.filter((p) => !out.has(p.material));
  // glTF allows no empty mesh, so a node that held only a flag loses it.
  const kept = (g.meshes ?? []).map((m) => m.primitives.length > 0), to = kept.map((k, i) => (k ? kept.slice(0, i).filter(Boolean).length : -1));
  for (const n of g.nodes ?? []) if (n.mesh !== undefined) { if (kept[n.mesh]) n.mesh = to[n.mesh]; else delete n.mesh; }
  if (g.meshes) g.meshes = g.meshes.filter((_, i) => kept[i]);
  let j = Buffer.from(JSON.stringify(g));
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const head = Buffer.from(b.subarray(0, 20));
  head.writeUInt32LE(20 + j.length + rest.length, 8);
  head.writeUInt32LE(j.length, 12);
  return { glb: Buffer.concat([head, j, rest]), said };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , from, to, names] = process.argv;
  if (!from || !to) { console.error("node .agents/skills/import-buildings/materials.mjs in.glb out.glb [names.json]"); process.exit(1); }
  const { glb, said } = rename(readFileSync(from), names ? JSON.parse(readFileSync(names, "utf8")) : {});
  writeFileSync(to, glb);
  for (const [old, kind] of said) console.log(`${old || "(no name)"} -> ${kind ?? "left out"}`);
}
