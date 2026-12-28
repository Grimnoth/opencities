// Makes the list of the world's cities that people can ask for, in site/assets/cities. From Natural Earth, which is in the public domain,
// and from Wikidata (CC0): the large cities and capitals that Natural Earth lacks, their other names, and names that Natural Earth has wrong.
// Run it only to update the list: node site/scripts/world-cities.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LANGUAGES } from "../../packages/opencities/src/builder/languages.mjs";
import { getJson } from "../../packages/opencities/src/builder/net.mjs";
import { plain } from "../src/lib/brand.ts";
import { isTown } from "./town-kinds.mjs";

const FROM = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_populated_places.geojson", to = new URL("../assets/cities/", import.meta.url);
/** Cities with more than 500,000 people and capitals that Natural Earth doesn't have, by their number at Wikidata. */
const MORE = readFileSync(new URL("more-cities.txt", import.meta.url), "utf8").trim().split(/\s+/);
/** Well-known towns that Natural Earth doesn't have: 5,000 people or more, and an article in at least 60 Wikipedias when the list was made, or added by hand, such as Whistler. */
const TOWNS = readFileSync(new URL("more-towns.txt", import.meta.url), "utf8").trim().split(/\s+/), NEW = [...MORE, ...TOWNS];
/** Cities that have a village's, a state's or an old name in Natural Earth, such as "Pochinki" for Cuttack. Their names come from Wikidata. */
const WRONG = new Set("Q71323 Q200805 Q273014 Q223587 Q207324 Q1023116 Q193802 Q675568 Q580649 Q40194 Q366010 Q2162128 Q1520 Q61089".split(" "));
/** A second entry for Mazatlán with the number of a village, and two places that everybody has left: Chuquicamata and Matochkin Shar. */
const OUT = new Set(["Q3311957", "Q55342984", "Q3851905"]);
/** Letters that people without them on their keyboard type as others: Tromsø, Łódź. */
const typedAs = (n) => n.replace(/[øØłŁđĐıİßæÆ]/g, (x) => ({ ø: "o", Ø: "O", ł: "l", Ł: "L", đ: "d", Đ: "D", ı: "i", İ: "I", ß: "ss", æ: "ae", Æ: "Ae" })[x]);
/** From this size on, a city is found by its other names too. */
const LARGE = 500_000;

const all = (await getJson(FROM)).features.map((f) => f.properties).filter((p) => /^Q\d+$/.test(p.WIKIDATAID ?? "") && !OUT.has(p.WIKIDATAID) && !/station|historic/i.test(p.FEATURECLA)).sort((a, b) => b.POP_MAX - a.POP_MAX), seen = new Set();
const cities = all.filter((p) => !seen.has(p.WIKIDATAID) && seen.add(p.WIKIDATAID)).map((p) => ({
  id: p.WIKIDATAID, name: p.NAME_EN || p.NAME, region: /\?/.test(p.ADM1NAME ?? "") ? "" : p.ADM1NAME ?? "", country: /^[A-Z]{2}$/.test(p.ISO_A2) ? p.ISO_A2 : "", at: [p.LATITUDE, p.LONGITUDE], people: p.POP_MAX, large: p.POP_MAX >= LARGE || /^Admin-0 capital/.test(p.FEATURECLA),
  names: Object.fromEntries(LANGUAGES.map((l) => [l, p[`NAME_${l.toUpperCase()}`]]).filter(([, n]) => n)), also: [p.NAME, ...(p.NAMEALT ?? "").split("|")],
}));

