// Buildings and trees that the city of Buenos Aires publishes at data.buenosaires.gob.ar, under CC BY 2.5 AR.
// Every building is cut into volumes with a flat top. The file is from January 2021. Nine in ten heights are the number of floors times 2.8 m, and the others were measured in aerial photos.
import { METERS } from "./geo.mjs";
import { readShapes, readTable } from "./lazio.mjs";
import { getBytes } from "./net.mjs";
import { speciesShape } from "./plants.mjs";
import { filesIn } from "./poland.mjs";

const FILES = "https://cdn.buenosaires.gob.ar/datosabiertos/datasets", SLOW = 1_800_000;
const LICENSE = "CC BY 2.5 AR";
export const VOLUMES = { name: "Gobierno de la Ciudad de Buenos Aires, Tejido Urbano (2021), edited by OpenCities", license: LICENSE, url: "https://data.buenosaires.gob.ar/dataset/tejido-urbano" };
export const TREES = { name: "Gobierno de la Ciudad de Buenos Aires, Arbolado público lineal (2017-2018) and Arbolado en espacios verdes, edited by OpenCities", license: LICENSE, url: "https://data.buenosaires.gob.ar/dataset/arbolado-publico-lineal" };

/** No tower in the city is taller. Two rows are typing mistakes: a home in Barracas of 830 m, and one of 280 m. */
const TALLEST = 240;
/** What the city wrote for each floor, and what a floor really takes: the middle of 783 buildings that have a height on OpenStreetMap too, read December 28, 2026. */
const WROTE = 2.8, FLOOR = 3.05;
/** A smaller volume is a shed or a water tank, in square meters. */
const HOME = 25;
const within = ([s, w, n, e], more = 0) => ([lon, lat]) => lat > s - more && lat < n + more && lon > w - more && lon < e + more;
/** Twice the size of a ring. In a shapefile an outside runs clockwise, which makes it negative, and a courtyard the other way. */
const turn = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0);

/** Every volume that starts in a box of [south, west, north, east]: its height in meters, whether that comes from a count of floors, its outline and courtyards, and the parcel it stands on. */
export function volumesIn(shp, dbf, box) {
  const field = readTable(dbf), out = [];
  for (const [row, rings] of readShapes(shp, within(box, 0.002))) {
    const m = Number(field(row, "altura"));
    if (!(m >= 2 && m <= TALLEST)) continue;
    const home = field(row, "smp"), floors = Math.round(m / WROTE), counted = Math.abs(m - floors * WROTE) < 0.05, up = Math.round((counted ? floors * FLOOR : m) * 10) / 10;
    let own;
    for (const closed of rings) {
      const ring = closed.slice(0, -1), size = turn(ring);
      if (ring.length < 3) continue;
      if (size > 0 && own) { own.holes.push(ring); continue; }
      const meters = (Math.abs(size) / 2) * METERS ** 2 * Math.cos((ring[0][1] * Math.PI) / 180);
      out.push((own = { m: up, counted, ring, holes: [], home, main: meters >= HOME }));
    }
  }
  return out;
}

/** The volumes of the city's own file inside a box. It is 169 MB, from a slow server, and is kept once it is here. */
export async function buenosAiresVolumes(box, say = () => {}) {
  say("Reading building heights from the city of Buenos Aires, 169 MB...");
  const files = filesIn(await getBytes(`${FILES}/secretaria-de-desarrollo-urbano/tejido-urbano/tejido.zip`, { timeout: SLOW }));
  const open = (end) => files.find((f) => f.name.endsWith(end)).read();
  return volumesIn(open(".shp"), open(".dbf"), box);
}

const fieldsOf = (line) => Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g), (m) => m[1] ?? m[2]);
/** What a street tree gets when nobody wrote down a height that can be right. */
const USUAL_TALL = 8;
/** The trees of one of the city's lists inside a box. `columns` says what this list calls the longitude, latitude, name and height. */
export function treesIn(csv, columns, box) {
  const [head, ...lines] = csv.trim().split(/\r?\n/), names = fieldsOf(head.replace(/^﻿/, "")), here = within(box), out = [];
  const [lon, lat, name, tall] = ["lon", "lat", "name", "tall"].map((k) => names.indexOf(columns[k]));
  if (Math.min(lon, lat, name, tall) < 0) throw new Error("Missing columns in the city's list of trees");
  for (const line of lines) {
    const row = fieldsOf(line), at = [Number(row[lon]), Number(row[lat])], m = Number(row[tall]);
    if (here(at)) out.push({ lon: at[0], lat: at[1], tall: m >= 2 && m <= 35 ? m : USUAL_TALL, shape: speciesShape(row[name]) });
  }
  return out;
}

/** The trees along the streets and in the parks and squares. */
export async function buenosAiresTrees(box) {
  const read = async (path) => (await getBytes(`${FILES}/${path}`, { timeout: SLOW })).toString("utf8");
  return [
    ...treesIn(await read("atencion-ciudadana/arbolado-publico-lineal/arbolado-publico-lineal-2017-2018.csv"), { lon: "long", lat: "lat", name: "nombre_cientifico", tall: "altura_arbol" }, box),
    ...treesIn(await read("ministerio-de-espacio-publico-e-higiene-urbana/arbolado-espacios-verdes/arbolado-en-espacios-verdes.csv"), { lon: "long", lat: "lat", name: "nombre_cie", tall: "altura_tot" }, box),
  ];
}
