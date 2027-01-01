// Checks every place, building and business before a pull request. The same checks run on GitHub.
import { SORTS } from "./engine/rail-kinds.mjs";
import { checkRegions, checkWoods, regionOf, unnamedIn } from "./builder/woods.mjs";
import { trianglesOf } from "./engine/heavy.ts";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { blockedRoads } from "./builder/blocked.mjs";
import { area, inside, METERS, project } from "./builder/geo.mjs";
import { KINDS as FURNITURE, mayFill, PAINTS } from "./builder/furniture.mjs";
import { latin, signPlace, signStyle, twoLines } from "./builder/signs.mjs";
import { addSites } from "./builder/sites.mjs";
import { motorLanes } from "./engine/traffic.ts";
import { airportPaving } from "./builder/pavement.mjs";
import { OSM, RUNWAYS } from "./builder/airports.mjs";
import { groundOf } from "./engine/hills.ts";
import { ROOF } from "./engine/parts.ts";
import { systemsIn } from "./builder/stations.mjs";
import { checkPlants, plantOf } from "./builder/plants.mjs";
import { BUSY } from "./builder/roads.mjs";
import { LANGUAGES } from "./builder/languages.mjs";
import { NORTHMOST } from "./engine/grid.ts";
import { EDGES } from "./engine/pit.ts";
import { onFloor } from "./engine/room.ts";
import { fingerprint } from "./engine/road-facts.ts";
import { checkFences } from "./builder/fences.mjs";
import { checkPower } from "./builder/power.mjs";
import { checkLayers, dueLayers, NOTED } from "./builder/layers.mjs";
import { KINDS as PLANTS, LIMITS as SIZES, TALL, unpack, WILDS } from "./engine/garden-kinds.mjs";
import { FLOORS, MOST as WATER, SIZES as POOL } from "./engine/pool-kinds.mjs";
import { isArea, KINDS as PIERS, WIDE as PIER_WIDE } from "./engine/pier-kinds.mjs";
import { STYLES } from "./engine/styles.ts";
import { checkHouses, checkYears } from "./houses.mjs";
import { recordsOf } from "./builder/years-file.mjs";
import { checkOtherStyles, checkStyle, checkStyleName } from "./look.mjs";
import { FROM as PATHS_FROM, KINDS as FOOTPATHS, WIDE as PATH_WIDE } from "./engine/footpath-kinds.mjs";
import { FROM as STAIRS_FROM, KINDS as STAIRS, WIDE } from "./engine/stair-kinds.mjs";
import { KINDS as BOXES, postOf } from "./engine/postbox-kinds.mjs";
import { nameOnly, phoneIn } from "./private.mjs";
import { checkWithin, placesIn } from "./within.mjs";
import { CLOSED } from "./sources.mjs";
import { inOrder } from "./side-by-side.mjs";
import { adviseOn, allChangedSince, asBefore, baseOf, before, changedSince, checkContribution, citesWiki, OWNERS, placesTouched } from "./changed.mjs";

const MB = 1024 * 1024, HEX = /^#[0-9a-f]{6}$/i, DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[nwr]\d+$/, NAME = /^[a-z0-9-]+$/;
const FACTS = ["height", "floors", "year", "architect", "style", "use", "address", "material", "renovated"];
const BUSINESS = ["id", "name", "category", "at", "building", "address", "website", "hours", "source", "checked", "by"];
const FILES = /^(place\.json|scene\.json|facts\.json|street\.json|furniture\.json|signs\.json|road-facts\.json|about\.json|border\.json|sights\.json|christmas\.json|rails\.json|lifts\.json|postboxes\.json|gardens\.json|pools\.json|windowless\.json|stairs\.json|fences\.json|power\.json|solar\.json|piers\.json|ports\.json|footpaths\.json|style\.json|houses\.json|years\.json|lights\.json|lights-[a-z]+(-small)?\.webp|trees\.bin|(near|mid|far|beyond)(-small)?\.webp|preview\.jpg|preview-small\.webp)$/;

// A place's page is the last part of its id, so /boston for us/boston. These belong to the site's own pages. `site/src/lib/language.ts` has the same names, and the tests compare them.
export const TAKEN = ["about", "api", "avatars", "badges", "brand", "certificates", "contribute", "contributors", "dev", "drive", "explore", "music", "passport", "places", "privacy", "share", "shared-map", "tours", "use", "viewer", "wish"];
/** Whether a place's address is its own, and it names no country as its region. */
export function checkAddress(place, others) {
  const said = [], slug = `${place.id}`.split("/").at(-1), twin = others.find((o) => o !== place.id && o.split("/").at(-1) === slug);
  // Two letters would look like a language, such as /fr.
  if (!/^[a-z][a-z0-9-]{2,}$/.test(slug)) said.push(`its address /${slug} needs at least three characters, starting with a letter. Use a longer name with "--name"`);
  if (TAKEN.includes(slug)) said.push(`its address /${slug} is a page of the site. Add the state or province to its folder's name`);
  if (twin) said.push(`its address /${slug} belongs to ${twin}. Add the state or province to this folder's name, such as portland-maine`);
  if (place.region && place.region === place.country) said.push("\"region\" must be a state or province, or null. The site never shows a country");
  return said;
}

const link = (v, what) => {
  let u;
  try { u = new URL(v); } catch { return `${what} must be a full web address`; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return `${what} must be a web address`;
  return CLOSED.test(u.hostname) ? `${what} can't be ${u.hostname}. Use the official website or an open source instead` : null;
};
const day = (v) => (DAY.test(v ?? "") && !Number.isNaN(Date.parse(v)) && Date.parse(v) <= Date.now() + 864e5 ? null : "needs a \"checked\" date such as 2026-12-23, not in the future");
/** Which end of a season isn't a real day such as "03-22". */
const noDay = (s) => ["from", "to"].filter((k) => !/^\d\d-\d\d$/.test(s?.[k] ?? "") || Number.isNaN(Date.parse(`2024-${s[k]}`)) || new Date(`2024-${s[k]}`).getUTCDate() !== Number(s[k].slice(3)));
/** What is wrong with the days a place's cherry trees flower. */
export const checkBlossoms = (b) => [
  ...(b?.tree === undefined || ["cherry", "jacaranda", "ipe"].includes(b.tree) ? [] : ['"blossoms" needs a "tree" that flowers on the map: "cherry", "jacaranda" or "ipe"']),
  ...noDay(b).map((k) => `"blossoms" needs "${k}", a day such as "03-22"`),
  ...[link(b?.source, "the source of \"blossoms\""), day(b?.checked) && `"blossoms" ${day(b?.checked)}`].filter(Boolean),
];
const ROCKS = ["granite", "domes", "tuff", "beds", "karst", "caldera"];
/** What is wrong with the kind of rock that a place's mountains are made of. */
export const checkRock = (r) => [
  ...(ROCKS.includes(r?.kind) ? [] : [`"rock" needs a "kind": ${ROCKS.join(", ")}`]),
  ...(r?.color === undefined || /^#[0-9a-f]{6}$/i.test(r.color) ? [] : ['the "color" of "rock" must look like "#a4694f"']),
  ...(r?.open === undefined || Number.isFinite(r.open) ? [] : ['"open" of "rock" must be a height in meters']),
  ...[link(r?.source, "the source of \"rock\""), day(r?.checked) && `"rock" ${day(r?.checked)}`].filter(Boolean),
];
const spot = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180;
/** What is wrong with the trees a place is known for. */
export const checkFamousTrees = (list) => (!Array.isArray(list) || !list.length ? ['"famousTrees" must be a list of trees'] : list.flatMap((t, i) => {
  const what = `famous tree ${i + 1}`, spots = (v, least) => Array.isArray(v) && v.length >= least && v.every(spot), over = (v, most) => v !== undefined && !(Number.isFinite(v) && v > 0 && v <= most);
  return [
    t?.listed !== true && !plantOf(t?.species) && `${what} needs a "species" that the catalog of plants knows, or "listed": true for every tree on the city's own list`,
    !(Array.isArray(t?.streets) && t.streets.length && t.streets.every((n) => typeof n === "string" && n)) && !spots(t?.parks, 1) && !(Array.isArray(t?.walks) && t.walks.length && t.walks.every((w) => spots(w?.line, 2) && (w.wide === undefined || (w.wide > 0 && w.wide <= 1000)))) && `${what} needs "streets", a list of names, "walks", each with a "line" of spots and a "wide" in meters, or "parks", a list of spots inside them such as [[35.7147, 139.7738]]`,
    t?.rows !== undefined && ![true, "middle"].includes(t.rows) && `${what} has "rows" that is neither true, for both sides, nor "middle"`,
    t?.rows && !t.streets && !t.walks && `${what} has "rows" but no "streets" or "walks"`,
    t?.only !== undefined && t.only !== true && `${what} has "only" that is not true`,
    t?.between !== undefined && !(spots(t.between, 2) && t.between.length === 2) && `${what} needs two spots in "between"`,
    over(t?.count, 30000) && `${what} has a "count" that is not a number of trees`, over(t?.share, 1) && `${what} has a "share" that is not between 0 and 1`,
    over(t?.apart, 40) && `${what} has an "apart" that is not in meters`, over(t?.tall, 99) && `${what} has a "tall" that is not in meters`,
    link(t?.source, `the source of ${what}`), day(t?.checked) && `${what} ${day(t?.checked)}`,
  ].filter(Boolean);
}));
const text = (v, most) => typeof v === "string" && v.trim().length > 0 && v.length <= most;

/** How far a point is from an outline, or 0 inside it. */
const away = (p, ring) => (inside(p, ring) ? 0 : Math.min(...ring.map((a, i) => {
  const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
})));

export function checkBuilding(b, file, { center, outlines }) {
  const bad = [], say = (m) => m && bad.push(m);
  if (!ID.test(b.id ?? "")) return ["\"id\" must be the building's map id, such as w123456"];
  if (file !== `${b.id}.json`) say(`the file must be named ${b.id}.json`);
  if (!text(b.name, 120)) say("needs a \"name\"");
  if (!text(b.by, 60)) say("needs \"by\", your GitHub username");
  for (const k of Object.keys(b)) if (!["id", "name", "by", "facts", "sections", "shapeSources", "notes"].includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, f] of Object.entries(b.facts ?? {})) {
    if (!FACTS.includes(k)) say(`"${k}" isn't a fact we keep. Use ${FACTS.join(", ")}`);
    if (typeof f?.value !== "number" && !text(f?.value, 200)) say(`${k} needs a "value"`);
    say(link(f?.source, `${k}'s source`));
    if (day(f?.checked)) say(`${k} ${day(f?.checked)}`);
  }
  if (!b.sections?.length && !Object.keys(b.facts ?? {}).length) say("needs at least one fact or one section");
  const home = outlines.get(b.id);
  if (!home) say(`${b.id} isn't a building on this map`);
  if (b.sections && (!Array.isArray(b.sections) || b.sections.length > 2000)) return [...bad, "\"sections\" must be a list of at most 2,000"];
  if (b.notes !== undefined && !text(b.notes, 600)) say("\"notes\" must be text of at most 600 characters");
  if (b.sections?.length && !b.shapeSources?.length) say("needs \"shapeSources\", a list of the pages its shape and colors came from");
  if (b.shapeSources !== undefined && !Array.isArray(b.shapeSources)) say("\"shapeSources\" must be a list");
  else for (const s of b.shapeSources ?? []) say(link(s, "each shape source"));
  // Half meters from the center, like the map, but not rounded.
  const kx = 111320 * Math.cos((center[0] * Math.PI) / 180) * 2;
  (b.sections ?? []).forEach((s, i) => {
    const at = `section ${i + 1}`;
    if (!Array.isArray(s.outline) || s.outline.length < 3 || s.outline.length > 200 || !s.outline.every(spot)) return say(`${at} needs an "outline" of 3 to 200 [latitude, longitude] corners`);
    const ring = s.outline.map(([lat, lon]) => [(lon - center[1]) * kx, (lat - center[0]) * 111320 * 2]);
    if (Math.abs(area(ring)) < 0.02) say(`${at} is smaller than 0.02 square meters`);
    if (home && !ring.every((p) => home.some((h) => away(p, h) <= 30))) say(`${at} sits more than 15 m outside the real building`);
    if (!(s.top > 0 && s.top <= 850)) say(`${at} needs a "top" in meters, up to 850`);
    if (s.base !== undefined && !(s.base >= 0 && s.base < s.top)) say(`${at}'s "base" must be below its top`);
    if (s.roofHeight !== undefined && !(s.roofHeight >= 0 && s.roofHeight <= s.top - (s.base ?? 0))) say(`${at}'s "roofHeight" must fit inside the section`);
    if (s.roof && !["flat", "pointed", "dome", "gable", "slope"].includes(s.roof)) say(`${at}'s roof must be flat, pointed, dome, gable or slope`);
    if (s.windows && !["auto", "separate", "glass", "bands", "none", "lit"].includes(s.windows)) say(`${at}'s windows must be auto, separate, glass, bands, none or lit`);
    if (s.ridge !== undefined && !["long", "short"].includes(s.ridge)) say(`${at}'s ridge must be long or short`);
    for (const c of ["wall", "roofColor"]) if (s[c] !== undefined && !HEX.test(s[c])) say(`${at}'s "${c}" must be a color such as #cdc3b1`);
  });
  // Up close every section is drawn, on phones too.
  const triangles = bad.length ? 0 : (b.sections ?? []).reduce((n, s) => n + trianglesOf([0, 0, s.roof === "dome" ? 2 : s.roof === "pointed" ? 1 : 0, 0, 0, 0, "", "", 0, 0, ...s.outline.flat()]), 0);
  if (triangles > 45_000) say(`has about ${Math.round(triangles / 1000)},000 triangles, over the limit of 45,000. Use a 3D model instead, which can hold more: see "Add a 3D model of a landmark" in AGENTS.md`);
  const said = b.facts?.height?.value, tallest = Math.max(0, ...(b.sections ?? []).map((s) => s.top));
  if (typeof said === "number" && tallest && Math.abs(said - tallest) > Math.max(3, said * 0.05)) say(`the shape is ${tallest} m tall, but the height fact says ${said} m`);
  return bad;
}

export function checkBusiness(b, file, { center, reach, outlines }) {
  const bad = [], say = (m) => m && bad.push(m);
  if (!NAME.test(b.id ?? "") || file !== `${b.id}.json`) say("\"id\" must be simple, such as blue-bottle-ferry-building, and match the file name");
  for (const k of Object.keys(b)) if (!BUSINESS.includes(k)) say(`"${k}" isn't a field we use. Phone numbers, reviews and ads stay out`);
  for (const [k, n] of [["name", 100], ["category", 40], ["by", 60]]) if (!text(b[k], n)) say(`needs "${k}"`);
  if (!spot(b.at)) say("needs \"at\", as [latitude, longitude]");
  else { const { to } = project(center), p = to({ lat: b.at[0], lon: b.at[1] }); if (Math.max(...p.map(Math.abs)) > reach * 2) say("is outside this map"); }
  if (b.building !== undefined && !outlines.has(b.building)) say(`"building" ${b.building} isn't on this map`);
  say(link(b.website, "website"));
  say(link(b.source, "source"));
  if (day(b.checked)) say(day(b.checked));
  return bad;
}

const BRIDGE = ["id", "name", "by", "type", "facts", "deck", "rails", "width", "color", "towerColor", "legs", "legThickness", "towerWidth", "crossbars", "braced", "cables", "lowest", "ropes", "gathered", "clear", "stays", "backStays", "meet", "attach", "cableThickness", "arch", "mast", "towers", "ends", "shapeSources", "notes"];
export function checkBridge(b, file) {
  const bad = [], say = (m) => m && bad.push(m), size = (v, most) => typeof v === "number" && v > 0 && v <= most;
  if (!NAME.test(b.id ?? "") || file !== `${b.id}.json`) say("\"id\" must be simple, such as brooklyn-bridge, and match the file name");
  for (const k of Object.keys(b)) if (!BRIDGE.includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, n] of [["name", 120], ["by", 60]]) if (!text(b[k], n)) say(`needs "${k}"`);
  if (!["suspension", "truss", "stayed", "arch"].includes(b.type)) say("\"type\" must be suspension, truss, stayed or arch");
  const a = b.arch;
  if (b.type === "arch" && !(size(a?.top, 400) && size(a.thick, 100) && size(a.endThick, 150) && size(a.apart, 100) && a.foot >= 0 && a.top > b.deck && a.top - a.thick > a.foot && a.foot + a.endThick < a.top && (a.panels === undefined || (Number.isInteger(a.panels) && a.panels >= 4 && a.panels <= 60)))) say("needs \"arch\", with its \"top\", \"foot\", \"thick\", \"endThick\" and \"apart\" in meters");
  if (b.type !== "arch" && a !== undefined) say("\"arch\" is only for bridges of that type");
  if (!size(b.deck, 200)) say("needs \"deck\", the road's height over the water in meters");
  if (b.rails !== undefined && b.rails !== "road" && b.rails !== "below" && !(size(b.rails, 200) && b.rails <= b.deck + 2)) say("\"rails\" says how the tracks on the bridge lie: \"road\", \"below\", or their height over the water");
  if (!size(b.width, 100)) say("needs \"width\" in meters");
  if (b.legs !== undefined && !(Number.isInteger(b.legs) && (b.legs === 0 || b.legs >= 2) && b.legs <= 6)) say("\"legs\" must be from 2 to 6, or 0 when buildings/ draws the towers");
  if (b.stays !== undefined && !(Number.isInteger(b.stays) && b.stays >= 2 && b.stays <= 40)) say("\"stays\" must be from 2 to 40");
  if (b.ropes !== undefined && !(b.type === "suspension" && size(b.ropes, 60) && b.ropes >= 3)) say("\"ropes\" is how far apart a suspension bridge's vertical ropes are, from 3 to 60 meters");
  if (b.clear !== undefined && !(Array.isArray(b.clear) && b.clear.length && b.clear.length <= 4 && b.clear.every(spot))) say("\"clear\" lists up to four spots, each [lat, lon], of nameless blocks to take away");
  if (b.gathered !== undefined && !(b.gathered === true && b.type === "suspension")) say("\"gathered\" is only true, and only for suspension bridges");
  if (b.braced !== undefined && b.braced !== true && b.braced !== false && !(Array.isArray(b.braced) && b.braced.length === 2 && b.braced.every((n) => Number.isInteger(n) && n >= 0 && n <= 12))) say("\"braced\" must be true, or how many crosses stand below and above the road, such as [2, 3]");
  if (b.backStays !== undefined && !["middle", "sides"].includes(b.backStays)) say("\"backStays\" must be middle or sides");
  if (b.meet !== undefined && !(b.type === "stayed" && size(b.meet, 400) && b.meet > b.deck && b.towers?.every?.((t) => b.meet <= t.top))) say("\"meet\" is for stayed bridges: how high the leaning legs of a tower join, between the road and its top");
  if (b.attach !== undefined && !(b.type === "stayed" && Array.isArray(b.attach) && b.attach.length === 2 && b.attach[0] > b.deck && b.attach[0] <= b.attach[1] && b.towers?.every?.((t) => b.attach[1] <= t.top))) say("\"attach\" is for stayed bridges: how high the lowest and the highest cable are fixed to a tower, between the road and its top");
  if (b.cableThickness !== undefined && !(b.type === "stayed" && b.cableThickness >= 0.05 && b.cableThickness <= 1)) say("\"cableThickness\" is for stayed bridges: half the thickness of a cable in meters, up to 1");
  if (b.mast !== undefined && !(b.type === "stayed" && size(b.mast?.base, 30) && size(b.mast?.tip, 30) && (b.mast.metalFrom === undefined || size(b.mast.metalFrom, 400)) && (b.mast.metal === undefined || HEX.test(b.mast.metal)))) say("\"mast\" is for stayed bridges, and needs \"base\" and \"tip\", half its thickness in meters at the foot and the top");
  for (const c of ["color", "towerColor"]) if ((c === "color" || b[c] !== undefined) && !HEX.test(b[c] ?? "")) say(`"${c}" must be a color such as #a89b88`);
  if (!Array.isArray(b.towers) || b.towers.length < (b.type === "stayed" || b.gathered ? 1 : 2) || b.towers.length > 12 || !b.towers.every((t) => spot(t?.at) && t.top > b.deck && t.top <= 400)) say("needs \"towers\", at least two, or one for a stayed or a gathered one, each with \"at\" and a \"top\" above the road");
  if (!Array.isArray(b.ends) || b.ends.length !== 2 || !b.ends.every(spot)) say("needs \"ends\", the two spots where its cables or trusses meet the ground");
  if (!b.shapeSources?.length) say("needs \"shapeSources\"");
  else for (const s of b.shapeSources) say(link(s, "each shape source"));
  for (const [k, f] of Object.entries(b.facts ?? {})) { if (!FACTS.includes(k)) say(`"${k}" isn't a fact we keep`); say(link(f?.source, `${k}'s source`)); if (day(f?.checked)) say(`${k} ${day(f?.checked)}`); }
  if (b.notes !== undefined && !text(b.notes, 600)) say("\"notes\" must be text of at most 600 characters");
  return bad;
}

