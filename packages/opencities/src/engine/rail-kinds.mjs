// What the tracks of the world's railways look like. Every place uses this one list, so a new city gets the right tracks by itself.
// The map says how far apart the rails are and how the trains get their power. Only what it doesn't say is written down here.

/** @typedef {{ kind: string, gauge?: number, second?: number, power?: "wire" | "rail" | "rails", fast?: boolean, rack?: boolean, sort?: string }} System What `rails.json` keeps of a track, from the map: its kind, the millimeters between its rails, a second gauge on the same ties, where the power comes from, and whether trains run at high speed or climb on a rack. `sort` is one of `SORTS`. */

/** Railways whose tracks are special in a way that the map doesn't say, by country and by the names of the line and its operator. The first that fits counts.
 *  - `tires`: trains on rubber tires, with a flat way for them on both sides of the rails. Sapporo has no rails. https://en.wikipedia.org/wiki/Rubber-tyred_metro
 *  - `val`: a light automatic railway that runs only on tires, without rails of steel. Most others are known by their gauge.
 *  - `plate`: a linear motor pulls on a metal plate between the rails. https://en.wikipedia.org/wiki/Linear_motor
 *  - `ballast`: rails on stones where the rest of the country's fast lines have concrete. https://ledicoferroviaire.mediarail.be/?p=15006
 *  - `wood`: a metro older than concrete ties, with nothing but its ties over the steel of its bridges. `open` is the same, and the rail that feeds its trains has no cover.
 *  - `concrete`: ties of concrete in a country where most are wood. https://www.bart.gov/news/articles/2018/news20180924
 *  @type {[sort: string, country: string, names: RegExp][]} */
export const SORTS = [
  ["tires", "fr", /M[ée]tro (1|4|6|11|14)\b.*RATP$|TCL.*\b(Ligne|M[ée]tro) [ABD]\b|\b(Ligne|M[ée]tro) [ABD]\b.*TCL|M[ée]tro.*(RTM|Marseille)|Marseille.*M[ée]tro/i],
  ["tires", "ca", /Soci[ée]t[ée] de transport de Montr[ée]al|\bSTM\b/],
  ["tires", "mx", /^(?!.*L[íi]nea (12|A)\b).*Sistema de Transporte Colectivo/i],
  ["tires", "cl", /L[íi]nea [125]\b.*Metro/i],
  ["tires", "ch", /\bm2\b/i],
  ["tires", "jp", /札幌市/],
  ["val", "jp", /ゆりかもめ|ポートライナー|六甲ライナー|舎人ライナー|ニュートラム|新交通|シーサイドライン/],
  ["plate", "ca", /(Expo|Millennium) Line|British Columbia Rapid Transit/i],
  ["plate", "us", /AirTrain JFK|Detroit People Mover/i],
  ["plate", "my", /Kelana Jaya/i],
  ["plate", "kr", /에버라인|EverLine/i],
  ["plate", "cn", /首都机场线|机场快轨|广州地铁[456]号线/],
  ["plate", "jp", /大江戸線|グリーンライン|七隈線|海岸線|長堀鶴見緑地線|今里筋線|仙台市地下鉄東西線/],
  ["ballast", "jp", /東海道新幹線/],
  ["wood", "us", /New York City Transit/],
  ["open", "us", /Chicago Transit Authority/],
  ["concrete", "us", /\bBART\b|Bay Area Rapid Transit/i],
];
/** Rails of these widths carry the light automatic metros of Lille, Toulouse, Rennes and Turin, which run on tires. */
const VAL = [1620, 1880, 2060, 2080];
/** Countries whose lines for high speed lie on concrete. */
const FAST_ON_SLABS = ["cn", "jp", "tw"];
/** Countries whose metros on bridges are new enough to have their rails right on the concrete. Older ones have stones, or ties over an open steel bridge. */
const DECKS = ["ae", "bd", "ca", "cl", "cn", "hk", "id", "in", "jp", "kr", "my", "pa", "ph", "qa", "sa", "sg", "th", "tw", "vn"];
/** Where most ties are wood, except under wires and on metros and light rail. https://www.rta.org/faq/ */
const WOODEN = ["ca", "us"];
/** Where the rail that feeds the trains lies open, without a cover over it. */
const BARE = ["fr", "gb"];

