import { getBytes } from "../net.mjs";
import { shapeOf } from "../plants.mjs";

const LIST = "https://data.london.gov.uk/download/2r45m/e62a6a1f-390d-4193-ae32-3aabd9846f36/Borough_tree_list_2025Nov.csv";

/** The cells of one line of a CSV file, where a cell with a comma stands in quotes. */
const cells = (line) => (line.includes('"') ? [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1]?.replaceAll('""', '"') ?? m[2]) : line.split(","));

/** Meters from the councils' own notes, which say "12 m", "10 to 15 m", "<5 m" or "Not recorded". */
export function metersIn(note) {
  const n = (/^\s*[<>]?[\d.]+(\s*to\s*[\d.]+)?\s*m\s*$/.test(note ?? "") ? note.match(/[\d.]+/g) : []).map(Number), m = n.reduce((s, v) => s + v, 0) / n.length;
  return m > 0 && m <= 45 ? (note.includes("<") ? m * 0.7 : m) : null;
}

// London. The map has 96,000 trees here, and the councils' lists nearly three times as many, most with a height. Only the first 40,000 on the map were drawn, and hardly any of those stood in the center.
export default {
  box: [51.28, -0.52, 51.7, 0.34], mostTrees: 150000,
  trees: {
    source: { name: "Greater London Authority and GiGL, London Public Realm Trees, November 2025", license: "Open Government Licence v3.0", url: "https://data.london.gov.uk/dataset/london-public-realm-trees-2r45m", used: "Positions, heights and species of trees on streets and in parks" },
    /** `guess` marks a tree without a height of its own, which gets the middle one of its genus here. */
    async read([s, w, n, e]) {
      const [head, ...lines] = (await getBytes(LIST, { timeout: 900_000 })).toString("utf8").replace(/^\uFEFF/, "").split(/\r?\n/), at = Object.fromEntries(head.split(",").map((k, i) => [k, i])), out = [], known = new Map();
      for (const line of lines) {
        const c = cells(line), lat = Number(c[at.lat]), lon = Number(c[at.lon]);
        if (!(lat > s && lat < n && lon > w && lon < e)) continue;
        const m = metersIn(c[at.height_m]), genus = c[at.taxon_genus];
        if (m) (known.get(genus) ?? known.set(genus, []).get(genus)).push(m);
        out.push({ lat, lon, tall: m, genus, shape: shapeOf([c[at.taxon_species], genus].find((name) => name && name !== "NA")) });
      }
      const usual = new Map([...known].filter(([, l]) => l.length >= 20).map(([g, l]) => [g, l.sort((a, b) => a - b)[l.length >> 1]]));
      return out.map((t) => ({ ...t, tall: Math.min(35, Math.max(3, t.tall ?? usual.get(t.genus) ?? 8)), ...(!t.tall && { guess: true }) }));
    },
  },
};