const MODEL = ["id", "name", "building", "by", "at", "source", "license", "partly", "hollow", "land", "near", "terrainFit", "afloat", "replaces", "houses", "fences", "open", "carries", "road", "notes", "corners", "faces"];
const OPEN = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "CC0-1.0", "CC-BY-4.0", "ODbL-1.0"], KINDS = ["plain", "windows", "glass", "stone", "bands", "lit", "flood"];
/** The height of a map's lowest ground above its zero. A measured map counts from the sea, so an inland city's is far above it. */
export function lowestOf(hills) {
  let at = 0, low = Infinity;
  for (const v of hills?.steps ?? []) { at += v; if (at < low) low = at; }
  return Number.isFinite(low) ? low / 10 : 0;
}

export function checkModel(m, file, { center, reach, outlines, low = 0 }) {
  const bad = [], say = (x) => x && bad.push(x);
  if (!NAME.test(m.id ?? "") || file !== `${m.id}.json`) say("\"id\" must be simple, such as tower-bridge, and match the file name");
  for (const k of Object.keys(m)) if (![...MODEL, "gates"].includes(k)) say(`"${k}" isn't a field we use`);
  for (const [k, n] of [["name", 120], ["by", 60]]) if (!text(m[k], n)) say(`needs "${k}"`);
  if (!ID.test(m.building ?? "") || !outlines.has(m.building)) say("\"building\" must be a map id on this map");
  if (m.replaces !== undefined && !(Array.isArray(m.replaces) && m.replaces.every((id) => ID.test(id)))) say("\"replaces\" must be a list of map ids");
  if (m.houses !== undefined) {
    const own = [m.building, ...(Array.isArray(m.replaces) ? m.replaces : [])];
    if (!Array.isArray(m.houses) || !m.houses.length || !m.houses.every((h) => own.includes(h?.building) && Array.isArray(h.outline) && h.outline.length > 2 && h.outline.every(spot))) say("\"houses\" must be a list of houses, each with a \"building\" that this model stands in for and its \"outline\" of [latitude, longitude] corners");
    else if (!m.houses.some((h) => h.building === m.building)) say(`"houses" must include ${m.building}, the model's own building`);
  }
  if (m.fences !== undefined && !(Array.isArray(m.fences) && m.fences.length && m.fences.every((id) => /^w\d{1,15}$/.test(id)))) say('"fences" must be a list of the fences and walls on the map that this model draws');
  for (const k of ["partly", "hollow", "land", "near", "terrainFit", "afloat", "carries"]) if (m[k] !== undefined && typeof m[k] !== "boolean") say(`"${k}" must be true or false`);
  if (!spot(m.at)) say("needs \"at\", as [latitude, longitude]");
  else if (Math.max(...project(center).to({ lat: m.at[0], lon: m.at[1] }).map(Math.abs)) > reach * 2) say("is outside this map");
  say(link(m.source, "source"));
  if (!OPEN.includes(m.license)) say(`"license" must be one of ${OPEN.join(", ")}`);
  if (!text(m.notes, 600)) say("needs \"notes\" of at most 600 characters, saying how the shape was made");
  if (m.gates !== undefined && !(Array.isArray(m.gates) && m.gates.length && m.gates.length <= 20 && m.gates.every((g) => g?.width >= 1 && g.width <= 30 && g.height >= 2 && g.height <= 30 && Array.isArray(g.ends) && g.ends.length === 2 && g.ends.every(spot)))) say('"gates" needs a width from 1 to 30 m, a height from 2 to 30 m and two ends for each');
  // A road stands over the lowest ground, by 200 m at most.
  const high = (h) => h > low && h <= low + 200;
  if (m.open !== undefined && m.open !== true) bad.push('"open" must be true, or left out');
  if (m.road !== undefined && !(high(m.road?.height) && m.road.width > 0 && m.road.width <= 100 && Array.isArray(m.road.ends) && m.road.ends.length === 2 && m.road.ends.every(spot))) say(`"road" needs a height from ${low} to ${low + 200} m, a width and two ends`);
  if (m.road?.across !== undefined && !(m.road.along && m.road.across >= m.road.width && m.road.across <= 100)) say('"road" needs "along" for "across", which is at least its "width" and at most 100 m');
  if (m.road?.along !== undefined && !(Array.isArray(m.road.along) && m.road.along.length > 1 && m.road.along.length <= 200 && m.road.along.every((q) => Array.isArray(q) && q.length === 3 && spot(q.slice(0, 2)) && high(q[2])))) say(`"road" needs "along" as a list of [latitude, longitude, height], with heights from ${low} to ${low + 200} m`);
  if (m.road?.raised !== undefined && !(m.road.raised === true && m.road.along)) say('"road" needs "raised" to be true, together with "along", or left out');
  if (!Array.isArray(m.corners) || m.corners.length < 9 || m.corners.length % 3 || !m.corners.every(Number.isInteger)) return [...bad, "\"corners\" must be whole decimeters, three for each corner"];
  if (!Array.isArray(m.faces) || !m.faces.length) return [...bad, "needs \"faces\""];
  const count = m.corners.length / 3, at = [0, 0, 0];
  let wide = 0, top = 0;
  m.corners.forEach((d, i) => { at[i % 3] += d; if (i % 3 === 1) top = Math.max(top, at[1]); else wide = Math.max(wide, Math.abs(at[i % 3])); });
  if (wide > 5000) say("reaches more than 500 m from its own spot");
  if (top > 8500) say("is taller than 850 m");
  m.faces.forEach(([color, kind, ...f], i) => {
    if (!HEX.test(color ?? "")) say(`face group ${i + 1} needs a color such as #cdc3b1`);
    if (!KINDS.includes(kind)) say(`face group ${i + 1} must be ${KINDS.join(", ")}`);
    if (!f.length || f.length % 3 || !f.every((n) => Number.isInteger(n) && n >= 0 && n < count)) say(`face group ${i + 1} must list its corners in threes`);
  });
  if (JSON.stringify(m).length > 600 * 1024) say("is over the 600 KB limit for one model. Simplify it");
  return bad;
}

