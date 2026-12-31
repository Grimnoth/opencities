// Where the real postboxes stand. `npm run new` runs this, and `npm run postboxes` reads them again. It writes only postboxes.json, so nothing else about a place changes.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PAINTS, postOf } from "../engine/postbox-kinds.mjs";
import { overpass, RECENT } from "./net.mjs";

/** Not for everybody's letters: post that a company franks itself, rows of private boxes, and boxes that only hold letters for the carrier. */
const OTHER = /meter|delivery|community|indoor|suite|wooden/;
const PILLARS = [[/^(type_[cd]|double_type_g)$/, "oval"], [/^type_k$/, "smooth"], [/penfold/, "hexagon"], [/^(parcel|digital_drop_box)$/, "parcel"]];

/** What the map says a postbox is, as one of `KINDS`. */
export const kindOf = ({ "post_box:type": type = "", "post_box:design": design = "" }) =>
  type === "pillar" ? PILLARS.find(([r]) => r.test(design))?.[1] ?? "pillar" : type === "lamp" || type === "wall" ? type : "usual";

/** The postboxes that anyone can use in the street, in order of their map id: [id, latitude, longitude, kind, paint]. The last two are left out when there is nothing to say. */
export function postboxesFrom(elements, id) {
  const post = postOf(id);
  if (!post) return [];
  const out = new Map();
  for (const { type, id: number, lat, lon, tags: t = {} } of elements) {
    if (type !== "node" || t.amenity !== "post_box" || !Number.isFinite(lat) || OTHER.test(t["post_box:type"] ?? "")) continue;
    if (t.indoor === "yes" || (t.access && !/^(yes|permissive|public)$/.test(t.access))) continue;
    // A parcel locker is sometimes mapped as a postbox. Nobody can post a letter in one.
    if (/\b(locker|citypaq)\b/i.test(t.name ?? "")) continue;
    const operator = t.operator?.trim(), other = operator && post.others?.find((o) => o.post.test(operator));
    if (operator && !other && !post.post.test(operator)) continue;
    const said = (t.colour ?? "").split(/[;,]/)[0].trim().toLowerCase(), named = PAINTS[said] ?? (/^#[0-9a-f]{6}$/.test(said) ? said : undefined), odd = said && !same(named, post.paint);
    // The blue and green boxes of Correos hold sacks for its carriers. They have no slot, so nobody can post in them.
    if (post.not?.includes(said)) continue;
    // Without an operator, an odd color is most likely another carrier's, such as a white or brown box in the US.
    if (!operator && odd) continue;
    const paint = other ? named ?? other.paint : odd ? named : undefined;
    const row = [`n${number}`, ...[lat, lon].map((n) => Math.round(n * 1e6) / 1e6)], kind = kindOf(t);
    if (kind !== "usual" || paint) row.push(kind);
    if (paint) row.push(paint);
    out.set(number, row);
  }
  return [...out].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}
const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), top = Math.max(r, g, b), span = top - Math.min(r, g, b); return span < 40 ? null : ((top === r ? (g - b) / span : top === g ? 2 + (b - r) / span : 4 + (r - g) / span) * 60 + 360) % 360; };
/** Whether a color is just another word for the one that the post always uses. */
function same(said, own) {
  if (!said) return false;
  const a = hue(said), b = hue(own);
  return a === null || b === null ? a === b : Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) < 22;
}

/** Writes `postboxes.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addPostboxes(folder, say, { extract, read } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "postboxes.json"), [lat, lon] = place.center;
  if (!postOf(place.id)) return say(`Postboxes: nobody has drawn the ones of ${place.country} yet. To add them, see "Postboxes" in AGENTS.md.`);
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], filter = 'node["amenity"="post_box"]';
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [[filter]], edges)[0] : await overpass(`[out:json][timeout:180];${filter}(${edges.map((n) => n.toFixed(5)).join(",")});out;`, { maxAge: RECENT });
  const boxes = postboxesFrom(found, place.id).filter(([, a, b]) => Math.abs(a - lat) <= dLat && Math.abs(b - lon) <= dLon);
  if (!boxes.length) { if (existsSync(file)) rmSync(file); return say(`Postboxes: the map has none in ${place.name}.`); }
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","boxes":[\n${boxes.map((b) => JSON.stringify(b)).join(",\n")}\n]}\n`);
  say(`Postboxes: ${boxes.length} in ${place.name}.`);
}