const SPEAKS = { zh: ["zh-hans", "zh-cn", "zh"], pt: ["pt-br", "pt"] };
/** What Wikidata says about some things, 50 at a time. One request after the other, because it turns away those who ask for much at once. */
async function ask(ids, props) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) Object.assign(out, (await getJson(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props, languages: ["en", "mul", ...LANGUAGES.flatMap((l) => SPEAKS[l] ?? l)].join("|"), format: "json" })}`)).entities);
  return out;
}
const said = (e, languages) => languages.map((l) => e.labels?.[l]?.value).find(Boolean), english = (e) => said(e, ["en", "mul"]);
const value = (e, key) => { const c = (e.claims?.[key] ?? []).filter((x) => x.rank !== "deprecated" && x.mainsnak.datavalue && !x.qualifiers?.P582 /* It has ended, such as a former country. */); return (c.find((x) => x.rank === "preferred") ?? c.at(-1))?.mainsnak.datavalue.value; };

const listed = new Set(cities.map((c) => c.id)), twice = NEW.filter((id, i) => listed.has(id) || NEW.indexOf(id) !== i);
if (twice.length) throw new Error(`Natural Earth has these already: ${twice.join(" ")}`);
const added = await ask(NEW, "labels|aliases|claims");
// A list from Wikidata can bring in a camp, a ruin or a whole region, so everything new must be a town by its kind.
const kindsOf = (e) => (e.claims?.P31 ?? []).filter((c) => c.rank !== "deprecated" && c.mainsnak.datavalue && !c.qualifiers?.P582).map((c) => c.mainsnak.datavalue.value.id), kinds = await ask([...new Set(NEW.flatMap((id) => kindsOf(added[id])))], "labels");
const wrong = NEW.filter((id) => !isTown(kindsOf(added[id]).map((k) => english(kinds[k]) ?? "")));
if (wrong.length) throw new Error(`Not towns, so take them out: ${wrong.map((id) => `${id} (${english(added[id])})`).join(", ")}`);
const around = await ask([...new Set(Object.values(added).flatMap((e) => [value(e, "P131")?.id, value(e, "P17")?.id]).filter(Boolean))], "labels|claims");
for (const id of NEW) {
  const e = added[id], at = value(e, "P625"), name = english(e)?.replace(/ Municipality$/, ""), town = !MORE.includes(id);
  if (!name || !at) throw new Error(`Wikidata has no name or no place for ${id}`);
  const region = around[value(e, "P131")?.id], land = around[value(e, "P17")?.id];
  cities.push({ id, name, region: (region !== land && region && english(region)) || "", country: (land && value(land, "P297")) ?? (/^(Q55|Q29999)$/.test(value(e, "P17")?.id) ? "NL" : ""), at: [at.latitude, at.longitude], people: Number(value(e, "P1082")?.amount ?? 0), large: !town, town, names: {}, also: [] });
}
cities.sort((a, b) => b.people - a.people);

const large = cities.filter((c) => c.large || c.town || WRONG.has(c.id)), known = await ask(large.map((c) => c.id), "labels|aliases");
for (const c of large) {
  const e = known[c.id];
  if (!e || !english(e)) continue;
  if (WRONG.has(c.id)) Object.assign(c, { name: english(e), names: {} });
  for (const l of LANGUAGES) c.names[l] ??= said(e, SPEAKS[l] ?? [l]);
  // Towns are found by their name in every language, but not by every other name, so the list stays small.
  if (!c.town) c.also.push(english(e), c.name.replace(/ (City|District)$/, ""), ...(e.aliases?.en ?? []).map((a) => a.value), ...(e.aliases?.mul ?? []).map((a) => a.value));
}

mkdirSync(to, { recursive: true });
// Names in other languages often end with a country or a province, such as "Nokia, Phần Lan". We never show a country, so only the town stays.
for (const c of cities) for (const l of LANGUAGES) if (c.names[l] && c.names[l] !== c.name) c.names[l] = c.names[l].replace(/\s*[,،、，(（].*$|(?<=\S)- .*$|-भूटान$/u, "").trim() || undefined;
// Somebody added a crude word to this name at Wikidata.
const rude = cities.find((c) => c.id === "Q2584195"); if (rude) rude.names.es = "Villa Constitución";
// In Spanish, Wikidata calls Caibarién by the name of the town beside it, Placetas.
const beside = cities.find((c) => c.id === "Q289328"); if (beside) delete beside.names.es;
// One city on each line: its number at Wikidata, name, region, country and where it is. The largest come first.
const file = (name, lines) => writeFileSync(new URL(`${name}.json`, to), `[\n${lines.map((l) => JSON.stringify(l)).join(",\n")}\n]\n`);
file("en", cities.map((c) => [c.id, c.name, c.region, c.country, ...c.at.map((x) => +x.toFixed(2))]));
// In other languages only the names that differ.
for (const l of LANGUAGES) file(l, cities.flatMap((c) => (c.names[l] && c.names[l] !== c.name ? [[c.id, c.names[l]]] : [])));
// Other names that people may type, such as Bombay. Only ones that read as names, and each once.
file("also", cities.flatMap((c) => {
  const has = new Set([plain(c.name)]), more = [typedAs(c.name), ...c.also].filter((n) => { const p = plain(n ?? ""); return p.length > 2 && n.length < 40 && !/[,()]/.test(n) && !has.has(p) && has.add(p); });
  return more.length ? [[c.id, ...more]] : [];
}));
console.log(`${cities.length} cities, ${NEW.length} of them from Wikidata`);