export function checkFurniture(file, place) {
  const { source, license, read, fill, typed, pillars, paint, bins, spots } = file ?? {};
  if (place.kind !== "city" || source !== "OpenStreetMap contributors" || license !== "ODbL" || !DAY.test(read ?? "") || !Array.isArray(fill) ||
    ![typed, pillars].every((n) => Number.isSafeInteger(n) && n >= 0) || pillars > typed || !spots || ![FURNITURE.length, FURNITURE.length - 1].includes(Object.keys(spots).length) || !FURNITURE.every((k) => k === "wallace" ? spots[k] === undefined || Array.isArray(spots[k]) : Array.isArray(spots[k]))) return ["must be made with npm run furniture"];
  const bad = [], ids = new Set(), [lat, lon] = place.center, wide = METERS * Math.cos(lat * Math.PI / 180);
  if (new Set(fill).size !== fill.length || !fill.every((k) => FURNITURE.includes(k) && mayFill(k, spots[k]?.length ?? 0, place.reach, typed, pillars))) bad.push("fill needs enough examples of each kind");
  if (bins && !(text(bins.name, 200) && text(bins.license, 100) && /^https:\/\//.test(bins.url) && !fill.includes("bin"))) bad.push("a city's own bins need their source, and nothing is added to them");
  if (paint !== null && !PAINTS.includes(paint)) bad.push("paint needs a color from the list, or null");
  if (spots.hydrant.length > pillars && (typed < 20 || pillars * 10 < typed * 9)) bad.push("too few pillars to include hydrants without a type");
  for (const k of FURNITURE) for (const row of spots[k] ?? []) {
    if (!Array.isArray(row) || row.length !== (k === "bench" ? 5 : 3)) { bad.push(`wrong row for ${k}`); continue; }
    const [id, a, b, direction, back] = row;
    if (typeof id !== "string" || !(k === "bin" && bins ? /^c[1-9]\d*$/ : /^[nwr][1-9]\d*$/).test(id) || !Number.isSafeInteger(+id.slice(1)) || ids.has(id)) bad.push(`${k} needs its own map id`);
    ids.add(id);
    if (!spot([a, b]) || Math.max(Math.abs(a - lat) * METERS, Math.abs(b - lon) * wide) > place.reach) bad.push(`${id} is outside this map`);
    if (k === "bench" && direction !== null && !(Number.isFinite(direction) && direction >= 0 && direction < 360)) bad.push(`${id} needs a direction in degrees or null`);
    if (k === "bench" && ![0, 1, null].includes(back)) bad.push(`${id} needs 1, 0 or null for its backrest`);
  }
  return bad;
}

/** Each corner names two streets, with the bearing of each at that crossing. */
export function checkSigns({ source, license, read, style, green, names, nodes, corners, stations = [], stationsRead }, place) {
  const expected = signStyle(place) ?? (systemsIn(place.id).length && !corners?.length ? "generic" : undefined);
  if (source !== "OpenStreetMap contributors" || license !== "ODbL" || !DAY.test(read ?? "") || !style || style !== expected || !Array.isArray(names) || !Array.isArray(corners)) return ["must be made with npm run signs"];
  const bad = [], [lat, lon] = place.center, wide = METERS * Math.cos(lat * Math.PI / 180);
  if (!Array.isArray(nodes) || nodes.length !== corners.length || !nodes.every((n) => Number.isSafeInteger(n) && n > 0) || new Set(nodes).size !== nodes.length) bad.push("each corner needs its own map node");
  for (const [i, n] of names.entries()) {
    if (!Array.isArray(n) || n.length < 1 || n.length > (style === "jerusalem" ? 3 : 2) || !n.every((s) => text(s, 255)) || new Set(n).size !== n.length) bad.push(`street ${i} needs distinct local names`);
    else if (n.length >= 2 && !latin(n[1])) bad.push(`street ${i} needs a second name in Latin letters`);
    else if (n.length === 3 && !(/\p{Script=Hebrew}/u.test(n[0]) && /\p{Script=Arabic}/u.test(n[2]) || /\p{Script=Arabic}/u.test(n[0]) && /\p{Script=Hebrew}/u.test(n[2]))) bad.push(`street ${i} needs Hebrew and Arabic names`);
  }
  const index = (i) => Number.isInteger(i) && i >= 0 && i < names.length, bearing = (a) => Number.isFinite(a) && a >= 0 && a < 360;
  const systems = systemsIn(place.id);
  if (stationsRead !== undefined && !DAY.test(stationsRead)) bad.push("stationsRead needs the date of the station query");
  const shelters = new Map([["abbesses", ["metro"]], ["opportune", ["metro"]], ["market", ["bart", "muni"]], ["castro", ["muni"]]]);
  if (!Array.isArray(stations)) bad.push("stations must be a list");
  else for (const [i, row] of stations.entries()) {
    if (!Array.isArray(row) || !(row.length === 5 || (row[5] === 1 && (row.length === 6 || (row.length === 7 && shelters.get(row[6])?.includes(row[2])))))) {
      bad.push(`station ${i} needs a point, system, name, bearing and optional 1 for stairs and local shelter`); continue;
    }
    const [x, y, system, name, angle] = row;
    if (!spot([x, y]) || Math.max(Math.abs(x - lat) * METERS, Math.abs(y - lon) * wide) > place.reach) bad.push(`station ${i} is outside this map`);
    if (!systems.includes(system) || !text(name, 255) || !bearing(angle)) bad.push(`station ${i} needs a local system, name and bearing`);
  }
  const used = new Set();
  let plain = false;
  for (const [i, c] of corners.entries()) {
    if (!Array.isArray(c) || !(c.length === 6 || (c.length === 7 && c[6] === 1 && style !== "generic"))) {
      bad.push(`corner ${i} needs six numbers, with a final 1 only for a plain sign on a map with local signs`); continue;
    }
    const [x, y, a, u, b, v] = c;
    const look = c[6] === 1 ? "generic" : style;
    if (look === "generic") plain = true;
    if (!spot([x, y]) || Math.max(Math.abs(x - lat) * METERS, Math.abs(y - lon) * wide) > place.reach) bad.push(`corner ${i} is outside this map`);
    else if (signStyle(place, [x, y]) !== look) bad.push(`corner ${i} is outside the area with ${look} signs`);
    if (!index(a) || !index(b) || names[a]?.[0] === names[b]?.[0]) bad.push(`corner ${i} needs two different street names`);
    else for (const j of [a, b]) {
      used.add(j);
      const n = names[j];
      if (n?.length >= 2 && (!twoLines(look) || (look === "generic" && latin(n[0])) || (n.length === 3 && look !== "jerusalem"))) bad.push(`street ${j} has a name that ${look} signs don't show`);
    }
    if (!bearing(u) || !bearing(v)) bad.push(`corner ${i} needs bearings in degrees from 0 to less than 360`);
  }
  if (used.size !== names.length) bad.push("each street name needs a corner");
  if (green !== (plain && place.id?.startsWith("us/") ? true : undefined)) bad.push("only US maps with plain signs need green: true");
  return bad;
}

/** How to put it right, without the number itself, because everybody can read what a check says. */
const NUMBER = "Take it out, correct it on OpenStreetMap too, and never write it in the pull request";
const SHOP = ["id", "name", "signName", "kind", "at", "cuisine", "address", "website", "hours", "level", "checked"];
/** `street.json` is made by a command, so only its shape is checked. */
export function checkStreet({ source, read, shops, timeZone, raised, buried, paths }, { center, reach }) {
  if (!/OpenStreetMap/.test(source ?? "") || !DAY.test(read ?? "") || !Array.isArray(shops)) return ["must be made with npm run street"];
  const bad = [], ids = new Set(), { to } = project(center);
  try { new Intl.DateTimeFormat("en", { timeZone }); } catch { bad.push(`"${timeZone}" isn't a time zone`); }
  if (![...Object.keys(raised ?? {}), ...(buried ?? [])].every((id) => ID.test(id)) || !Object.values(raised ?? {}).every((v) => v === "bridge" || v >= 0)) bad.push("raised and buried buildings need map ids");
  if (paths !== undefined) {
    const coordinate = (v) => Number.isInteger(v) && Math.abs(v) <= reach * 2 + 200;
    const strip = (row) => Array.isArray(row) && row.length >= 5 && row.length % 2 === 1 && Number.isFinite(row[0]) && row[0] > 0 && row.slice(1).every(coordinate);
    const plaza = (row) => Array.isArray(row) && row.length >= 6 && row.length % 2 === 0 && row.every(coordinate);
    for (const key of ["walk", "cycles", "blue", "plazas"]) {
      if (!Array.isArray(paths?.[key]) || !paths[key].every(key === "plazas" ? plaza : strip)) bad.push(`paths.${key} needs a list of ${key === "plazas" ? "outlines" : "lines with a positive width"} on this map`);
    }
    const setts = paths?.setts;
    if (setts !== undefined && !(Array.isArray(setts) && setts.length === 2 && whole(setts[0], 0, paths.walk?.length) && whole(setts[1], 0, paths.plazas?.length))) bad.push("paths.setts needs counts within the walk and plazas lists");
  }
  for (const s of shops) {
    const say = (m) => m && bad.push(`${s.id}: ${m}`);
    if (!/^[nwr]\d+$/.test(s.id ?? "") || ids.has(s.id)) say("needs its own map id");
    ids.add(s.id);
    for (const k of Object.keys(s)) if (!SHOP.includes(k)) say(`"${k}" isn't a field we use`);
    if (!text(s.name, 200) || !text(s.kind, 100)) say("needs a name and a kind");
    if (s.signName !== undefined && !text(s.signName, 200)) say("needs a valid storefront name");
    if (!spot(s.at) || Math.max(...to({ lat: s.at[0], lon: s.at[1] }).map(Math.abs)) > reach * 2 + 200) say("is outside this map");
    if (s.website !== undefined) say(link(s.website, "website"));
    if (typeof s.address === "string" && phoneIn(s.address)) say(`its address holds a phone number. ${NUMBER}`);
    if (typeof s.name === "string" && nameOnly(s.name) !== s.name) say(`its name holds a phone number or an email address. ${NUMBER}`);
    if (typeof s.signName === "string" && nameOnly(s.signName) !== s.signName) say(`its storefront name holds a phone number or an email address. ${NUMBER}`);
  }
  return bad;
}
const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most, sides = (v) => Array.isArray(v) && v.length === 2 && v.every((s) => s === 1 || s === 0 || s === null);
/** What the file can say about a street, and which values make sense. */
const STREET = {
  way: (v) => [1, -1, 0, "varies"].includes(v), lanes: (v) => whole(v, 1, 99) || (Array.isArray(v) && (v.length === 2 || v.length === 3) && v.every((n) => whole(n, 0, 99)) && v.some(Boolean)),
  mph: (v, kind) => whole(v, 1, 160) && kind.kmh === undefined, kmh: (v) => whole(v, 1, 160), sidewalk: sides, bikeLane: sides, surface: (v) => v === "setts", drives: (v) => v === "left" || v === "right",
};
/** An empty object enables the recorded sides alone. Quays use exact street names. */
export function checkMappedSidewalks(options) {
  if (!options || typeof options !== "object" || Array.isArray(options)) return ['"mappedSidewalks" must be an object'];
  const bad = Object.keys(options).filter((k) => k !== "quays").map((k) => `"mappedSidewalks" has no field "${k}"`);
  const { quays } = options;
  if (quays !== undefined && (!Array.isArray(quays) || !quays.length || !quays.every((name) => text(name, 300) && name === name.trim()) || new Set(quays).size !== quays.length)) {
    bad.push('"mappedSidewalks.quays" must list distinct street names of up to 300 characters without surrounding spaces');
  }
  return bad;
}
/** An empty object draws the streets that the map says are cobbled with the usual gray stones. */
export function checkCobbles(options) {
  if (!options || typeof options !== "object" || Array.isArray(options)) return ['"cobbles" must be an object'];
  const { size, colors, ...rest } = options, bad = Object.keys(rest).map((k) => `"cobbles" has no field "${k}"`);
  if (size !== undefined && !(Array.isArray(size) && size.length === 2 && size.every((v) => typeof v === "number" && v >= 0.05 && v <= 0.6))) bad.push('"cobbles.size" needs the length and width of a stone, each from 0.05 to 0.6 meters');
  if (colors !== undefined && !(Array.isArray(colors) && colors.length === 2 && colors.every((c) => /^#[0-9a-f]{6}$/i.test(c)))) bad.push('"cobbles.colors" needs the darkest and the lightest stone, such as ["#666667", "#9e9991"]');
  return bad;
}
/** `road-facts.json` is made by a command for one list of streets. With any other list, every fact would be about the wrong street. */
export function checkRoadFacts({ source, license, read, drives, fits, names, kinds, roads, decks }, scene) {
  if (!/OpenStreetMap/.test(source ?? "") || license !== "ODbL" || !DAY.test(read ?? "") || !STREET.drives(drives) || !Array.isArray(names) || !Array.isArray(kinds)) return ["must be made with npm run road-facts"];
  if (fits !== fingerprint(scene)) return ["was made for other roads than the ones in scene.json. Run \"npm run road-facts\" for this place"];
  const bad = [];
  if (names[0] !== "" || !names.slice(1).every((n) => text(n, 300))) bad.push("each name must be words, after an empty one for streets without a name");
  kinds.forEach((kind, i) => { for (const [k, v] of Object.entries(kind)) if (!STREET[k]) bad.push(`"${k}" isn't a field we use`); else if (!i || !STREET[k](v, kind)) bad.push(`"${k}" can't be ${JSON.stringify(v)} in kind ${i}`); });
  for (const [what, column, lines] of [["roads", roads, scene.roads], ["decks", decks, scene.decks ?? []]]) for (const [k, list] of [["name", names], ["kind", kinds]]) {
    if (column?.[k]?.length !== lines.length) bad.push(`"${what}" needs a ${k} for each road in scene.json`);
    else if (!column[k].every((n) => whole(n, 0, list.length - 1))) bad.push(`"${what}" has a ${k} that isn't in the list`);
  }
  return bad;
}
const ABOUT = ["address", "hours", "entry", "record", "material", "website", "year", "architect", "style", "heritage", "named", "doubt"];
export function checkAbout({ license, read, names, buildings, areas, stories }) {
  if (license !== "ODbL" || !DAY.test(read ?? "") || !buildings || stories) return ["must be made with npm run about"];
  const bad = Object.entries(names ?? {}).filter(([q, n]) => !/^Q\d+$/.test(q) || !text(n.en, 300)).map(([q]) => `${q} needs a name in English`);
  for (const a of areas ?? []) if (!text(a.name, 100) || !Array.isArray(a.in) || !a.in.every((id) => ID.test(id))) bad.push("a neighborhood needs a name and its buildings");
  for (const [id, b] of Object.entries(buildings)) {
    const say = (m) => m && bad.push(`${id}: ${m}`);
    if (!ID.test(id)) say("isn't a map id");
    for (const k of Object.keys(b)) if (!ABOUT.includes(k)) say(`"${k}" isn't a field we use`);
    for (const k of ["website", "record"]) if (b[k] !== undefined) say(link(b[k], k));
    if (typeof b.address === "string" && phoneIn(b.address)) say(`its address holds a phone number. ${NUMBER}`);
    if (b.entry !== undefined && !["free", "ticket"].includes(b.entry)) say("\"entry\" must be free or ticket");
  }
  return bad;
}
/** What a park's named spot can be. */
const SPOTS = ["camp", "icefall"];
/** `named` in `place.json` lists more spots to name in a park, most important first. */
export const checkNamed = (named) => (Array.isArray(named) ? named : [{}]).filter((n) => !/^n\d+$/.test(n.id ?? "") || !SPOTS.includes(n.kind) || !text(n.name, 60)).map((n) => `"named" ${n.id ?? ""} needs an OpenStreetMap node as "id", a "name", and a "kind": ${SPOTS.join(" or ")}`);
const LANDMARK = ["id", "name", "names", "also", "wikidata", "shape", "facing"], BLOCK = ["ends", "width", "low", "high"];
/** The blocks that make a landmark clickable when the map has no building for it, such as a bridge. */
const checkBlocks = (shape) => (Array.isArray(shape) && shape.length > 0 && shape.length <= 20 && shape.every((b) => b && Object.keys(b).every((k) => BLOCK.includes(k)) && Array.isArray(b.ends) && b.ends.length === 2 && b.ends.every(spot) && String(b.ends[0]) !== String(b.ends[1]) && b.width > 0 && b.width <= 300 && b.low >= -20 && b.high > b.low && b.high - b.low <= 900 && b.high <= 9000) ? null : "needs a \"shape\" of 1 to 20 blocks, each with two \"ends\", a \"width\", and \"low\" and \"high\" in meters above the map's zero");
/** Neighborhoods where every house keeps its own outline, though the rest of a crowded map is joined into blocks. */
export function checkOwnHouses(spots) {
  const right = Array.isArray(spots) && spots.length && spots.every((s) => Array.isArray(s?.at) && s.at.length === 2 && s.at.every(Number.isFinite) && Math.abs(s.at[0]) <= 90 && Math.abs(s.at[1]) <= 180 && s.reach > 0 && s.reach <= 3000);
  return right ? [] : ['"ownHouses" must list neighborhoods, such as { "at": [37.69, -122.48], "reach": 1500 }, at most 3000 m from their middle'];
}

/** Private homes keep their building and nothing that says who lives there. */
export function checkPrivate(ids, { facts, about, shops, landmarks } = {}) {
  if (!Array.isArray(ids) || !ids.length || !ids.every((id) => /^[nwr]\d+$/.test(id))) return ['"private" must list the map ids of private homes, such as ["w123456"]'];
  const homes = new Set(ids), bad = [], shown = (id, what, file) => bad.push(`${id} is a private home, so take its ${what} out of ${file}`), listed = (l) => (Array.isArray(l) ? l : []).filter((x) => homes.has(x?.id));
  if (homes.size < ids.length) bad.push('"private" lists the same home twice');
  for (const id of homes) {
    for (const k of ["name", "website", "wikidata"]) if (facts?.[id]?.[k]) shown(id, k, "facts.json");
    for (const k of ["address", "website"]) if (about?.[id]?.[k]) shown(id, k, "about.json");
  }
  for (const s of listed(shops)) shown(s.id, "entry", "street.json");
  for (const l of listed(landmarks)) bad.push(`${l.id} is a landmark, so it can't be in "private" too`);
  return bad;
}

/** `landmarks` in `place.json` is the place's tour: its best-known landmarks, one to five of them. `known` holds every id people can click. */
export function checkLandmarks(landmarks, known) {
  if (!Array.isArray(landmarks) || landmarks.length < 1 || landmarks.length > 5) return ["\"landmarks\" must list one to five of the place's best-known landmarks for its tour. See \"List its landmarks\" in AGENTS.md"];
  const bad = [], seen = new Set();
  landmarks.forEach((l, i) => {
    const say = (m) => bad.push(`landmark ${i + 1} (${l?.name ?? l?.id ?? "empty"}) ${m}`), ids = [l?.id, ...(Array.isArray(l?.also) ? l.also : [])];
    if (!text(l?.name, 60)) say("needs a \"name\" of at most 60 letters");
    for (const k of Object.keys(l ?? {})) if (!LANDMARK.includes(k)) say(`has "${k}", which isn't a field we use`);
    if (l?.facing !== undefined && (!Number.isFinite(l.facing) || l.facing < 0 || l.facing >= 360)) say('needs "facing" in degrees from 0 up to but excluding 360');
    if (l?.also !== undefined && !Array.isArray(l.also)) say("needs a list of map ids in \"also\"");
    if (l?.shape !== undefined && checkBlocks(l.shape)) say(checkBlocks(l.shape));
    if (l?.wikidata !== undefined && !/^Q\d+$/.test(l.wikidata)) say("needs a \"wikidata\" such as Q243");
    for (const [k, n] of Object.entries(l?.names ?? {})) if (!LANGUAGES.includes(k) || !text(n, 80)) say(`has a name in "${k}" that can't be used`);
    for (const id of ids) {
      if (!known.has(id)) say(`can't be clicked, because ${id ?? "it"} isn't a building or a named sight on this map`);
      if (seen.has(id)) say(`repeats ${id}`);
      seen.add(id);
    }
  });
  return bad;
}
/** Landmarks whose `shape` lies wholly under the ground, so that nobody can click them or see their pin. Its heights count from the map's zero, and are easily given from the street instead. */
export function checkBuried(shapes, center, hills) {
  const ground = groundOf(hills), { to } = project(center), spots = ({ ends: [a, b] }) => [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => to({ lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t }));
  return shapes.flatMap((l) => {
    const over = l.shape.flatMap((b) => spots(b).map(([x, y]) => { const up = ground(x / 2, -y / 2); return { up, clear: b.high - up }; })), best = over.reduce((a, b) => (b.clear > a.clear ? b : a));
    return best.clear < 0 ? [`landmark ${l.name} (${l.id}) is ${Math.ceil(-best.clear)} m under the ground, so nobody can click it. "low" and "high" count from the map's zero, and the street there is ${best.up.toFixed(1)} m above it. Add that to both`] : [];
  });
}
/** `sights.json` holds the pages of a park's peaks, waterfalls and other named spots. */
export function checkSights({ license, read, sights }) {
  if (license !== "ODbL" || !DAY.test(read ?? "") || !sights || Object.values(sights).some((s) => s.story)) return ["must be made with npm run sights"];
  return Object.entries(sights).filter(([id, s]) => !/^n\d+$/.test(id) || !text(s.name, 120) || !["peak", "fall", ...SPOTS].includes(s.kind) || s.at?.length !== 2 || !s.at.every(Number.isFinite) || (s.website && !/^https?:\/\//.test(s.website))).map(([id]) => `${id} needs a name, a kind and a spot`);
}

/** Every building's outline by map id, in half meters. */
export function outlinesOf(scene) {
  const out = new Map(), pairs = (f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
  const add = (id, ring) => { if (id) out.set(id, [...(out.get(id) ?? []), ring]); };
  for (const [id, , ...f] of scene.buildings) add(id, pairs(f));
  for (const p of scene.parts ?? []) add(p[9], pairs(p.slice(10)));
  for (const m of scene.models ?? []) {
    if (m.houses) { for (const [id, , ...f] of m.houses) add(id, pairs(f.map((v) => v / 5))); continue; }
    const s = [0, 0, 0], xs = [], ys = [];
    for (let i = 0; i < m.corners.length; i += 3) { for (const j of [0, 1, 2]) s[j] += m.corners[i + j]; xs.push(s[0] / 5); ys.push(s[2] / 5); }
    const [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    add(m.id, [[a, b], [c, b], [c, d], [a, d]]);
  }
  return out;
}

export const placeFolders = (root = "places") => readdirSync(root).filter((c) => statSync(join(root, c)).isDirectory()).flatMap((c) => readdirSync(join(root, c)).filter((p) => statSync(join(root, c, p)).isDirectory()).map((p) => join(root, c, p)));

/** Waterfalls, and the country beyond the edge of a mountain map. */
export function checkWild({ hills, beyond, falls, reach }) {
  const bad = [];
  if (beyond) {
    const { half, across, ring, steps } = beyond, inner = across - 1 - 2 * ring;
    if (!hills) bad.push("\"beyond\" needs \"hills\" in the middle");
    else if (!(Number.isInteger(across) && ring > 0 && inner > 0) || steps?.length !== across * across || !steps.every(Number.isInteger)) bad.push("\"beyond\" isn't a full square of heights. Run \"npm run new\" again");
    else if (Math.abs((half * inner) / (across - 1) - hills.half) > 0.5) bad.push("\"beyond\" doesn't meet the edge of \"hills\". Run \"npm run new\" again");
  }
  for (const [name, tall, fame, ...path] of falls ?? []) if (!text(name, 120) || !(fame >= 0) || !(tall > 0 && tall < 1000) || path.length < 4 || path.length % 2 || !path.every((v) => Number.isInteger(v) && Math.abs(v) <= reach * 2.2)) bad.push(`the waterfall ${name} needs a name, a height and a path on this map`);
  return bad;
}

/** What a visitor should download at most to open a place. A goal: over it, the check warns and still passes. */
export const DOWNLOAD = 10 * MB;
/** How much of a file a visitor downloads. Data travels compressed, a phone gets the small photos instead of the full ones, and preview pictures aren't part of the map. */
export const downloadOf = (name, bytes) => (/-small\.webp$|^preview\./.test(name) ? 0 : /\.webp$/.test(name) ? bytes.length : gzipSync(bytes).length);

/** Files that load after the place opened: the shops when someone walks the streets, what the map says about a street when something asks for it, and the rest in small pieces, one building at a time. */
const LATER = /^(years|street|furniture|signs|road-facts|about|sights|border|christmas|rails|lifts|postboxes|gardens|pools|windowless|stairs|footpaths|fences|power|solar|piers|ports|lights)\.json$|^lights-/;
/** All that a visitor downloads to open a place, in bytes. */
export function downloadOfPlace(folder, map) {
  const read = (f) => readFileSync(join(folder, f)), own = readdirSync(folder, { withFileTypes: true }).filter((f) => f.isFile() && f.name !== ".DS_Store" && f.name !== "sites.json" && f.name !== "airports.json" && !NOTES.test(f.name) && !LATER.test(f.name)).map((f) => f.name);
  let size = own.reduce((sum, f) => sum + downloadOf(f, map && f === "scene.json" ? JSON.stringify(map) : read(f)), 0);
  if (existsSync(join(folder, "sites.json"))) { // The buildings under construction that it draws, and not the outlines in the file.
    const scene = map ?? JSON.parse(read("scene.json")), drawn = { ...scene, models: [...(scene.models ?? [])] }, count = addSites(folder, JSON.parse(read("place.json")), drawn, groundOf);
    if (count) size += downloadOf("sites.json", JSON.stringify(drawn.models.slice(-count)));
  }
  if (existsSync(join(folder, "airports.json"))) {
    const scene = map ?? JSON.parse(read("scene.json")), data = JSON.parse(read("airports.json"));
    if (scene.airfield) throw new Error("An airport is drawn already in scene.json");
    if (day(data.read) || !Array.isArray(data.sources)) throw new Error("Airports need sources and a date");
    const way = (id) => /^w\d+$/.test(id) && data.sources.includes(OSM);
    for (const r of data.runways) {
      if (r.record !== undefined && (!Number.isSafeInteger(r.record) || r.record <= 0 || !text(r.airport, 20) || !data.sources.includes(RUNWAYS))) throw new Error("Missing OurAirports runway source");
      if ((!r.record && !r.ways?.length) || (r.ways && !r.ways.every(way))) throw new Error("Missing runway way");
    }
    if (![...data.taxiways, ...data.aprons].every((r) => way(r.id))) throw new Error("Missing OpenStreetMap pavement source");
    const { layers } = airportPaving(data, JSON.parse(read("place.json")), groundOf(scene.hills).folds);
    if (!isAirfield(layers)) throw new Error("Invalid airport pavement");
    size += downloadOf("airports.json", JSON.stringify(layers));
  }
  return size;
}

/** Landmarks' detailed versions, which load only when someone comes close. Each needs a full file and a smaller one for phones. */
export function checkNear(ids, files, read) {
  const bad = [], wanted = ids.flatMap((id) => [`${id}.bin`, `${id}-small.bin`]);
  for (const f of files) if (!wanted.includes(f)) bad.push(`${f} belongs to no model with "near": true`);
  for (const f of wanted) {
    if (!files.includes(f)) { bad.push(`${f} is missing`); continue; }
    const file = read(f), size = file.length;
    // A phone gets the small file, so only the other one may be twice as heavy.
    const more = f.endsWith("-small.bin") ? 1 : 2;
    if (size > more * 600 * 1024) bad.push(`${f} downloads ${Math.round(size / 1024)} KB, over the ${more * 600} KB limit. Simplify it`);
    try {
      const bytes = gunzipSync(file, { maxOutputLength: 40 * MB }), long = bytes.readUInt32LE(0), h = JSON.parse(bytes.subarray(4, 4 + long).toString());
      if (h.faces > more * 130_000) bad.push(`${f} has ${h.faces} triangles, over the limit of ${(more * 130_000).toLocaleString("en")}`);
      if (4 + long + h.faces * 9 + h.corners * 15 + h.drawn * 4 + h.picture !== bytes.length) bad.push(`${f} is cut short`);
      else if (h.corners > more * 260_000) bad.push(`${f} has ${h.corners} corners, over the limit of ${(more * 260_000).toLocaleString("en")}`);
    } catch { bad.push(`${f} can't be read`); }
  }
  return bad;
}

/** The moving pictures a screen can play. `engine/shows.ts` draws them. */
const SHOWS = ["chevrons", "nebula", "sky", "bubbles", "petals", "suits", "ribbons", "words", "stands", "shards", "glow", "tides", "surf", "flock"];
/** The faces a big round screen can show. `engine/faces.ts` draws them. */
const FACES = ["smile", "love", "cool", "wink", "boom", "party", "sleep", "jackpot", "cowboy", "alien", "rocker", "melt"];

/** The storey a business is on, with 1 on the ground, or null where its tags on OpenStreetMap don't say it clearly. `level` counts from 0. `addr:floor` and `level:ref` are what people there call the floor, from 1 in Korea and Japan. Level 1 alone is unclear, because mappers use it for both the ground and the floor above it. */
export function storeyOf(tags) {
  const said = ["addr:floor", "level:ref"].filter((k) => tags[k] !== undefined).map((k) => /^([1-9]\d?)(F|층|階)?$/i.exec(tags[k])?.[1] ?? NaN).map(Number);
  if (tags.level !== undefined) { if (!/^(0|[1-9]\d?)$/.test(tags.level)) return null; if (said.length || tags.level !== "1") said.push(Number(tags.level) + 1); }
  return said.length && said[0] >= 1 && said.every((v) => v === said[0]) ? said[0] : null;
}

/** What a board without a name can show. `engine/boards.ts` draws them. */
const LOOKS = ["plain", "halves", "edge", "bulbs", "rows", "screen", "soft"], BOARDS = 1500;
/** The same name again within this many meters is one business that the map has twice. */
export const TWICE = 60;
/** Names hang only in a neighborhood, so its box is at most this many meters long and wide. */
const VERTICAL = 1000;

/** `lights.json` holds the lights of a street that is famous after dark. It loads soon after the city opens, because names and round screens show by day too. */
const LAMPS = 20_000, PICTURE = /^lights-[a-z]+\.webp$/;
export function checkLights(lights, { center, reach }) {
  const bad = [], { to } = project(center), size = (v) => Number.isFinite(v) && v > 0 && v < 5000, up = (v) => Number.isFinite(v) && v >= 0 && v < 1000;
  const here = (p) => Array.isArray(p) && spot(p.slice(0, 2)) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 < reach * 1.05), hue = (v) => typeof v === "string" && HEX.test(v), hues = (c) => Array.isArray(c) && c.length > 0 && c.every(hue);
  const between = (v, least, most) => typeof v === "number" && v >= least && v <= most, glow = (v) => v === undefined || between(v, 0.01, 1.5);
  if (!text(lights.by, 40)) bad.push("needs \"by\", the GitHub username of whoever made it");
  if (!lights.sources?.length || !lights.sources.every((s) => /^https:\/\//.test(s))) bad.push("needs \"sources\", the pages its colors came from");
  if (!text(lights.notes, 2000)) bad.push("needs \"notes\" that say what is typical and not recorded");
  const plays = (shows) => shows?.length > 0 && shows.length <= 12 && shows.every((s) => SHOWS.includes(s));
  const far = (...ends) => ends.map(([lat, lon]) => to({ lat, lon })).reduce((p, q) => q.map((v, i) => (v - p[i]) / 2));
  const kinds = {
    // The neighborhoods that are known for signs stacked on many floors, each with a photo that shows it. Names hang only there.
    verticals: (v) => text(v.name, 60) && v.box?.length === 4 && here(v.box.slice(0, 2)) && here(v.box.slice(2)) && far(v.box.slice(0, 2), v.box.slice(2)).every((m) => m > 0 && m <= VERTICAL) && typeof v.source === "string" && /^https:\/\//.test(v.source),
    washes: (w) => w.outline?.length > 2 && w.outline.every(here) && up(w.top) && (w.base === undefined || (up(w.base) && w.base < w.top)) && HEX.test(w.color) && (!w.crown || HEX.test(w.crown)) && (!w.look || ["wall", "lines", "floors", "glass", "light"].includes(w.look)),
    screens: (s) => here(s.from) && here(s.to) && up(s.low) && up(s.high) && s.low < s.high && hues(s.colors),
    bulbs: (b) => b.at?.length > 0 && b.at.every((p) => here(p) && up(p[2])) && hues(b.colors) && size(b.size) && (b.flash === undefined || between(b.flash, 1, 60)),
    streets: (s) => s.line?.length > 1 && s.line.every(here) && size(s.wide) && hues(s.colors),
    beams: (b) => here(b.at) && up(b.base) && size(b.high) && size(b.wide) && HEX.test(b.color),
    balls: (b) => here(b.at) && up(b.middle) && size(b.radius) && hues(b.colors) && (b.faces ?? []).length <= 12 && (b.faces ?? []).every((f) => FACES.includes(f)),
    signs: (s) => here(s.from) && here(s.to) && up(s.low) && up(s.high) && s.low < s.high && s.cell?.length === 4 && s.cell.every((v) => v >= 0 && v <= 1) && PICTURE.test(lights.board),
    jets: (j) => here(j.at) && size(j.high),
    panels: (p) => p.cols > 1 && p.points?.length <= 1200 && p.points?.length % p.cols === 0 && p.points.length / p.cols > 1 && p.points.every((q) => here(q) && up(q[2])) && size(p.wide) && size(p.high) && plays(p.shows) && (!p.night || p.add) && (!p.foot || here(p.foot)),
    strings: (s) => s.line?.length > 1 && s.line.every((q) => here(q) && up(q[2])) && s.step >= 0.2 && size(s.size) && hues(s.colors) && s.colors.length <= 8 && (s.film === undefined || !!lights.films?.[s.film]),
    films: (f) => here(f.from) && here(f.to) && far(f.from, f.to).some((m) => Math.abs(m) > 0.5) && up(f.low) && up(f.high) && f.low < f.high && plays(f.shows) && (f.power === undefined || between(f.power, 0.01, 4)),
    pylons: (p) => here(p.at) && Number.isFinite(p.turn) && p.boxes?.length > 0 && p.boxes.length <= 24 && p.boxes.every((b) => size(b.w) && size(b.d) && up(b.low) && up(b.high) && b.low < b.high && HEX.test(b.color)),
    balloons: (b) => here(b.at) && up(b.middle) && size(b.radius) && HEX.test(b.skin) && HEX.test(b.seams),
    // A name must be one that OpenStreetMap has, so it needs the spot it came from, and that spot's floor there. The check can't ask the map, so a reviewer opens the spot. Nothing else may be written on a board.
    boards: (b) => here(b.at) && b.at.length === 2 && between(b.out, 0, 359.99) && between(b.up, 2.5, 400) && Array.isArray(b.size) && b.size.length === 2 && b.size.every((v) => between(v, 0.3, 30)) && (b.round === undefined || typeof b.round === "boolean") && ["blade", "wall"].includes(b.hang) && LOOKS.includes(b.look) && b.colors?.length === 2 && hues(b.colors) && glow(b.glow) && (b.name === undefined ? b.id === undefined && b.floor === undefined : text(b.name, 60) && typeof b.id === "string" && /^[nwr][1-9]\d*$/.test(b.id) && b.look === "plain" && b.floor && Object.entries(b.floor).every(([k, v]) => ["addr:floor", "level", "level:ref"].includes(k) && typeof v === "string") && storeyOf(b.floor) > 1) && Object.keys(b).every((k) => ["at", "out", "up", "size", "hang", "round", "look", "colors", "glow", "name", "id", "floor"].includes(k)),
    fronts: (f) => here(f.from) && here(f.to) && between(Math.hypot(...[f.from, f.to].map(([lat, lon]) => to({ lat, lon })).reduce((p, q) => p.map((v, i) => v - q[i]))) / 2, 0.5, 150) && between(f.high, 1, 12) && hue(f.color) && glow(f.glow),
    lakes: (l) => l.outline?.length > 2 && l.outline.every(here) && hues(l.colors),
  };
  const lists = Object.keys(kinds).filter((kind) => lights[kind] !== undefined && !Array.isArray(lights[kind]));
  if (lists.length) return [...bad, `${lists.join(", ")} must be a list`];
  for (const [kind, fine] of Object.entries(kinds)) (lights[kind] ?? []).forEach((l, i) => { if (!l || !fine(l)) bad.push(`${kind} ${i + 1} is missing something, or isn't on this map`); });
  if (lights.glitter && !(hues(lights.glitter.colors) && lights.glitter.most > 0 && lights.glitter.most <= 60_000)) bad.push("glitter needs its \"colors\", and \"most\" up to 60,000");
  const { mall } = lights;
  if (mall && !(here(mall.from) && here(mall.to) && size(mall.half) && size(mall.high) && lights.panels?.[mall.panel] && hues(mall.left) && hues(mall.right))) bad.push("mall needs its two ends, its size, and the number of its screen");
  if ((lights.boards ?? []).length > BOARDS) bad.push(`has ${lights.boards.length} boards, over the limit of ${BOARDS}`);
  if ((lights.fronts ?? []).length > BOARDS) bad.push(`has ${lights.fronts.length} shop windows, over the limit of ${BOARDS}`);
  const ids = (lights.boards ?? []).map((b) => b?.id).filter(Boolean), twice = ids.find((id, i) => ids.indexOf(id) !== i);
  if (twice) bad.push(`names ${twice} on two boards`);
  const named = (lights.boards ?? []).filter((b) => b?.name && here(b.at)), known = Array.isArray(lights.verticals) ? lights.verticals.filter((v) => v?.box?.length === 4) : [];
  // A board hangs on a wall, up to 15 m from the spot of its business.
  for (const b of named) if (!known.some(({ box }) => { const [e, n] = far(box.slice(0, 2), b.at), [w, s] = far(b.at, box.slice(2)); return Math.min(e, n, w, s) > -15; })) bad.push(`names ${b.name} outside its "verticals", the neighborhoods where names may hang`);
  const again = named.find((b, i) => named.slice(0, i).some((o) => o.id !== b.id && o.name === b.name && Math.hypot(...far(o.at, b.at)) < TWICE / 2));
  if (again) bad.push(`names ${again.name} twice at almost the same spot`);
  const many = (lights.bulbs ?? []).reduce((n, b) => n + (b.at?.length ?? 0), 0) + (lights.washes ?? []).length + (lights.screens ?? []).length + (lights.jets ?? []).length;
  if (many > LAMPS) bad.push(`has ${many} lights, over the limit of ${LAMPS}`);
  return bad;
}

/** `border.json` holds the city's real border, where roaming changes to the next city. */
export function checkBorder({ source, checked, rings }, { center, reach }) {
  const bad = [];
  if (!/^https:\/\/www\.openstreetmap\.org\/(relation|way)\/\d+$/.test(source ?? "") || !/^\d{4}-\d\d-\d\d$/.test(checked ?? "")) bad.push("needs its OpenStreetMap \"source\" and the day it was \"checked\"");
  if (!Array.isArray(rings) || !rings.length || !rings.every((r) => Array.isArray(r) && r.length > 2 && r.every(spot))) return [...bad, "\"rings\" must be lists of [latitude, longitude]"];
  if (rings.reduce((n, r) => n + r.length, 0) > 4000) bad.push("has more than 4,000 points. Run \"npm run border\" again");
  // The middle of a map can be a little outside a city with ragged edges.
  const wide = Math.cos((center[0] * Math.PI) / 180) * 111320, to = ([lat, lon]) => [(lon - center[1]) * wide, (lat - center[0]) * 111320];
  let is = false, near = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = to(r[j]), [bx, by] = to(r[i]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    if (ay > 0 !== by > 0 && ax - (ay * dx) / dy > 0) is = !is;
    near = Math.min(near, Math.hypot(ax + t * dx, ay + t * dy));
  }
  if (!is && !(near < reach / 4)) bad.push("is far from the middle of the map, so it may be another city's");
  return bad;
}

/** Cars follow each drive from one piece to the next, so every piece has to begin near the end of the one before it. */
export function checkDrives({ drives, roads = [], decks = [] }) {
  if (drives === undefined) return [];
  const lists = { roads, decks }, piece = ([list, i] = []) => (Object.hasOwn(lists, list) ? lists[list][i] : undefined);
  const fits = (d) => Array.isArray(d) && d.length > 0 && d.every((p, k) => {
    const now = piece(p), before = k ? d[k - 1][0] : null;
    if (!now || !k) return !!now;
    const last = piece(d[k - 1]), [x, y] = last.slice(before === "decks" ? -3 : -2);
    return Math.hypot(now[1] - x, now[2] - y) / 2 <= 30;
  });
  return Array.isArray(drives) && drives.every(fits) ? [] : ["\"drives\" must list pieces of \"roads\" and \"decks\" that follow each other. Run the script that made them again"];
}

/** Maps can only join when it is known how high each one's zero is, and where it is on the world grid. */
export function checkJoins(place, scene) {
  const bad = [], low = scene.hills?.low, { elevation } = place, real = (v) => Number.isFinite(v) && v > -430 && v < 9000;
  if (low === undefined && elevation === undefined) bad.push("doesn't say how high above the sea its zero is. Run \"npm run elevation\" for this place");
  else if (low !== undefined && elevation !== undefined) bad.push("\"elevation\" is only for a map whose heights don't have their own \"low\". Take it out");
  else if (!real(low ?? elevation)) bad.push(`its zero can't be ${low ?? elevation} m above the sea`);
  if (spot(place.center) && Math.abs(place.center[0]) + scene.reach / 111320 > NORTHMOST) bad.push("is too close to a pole for the world map grid, which ends at 85 degrees");
  return bad;
}

/** What an aerial lift says besides where it runs. */
const liftSays = (g) => [[g.shuttle, 1, 12], [g.group, 1, 12]].every(([v, a, b]) => v === undefined || (Number.isInteger(v) && v >= a && v <= b)) && !(g.shuttle && g.group) && (g.holds === undefined || (g.holds >= 1 && g.holds <= 250)) && (g.speed === undefined || (g.speed > 0 && g.speed <= 14)) && (g.paint === undefined || HEX.test(g.paint));
const LIFT_SAYS = "\"shuttle\" or \"group\", \"holds\", \"speed\" and \"paint\" must be a number of cabins, of people, of meters a second, and a color";
/** The aerial lifts of a place. */
export function checkLifts(file, { center, reach }) {
  const out = [], [lat, lon] = center, far = (reach + 200) / 111320;
  if (!Array.isArray(file?.lifts) || !file.lifts.length) return ["needs a list of \"lifts\""];
  if (new Set(file.lifts.map((l) => l?.id)).size !== file.lifts.length) out.push("a lift is listed twice");
  for (const l of file.lifts) {
    const good = (p) => Array.isArray(p) && (p.length === 3 || p.length === 4) && p.every(Number.isFinite) && [0, 1].includes(p[2]) && (p[3] === undefined || (p[3] > 0 && p[3] <= 200));
    if (!Number.isSafeInteger(l?.id) || !Array.isArray(l.points) || l.points.length < 2 || !l.points.every(good)) { out.push(`lift ${l?.id} needs its OpenStreetMap way, and two or more supports as [latitude, longitude, 1 for a station, height of the rope up to 200 m]`); continue; }
    if (l.points.some(([a, o]) => Math.abs(a - lat) > far || Math.abs(o - lon) * Math.cos((lat * Math.PI) / 180) > far)) out.push(`lift ${l.id} leaves the map`);
    if (l.points.some(([a, o], i, all) => i && a === all[i - 1][0] && o === all[i - 1][1])) out.push(`lift ${l.id} has the same support twice`);
    if (!liftSays(l)) out.push(`lift ${l.id}: ${LIFT_SAYS}`);
  }
  return out;
}

/** The tracks, platforms and trains of a place. Lines are lists of changes in decimeters, so each has three numbers for every point. */
export function checkRails(rails) {
  const out = [], say = (m) => out.push(m), whole = (v) => Array.isArray(v) && v.every(Number.isInteger), line = (v, least) => whole(v) && v.length % 3 === 0 && v.length >= least * 3, color = (v) => /^#[0-9a-f]{6}$/i.test(v);
  const { period, cars, trains, tracks, platforms = [], roofs = [], masts = [], routes = [], trips = [], viaducts = [] } = rails ?? {};
  if (!Array.isArray(tracks) || !tracks.every((t) => whole(t) && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].includes(t[0]) && line(t.slice(1), 2))) return ["tracks must be lists of whole numbers: what kind it is, then east, north and up for each point"];
  const { systems = [], of = [] } = rails, mm = (v) => v === undefined || (Number.isInteger(v) && v >= 300 && v <= 2200), on = (v) => v === undefined || v === true;
  if (!Array.isArray(systems) || !systems.every((s) => typeof s?.kind === "string" && mm(s.gauge) && mm(s.second) && [undefined, "wire", "rail", "rails"].includes(s.power) && on(s.fast) && on(s.rack) && [undefined, "val", ...SORTS.map(([sort]) => sort)].includes(s.sort))) say("systems must be what the map says about the tracks, made with npm run tracks");
  if (!whole(of) || (of.length > 0 && of.length !== tracks.length) || of.some((n) => !systems[n])) say("of needs one of the systems for each track. A script that cuts tracks leaves it out, so run npm run tracks after it");
  if (![platforms, roofs].every((list) => Array.isArray(list) && list.every((r) => line(r, 3)))) say("platforms and roofs need at least three points each, as whole numbers");
  if (!Array.isArray(viaducts) || !viaducts.every((v) => line(v?.line, 2) && whole(v.raised) && v.raised.length === 2 && whole(v.posts) && v.posts.length % 3 === 0 && v.posts.every((n, i) => i % 3 < 2 || [0, 1, 2, 3].includes(n)) && Array.isArray(v.halls) && v.halls.every((h) => whole(h) && h.length === 2 && h[1] - h[0] >= 100))) say("a viaduct needs a line, where it is raised, its posts and its halls of at least 10 m, as whole numbers");
  if (!viaducts.length && tracks.some((t) => t[0] === 6)) say("a track of kind 6 needs a viaduct to lie on");
  if (!whole(masts) || masts.length % 4) say("masts need four whole numbers each");
  if (rails.gondolas !== undefined) {
    const valid = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) && [0, 1].includes(p[2]);
    if (!Array.isArray(rails.gondolas) || !rails.gondolas.every((g) => Number.isSafeInteger(g?.id) && liftSays(g) &&
      Array.isArray(g.points) && g.points.length >= 2 && g.points.every(valid) &&
      g.points.every(([x, y], i, a) => Math.abs(x) <= 100000 && Math.abs(y) <= 100000 && (!i || x !== a[i - 1][0] || y !== a[i - 1][1]))))
      say("gondolas need a way id and distinct consecutive supports [east, north, station flag]. " + LIFT_SAYS);
  }
  if (!trips.length) return out;
  if (!(period >= 60 && period <= 3600)) say("period must be 60 to 3600 seconds");
  for (const [name, c] of Object.entries(cars ?? {})) if (!(c.long >= 5 && c.long <= 40) || !(Array.isArray(c.paint) && c.paint.length === 4 && [...c.paint, ...[c.low, c.doors, c.front].filter(Boolean)].every(color)) || (c.look && !["loco", "wagon"].includes(c.look)) || (c.nose ?? 0) > c.long / 2) say(`car ${name} needs a length of 5 to 40 meters and colors such as #1f4f9e`);
  for (const [name, t] of Object.entries(trains ?? {})) if (!t.cars?.length || !t.cars.every((c) => cars?.[c.replace(/^-/, "")]) || !(t.speed > 0 && t.speed <= 90)) say(`train ${name} needs cars from the list, and a speed up to 90 meters a second`);
  routes.forEach(({ name, long, speed, stops, line: path }) => { if (!line(path, 2) || !(long > 0) || (speed !== undefined && !(speed > 0)) || !Array.isArray(stops) || !stops.every(([at, wait], i) => at >= 0 && at <= long + 1 && wait >= 0 && (!i || at >= stops[i - 1][0]))) say(`route ${name} needs a line, a length, a speed and its stops in order`); });
  for (const [route, train, start] of trips) if (!routes[route] || !trains?.[train] || !(start >= 0)) say(`a trip needs a route and a train from the lists, not ${route} and ${train}`);
  return out;
}

/**
 * Whether the tracks still lie on the ground, or were left where the ground was before it was read again. Only a map with over a kilometer of track on the ground can say.
 * Tracks are too gentle for steep ground, so on a hilly map most of them may lie on banks. But they always touch the hilltops, unless the ground has gone down under all of them. So the lowest tenth says whether they are too high.
 */
export function checkRailGround({ tracks }, hills) {
  const ground = groundOf(hills), off = [];
  for (const [kind, ...line] of tracks) {
    if (kind > 1) continue;
    let x = 0, y = 0, up = 0;
    for (let i = 0; i < line.length; i += 3) { const n = i ? Math.max(1, Math.ceil(Math.hypot(line[i], line[i + 1]) / 250)) : 1; for (let k = 1; k <= n; k++) off.push((up + (line[i + 2] * k) / n) / 10 - ground((x + (line[i] * k) / n) / 10, -(y + (line[i + 1] * k) / n) / 10)); x += line[i]; y += line[i + 1]; up += line[i + 2]; }
  }
  off.sort((a, b) => a - b);
  const middle = off[off.length >> 1], low = off[Math.floor(off.length / 10)];
  return off.length >= 40 && (middle < -1.5 || low > 2) ? [`${low > 2 ? `nearly all tracks lie at least ${low.toFixed(0)} m over` : `most tracks lie ${-middle.toFixed(0)} m under`} the ground, because the ground has changed since. Run "npm run trains" for this place`] : [];
}

/** `postboxes.json` is made by a command: [map id, latitude, longitude, kind, paint], with the last two only where the map says something. */
export function checkPostboxes({ source, read, boxes }, { center, reach, id }) {
  if (!/OpenStreetMap/.test(source ?? "") || !DAY.test(read ?? "") || !Array.isArray(boxes)) return ["must be made with npm run postboxes"];
  if (!postOf(id)) return ["is for a country whose postboxes nobody has drawn yet"];
  const bad = [], ids = new Set(), { to } = project(center);
  for (const [box, lat, lon, kind, paint, ...rest] of boxes) {
    const say = (m) => bad.push(`${box}: ${m}`);
    if (!/^n\d+$/.test(box ?? "") || ids.has(box)) say("needs its own map id");
    ids.add(box);
    if (!spot([lat, lon]) || Math.max(...to({ lat, lon }).map(Math.abs)) > reach * 2 + 10) say("is outside this map");
    if ((kind !== undefined && !BOXES.includes(kind)) || (paint !== undefined && !/^#[0-9a-f]{6}$/.test(paint)) || rest.length) say("has a kind or a color we don't use");
  }
  return bad;
}

/** `solar.json` is made by a command: [map id, where, outline or spot, how many panels], and the outlines of historic districts. */
export function checkSolar({ source, license, read, panels, old, ...more }, { center, reach }) {
  // Nobody reads these long files line by line, so nothing but what the command writes may be in them.
  if (source !== "OpenStreetMap contributors" || license !== "ODbL" || typeof read !== "string" || !DAY.test(read) || !Array.isArray(panels) || !Array.isArray(old) || Object.keys(more).length) return ["must be made with npm run solar"];
  const bad = [], ids = new Set(), { exact } = project(center);
  const rows = [...panels, ...old.map(([id, line, ...more]) => [id, "", line, undefined, ...more])];
  for (const [i, [id, where, line, count, ...rest]] of rows.entries()) {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!/^(n\d{1,15}|w\d{1,15}|r\d{1,15}(-\d{1,4})?)$/.test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    if (!["roof", "ground", "cover", ""].includes(where) || rest.length || (count !== undefined && !(Number.isInteger(count) && count > 0 && count < 100_000))) { say("has a place or a count we don't use"); continue; }
    if (!Array.isArray(line) || line.length % 2 || !line.length || line.length === 4 || line.length > 20_000 || !line.every(Number.isInteger)) { say("needs a spot or an outline"); continue; }
    const at = unpack(line);
    // A district may reach far past the edge.
    if (i < panels.length && Math.max(...exact({ lat: at[0][0], lon: at[0][1] }).map(Math.abs)) / 2 > reach + 3000) say("is outside this map");
  }
  return bad;
}
/** `stairs.json` is made by a command: [map id, kind, line, width]. The line is in steps of millionths of a degree. The width is only there when the map has one, or one for each corner. `terraces` are the level places between wide stairs: [map id, outline]. */
export function checkStairs({ source, license, read, flights, terraces = [], ...more }, { center, reach }) {
  // Nobody reads these long files line by line, so no words of someone's own can stand in one.
  if (source !== STAIRS_FROM.source || license !== STAIRS_FROM.license || Object.keys(more).length || !DAY.test(read ?? "") || !Array.isArray(flights) || !Array.isArray(terraces)) return ["must be made with npm run stairs"];
  const bad = [], ids = new Set(), { exact } = project(center), fits = (w, most = WIDE.most) => w >= WIDE.least && w <= most, outside = (line) => unpack(line).some(([lat, lon]) => !(Math.max(...exact({ lat, lon }).map(Math.abs)) / 2 <= reach + 5));
  for (const [id, kind, line, wide, ...rest] of flights) {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!/^w\d{1,15}(-\d{1,4})?$/.test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    if (!STAIRS.includes(kind) || rest.length || (wide !== undefined && !(Array.isArray(wide) ? wide.length === line?.length / 2 && wide.every((w) => fits(w, WIDE.grand)) : fits(wide)))) { say("has a kind or a width we don't use"); continue; }
    if (!Array.isArray(line) || line.length % 2 || line.length < 4 || !line.every(Number.isInteger)) { say("needs a line of 2 or more corners"); continue; }
    if (outside(line)) say("is outside this map");
  }
  for (const [id, ring, ...rest] of terraces) {
    if (!/^[wr]\d{1,15}$/.test(id ?? "") || rest.length || !Array.isArray(ring) || ring.length % 2 || ring.length < 6 || !ring.every(Number.isInteger)) bad.push(`${id}: a terrace needs its map id and an outline`);
    else if (outside(ring)) bad.push(`${id}: is outside this map`);
  }
  return bad;
}
/** `footpaths.json` is made by a command: [map id, kind, line, width] for each path and [map id, kind, outline, ...holes] for each square, in steps of millionths of a degree. */
export function checkFootpaths({ source, license, read, paths, squares, ...more }, { center, reach }) {
  // Nobody reads these long files line by line, so no words of someone's own can stand in one.
  if (source !== PATHS_FROM.source || license !== PATHS_FROM.license || Object.keys(more).length || !DAY.test(read ?? "") || !Array.isArray(paths) || !Array.isArray(squares)) return ["must be made with npm run footpaths"];
  const bad = [], ids = new Set(), { exact } = project(center);
  const test = (id, kind, lines, least) => {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!/^[wr]\d{1,15}(-\d{1,4})?$/.test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    if (!FOOTPATHS.includes(kind)) say("has a kind we don't use");
    for (const line of lines) {
      if (!Array.isArray(line) || line.length % 2 || line.length < least * 2 || !line.every(Number.isInteger)) say(`needs a line of ${least} or more corners`);
      else if (unpack(line).some(([lat, lon]) => !(Math.max(...exact({ lat, lon }).map(Math.abs)) / 2 <= reach + 5))) say("is outside this map");
    }
  };
  for (const [id, kind, line, wide, ...rest] of paths) { test(id, kind, [line], 2); if (rest.length || !(wide >= PATH_WIDE.least && wide <= PATH_WIDE.most)) bad.push(`${id}: has a width we don't use`); }
  for (const [id, kind, ...rings] of squares) test(id, kind, rings.length ? rings : [null], 3);
  return bad;
}
/** Tiled stairs, in `place.json`. Only their colors are drawn, because the pictures on them belong to their artists. */
export function checkMosaics(mosaics, file) {
  if (mosaics === undefined) return [];
  if (!Array.isArray(mosaics)) return ['"mosaics" must be a list'];
  const known = new Set(file?.flights?.map((f) => f[0]));
  return mosaics.flatMap((m) => [
    !m?.name && '"mosaics" needs a "name" for each', !(m?.colors?.length > 1 && m.colors.every((c) => HEX.test(c))) && `${m?.name}: "colors" needs two or more, from the lowest step to the highest`,
    m?.ribbons !== undefined && !(m.ribbons?.length > 1 && m.ribbons.every((c) => HEX.test(c))) && `${m?.name}: "ribbons" needs two or more colors, from the lowest step to the highest`, m?.garden !== undefined && !(m.garden >= 1 && m.garden <= 12) && `${m?.name}: "garden" is how many meters are planted on both sides, from 1 to 12`,
    !/^https:\/\//.test(m?.source ?? "") && `${m?.name}: needs a "source", a page that describes it`, ...(m?.flights?.length ? m.flights.filter((f) => !known.has(f)).map((f) => `${m.name}: ${f} isn't in stairs.json`) : [`${m?.name}: needs "flights", their map ids`]),
  ].filter(Boolean));
}
/** `windowless.json` is made by a command: the map ids of tanks, bridge piers and other buildings without windows. */
export function checkWindowless(ids) {
  return Array.isArray(ids) && ids.length > 0 && ids.every((id) => /^[wr]\d+$/.test(id)) && new Set(ids).size === ids.length ? [] : ["must be a list of map ids, such as [\"w236374789\"], each one once"];
}
/** `piers.json` is made by a command: [map id, kind, line, width] for each pier and [map id, outline] for each marina, both in steps of millionths of a degree. */
export function checkPiers({ source, license, read, piers, marinas, ...other }, { center, reach }) {
  // Nothing else may stand in this file, not even a note.
  if (source !== "OpenStreetMap contributors" || license !== "ODbL" || typeof read !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(read) || Object.keys(other).length || !Array.isArray(piers) || !Array.isArray(marinas)) return ["must be made with npm run piers"];
  const bad = [], ids = new Set(), { exact } = project(center);
  const test = (id, line, least, say) => {
    if (!Array.isArray(line) || line.length % 2 || line.length < least * 2 || !line.every(Number.isInteger)) return say(`needs a line of ${least} or more corners`);
    const far = unpack(line).map(([lat, lon]) => Math.max(...exact({ lat, lon }).map(Math.abs)) / 2);
    if (Math.min(...far) > reach + 5) say("is outside this map");
    else if (!(Math.max(...far) <= reach + 10_000)) say("is too long for one pier or marina");
  };
  for (const [id, kind, line, wide, ...rest] of piers) {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!/^w\d{1,15}$/.test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    if (!PIERS.includes(kind) || rest.length || (wide !== undefined && (isArea(kind) || typeof wide !== "number" || !(wide >= PIER_WIDE[0] && wide <= PIER_WIDE[1])))) { say("has a kind or a width we don't use"); continue; }
    test(id, line, isArea(kind) ? 3 : 2, say);
  }
  for (const [id, line, ...rest] of marinas) { const say = (m) => bad.push(`${id}: ${m}`); if (!/^[wr]\d{1,15}$/.test(id ?? "") || rest.length) say("needs its own map id"); test(id, line, 3, say); }
  return bad;
}

/** `ports.json` is made by a command: [map id, outline] for each container terminal and [map id, spot] for each crane, in steps of millionths of a degree. Both can end in "idle". */
export function checkPorts({ source, license, read, terminals, cranes, ...other }, { center, reach }) {
  if (source !== "OpenStreetMap contributors" || license !== "ODbL" || typeof read !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(read) || Object.keys(other).length || !Array.isArray(terminals) || !Array.isArray(cranes)) return ["must be made with npm run ports"];
  const bad = [], ids = new Set(), { exact } = project(center);
  for (const [list, least, most] of [[terminals, 3, Infinity], [cranes, 1, 1]]) for (const [id, line, ...rest] of list) {
    const say = (m) => bad.push(`${id}: ${m}`), known = `${id},${least > 1 ? JSON.stringify(line) : ""}`;
    if (!/^[nwr]\d{1,15}$/.test(id ?? "") || ids.has(known)) say("needs its own map id");
    ids.add(known);
    if (rest.length > 1 || (rest.length && rest[0] !== "idle")) say('can only end in "idle"');
    if (!Array.isArray(line) || line.length % 2 || line.length < least * 2 || line.length > most * 2 || !line.every(Number.isInteger)) { say(least > 1 ? "needs an outline of 3 or more corners" : "needs one spot"); continue; }
    const far = unpack(line).map(([lat, lon]) => Math.max(...exact({ lat, lon }).map(Math.abs)) / 2);
    if (Math.min(...far) > reach + 5) say("is outside this map");
    else if (!(Math.max(...far) <= reach + 10_000)) say("is too large for one terminal");
  }
  return bad;
}

/** `gardens.json` is made by a command: [map id, kind, line, height, width]. The line is in steps of millionths of a degree, and the last two are only there when the map has one. */
export function checkGardens({ source, read, plants }, { center, reach }) {
  if (!/OpenStreetMap/.test(source ?? "") || !DAY.test(read ?? "") || !Array.isArray(plants)) return ["must be made with npm run gardens"];
  const bad = [], ids = new Set(), { exact } = project(center), within = (v, [least, most]) => v === undefined || v === 0 || (v >= least && v <= most);
  for (const [id, kind, line, high, wide, ...rest] of plants) {
    const say = (m) => bad.push(`${id}: ${m}`);
    if (!(WILDS.includes(kind) ? /^[wrs]\d{1,15}$/ : TALL.includes(kind) ? /^[wr]\d{1,15}$/ : /^[nw]\d{1,15}$/).test(id ?? "") || ids.has(id)) say("needs its own map id");
    ids.add(id);
    const least = { hedge: 2, shrub: 1 }[kind] ?? 3;
    if (!PLANTS.includes(kind) || rest.length || !within(high, SIZES.high) || !within(wide, SIZES.wide)) { say("has a kind or a size we don't use"); continue; }
    if (!Array.isArray(line) || line.length % 2 || line.length < least * 2 || !line.every(Number.isInteger)) { say(`needs a line of ${least} or more corners`); continue; }
    const far = unpack(line).map(([lat, lon]) => Math.max(...exact({ lat, lon }).map(Math.abs)) / 2);
    if (Math.min(...far) > reach + 5) say("is outside this map");
    else if (!(Math.max(...far) <= reach + 3000) || far.length > 2000) say("is too long for one plant");
  }
  return bad;
}

/** `pools.json`: splash pools and fountains, from a command or, with a "by", built by hand. Heights are in meters above the ground around each pool. */
export function checkPools({ source, read, pools }, { center, reach }) {
  if (!/OpenStreetMap/.test(source ?? "") || !DAY.test(read ?? "") || !Array.isArray(pools) || pools.length > WATER.pools) return ["must be made with npm run pools, and can have pools of your own with a \"by\""];
  const bad = [], ids = new Set(), { to } = project(center), near = (p) => spot(p) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 <= reach + 5);
  const size = (v, [least, most]) => Number.isFinite(v) && v >= least && v <= most, outline = (r) => Array.isArray(r) && r.length > 2 && r.length <= WATER.corners && r.every((p) => p?.length === 2 && near(p)), paint = (c) => c === undefined || HEX.test(c);
  let jets = 0, stones = 0, falls = 0;
  for (const p of pools) {
    const say = (m) => bad.push(`${p?.id}: ${m}`);
    if (!/^([wr]\d{1,15}|[a-z0-9-]+)$/.test(p?.id ?? "") || ids.has(p.id)) say("needs its own id");
    ids.add(p?.id);
    if (!ID.test(p?.id ?? "") && !p?.by) say("needs a \"by\" with your GitHub username, or the command leaves it out next time");
    if (p?.by && (!Array.isArray(p.sources) || !p.sources.length || !p.sources.every((s) => /^https:\/\//.test(s?.url ?? "") && DAY.test(s.checked ?? "")))) say("needs \"sources\", each with its \"url\" and the day you \"checked\" it");
    if (!p?.basins?.length) { say("needs \"basins\""); continue; }
    for (const b of p.basins) if (!outline(b.ring) || !size(b.depth, POOL.depth) || !size(b.up ?? 0, POOL.up) || !size(b.rim ?? 0, POOL.rim) || !((b.floor ?? "stone") in FLOORS) || !paint(b.paint)) say("has a basin with an outline, a size or a floor we don't use");
    for (const s of p.stones ?? []) if (!outline(s.ring) || ![s.top].flat().every((t) => size(t, POOL.top)) || (Array.isArray(s.top) && s.top.length !== s.ring.length) || !paint(s.paint)) say("has a stone with an outline or a height we don't use");
    for (const [lat, lon, high, far = 0, , up = 0] of p.jets ?? []) if (!near([lat, lon]) || !size(high, POOL.high) || !size(far, POOL.reach) || !size(up, POOL.up)) say("has a jet that is off the map or too big");
    for (const f of p.falls ?? []) if (!near(f?.from) || !near(f?.to) || !(f.top > f.low) || !size(f.top, POOL.top)) say("has a fall that doesn't go down");
    jets += p.jets?.length ?? 0; stones += p.stones?.length ?? 0; falls += p.falls?.length ?? 0;
  }
  if (jets > WATER.jets || stones > WATER.stones || falls > WATER.falls) bad.push(`all pools together have ${jets} jets, ${stones} stones and ${falls} falls, over the limit of ${WATER.jets}, ${WATER.stones} and ${WATER.falls}`);
  return bad;
}

/** Grass that is left to grow tall, in place.json. `planted` is what `gardens.json` has. */
export function checkTallGrass(list, planted = []) {
  if (!Array.isArray(list) || !list.length) return ["\"tallGrass\" must be a list of meadows"];
  const bad = [], ids = new Set();
  list.forEach((g, i) => {
    const say = (m) => bad.push(`tall grass ${g?.id ?? i + 1} ${m}`);
    if (!/^[wr]\d{1,15}$/.test(g?.id ?? "") || ids.has(g.id)) say("needs the \"id\" of its own outline on the map, such as w771241208");
    ids.add(g?.id);
    if (WILDS.includes(g?.kind) || !TALL.includes(g?.kind)) say(`needs a "kind": ${TALL.filter((k) => !WILDS.includes(k)).join(" or ")}`);
    if (!(g?.high >= 0.25 && g.high <= 2.5)) say("needs \"high\", its usual height from 0.25 to 2.5 meters");
    const at = link(g?.source, "its source"), when = day(g?.checked);
    if (at) say(at);
    if (when) say(when);
    if (!planted.some(([id, kind, , high]) => id === g?.id && kind === g?.kind && high === g?.high)) say("isn't in gardens.json yet. Run \"npm run gardens\"");
  });
  for (const [id, kind] of planted) if (TALL.includes(kind) && !WILDS.includes(kind) && !ids.has(id)) bad.push(`tall grass ${id} is in gardens.json but not in the list. Run "npm run gardens"`);
  return bad;
}

/** What a place says about its wild grass in place.json, where its climate isn't enough: `false` for none, or "rain", "high" and "parks". `garden` is `gardens.json`. */
export function checkWildGrass(wild, garden, sources = []) {
  const bad = [], { rain, high, parks, source, checked } = wild || {}, say = (m) => bad.push(`"wildGrass" ${m}`), planted = garden?.plants?.filter(([, kind]) => WILDS.includes(kind)) ?? [], credited = (word) => sources.some((s) => word.test(s.name ?? ""));
  if (planted.some(([id]) => /^s/.test(id)) && !credited(/WorldCover/)) say("uses ESA WorldCover, so credit it in \"sources\"");
  if (planted.length && !rain && !credited(/ERA5/)) say("takes its rain from the World Bank's climate data, so credit it in \"sources\"");
  if (planted.length && !(garden.rain >= 0)) say("has no rain in gardens.json. Run \"npm run gardens\"");
  if (wild === undefined) return bad;
  if (wild === false) { if (planted.length) say("is off, but some is in gardens.json. Run \"npm run gardens\""); return bad; }
  if (!wild || typeof wild !== "object" || Array.isArray(wild)) return [...bad, "\"wildGrass\" must be false, or say something about its rain, its height or its parks"];
  if (rain !== undefined) {
    if (!Array.isArray(rain) || rain.length !== 12 || !rain.every((n) => Number.isInteger(n) && n >= 0 && n < 2000)) say("needs \"rain\" to be the average millimeters of each month from January to December");
    else if (garden?.rain !== rain.reduce((s, n) => s + n, 0)) say("doesn't match gardens.json. Run \"npm run gardens\"");
  }
  if (high !== undefined && !(high >= 0.25 && high <= 2.5)) say("needs \"high\", its usual height, to be from 0.25 to 2.5 meters");
  if (parks !== undefined && !(Array.isArray(parks) && parks.every((id) => /^[wr]\d{1,15}$/.test(id)))) say("needs \"parks\" to be a list of map ids, such as r8346137");
  if (rain !== undefined || high !== undefined) for (const m of [link(source, "its source"), day(checked)]) if (m) say(m);
  return bad;
}

/** Squares and stairs below the street, in place.json. */
export function checkPits(pits, { center, reach }) {
  if (!Array.isArray(pits)) return ["\"pits\" must be a list"];
  const bad = [], { to } = project(center), near = (p) => spot(p) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 < reach);
  pits.forEach((p, i) => {
    const say = (m) => bad.push(`pit ${p?.name ?? i + 1} ${m}`);
    if (!text(p?.name, 80)) say("needs a \"name\"");
    if (!Array.isArray(p?.edge) || p.edge.length < 3 || !p.edge.every((c) => c?.length === 2 && near(c))) say("needs an \"edge\" of three or more [latitude, longitude] corners on the map");
    if (!p?.floor?.length || !p.floor.every((f) => f?.length > 2 && f.every((c) => c?.length === 3 && near(c.slice(0, 2)) && Number.isFinite(c[2])))) say("needs a \"floor\" of flat pieces, each with three or more [latitude, longitude, meters above the sea] corners");
  });
  const corners = pits.reduce((n, p) => n + (p?.edge?.length ?? 0), 0);
  if (corners > EDGES) bad.push(`the edges of all pits have ${corners} corners, over the limit of ${EDGES}`);
  return bad;
}

const STRINGS = ["warm", "gold", "white", "blue", "red", "green", "purple", "ice", "candy", "holly", "multi"];
/** `christmas.json` holds the lights that someone hung by hand for the nights around Christmas. The rest of the city is lit without it knowing which home has which. */
export function checkChristmas(plan, { center, reach }) {
  const bad = [], { to } = project(center), here = (p) => spot(p?.slice(0, 2)) && to({ lat: p[0], lon: p[1] }).every((v) => Math.abs(v) / 2 < reach * 1.05);
  if (!text(plan.by, 40)) bad.push("needs \"by\", the GitHub username of whoever made it");
  if (!plan.sources?.length || !plan.sources.every((s) => /^https:\/\//.test(s))) bad.push("needs \"sources\", the pages its lights came from");
  if (!text(plan.notes, 2000)) bad.push("needs \"notes\" that say what is made up");
  for (const k of noDay(plan)) bad.push(`needs "${k}", the ${k === "from" ? "first" : "last"} day the lights are on, such as "11-20"`);
  if (plan.center && !(here(plan.center.at) && plan.center.within > 0 && plan.center.within <= 2000)) bad.push("center needs a spot on this map, and \"within\" up to 2,000 meters");
  (plan.trees ?? []).forEach((t, i) => { if (!(here(t.at) && t.high >= 2 && t.high <= 60 && STRINGS.includes(t.kind))) bad.push(`tree ${i + 1} needs its spot, a height from 2 to 60 meters and a kind of light`); });
  (plan.strings ?? []).forEach((s, i) => { if (!(s.line?.length > 1 && s.line.every((p) => here(p) && Number.isFinite(p[2]) && p[2] >= 0 && p[2] < 150) && STRINGS.includes(s.kind) && (s.every === undefined || (s.every >= 0.1 && s.every <= 5)))) bad.push(`string ${i + 1} is missing something, or isn't on this map`); });
  const points = (plan.strings ?? []).reduce((n, s) => n + (s.line?.length ?? 0), 0);
  if (points > 40_000) bad.push(`has ${points} points, over the limit of 40,000`);
  return bad;
}

/** The inside of one building. */
const INSIDE = 2 * MB;
/** Kinds of building in `facts.json` that people live in. */
const HOMES = /^(apartments?|bungalow|detached|dormitory|house|residential|semidetached_house|terrace)$/;
/** Kinds of building whose inside is about security, even where a part of it is open. */
const SECURE = /^(barracks|bunker|diplomatic|embassy|military|police|prison)$/;
/** Whether the pavement of an airfield can be drawn. `engine/airfield.ts` explains the numbers. */
export const isAirfield = (layers) => Array.isArray(layers) && layers.every((layer) => {
  if (!Array.isArray(layer) || !layer.every(Number.isSafeInteger) || !(layer[0] >= 0 && layer[0] <= 0xffffff)) return false;
  let i = 1;
  while (i < layer.length && layer[i] >= 3) i += 1 + 2 * layer[i];
  return i === layer.length && i > 1;
});

/** The most triangles an inside can have, and the most lamps and beams at one time of day, so a phone can draw it. */
const INSIDE_TRIANGLES = 60_000, INSIDE_LIGHTS = 4;
/** A room's model must hold everything itself, in plain shapes and colors. */
export function checkInteriorModel(bytes) {
  let g;
  try {
    if (bytes.toString("latin1", 0, 4) !== "glTF" || bytes.readUInt32LE(4) !== 2) throw new Error();
    g = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
  } catch { return ["isn't a glTF Binary (.glb) file"]; }
  const bad = [], say = (m) => bad.push(m);
  if ([...(g.buffers ?? []), ...(g.images ?? [])].some((x) => x.uri !== undefined)) say("links to another file. Put everything inside the .glb");
  if (g.images?.length || g.textures?.length) say("has pictures, which aren't shown. Use plain colors");
  if (g.extensionsRequired?.length || g.extensionsUsed?.includes("EXT_mesh_gpu_instancing")) say("needs extensions, such as compression or instancing. Export it without them");
  let triangles = 0;
  for (const node of g.nodes ?? []) for (const p of g.meshes?.[node.mesh]?.primitives ?? []) triangles += (g.accessors?.[p.indices ?? p.attributes?.POSITION]?.count ?? 0) / 3;
  if (triangles > INSIDE_TRIANGLES) say(`has ${Math.round(triangles)} triangles, over the limit of ${INSIDE_TRIANGLES}`);
  return bad;
}

/** What is wrong with a room's light at one time of day. */
function checkRoomLight(x, when) {
  const color = (c) => /^#[0-9a-f]{6}$/i.test(c ?? ""), high = (v) => Array.isArray(v) && v.length === 3 && v.every((q) => Number.isFinite(q) && Math.abs(q) < 500), strength = (v) => v >= 0 && v <= 5;
  const lamps = x?.lamps ?? [], spots = x?.spots ?? [];
  if (!(color(x?.sky) && color(x?.floor) && color(x?.background) && strength(x?.fill))) return `"light.${when}" needs "sky", "floor" and "background" colors as "#rrggbb", and "fill" from 0 to 5`;
  if (!lamps.every((l) => high(l.at) && color(l.color) && strength(l.strength))) return `each of "light.${when}.lamps" needs "at" as [east, north, up], a "color" and a "strength" from 0 to 5`;
  if (!spots.every((l) => high(l.from) && high(l.to) && color(l.color) && strength(l.strength) && l.angle >= 1 && l.angle <= 89)) return `each of "light.${when}.spots" needs "from", "to", a "color", a "strength" from 0 to 5 and an "angle" from 1 to 89`;
  if (lamps.length + spots.length > INSIDE_LIGHTS) return `"light.${when}" has over ${INSIDE_LIGHTS} lamps and spots`;
  return null;
}

/** Only public places get an inside. `use` is the building's kind, and `homes` the ids in `private` in `place.json`. */
export function checkInterior(x, file, known, { use, homes = [] } = {}) {
  const bad = [], say = (m) => bad.push(m), meters = (v, n) => Array.isArray(v) && v.length === n && v.every((q) => Number.isFinite(q) && Math.abs(q) < 500);
  if (x.id !== file.replace(/\.json$/, "") || !ID.test(x.id ?? "")) say("\"id\" must be the building's map id, and match the file's name");
  else if (!known.has(x.id)) say(`there is no building ${x.id} on this map`);
  for (const k of ["name", "by", "license", "notes"]) if (!text(x[k], k === "notes" ? 1000 : 100)) say(`needs "${k}"`);
  if (homes.includes(x.id)) say(`${x.id} is a private home, so it can't have an inside`);
  else if (HOMES.test(use ?? "")) say(`the map says ${x.id} is a place where people live ("${use}"), so it can't have an inside. If the map is wrong, fix it on OpenStreetMap`);
  if (SECURE.test(use ?? "")) say(`the map says ${x.id} is a secured place ("${use}"), so it can't have an inside`);
  if (link(x.public?.source, "a source") || !DAY.test(x.public?.checked ?? "")) say("needs \"public\", with the \"source\" page that says anyone may visit, and \"checked\", the date you looked. Only public places get an inside");
  if (!spot(x.door) || !(x.reach >= 1 && x.reach <= 60)) say("needs \"door\" as [latitude, longitude], and \"reach\" from 1 to 60 meters");
  if (!meters(x.start?.at, 2) || !Number.isFinite(x.start?.facing)) say("\"start\" needs \"at\" as [east, north] and \"facing\"");
  if (!(x.outline?.length >= 3 && x.outline.every((q) => meters(q, 2)))) say("\"outline\" needs three or more [east, north] corners");
  if (x.columns && !x.columns.every((q) => meters(q, 3) && q[2] > 0)) say("each of \"columns\" is [east, north, radius]");
  if (meters(x.start?.at, 2) && x.outline?.length >= 3) {
    const [e, n] = x.start.at;
    if (!onFloor(x, e, -n) || (x.columns ?? []).some(([ce, cn, r]) => Math.hypot(e - ce, n - cn) < r)) say("\"start\" must be on the floor, inside the outline and not in a column");
  }
  if (x.light !== undefined) for (const when of ["day", "night"]) { if (when === "night" && x.light.night === undefined) continue; const m = checkRoomLight(x.light[when], when); if (m) say(m); }
  if (!(x.ceiling?.wall >= 2)) say("\"ceiling\" needs a \"wall\" of 2 meters or more");
  if (x.model !== `${x.id}.glb`) say("\"model\" must be the .glb file of the same name");
  if (!DAY.test(x.checked ?? "")) say("needs \"checked\", the date you looked");
  if (!x.sources?.length) say("needs \"sources\"");
  for (const s of x.sources ?? []) { const m = link(s, "a source"); if (m) say(m); }
  return bad;
}

/** Credits under other terms, and what was learned while building the place. */
const NOTES = /^((SOURCES|LESSONS)\.md|layers\.json)$/;
const pitched = new Set([ROOF.point, ROOF.dome, ROOF.gable, ROOF.slope, ROOF.mansard, ROOF.vault]);

function roofAdvice(parts) {
  let count = 0, worst = 0, index;
  for (const [i, [top, base, roof, rise]] of parts.entries()) {
    if (!pitched.has(roof)) continue;
    // Packed heights are in half meters, sometimes fractional in survey imports.
    const below = (base + rise - top) / 2;
    if (!(below > 1e-6)) continue;
    count++;
    if (below > worst) { worst = below; index = i; }
  }
  if (!count) return null;
  const id = parts[index][9];
  return `scene.json: ${count} roof section${count === 1 ? "" : "s"} with eaves below the section base. Check the roof fit against the source, starting with ${id ? `${id} ` : ""}parts[${index}] (${+worst.toFixed(3)} m below)`;
}

export function checkPlace(folder) {
  const bad = [], over = [], say = (where, m) => bad.push(`${where}: ${m}`), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  let place, scene, size = 0;
  for (const f of readdirSync(folder)) {
    if (f === "buildings" || f === "businesses" || f === "bridges" || f === "models" || f === "near" || f === "interiors" || f === ".DS_Store") continue;
    // Written for people or for our commands, and never downloaded by the site.
    if (NOTES.test(f)) { if (statSync(join(folder, f)).size > 40_000) say(f, "is over 40 KB. Keep only what the next person needs"); continue; }
    if (f === "sites.json" || f === "airports.json") continue; // downloadOfPlace reads them.
    if (!FILES.test(f)) say(f, "isn't a file we use. Places hold data only, never code");
    else if (LATER.test(f)) { const { size: big } = statSync(join(folder, f)); if (big > 6 * MB) say("size", `${f} is ${(big / MB).toFixed(1)} MB, over its 6 MB limit`); }
  }
  try { place = read("place.json"); scene = read("scene.json"); if (existsSync(join(folder, "facts.json"))) read("facts.json"); } catch (e) { return { bad: [`${folder}: ${e.message}`], over, edits: 0 }; }
  try { size = downloadOfPlace(folder); } catch (e) { say(existsSync(join(folder, "airports.json")) ? "airports.json" : "sites.json", e.message); }
  if (size > DOWNLOAD) over.push(`size: opening this place downloads ${(size / MB).toFixed(1)} MB, over the goal of ${DOWNLOAD / MB} MB. It can go in as it is, and anyone can make it lighter later`);
  const roofs = roofAdvice(scene.parts ?? []);
  if (roofs) over.push(roofs);
  const detailed = existsSync(join(folder, "models")) ? readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).map((f) => read(`models/${f}`)).filter((m) => m.near).map((m) => m.id) : [], files = existsSync(join(folder, "near")) ? readdirSync(join(folder, "near")).filter((f) => f !== ".DS_Store") : [];
  for (const m of checkNear(detailed, files, (f) => readFileSync(join(folder, "near", f)))) say("near", m);
  if (existsSync(join(folder, NOTED))) try { for (const m of checkLayers(read(NOTED))) say(NOTED, m); } catch (e) { say(NOTED, e.message); }
  if (place.id !== relative("places", folder).replaceAll("\\", "/") && !folder.endsWith(place.id)) say("place.json", "\"id\" must match its folder");
  for (const m of checkAddress(place, placeFolders().map((f) => relative("places", f).replaceAll("\\", "/")))) say("place.json", m);
  if (Array.isArray(place.center)) for (const m of checkWithin(place, placesIn(placeFolders()), { day, link })) say("place.json", m);
  if (!place.maintainers?.length || !place.maintainers.every((m) => /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(m))) say("place.json", "\"maintainers\" must list the GitHub username of whoever added the place, for the contributors page");
  for (const k of ["name", "country", "style"]) if (!text(place[k], 100)) say("place.json", `needs "${k}"`);
  const ownStyle = existsSync(join(folder, "style.json"));
  if (ownStyle) try { for (const m of checkStyle(read("style.json"))) say("style.json", m); } catch (e) { say("style.json", e.message); }
  for (const m of checkStyleName(place, ownStyle, Object.keys(STYLES), placeFolders().filter((f) => existsSync(join(f, "place.json")) && JSON.parse(readFileSync(join(f, "place.json"), "utf8")).style === place.style))) say("place.json", m);
  if (existsSync(join(folder, "houses.json"))) try { for (const m of checkHouses(read("houses.json"), place.center, existsSync(join(folder, "road-facts.json")) ? read("road-facts.json") : undefined, recordsOf(folder) !== undefined)) say("houses.json", m); } catch (e) { say("houses.json", e.message); }
  if (!["city", "park"].includes(place.kind)) say("place.json", "\"kind\" must be city or park");
  if (place.famousTrees) for (const m of checkFamousTrees(place.famousTrees)) say("place.json", m);
  for (const h of place.hillsInWater ?? []) if (!(Array.isArray(h.at) && h.at.length === 2 && h.at.every(Number.isFinite) && h.radius > 0 && h.radius <= 5000 && h.why)) say("place.json", "each of \"hillsInWater\" needs \"at\", a \"radius\" of at most 5000 m and \"why\"");
  if (place.tallGrass) for (const m of checkTallGrass(place.tallGrass, existsSync(join(folder, "gardens.json")) ? read("gardens.json").plants : [])) say("place.json", m);
  for (const m of checkWildGrass(place.wildGrass, existsSync(join(folder, "gardens.json")) ? read("gardens.json") : null, place.sources)) say("place.json", m);
  for (const m of checkMosaics(place.mosaics, existsSync(join(folder, "stairs.json")) ? read("stairs.json") : null)) say("place.json", m);
  if (place.blossoms) for (const m of checkBlossoms(place.blossoms)) say("place.json", m);
  if (place.rock) for (const m of checkRock(place.rock)) say("place.json", m);
  if (place.woods) for (const m of checkWoods(place.woods)) say("place.json", m);
  if (place.named) for (const m of checkNamed(place.named)) say("place.json", m);
  if (place.cobbles !== undefined) for (const m of checkCobbles(place.cobbles)) say("place.json", m);
  if (place.mappedSidewalks !== undefined) for (const m of checkMappedSidewalks(place.mappedSidewalks)) say("place.json", m);
  if (!spot(place.center)) say("place.json", "\"center\" must be [latitude, longitude]");
  if (!place.sources?.some((s) => /OpenStreetMap/.test(s.name))) say("place.json", "must credit OpenStreetMap in \"sources\"");
  for (const s of place.sources ?? []) { const m = link(s?.url, `the link of the source "${s?.name}"`); if (m) say("place.json", m); }
  if (!scene.buildings?.length && place.kind === "city") say("scene.json", "has no buildings");
  if (scene.banks?.some((i) => !Number.isInteger(i) || !(scene.decks?.[i]?.[0] >= 2))) say("scene.json", "\"banks\" must be places in the list of \"decks\". Run \"npm run roads\" again");
  if (scene.posts?.some((p) => p.length !== 5 || !p.every(Number.isFinite))) say("scene.json", "each of \"posts\" needs five numbers. Run \"npm run roads\" again");
  if (scene.floors?.some((f) => !(f[0] >= 2) || f.length < 7 || f.length % 3 !== 1 || !f.every(Number.isFinite))) say("scene.json", "each of \"floors\" needs a width of at least 2, then two or more spots with heights, like \"decks\"");
  if (scene.airfield && !isAirfield(scene.airfield)) say("scene.json", "each color of \"airfield\" needs a color number, then patches: how many corners, at least 3, and two whole numbers for each");
  const fine = scene.hills?.fine, cells = (scene.hills?.across ?? 1) ** 2;
  if (fine && !(Number.isInteger(fine.across) && fine.across > 1 && fine.steps?.length === fine.squares?.length * fine.across ** 2 && fine.squares.every((q, i) => Number.isInteger(q) && (q > 0 || (!i && q >= 0))) && fine.squares.reduce((a, b) => a + b, 0) < cells)) say("scene.json", "\"hills.fine\" needs \"across\", its squares in order, and across × across heights for each of them");
  if (scene.oneWay && !["roads", "decks"].every((k) => scene.oneWay[k]?.every((i) => scene[k]?.[i]?.[0] >= BUSY))) say("scene.json", "\"oneWay\" must be places in the lists of \"roads\" and \"decks\". Run \"npm run roads\" again");
  if (scene.oneWay?.lanes !== undefined) for (const m of motorLanes(scene.roads, scene.oneWay).errors) say("scene.json", m);
  for (const m of checkDrives(scene)) say("scene.json", m);
  for (const m of checkJoins(place, scene)) say("place.json", m);
  if (place.pits) { if (!scene.hills) say("place.json", "has \"pits\", which need a map with hills"); else for (const m of checkPits(place.pits, { center: place.center, reach: scene.reach })) say("place.json", m); }
  for (const m of checkWild(scene)) say("scene.json", m);
  const about = { center: place.center, reach: scene.reach, outlines: outlinesOf(scene), low: lowestOf(scene.hills) }, drawn = new Set(about.outlines.keys()), shapes = (Array.isArray(place.landmarks) ? place.landmarks : []).filter((l) => l?.shape && !checkBlocks(l.shape));
  // A bridge isn't a building, but its facts are kept like one's.
  for (const l of shapes) { if (drawn.has(l.id)) say("place.json", `landmark ${l.name} is already a building on this map, so it needs no "shape"`); else about.outlines.set(l.id, []); if (!read("facts.json")[l.id]?.name) say("facts.json", `needs an entry with the "name" of ${l.name}, ${l.id}, because it has a "shape"`); }
  if (existsSync(join(folder, "lights.json"))) { const { board } = read("lights.json"); for (const f of board ? [board, board.replace(".webp", "-small.webp")] : []) if (!existsSync(join(folder, f))) say("lights.json", `needs its picture ${f}. Phones load the small one`); }
  for (const [f, test] of [["street.json", checkStreet], ["furniture.json", (s) => checkFurniture(s, { ...place, reach: scene.reach })], ["signs.json", (s) => checkSigns(s, signPlace(folder, { ...place, reach: scene.reach }))], ["road-facts.json", (file) => checkRoadFacts(file, scene)], ["about.json", checkAbout], ["years.json", (file) => checkYears(file)], ["sights.json", checkSights], ["border.json", checkBorder], ["christmas.json", checkChristmas], ["rails.json", (file) => { const bad = checkRails(file); return bad.length || !scene.hills ? bad : checkRailGround(file, scene.hills); }], ["lifts.json", checkLifts], ["power.json", checkPower], ["postboxes.json", (file, about) => checkPostboxes(file, { ...about, id: place.id })], ["gardens.json", checkGardens], ["pools.json", checkPools], ["windowless.json", checkWindowless], ["footpaths.json", checkFootpaths], ["stairs.json", checkStairs], ["fences.json", (file, about) => checkFences(file, about, unpack)], ["solar.json", checkSolar], ["ports.json", checkPorts], ["piers.json", checkPiers], ["lights.json", checkLights]]) if (existsSync(join(folder, f))) try { for (const m of test(read(f), about).slice(0, 20)) say(f, m); } catch (e) { say(f, `can't be read: ${e.message}`); }
  const shaped = existsSync(join(folder, "buildings")) ? readdirSync(join(folder, "buildings")).filter((f) => f.endsWith(".json")).flatMap((f) => { try { const b = read(`buildings/${f}`); return b.sections?.length ? [b.id] : []; } catch { return []; } }) : [];
  let sights = [];
  try { sights = Object.keys(read("sights.json").sights); } catch { /* a city has none */ }
  const known = new Set([...(scene.buildings ?? []).map((b) => b[0]), ...(scene.parts ?? []).map((p) => p[9]), ...(scene.models ?? []).flatMap((m) => [m.id, ...(m.houses ?? []).map((h) => h[0])]), ...shaped, ...sights, ...shapes.map((l) => l.id)].filter(Boolean));
  for (const m of checkLandmarks(place.landmarks, known)) say("place.json", m);
  for (const m of checkBuried(shapes, place.center, scene.hills)) say("place.json", m);
  const names = existsSync(join(folder, "facts.json")) ? read("facts.json") : {};
  if (place.ownHouses !== undefined) for (const m of checkOwnHouses(place.ownHouses)) say("place.json", m);
  if (place.private !== undefined) {
    const from = (f, k) => { try { return read(f)[k]; } catch { return undefined; } };
    for (const m of checkPrivate(place.private, { facts: names, about: from("about.json", "buildings"), shops: from("street.json", "shops"), landmarks: place.landmarks })) say("place.json", m);
  }
  // The site looks a building up by its name.
  for (const l of Array.isArray(place.landmarks) ? place.landmarks : []) if (known.has(l?.id) && !sights.includes(l.id) && !l.shape && !names[l.id]?.name) say("facts.json", `${l.name} (${l.id}) has no "name", so the site can't look it up. "npm run ready" adds it, or add "name" to that entry yourself`);
  let edits = 0;
  const inside = join(folder, "interiors");
  if (existsSync(inside)) for (const f of readdirSync(inside)) {
    if (f === ".DS_Store") continue;
    const where = `interiors/${f}`;
    if (f.endsWith(".glb")) {
      for (const m of checkInteriorModel(readFileSync(join(inside, f)))) say(where, m);
      if (!existsSync(join(inside, f.replace(/glb$/, "json")))) say(where, "has no .json file of the same name");
      if (statSync(join(inside, f)).size > INSIDE) say("size", `${where} is over its ${INSIDE / MB} MB limit`);
      continue;
    }
    if (!f.endsWith(".json")) { say(where, "isn't a file we use"); continue; }
    edits++;
    try { for (const m of checkInterior(read(where), f, known, { use: names[f.slice(0, -5)]?.use, homes: Array.isArray(place.private) ? place.private : [] })) say(where, m); if (!existsSync(join(inside, f.replace(/json$/, "glb")))) say(where, "has no .glb model"); } catch (e) { say(where, `can't be read: ${e.message}`); }
  }
  for (const [kind, test] of [["buildings", checkBuilding], ["businesses", checkBusiness], ["bridges", checkBridge], ["models", checkModel]]) {
    if (!existsSync(join(folder, kind))) continue;
    for (const f of readdirSync(join(folder, kind))) {
      if (f === ".DS_Store") continue;
      edits++;
      if (!f.endsWith(".json")) { say(`${kind}/${f}`, "must be a .json file"); continue; }
      try {
        const x = read(`${kind}/${f}`);
        for (const m of test(x, f, about)) say(`${kind}/${f}`, m);
        if (kind === "models" && !place.sources?.some((s) => s.url && x.source?.startsWith(s.url))) say(`${kind}/${f}`, "comes from a project that \"sources\" in place.json doesn't credit");
      } catch (e) { say(`${kind}/${f}`, `can't be read: ${e.message}`); }
    }
  }
  return { bad, over, edits };
}

/** A word when nearly all of a place's trees have no species, so they all look alike. Only ever advice, so a pull request that was open before passes as it did. */
export function speciesAdvice(place, bytes, folder) {
  const { none, all } = unnamedIn(bytes);
  if (all < 500 || none < all * 0.95) return null;
  const how = place.woods || regionOf(place) ? `Run npm run woods -- ${folder}` : "Give it the usual trees of its woods, as \"woods\" in place.json, or of its region, in packages/opencities/src/regional-trees.json. See \"Mountains\" in AGENTS.md";
  return `${none.toLocaleString("en-US")} of its ${all.toLocaleString("en-US")} trees have no species, so they all look alike. ${how}`;
}

/** The stricter checks for the files a pull request changes in one place, and what is worth a look. */
export function checkChanges(folder, base, files, author) {
  const bad = [], path = folder.replaceAll("\\", "/"), json = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
  const place = json(join(folder, "place.json")), mine = files.filter((f) => f.startsWith(`${path}/`));
  if (!place || !mine.length) return { bad, look: [], ideas: [] };
  const wiki = [];
  const old = before(base, `${path}/place.json`);
  if (author && !old && ![author, ...OWNERS].some((n) => place.maintainers?.some((m) => m.toLowerCase() === n.toLowerCase()))) bad.push(`place.json: "maintainers" must list ${author}, who opened the pull request, so the contributors page credits them`);
  for (const f of mine) if (/\/(buildings|bridges|businesses|models)\/[^/]+\.json$/.test(f)) { const x = json(f); if (!x) continue; const was = before(base, f); if (citesWiki(x, was)) wiki.push(x.name ?? f); for (const m of checkContribution(x, was, { author, maintainers: place.maintainers })) bad.push(`${f.slice(path.length + 1)}: ${m}`); }
  const cited = wiki.length ? [`Wikipedia or Wikidata is a source for ${wiki.slice(0, 5).join(", ")}${wiki.length > 5 ? ` and ${wiki.length - 5} more` : ""}. That is fine, but if you know a better page, such as the building's own site, link that instead`] : [];
  if (mine.includes(`${path}/trees.bin`)) { const m = speciesAdvice(place, readFileSync(join(folder, "trees.bin")), path); if (m) cited.push(m); }
  const list = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => json(join(folder, kind, f))).filter(Boolean) : []);
  const bridges = mine.some((f) => /\/(scene\.json|(bridges|buildings)\/[^/]+\.json)$/.test(f)) ? list("bridges").filter((b) => b.ends?.length === 2) : [], full = mine.some((f) => /\/(place|scene|facts)\.json$/.test(f)), scene = full || bridges.length ? json(join(folder, "scene.json")) : null;
  const across = bridges.length ? blockedRoads(scene, bridges, place.center, list("buildings")) : [];
  if (across.length) cited.push(`${across.slice(0, 5).join(", ")}${across.length > 5 ? ` and ${across.length - 5} more` : ""} stand${across.length > 1 ? "" : "s"} across the road of a bridge, so nobody can pass. End it below the road, or leave an opening`);
  if (!full) return { bad, look: cited, ideas: [] };
  const shaped = new Set([...list("buildings").map((b) => b.id), ...list("models").flatMap((m) => [m.building, ...(m.replaces ?? [])])]);
  try { const { look, ideas } = adviseOn(place, scene, { facts: json(join(folder, "facts.json")) ?? {}, sights: json(join(folder, "sights.json"))?.sights ?? {}, outlines: outlinesOf(scene), shaped }); return { bad, look: [...cited, ...look], ideas }; } catch (e) { return { bad: [...bad, `can't be compared: ${e.message}`], look: cited, ideas: [] }; }
}

/** Says in one line how large a changed place is, how much of that the change adds, and what is allowed. `old` is null for a new place. */
export function sizeLine({ download, shapes }, old, limits) {
  const part = (what, now, was, most) => {
    const by = old ? now - was : 0, how = !old ? "" : Math.abs(by) < 0.05 ? ", as before" : `, ${Math.abs(by).toFixed(1)} MB ${by > 0 ? "more" : "less"} than before`;
    return `${what} ${now.toFixed(1)} MB${how} (${most})`;
  };
  return `${part("To open it, a visitor downloads", download, old?.download, `goal: at most ${limits.download}`)}. ${part("Its shapes take", shapes, old?.shapes, `at most ${limits.shapes}`)} of graphics memory.`;
}

/** On GitHub, each line also shows on the pull request. */
const note = (kind, m) => { if (process.env.GITHUB_ACTIONS) console.log(`::${kind}::${m.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`); };

/** Checks one place, and gives what to say about it: lines for the log, whose kind is null, and those that GitHub shows on the pull request. `more` comes from `check`, and a thread can take it too. */
export async function checkOne(folder, { base, files, touched }) {
  const { MOST, weightOfPlace } = await import("./weight.mjs"), limits = { download: DOWNLOAD / MB, shapes: MOST / 1e6 }, said = [], say = (kind, m) => said.push([kind, m]);
  let size;
  const { bad, over, edits } = checkPlace(folder), { bad: newer, look, ideas } = base ? checkChanges(folder, base, files, process.env.AUTHOR) : { bad: [], look: [], ideas: [] };
  if (!bad.length) {
    const shapes = weightOfPlace(folder) / 1e6;
    if (shapes > limits.shapes) bad.push(`size: its shapes take ${Math.round(shapes)} MB of graphics memory, over the ${limits.shapes} MB limit, and a phone's browser can reload the page then. Draw fewer buildings, or simplify the heaviest. See "Speed" in BUILDING.md`);
    // Only on a pull request, and for a place that it changes itself, so a check of every place stays as quick as it was.
    const download = (at) => downloadOfPlace(at) / MB;
    if (touched) try { size = sizeLine({ download: download(folder), shapes }, asBefore(base, folder, (was) => ({ download: download(was), shapes: weightOfPlace(was) / 1e6 })), limits); } catch (e) { size = `How much larger it got can't be said: ${e.message.split("\n")[0]}`; }
  }
  bad.push(...newer);
  say(null, `${bad.length ? "✗" : "✓"} ${folder}${edits ? ` (${edits} contributed)` : ""}`);
  for (const m of bad) { say(null, `    ${m}`); say("error", `${folder}: ${m}`); }
  for (const m of [...over, ...look]) { say(null, `    ! ${m}`); say("warning", `${folder}: ${m}`); }
  if (size) { say(null, `    ${size}`); say("notice", `${folder}: ${size}`); }
  if (ideas.length) say(null, `    An idea for later, never required: give ${ideas.join(", ")} a shape of their own`);
  // Never an error: a layer that lands in main while a city waits would stop that city. Only a new place gets the line on GitHub, because older ones are filled together.
  const due = bad.length ? [] : dueLayers(folder).map((l) => l.id);
  if (due.length && touched && !before(base, `${folder.replaceAll("\\", "/")}/place.json`)) say("notice", `${folder}: lacks ${due.join(", ")}. "npm run layers -- ${folder}" adds them`);
  return { said, due, ok: !bad.length };
}

export async function check(target) {
  let ok = true, base = null, files = [];
  try { base = baseOf(); if (base) files = changedSince(base); } catch (e) { if (process.env.BASE) throw e; }
  // On a pull request, places it can't have changed were checked when they reached main.
  const changed = !target && base && process.env.ONLY === "changed" ? allChangedSince(base) : null;
  const touched = changed ? placesTouched(changed) : null, folders = target ? [target.replace(/\/$/, "")] : touched ? touched.filter((f) => existsSync(f)) : placeFolders();
  if (touched) console.log(`This change can only alter ${folders.length} of ${placeFolders().length} places, so only those are checked.`);
  if (touched) {
    // A place that leaves a shared style can leave one other place alone on it, and main would fail there. GitHub gives a pull request from a fork no variables, so this stops one unless STYLE_CHECK says "off".
    const strict = process.env.STYLE_CHECK !== "off", left = new Set(changed.filter((f) => /^places\/[^/]+\/[^/]+\/place\.json$/.test(f)).map((f) => before(base, f)?.style).filter(Boolean));
    for (const m of checkOtherStyles(left.size ? placeFolders() : [], touched, left, Object.keys(STYLES))) { console.log(`${strict ? "✗" : "!"} ${m}`); note(strict ? "error" : "warning", m); if (strict) ok = false; }
  }
  for (const m of checkPlants()) { console.log(`✗ ${m}`); note("error", m); ok = false; }
  for (const m of checkRegions()) { console.log(`✗ ${m}`); note("error", m); ok = false; }
  const lacking = new Map();
  await inOrder(folders, { base, files, touched: !!touched }, checkOne, ({ said, due, ok: fine }) => {
    for (const id of due) lacking.set(id, (lacking.get(id) ?? 0) + 1);
    for (const [kind, m] of said) if (kind) note(kind, m); else console.log(m);
    if (!fine) ok = false;
  });
  if (lacking.size) console.log(folders.length === 1 ? `    Lacks ${[...lacking.keys()].join(", ")}. To add them: npm run layers -- ${folders[0]}` : `\nPlaces without these layers, or without a note that they have none: ${[...lacking].map(([id, n]) => `${id} in ${n}`).join(", ")}. "npm run layers -- ${folders.length > 20 ? "PLACE" : folders.join(" ")} --list" says more.`);
  console.log(ok ? "\nEverything passes. Next, look at it on the running site and run npm test." : "\nFix the lines above, then run it again.");
  return ok;
}
