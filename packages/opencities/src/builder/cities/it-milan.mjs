import { tiers, tooTall } from "../lazio.mjs";
import { DBGT, fileFrom, lombardBuildings, lombardGround, newerThan } from "../lombardy.mjs";
import { speciesShape } from "../plants.mjs";

/** The city's own list, with the measured height and the species of every tree it looks after. */
export function treesIn(csv, [south, west, north, east]) {
  // Quoted fields can hold commas.
  const fields = (line) => Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g), (m) => (m[1] ?? m[2] ?? "").trim());
  const [head, ...lines] = csv.replace(/^\uFEFF/, "").trim().split(/\r?\n/), columns = fields(head), at = ["genere", "specie", "varieta", "h_m", "LONG_X_4326", "LAT_Y_4326"].map((k) => columns.indexOf(k));
  if (Math.min(...at) < 0) throw new Error("Missing columns in Milan's list of trees");
  return lines.flatMap((l) => {
    const row = fields(l), [genus, species, variety, tall, lon, lat] = at.map((i) => row[i] ?? ""), x = Number(lon), y = Number(lat), m = Number(tall);
    // A tree without a height, or with an impossible one, is as tall as most in the list.
    return y > south && y < north && x > west && x < east ? [{ lat: y, lon: x, tall: m >= 1.5 && m <= 40 ? m : 9, shape: speciesShape([genus, species, variety].filter(Boolean).join(" ")) }] : [];
  });
}

// Milan. The region's heights stop at the gutter, so `roof` puts a typical one on top where its survey saw slopes, and the panel never shows the total.
export default {
  box: [45.38, 9.04, 45.56, 9.32], ...lombardBuildings(), sections: tiers, doubt: newerThan(2020), wrong: tooTall, ground: lombardGround, whole: true,
  source: { ...DBGT, used: "Ground heights, heights of buildings that the map has no height for, up to the gutter, which roofs slope, and the tiers of tall buildings" },
  mostTrees: 90000,
  trees: {
    neat: true, source: { name: "Comune di Milano, Territorio: localizzazione degli alberi (March 31, 2026), edited by OpenCities", license: "CC BY 4.0", url: "https://dati.comune.milano.it/dataset/ds2484_infogeo_alberi_localizzazione", used: "Positions, heights and species of trees" },
    read: async (box) => treesIn(await fileFrom("https://dati.comune.milano.it", "ds2484_infogeo_alberi_localizzazione", "csv"), box),
  },
};
