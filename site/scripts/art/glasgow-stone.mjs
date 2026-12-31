// Reads which stone Glasgow's old buildings are made of, from the captions of photos on Geograph, and writes packages/opencities/src/builder/cities/gb-glasgow-stone.json, which the builder uses to color the city.
//   node site/scripts/art/glasgow-stone.mjs
// Geograph publishes its captions as whole files, at https://data.geograph.org.uk/dumps/, under CC BY-SA 2.0. This reads about 600 MB once, keeps only Glasgow's rows in .cache/, and never downloads a photo.
// A caption that names the color is sure. One that only shows an old tenement counts a little toward pale stone, because most were built before the red stone came by rail in about 1890.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";

const root = fileURLToPath(new URL("../../../", import.meta.url)), CACHE = `${root}.cache/glasgow-photos.json`;
const DUMPS = "https://data.geograph.org.uk/dumps", BOX = [55.81, -4.345, 55.906, -4.179]; // South, west, north, east.
const RED_FROM = 1890;

/** Calls `row` with the cells of each line of one of Geograph's files. */
async function read(name, row) {
  const answer = await fetch(`${DUMPS}/${name}.tsv.gz`);
  if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
  for await (const line of createInterface({ input: Readable.fromWeb(answer.body).pipe(createGunzip()).setEncoding("latin1") })) row(line.split("\t"));
}
if (!existsSync(CACHE)) {
  const photos = {};
  await read("gridimage_base", ([id, , , title, , , , , , lat, lon]) => { if (lat > BOX[0] && lat < BOX[2] && lon > BOX[1] && lon < BOX[3]) photos[id] = { at: [+lat, +lon], text: title }; });
  // The subject's place is exact to 10 m or better when it was given with 8 figures or more.
  await read("gridimage_geo", ([id, , , figures]) => { if (photos[id]) photos[id].figures = +figures; });
  await read("gridimage_text", ([id, , words, tags]) => { if (photos[id]) photos[id].text += `. ${words} ${(tags ?? "").replaceAll("?", " ; ")}`; });
  writeFileSync(CACHE, JSON.stringify(photos));
}
const photos = JSON.parse(readFileSync(CACHE, "utf8"));

const STONE = "(?:sandstone|stone|ashlar)", RED = new RegExp(`\\bred[- ](?:coloured )?${STONE}`, "i"), PALE = new RegExp(`\\b(?:blonde?|honey|cream|yellow|buff|pale)[- ](?:coloured )?${STONE}`, "i");
/** What a colored stone may belong to that isn't a building, and what isn't there anymore. */
const OTHER = /\b(gates?|gate ?piers?|gateway|wall|bridge|viaduct|aqueduct|tunnel|portal|parapets?|pillars?|fountain|statue|sculpture|memorial|monument|cross|bandstand|kerbs?|steps|interior|inside|ruins?|plaque|headstone|cemetery|necropolis)\b/i, GONE = /\b(pulled down|demolish\w*|demolition|before (?:it|they) (?:was|were)|stood here|used to stand|site of|replaced|cleared)\b/i;
const NEW = /\b(new|newer|modern|recent|refurbished as|19[3-9]\ds?|20[0-2]\ds?|post-?war|council|high[- ]rise|tower block|flats built)\b/i;

/** The stone in a photo and whether its caption says so, or null. */
function stoneOf({ text, figures }) {
  if (!(figures >= 8) || GONE.test(text)) return null;
  const red = RED.exec(text), pale = PALE.exec(text);
  if (red && pale) return null; // Which is where, nobody can tell.
  if (red || pale) return OTHER.test(text.slice(Math.max(0, (red ?? pale).index - 40), (red ?? pale).index + 60)) ? null : [red ? "red" : "blond", true];
  const old = /\btenements?\b/i.test(text), year = [...text.matchAll(/\b(1[78]\d\d|190\d|191\d)\b/g)].map((m) => +m[1])[0];
  if (!old || year >= RED_FROM || (NEW.test(text) && !(year < RED_FROM))) return null;
  return ["blond", false];
}

const buildings = {}, count = {};
for (const [id, photo] of Object.entries(photos)) {
  const got = stoneOf(photo);
  if (!got) continue;
  // Several photos often show one building, and it should count once.
  const near = ([lat, lon]) => Math.hypot((lat - photo.at[0]) * 111320, (lon - photo.at[1]) * 62500) < 25;
  if (Object.values(buildings).some(([stone, sure, [at]]) => stone === got[0] && sure === got[1] && near(at))) continue;
  buildings[id] = [...got, [photo.at.map((v) => +v.toFixed(5))]];
  const kind = `${got[0]}, ${got[1] ? "said" : "likely"}`;
  count[kind] = (count[kind] ?? 0) + 1;
}
const lines = Object.entries(buildings).map(([id, b]) => `    ${JSON.stringify(id)}: ${JSON.stringify(b)}`);
writeFileSync(`${root}packages/opencities/src/builder/cities/gb-glasgow-stone.json`, `{\n  "about": "Made by site/scripts/art/glasgow-stone.mjs from the captions of photos on Geograph, © Copyright Geograph Project, CC BY-SA 2.0. Each is the number of a photo, as in https://www.geograph.org.uk/photo/250472, with the stone it shows, whether the caption names the color (true) or only shows an old tenement (false), and where that is.",\n  "license": "CC-BY-SA-2.0",\n  "buildings": {\n${lines.join(",\n")}\n  }\n}\n`);
console.log(count);