const number = (v) => { const n = Number.parseInt(v ?? "", 10); return n >= 300 && n <= 2200 ? n : undefined; };
/** What the map says about a track, as `rails.json` keeps it. @param {Record<string, string>} tags @param {string} country @returns {System} */
export function systemOf(tags, country) {
  const names = [tags.network, tags.name, tags.ref, tags.operator].filter(Boolean).join(" "), [gauge, second] = String(tags.gauge ?? "").split(/[;,]/).map(number).filter(Boolean).sort((a, b) => b - a), e = tags.electrified ?? "";
  const metro = tags.railway === "subway" || tags.railway === "light_rail", sort = VAL.includes(gauge) ? "val" : SORTS.find(([s, c, r]) => c === country && r.test(names) && (metro || s === "ballast"))?.[0];
  return { kind: tags.railway, ...(gauge && { gauge }), ...(second && second !== gauge && { second }), ...(/contact_line|^yes$/.test(e) ? { power: "wire" } : /4th_rail/.test(e) ? { power: "rails" } : /rail/.test(e) ? { power: "rail" } : {}), ...(tags.highspeed === "yes" && { fast: true }), ...(tags.rack && tags.rack !== "no" && { rack: true }), ...(sort && { sort }) };
}

/** What the rails lie on. The numbers are for the shader. */
export const BEDS = { wood: 0, concrete: 1, slab: 2, street: 3, open: 4 };
/** @typedef {{ half: number, inner: number, bed: number, tie: number, every: number, third: 0 | 1 | 2, middle: 0 | 1 | 2 | 3, tires: 0 | 1 | 2 }} Look How a track is drawn, in meters. `half` is from its middle to the inner edge of a rail, and `inner` from its middle to that of a second gauge. `tie` is half the length of a tie, and `every` how far apart they are. `third` is the rail beside the track that feeds the trains: 1 with a cover, 2 without. `middle` is what lies between the rails: 1 a rack, 2 a plate, 3 a rail. `tires` is 1 for ways for tires beside the rails, and 2 for ways without rails. */
/** How a track is drawn, from what `rails.json` keeps of it. A track that nothing is known about has the usual gauge, and its country's ties.
 *  @param {System | undefined} system @param {string} country @param {{ bridge?: boolean, street?: boolean }} [where] @returns {Look} */
export function trackLook(system, country, { bridge = false, street = false } = {}) {
  const { kind = "rail", gauge = 1435, second, power, fast, rack, sort } = system ?? {}, metro = kind === "subway" || kind === "light_rail", old = sort === "wood" || sort === "open", tires = sort === "val" ? 2 : sort === "tires" ? 1 : 0;
  const slab = (fast && sort !== "ballast" && FAST_ON_SLABS.includes(country)) || tires === 2 || (bridge && (sort === "plate" || sort === "concrete" || (metro && !old && DECKS.includes(country))));
  const wood = old || (kind === "narrow_gauge" && !power) || (WOODEN.includes(country) && !metro && power !== "wire");
  const bed = street ? BEDS.street : slab ? BEDS.slab : old && bridge ? BEDS.open : wood ? BEDS.wood : BEDS.concrete;
  const third = street || tires || !power || power === "wire" ? 0 : sort === "open" || BARE.includes(country) ? 2 : 1;
  return { half: gauge / 2000, inner: second ? second / 1000 - gauge / 2000 : 0, bed, tie: gauge < 800 ? 0.75 : gauge < 1200 ? 1.02 : gauge < 1500 ? 1.28 : 1.35, every: wood ? 0.53 : 0.6, third, middle: street ? 0 : rack ? 1 : sort === "plate" ? 2 : power === "rails" && country === "gb" ? 3 : 0, tires };
}
