import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";
import { addSigns, cornersFrom, english, plated, restyle, signPlace, signStyle } from "../src/builder/signs.mjs";
import { PLATED } from "../src/engine/explore/plate-styles.ts";
import { stationsFrom, systemsIn } from "../src/builder/stations.mjs";
import { checkSigns } from "../src/check.mjs";
import { flatten, withoutBuildings } from "../src/engine/data.ts";
import { groundOf } from "../src/engine/hills.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { postsOf, signalsNear } from "../src/engine/explore/posts.ts";
import { fontsFor, measure, styleFor, toSVG } from "../src/engine/explore/signs/index.js";
import { faceOf, mountSigns, street, streetSigns } from "../src/engine/explore/street-signs.ts";
import { thingsOf } from "../src/engine/explore/things.ts";

const sf = { center: [37.78, -122.42], reach: 1000, id: "us/san-francisco", name: "San Francisco" };
const corner = [...sf.center, 0, 90, 1, 0];
const file = { source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-27", style: "san-francisco", nodes: [2], names: [["Market Street"], ["Grant Avenue"]], corners: [corner] };

test("stop areas beat proximity, and only steps descending below street level get railings", () => {
  const node = (id, lon, tags) => ({ type: "node", id, lat: sf.center[0], lon, tags });
  const door = node(1, -122.42, { railway: "subway_entrance", public_transport: "stop_area" });
  const stop = (id, lon, name) => node(id, lon, { railway: "station", network: "BART", name });
  const area = { type: "relation", tags: { public_transport: "stop_area" }, members: [1, 3].map((ref) => ({ type: "node", ref })) };
  const steps = { type: "way", nodes: [4, 1], geometry: [node(4, -122.4199), door], tags: { highway: "steps", incline: "up", level: "-1;0" } };
  const rows = [door, stop(2, -122.4201, "Near"), stop(3, -122.421, "Far")];
  assert.deepEqual(stationsFrom([...rows, area, steps], sf)[0], [...sf.center, "bart", "Far", 90, 1]);
  for (const tags of [{ highway: "footway", tunnel: "yes" }, { highway: "steps" }, { highway: "steps", incline: "down", layer: "-1" }]) {
    const sign = stationsFrom([...rows, { ...steps, tags }], sf)[0];
    assert.equal(sign[3], "Near");
    assert.equal(sign.length, 5);
  }
});

test("a named stop may use its area's network, but a different railway's door stays off the map", () => {
  const at = { lat: sf.center[0], lon: sf.center[1], type: "node" };
  const stop = { ...at, id: 3, tags: { railway: "station", name: "Market" } };
  const door = { ...at, id: 4, tags: { railway: "subway_entrance" } };
  const area = { type: "relation", tags: { public_transport: "stop_area", network: "Muni" }, members: [3, 4].map((ref) => ({ type: "node", ref })) };
  assert.deepEqual(stationsFrom([stop, door, area], sf), [[...sf.center, "muni", "Market", 0]]);
  const other = { ...stop, id: 5, tags: { ...stop.tags, network: "Caltrain" } };
  const subway = { ...stop, lon: stop.lon + 0.001, tags: { ...stop.tags, network: "BART" } };
  assert.deepEqual(stationsFrom([other, subway, door], sf), [[subway.lat, subway.lon, "bart", "Market", 0]]);
});

test("Tokyo entrance operators distinguish Toei from a closer Tokyo Metro platform", () => {
  const place = { id: "jp/tokyo", center: [35.69, 139.76], reach: 1000 };
  const at = { type: "node", lat: 35.69, lon: 139.76 };
  const door = { ...at, id: 1, tags: { railway: "subway_entrance", network: "都営地下鉄" } };
  const metro = { ...at, id: 2, tags: { railway: "station", operator: "東京地下鉄", name: "東京" } };
  const toei = { ...at, id: 3, lon: 139.761, tags: { railway: "station", operator: "東京都交通局", name: "大手町" } };
  assert.deepEqual(stationsFrom([door, metro, toei], place), [[...place.center, "toei", "大手町", 90]]);
});

test("a commuter station on Stockholm's shared SL network isn't a metro stop", () => {
  const place = { id: "se/stockholm", center: [59.33, 18.06], reach: 1000 };
  const at = { type: "node", lat: 59.33, lon: 18.06 };
  const door = { ...at, id: 1, tags: { railway: "subway_entrance" } };
  const stop = { ...at, id: 2, tags: { railway: "station", network: "SL", name: "Stockholm City", station: "train" } };
  assert.deepEqual(stationsFrom([door, stop], place), []);
});

test("station-only maps survive restyling and reject malformed or misplaced signs", () => {
  const s = [...sf.center, "muni", "Market Street", 90, 1];
  const data = restyle({ ...file, corners: [], nodes: [], names: [], stations: [s] }, sf);
  assert.deepEqual(data.stations, [s]);
  assert.deepEqual(checkSigns(data, sf), []);
  assert.ok(checkSigns({ ...data, stationsRead: "yesterday" }, sf).length);
  for (const stations of [null, [null], [s.with(0, 0)], [s.with(2, "tube")], [s.with(3, "")], [s.with(4, 360)], [s.with(5, 2)]]) {
    assert.ok(checkSigns({ ...data, stations }, sf).length);
  }
});
const way = (id, name, points, tags) => ({
  id, type: "way", tags: { name, highway: "residential", ...tags }, nodes: points.map(([n]) => n),
  geometry: points.map(([, x, y]) => ({ lat: sf.center[0] + y / 111320, lon: sf.center[1] + x / (111320 * Math.cos(sf.center[0] * Math.PI / 180)) })),
});

test("a divided street, split ways and a pedestrian street make one crossing with two bearings", () => {
  const a = [2, 0, -6], b = [3, 0, 6], c = [4, 0, 60];
  const ways = [
    way(1, "Market Street", [[1, -20, -6], a, [5, 20, -6]], { "name:en": "Market Street", "name:zh": "市場街" }),
    way(2, "Market Street", [[6, 20, 6], b, [7, -20, 6]]),
    way(3, "Grant Avenue", [[8, 0, -20], a], { highway: "pedestrian" }),
    way(4, "Grant Avenue", [a, b, c], { highway: "pedestrian" }),
    way(5, "Market Street", [[9, -10, 50], c, [10, 10, 70]]),
  ];
  const data = cornersFrom(ways, sf);
  assert.deepEqual(data, cornersFrom(ways.reverse(), sf));
  assert.deepEqual(data.names, [["Grant Avenue"], ["Market Street"]]);
  assert.deepEqual(data.nodes, [2, 4]);
  assert.deepEqual(data.corners[0], [...sf.center, 0, 0, 1, 90]);
  assert.deepEqual(data.corners[1].slice(2), [0, 0, 1, 45]);
});

test("no corner for a crossing without a shared node, a single name, a ramp, a bridge or a tunnel", () => {
  const a = [1, 0, 0], b = [2, 1200, 0], c = [3, 0, 20];
  const ways = [way(1, "Market", [a, b]), way(2, "First", [[4, 0, 0], c]), way(3, "Market", [a, [5, 0, -10]]), way(4, "Outside", [b, [6, 1200, 20]])];
  for (const tags of [{ highway: "motorway" }, { highway: "motorway_link" }, { bridge: "yes" }, { tunnel: "building_passage" }, { name: "" }, { highway: "service", service: "driveway" }, { access: "private" }, { name: "Service Road" }, { name: "Park Trail" }, { name: "Pier 45" }, { name: "Civic Center (garage)" }]) {
    assert.deepEqual(cornersFrom([...ways, way(5, "Second", [a, [7, 0, 40]], tags)], sf).corners, []);
  }
});

function crossing(place, one, two) {
  const origin = ([x, y]) => ({ lat: place.center[0] + y / 111320, lon: place.center[1] + x / 111320 });
  const street = (id, tags, end) => ({ id, tags: { highway: "residential", ...tags }, nodes: [1, id], geometry: [[0, 0], end].map(origin) });
  return cornersFrom([street(2, one, [20, 0]), street(3, two, [0, 20])], place);
}

test("the second line belongs to this sign, not the first available translation", () => {
  const local = (id, center, a, b) => crossing({ id, center, reach: 1000 }, a, b).names;
  assert.deepEqual(local("us/new-orleans", [29.957, -90.065], { name: "Bourbon Street", "name:es": "Borbón" }, { name: "Royal Street", "name:fr": "Rue Royale" }),
    [["Bourbon Street"], ["Royal Street", "Rue Royale"]]);
  assert.deepEqual(local("hk/hong-kong", [22.29, 114.17], { name: "彌敦道 Nathan Road" }, { name: "Jordan Road (佐敦道)" }),
    [["佐敦道", "Jordan Road"], ["彌敦道", "Nathan Road"]]);
  assert.deepEqual(local("hk/hong-kong", [22.29, 114.17], { name: "Nathan Road", "name:en": "Nathan Rd", "name:zh": "彌敦道" }, { name: "佐敦道", "name:zh": "佐敦路" }),
    [["佐敦道"], ["彌敦道", "Nathan Road"]]);
  assert.deepEqual(local("hk/hong-kong", [22.29, 114.17], { name: "司徒拔道 Stubbs Road" }, { name: "Stubbs Road" }), []);
  assert.deepEqual(local("kr/seoul", [37.57, 126.98], { name: "Jongno", "name:ko": "종로" }, { name: "세종대로", "name:en": "Sejong-daero" }),
    [["세종대로", "Sejong-daero"], ["종로", "Jongno"]]);
  const tokyo = (tags) => local("jp/tokyo", [35.68, 139.75], { name: "銀座通り", ...tags }, { name: "中央通り", "name:zh": "中央大街" });
  assert.deepEqual(tokyo({ "name:ja_rm": "Ginza-dōri", "name:ja-Latn": "Ginza Dori" }), [["中央通り"], ["銀座通り", "Ginza-dōri"]]);
  assert.deepEqual(tokyo({ "name:en": "Ginza Street", "name:ja_rm": "Ginza-dōri" })[1], ["銀座通り", "Ginza Street"]);
  assert.deepEqual(tokyo({ "name:en": "銀座", "name:ja-Latn": "Ginza Dori" })[1], ["銀座通り", "Ginza Dori"]);
});

test("local plates stop at the city edge and historical examples are not defaults", () => {
  const osaka = { id: "jp/osaka", center: [34.68, 135.5], reach: 1000, contains: ([lat]) => lat < 34.685 };
  assert.equal(signStyle(osaka, osaka.center), "osaka");
  assert.equal(signStyle(osaka, [34.69, 135.5]), "generic");
  assert.equal(signStyle({ id: "jp/fukuoka-tenjin", center: [33.59, 130.4] }), "generic");
  const { names } = crossing(osaka, { name: "御堂筋", "name:ja_rm": "Midōsuji", "name:fr": "Autre" }, { name: "北久宝寺町通" });
  assert.deepEqual(names.find(([n]) => n === "御堂筋"), ["御堂筋", "Midōsuji"]);
  assert.match(toSVG("osaka", { name: "御堂筋", name2: "Midōsuji" }), />御堂筋<.*>Midōsuji</);
  assert.doesNotMatch(toSVG("ottawa", { name: "Main Street" }), />rue</i);
  assert.doesNotMatch(toSVG("warsaw", { name: "Aleje Jerozolimskie" }), />ulica</i);
  // The city's drawings ask for 97 mm condensed letters. A blade never mixes two faces.
  const plain = toSVG("warsaw", { name: "ulica Senatorska", district: "Wola" });
  const polish = toSVG("warsaw", { name: "ulica Marszałkowska", district: "Wola" });
  assert.equal(plain.match(/Humnst777 Cn BT/g).length, 3);
  assert.doesNotMatch(polish, /Humnst777/);
  assert.equal(polish.match(/SMS Encode Sans Condensed&quot;/g).length, 3);
  assert.equal(measure("warsaw", { name: "ulica Marszałkowska" }).width, 1.05);
});

test("Santiago uses Centro blades only at the two documented Huérfanos crossings", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/cl/santiago/${f}.json`, import.meta.url)));
  assert.equal(signStyle(read("place")), "generic");
  const data = { ...read("signs"), id: "cl/santiago" };
  const local = [];
  for (const c of data.corners) {
    for (const i of [2, 4]) {
      const blade = street(data, c, c[i], c[i + 1]);
      if (blade.style === "generic") continue;
      assert.equal(blade.style, "santiago-centro");
      local.push([data.names[c[i]][0], data.names[c[6 - i]][0]]);
    }
  }
  assert.deepEqual(local.sort(), [["Ahumada", "Huérfanos"], ["Huérfanos", "Ahumada"], ["Huérfanos", "Miraflores"], ["Miraflores", "Huérfanos"]]);
});

const words = (id, sign) => [...toSVG(id, sign).matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]);

test("Chilean plates keep range order and omit missing arrow panels", () => {
  for (const id of ["temuco", "santiago-centro"]) {
    assert.deepEqual(words(id, { name: "Miraflores", range: { from: 399, to: 301 } }), ["MIRAFLORES", "399", "301"]);
  }
  assert.deepEqual(words("talca", { name: "Calle 9 Norte" }), ["CALLE", "9 NORTE"]);
  const id = styleFor({ city: "Barrio El Golf", country: "CL" });
  const sign = { name: "Isidora Goyenechea", block: 3621 };
  assert.deepEqual(words(id, sign), ["ISIDORA", "GOYENECHEA", "3621"]);
  assert.equal(measure(id, sign).outline.length, 1);
  assert.equal(measure(id, { ...sign, arrow: "both" }).outline.length, 2);
});

test("Kielce abbreviates the street type once", () => {
  for (const name of ["Wojska Polskiego", "ul. Wojska Polskiego", "ulica Wojska Polskiego"]) {
    assert.deepEqual(words("kielce", { name }), ["ul. Wojska Polskiego"]);
  }
  assert.deepEqual(words("kielce", { name: "Aleje Solidarności" }), ["Aleje Solidarności"]);
});

test("Turkish identifiers stay separate from house numbers and neighbourhoods", () => {
  const sign = { name: "Şehit Cengiz Erdoğan Sokağı", name2: "İncirköy Mahallesi", district: "Beykoz",
    block: 29, range: { from: 28, to: 2 }, arrow: "right" };
  assert.deepEqual(words("istanbul", sign), ["ŞEHİT", "CENGİZ", "ERDOĞAN", "SOKAĞI", "28", "2", "İNCİRKÖY MAHALLESİ", "BEYKOZ", "(TN: 29)"]);
  assert.match(toSVG("istanbul", sign), /#c6579a/);
  assert.deepEqual(words("istanbul", { name: "Şehitler Caddesi" }), ["ŞEHİTLER", "CADDESİ"]);
  assert.deepEqual(words(styleFor({ city: "İzmir", country: "TR" }), { name: "Fransa Sokağı", block: 9, name2: "Kültür Mahallesi" }),
    ["FRANSA", "SOKAĞI", "(TN: 9)", "KÜLTÜR MAHALLESİ"]);
});

test("generated street corners reach the local drawing instead of falling back to plain signs", () => {
  for (const [id, name, ink] of [
    ["my/kuala-lumpur", "Jalan Imbi", "#14469a"],
    ["fi/helsinki", "Mannerheimintie", "#20243a"], ["pl/krakow", "Floriana Straszewskiego", "#eeece6"],
    ["pl/gdansk", "Długa", "#f5eccd"],
  ]) {
    const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/${id}/${f}.json`, import.meta.url)));
    const style = id.split("/")[1], data = { ...read("signs"), id };
    assert.equal(signStyle(read("place")), style);
    const index = data.names.findIndex(([n]) => n === name);
    const c = data.corners.find((c) => !c[6] && (c[2] === index || c[4] === index));
    assert.ok(c, name);
    const blade = street(data, c, index, c[2] === index ? c[3] : c[5]);
    assert.equal(blade.style, style);
    assert.ok(toSVG(blade.style, { name, name2: data.names[index][1] }).includes(ink));
  }
});

test("local lines come from Swedish and former names, not arbitrary translations", () => {
  const kl = { id: "my/kuala-lumpur", center: [3.15, 101.7], reach: 1000 };
  const road = { name: "Jalan Imbi", "name:en": "Imbi Road" };
  assert.deepEqual(crossing(kl, road, { name: "Jalan Sultan", old_name: "Sultan Street" }).names,
    [["Jalan Imbi"], ["Jalan Sultan", "Sultan Street"]]);
  assert.deepEqual(crossing(kl, road, { name: "Jalan Hang Lekir", old_name: "Jalan Cecil;Cecil Street" }).names,
    [["Jalan Hang Lekir"], ["Jalan Imbi"]]);
  assert.doesNotMatch(toSVG("kuala-lumpur", road), /POSKOD/);
  const fi = { id: "fi/helsinki", center: [60.17, 24.94], reach: 1000 };
  assert.deepEqual(crossing(fi, { name: "Mannerheimintie", "name:sv": "Mannerheimvägen" }, { name: "Kaivokatu" }).names,
    [["Kaivokatu"], ["Mannerheimintie", "Mannerheimvägen"]]);
  assert.deepEqual(crossing(fi, { name: "Pasilansilta" }, { name: "Kaivokatu" }).corners, []);
  assert.deepEqual(crossing(kl, road, { name: "Jambatan Test" }).corners, []);
});

test("Gdańsk only prints a district strip for a known colour", () => {
  const name = "Długa";
  assert.equal(toSVG("gdansk", { name, district: "Orunia" }), toSVG("gdansk", { name }));
  assert.match(toSVG("gdansk", { name, district: "Główne Miasto" }), /#6f4a3c.*>Główne Miasto</);
  assert.ok(fontsFor("gdansk", { name }).some(f => f.file === "archivo-narrow-latin-ext-400-normal.woff2"));
});

test("Seoul uses its own local face, with the same bundled fallback as other Korean streets", () => {
  const sign = { name: "삼일대로", name2: "Samil-daero" };
  const seoul = signStyle({ id: "kr/seoul", center: [37.57, 126.98] });
  const busan = signStyle({ id: "kr/busan", center: [35.18, 129.07] });
  assert.match(toSVG(seoul, sign), /Seoul Namsan.*삼일대로.*Samil-daero/);
  assert.match(toSVG(busan, sign), /Hangil.*삼일대로.*Samil-daero/);
  assert.deepEqual(fontsFor(seoul, sign), fontsFor(busan, sign));
  assert.notEqual(toSVG(seoul, { ...sign, outer: "left" }), toSVG(seoul, { ...sign, outer: "right" }));
});

test("Korean plates end in a rounded white cap, wider than the rest of their edge", () => {
  const sign = { name: "인사동6길", name2: "Insadong 6-gil", outer: "left" };
  const shapes = [...toSVG("korea", sign).matchAll(/ d="(M[^"]+)Z"/g)].slice(0, 2)
    .map(([, d]) => d.slice(1).split(" ").map(p => p.split(",").map(Number)));
  const [white, blue] = shapes.map(points => ({ points, left: Math.min(...points.map(p => p[0])), top: Math.min(...points.map(p => p[1])) }));
  assert.ok(blue.left - white.left > 3 * (blue.top - white.top));
  assert.ok(white.points.filter(([x]) => x - white.left < 3).length > 4, "the tip is round");
});

test("restyling removes bridge approaches without moving the other names onto different nodes", () => {
  const place = { id: "br/sao-paulo", center: [-23.56, -46.66] };
  const data = { ...file, nodes: [11, 12, 13], names: [["Ponte das Bandeiras"], ["Rua Augusta"], ["Avenida Brasil"], ["Alameda Jaú"]],
    corners: [[...place.center, 0, 0, 1, 90], [...place.center, 1, 10, 3, 100], [...place.center, 2, 0, 3, 90]] };
  const next = restyle(data, place);
  assert.deepEqual(next.nodes, [12]);
  assert.equal(next.names.length, 2);
  const [[, , a, u, b, v]] = next.corners;
  assert.deepEqual([next.names[a], u, next.names[b], v], [["Rua Augusta"], 10, ["Alameda Jaú"], 100]);
  assert.deepEqual(restyle(next, place), next);
  assert.deepEqual(crossing({ ...place, reach: 1000 }, { name: "Viaduto Gasômetro" }, { name: "Rua Augusta" }).corners, []);
  assert.equal(crossing({ ...place, reach: 1000 }, { name: "Rua Assis Brasil" }, { name: "Rua Augusta" }).corners.length, 1);
});

test("local layouts preserve joined scripts, right-to-left text and natural letter proportions", () => {
  for (const [style, name, name2] of [
    ["mumbai", "खाडीलकर रस्ता", "Khadilkar Marg"], ["bangkok", "ถนนสุขุมวิท", "Sukhumvit Road"],
    ["jerusalem", "רחוב יפו", "شارع يافا"], ["dubai-zaabeel", "شارع المجلس", "Al Majlis Street"],
    ["osaka", "なにわ筋", "Naniwa-suji"], ["calgary", "8 Avenue SW"], ["sao-paulo", "Rua Augusta"],
  ]) {
    const svg = toSVG(style, { name, name2 });
    assert.doesNotMatch(svg, /<text[^>]+scale\([^)]* [^)]*\)/);
    if (name2) assert.ok(svg.includes(name) && svg.includes(name2), style);
    if (style === "jerusalem" || style === "dubai-zaabeel") assert.match(svg, /direction="rtl"/);
    const f = { ...file, style, names: [[name, name2]] };
    assert.ok(street(f, corner, 0, 0).wide <= 2.5);
  }
});

test("numbered streets stay, but not unsigned alley numbers or labels too wide for a blade", () => {
  const la = { id: "us/los-angeles", center: [34.09, -118.285], reach: 1000 }, avenue = { name: "Avenue 26" };
  const long = { name: "West General Thaddeus Kosciuszko Way" };
  for (const t of [{ name: "Alley 81942" }, { name: "Alley n/o Maple Street" }, { name: "Maple Street", "name:signed": "no" }, long]) {
    assert.deepEqual(crossing(la, avenue, t).names, []);
  }
  assert.deepEqual(crossing(la, avenue, { ...long, short_name: "Kosciuszko Way" }).names, [["Avenue 26"], ["Kosciuszko Way"]]);
});

test("Los Angeles blades stop at the city line, not the regional bounding box", () => {
  const la = signPlace(new URL("../../../places/us/los-angeles/", import.meta.url).pathname, { id: "us/los-angeles", center: [34.09, -118.285] });
  assert.equal(signStyle(la, [34.1016, -118.3267]), "los-angeles");
  assert.equal(signStyle(la, [34.090697, -118.344075]), "generic");
  assert.equal(signStyle({ id: "us/culver-city", center: [34.02112, -118.39647] }), "generic");
  assert.equal(signStyle({ id: "us/beverly-hills", center: [34.06965, -118.39631] }), "beverly-hills");
});

test("a district's lettering stops at its boundary even if the map center is outside", () => {
  for (const [id, name, style, center, inside] of [
    ["us/honolulu", "Honolulu", "waikiki", [21.298, -157.84], [21.278, -157.828]],
    ["us/new-orleans", "New Orleans", "new-orleans", [29.951, -90.08], [29.957, -90.065]],
  ]) {
    const place = { id, name, center, reach: 6000 };
    assert.equal(signStyle(place), style);
    const outside = crossing(place, { name: "One" }, { name: "Two" });
    assert.deepEqual(outside.corners, [[...center, 0, 90, 1, 0, 1]]);
    assert.equal(outside.green, true);
    assert.deepEqual(checkSigns({ ...file, style, ...outside }, place), []);
    const f = { ...file, style, corners: [[...inside, 0, 90, 1, 0]] };
    assert.deepEqual(checkSigns(f, place), []);
    assert.match(checkSigns({ ...f, corners: [[...center, 0, 90, 1, 0]] }, place).join(), /outside/);
  }
});

test("a park stops before asking the map service", async () => {
  const folder = new URL("../../../places/us/yosemite/", import.meta.url);
  assert.equal(signStyle(JSON.parse(readFileSync(new URL("place.json", folder)))), undefined);
  const messages = [];
  await addSigns(folder.pathname, (s) => messages.push(s));
  assert.match(messages[0], /No street signs for parks/);
});

test("cities with street plates use road facts instead of a second set of signs", async () => {
  assert.deepEqual(plated, new Set(Object.keys(PLATED)));
  for (const id of plated) {
    const folder = new URL(`../../../places/${id}/`, import.meta.url);
    const place = JSON.parse(readFileSync(new URL("place.json", folder)));
    assert.equal(signStyle(place), undefined);
    assert.deepEqual(cornersFrom([], place).corners, []);
    assert.ok(checkSigns({ ...file, style: "generic" }, place).length);
    if (systemsIn(id).length) {
      const data = JSON.parse(readFileSync(new URL("signs.json", folder)));
      assert.deepEqual(data.corners, []);
      assert.ok(data.stations.length);
      assert.deepEqual(checkSigns(data, place), []);
      continue;
    }
    for (const building of [true, false]) {
      const messages = [];
      await addSigns(folder.pathname, (s) => messages.push(s), building);
      assert.match(messages[0], /road-facts\.json/);
    }
    assert.equal(existsSync(new URL("signs.json", folder)), false);
  }
});

test("plain signs use the local name, then a mapped Latin name in order of preference", () => {
  const plain = (country, tags) => crossing({ id: `${country}/city`, center: [1, 1], reach: 1000 }, tags, { name: "Oak" }).names.find(([s]) => s !== "Oak");
  const names = { name: "شارع الرشيد", "name:ar-Latn": "Al Rashid", "name:fr": "Rue Rachid" };
  assert.deepEqual(plain("iq", names), [names.name, "Al Rashid"]);
  assert.deepEqual(plain("iq", { ...names, int_name: "Al Rasheed" }), [names.name, "Al Rasheed"]);
  assert.deepEqual(plain("iq", { ...names, int_name: "Al Rasheed", "name:en": "Rashid Street" }), [names.name, "Rashid Street"]);
  assert.deepEqual(plain("iq", { name: "شارع الرشيد Al Rasheed Street" }), [names.name, "Al Rasheed Street"]);
  assert.deepEqual(plain("gr", { name: "Αθηνάς - Athinas" }), ["Αθηνάς", "Athinas"]);
  assert.deepEqual(plain("gr", { name: "Athinas (Αθηνάς)" }), ["Αθηνάς", "Athinas"]);
  assert.deepEqual(plain("jp", { name: "通り", "name:en": "通り", "name:ja_rm": "Dōri" }), ["通り", "Dōri"]);
  // No country gets a rule of its own about which language comes first.
  assert.deepEqual(plain("il", { name: "ديزنغوف", "name:he": "דיזנגוף", "name:en": "Dizengoff" }), ["ديزنغوف", "Dizengoff"]);
  assert.deepEqual(plain("in", { name: "Altamount Road (S K Barodawala Marg)" }), ["Altamount Road"]);
  assert.deepEqual(plain("de", { name: "Straße", "name:en": "Street", "name:he": "רחוב" }), ["Straße"]);
  assert.deepEqual(plain("th", { name: "ซอยสุขุมวิท 3/1" }), ["ซอยสุขุมวิท 3/1"]);
  assert.deepEqual(plain("in", { name: "महात्मा गांधी मार्ग", "name:hi-Latn": "Mahatma Gandhi Marg" }), ["महात्मा गांधी मार्ग", "Mahatma Gandhi Marg"]);
});

test("local street words, numbered streets and dates stay, but not approaches and route numbers", () => {
  for (const [country, street, bridge] of [
    ["pl", "Aleja 3 Maja", "Most Poniatowskiego"], ["cz", "U Mostu", "Karlův most"],
    ["it", "Via XX Settembre", "Ponte Sisto"], ["pt", "Rua 25 de Abril", "Ponte 25 de Abril"],
    ["th", "ถนนพระรามที่ ๑", "สะพานพระราม ๘"], ["in", "Hill Road", "Dadar Flyover"], ["iq", "شارع 14 تموز", "جسر الجمهورية"],
  ]) {
    const place = { id: `${country}/city`, center: [1, 1], reach: 1000 };
    const count = (name, tags) => crossing(place, { name: street }, { name, ...tags }).corners.length;
    assert.equal(count("Oak"), 1, street);
    for (const s of [bridge, "A1", "E 45", "NH-48", "I-95", "123"]) assert.equal(count(s), 0, s);
    for (const highway of ["trunk_link", "primary_link", "secondary_link", "tertiary_link"]) assert.equal(count("Oak", { highway }), 0);
    assert.equal(count("Alley 23", { highway: "service", service: "alley" }), 0);
    assert.equal(count("Oak", { access: "private" }), 0);
    // Residents' streets in an old town have signs. In English-speaking countries the tag marks a private road.
    assert.equal(count("Oak", { motor_vehicle: "private" }), english.has(country) ? 0 : 1);
  }
});

test("one street gets its French line only in the Quarter", () => {
  const place = { id: "us/new-orleans", center: [29.951, -90.08], reach: 6000 };
  const p = { lat: 29.957, lon: -90.065 }, q = { lat: 29.951, lon: -90.08 };
  const road = (name, nodes, geometry, tags) => ({ id: nodes.at(-1), nodes, geometry, tags: { highway: "residential", name, ...tags } });
  const data = cornersFrom([road("Royal Street", [1, 2], [p, q], { "name:fr": "Rue Royale" }),
    road("One", [1, 3], [p, { ...p, lat: 29.96 }]), road("Two", [2, 4], [q, { ...q, lat: 29.96 }])], place);
  assert.deepEqual(data.names, [["One"], ["Royal Street", "Rue Royale"], ["Royal Street"], ["Two"]]);
  assert.deepEqual(data.corners.map((c) => c.slice(6)), [[], [1]]);
  const mixed = { ...file, ...data, style: "new-orleans" };
  assert.deepEqual(checkSigns(mixed, place), []);
  const [inside, outside] = mixed.corners;
  for (const bad of [{ green: false }, { green: undefined }, { corners: [[...inside, 1], outside] },
    { corners: [inside, outside.with(6, 2)] }, { corners: [inside, outside.with(2, 1)] }]) {
    assert.ok(checkSigns({ ...mixed, ...bad }, place).length);
  }
});

test("Boston plates stop across the Charles, and Sydney plates stop at the council boundary", () => {
  const boston = signPlace(new URL("../../../places/us/boston/", import.meta.url).pathname, { id: "us/boston", center: [42.36, -71.06] });
  assert.equal(signStyle(boston, [42.356, -71.065]), "boston");
  assert.equal(signStyle(boston, [42.36, -71.094]), "generic");
  const sydney = signPlace("", { id: "au/sydney", center: [-33.86, 151.21] });
  assert.equal(signStyle(sydney, [-33.87, 151.207]), "sydney");
  assert.equal(signStyle(sydney, [-33.838, 151.207]), "generic");
  // Simplifying the council boundary flips these two crossings.
  assert.equal(signStyle(sydney, [-33.886834, 151.229874]), "sydney");
  assert.equal(signStyle(sydney, [-33.878894, 151.225574]), "generic");
  assert.equal(signStyle({ id: "us/portland", center: [43.66, -70.25] }), "generic");
  assert.deepEqual(fontsFor("sydney", { name: "George Street" }).map(f => f.file), ["cabin-latin-400-normal.woff2"]);
  assert.match(toSVG("sydney", { name: "George Street" }), /George St</);
});

test("Irish and Marathi use a mapped local name, never an unrelated translation", () => {
  const names = (id, center, tags) => crossing({ id, center, reach: 1000 }, tags, { name: "Oak" }).names.find(n => n[0] !== "Oak");
  assert.deepEqual(names("ie/dublin", [53.34, -6.26], { name: "Cork Hill", "name:ga": "Cnoc Chorcaí" }), ["Cnoc Chorcaí", "Cork Hill"]);
  assert.deepEqual(names("ie/dublin", [53.34, -6.26], { name: "Cork Hill", "name:fr": "Autre" }), ["Cork Hill"]);
  assert.deepEqual(names("in/mumbai", [18.95, 72.82], { name: "Pandey Marg", "name:mr": "पांडे मार्ग" }), ["पांडे मार्ग", "Pandey Marg"]);
});

test("Dublin keeps each English name when two roads share an Irish name", () => {
  const place = { id: "ie/dublin", center: [53.34, -6.26], reach: 1000 };
  const tags = { highway: "residential", "name:ga": "Ascaill Choill Na bhFeanna" };
  const a = { lat: 53.34, lon: -6.26 }, b = { lat: 53.341, lon: -6.26 };
  const data = cornersFrom([
    { id: 1, tags: { ...tags, name: "Beechwood Avenue Lower" }, nodes: [1, 3], geometry: [a, { ...a, lon: -6.259 }] },
    { id: 2, tags: { ...tags, name: "Beechwood Avenue Upper" }, nodes: [2, 4], geometry: [b, { ...b, lon: -6.259 }] },
    { id: 3, tags: { highway: "residential", name: "Beechwood Road" }, nodes: [1, 2], geometry: [a, b] },
  ], place);
  assert.deepEqual(data.corners.map(c => [data.names[c[2]], data.names[c[4]]].find(n => n[0] === tags["name:ga"])?.[1]),
    ["Beechwood Avenue Lower", "Beechwood Avenue Upper"]);
  assert.deepEqual(crossing(place, { name: "Grattan Bridge", "name:ga": "Droichead Grattan" }, { name: "Capel Street" }).corners, []);
});

test("Irish spelling variants don't displace a cross street or change the sign down the road", () => {
  const place = { id: "ie/dublin", center: [53.34, -6.26], reach: 1000 };
  const bride = (name) => ({ highway: "residential", name: "Bride Street", "name:ga": name });
  const main = bride("Sráid Bhríde"), variant = bride("Sráid San Werburgh");
  assert.deepEqual(crossing(place, main, variant).corners, []);
  const a = { lat: 53.34, lon: -6.26 }, b = { lat: 53.341, lon: -6.26 };
  const data = cornersFrom([
    { id: 1, tags: variant, nodes: [1, 2], geometry: [a, b] },
    { id: 2, tags: main, nodes: [1, 3], geometry: [a, { ...a, lat: 53.339 }] },
    { id: 3, tags: main, nodes: [2, 4], geometry: [b, { ...b, lat: 53.342 }] },
    { id: 4, tags: { highway: "residential", name: "Oak" }, nodes: [1, 5], geometry: [a, { ...a, lon: -6.259 }] },
    { id: 5, tags: { highway: "residential", name: "Elm" }, nodes: [2, 6], geometry: [b, { ...b, lon: -6.259 }] },
  ], place);
  assert.equal(data.corners.length, 2);
  assert.deepEqual(data.names.filter(n => n.includes("Bride Street")), [["Sráid Bhríde", "Bride Street"]]);
});

test("Dublin counts each way once even when the majority spelling comes last", () => {
  const place = { id: "ie/dublin", center: [53.34, -6.26], reach: 1000 };
  const point = i => ({ lat: 53.34 + i * .001, lon: -6.26 });
  const ways = [1, 2, 3, 4, 5].map(id => ({
    id, tags: { highway: "residential", name: "Bride Street", "name:ga": id < 3 ? "Sráid San Werburgh" : "Sráid Bhríde" },
    nodes: [id, id + 1], geometry: [point(id), point(id + 1)],
  }));
  ways.push({ id: 6, tags: { highway: "residential", name: "Oak" }, nodes: [1, 7], geometry: [point(1), { ...point(1), lon: -6.259 }] });
  assert.deepEqual(cornersFrom(ways, place).names.find(n => n.includes("Bride Street")), ["Sráid Bhríde", "Bride Street"]);
});

test("disconnected Dublin streets keep their own Irish name or English alone", () => {
  const place = { id: "ie/dublin", center: [53.34, -6.26], reach: 5000 };
  const ways = ["Bóthar Ráth Luirc", "Bóthar Charleville", undefined].flatMap((irish, i) => {
    const a = { lat: 53.32 + i * .02, lon: -6.26 }, id = 3 * i + 1;
    return [
      { id, tags: { highway: "residential", name: "Charleville Road", "name:ga": irish }, nodes: [id, id + 1], geometry: [a, { ...a, lat: a.lat + .001 }] },
      { id: id + 1, tags: { highway: "residential", name: "Oak" }, nodes: [id, id + 2], geometry: [a, { ...a, lon: -6.259 }] },
    ];
  });
  const data = cornersFrom(ways, place);
  assert.deepEqual(data.corners.map(c => [data.names[c[2]], data.names[c[4]]].find(n => n.includes("Charleville Road"))),
    [["Bóthar Ráth Luirc", "Charleville Road"], ["Bóthar Charleville", "Charleville Road"], ["Charleville Road"]]);
});

test("Mumbai filters bridge names before and after choosing Marathi lettering", () => {
  const place = { id: "in/mumbai", center: [18.95, 72.82], reach: 1000 };
  for (const tags of [{ name: "Kennedy Bridge", "name:mr": "केनेडी पूल" }, { name: "Kennedy Bridge", "name:mr": "केनेडी सेतू" }, { name: "केनेडी पूल" }]) {
    assert.deepEqual(crossing(place, tags, { name: "Oak" }).corners, []);
  }
  const data = crossing(place, { name: "Gokhale Path (Borbhat galli)", "name:mr": "गोखले रस्ता" }, { name: "Khadilkar Marg" });
  assert.deepEqual(data.names.find(n => n.includes("गोखले रस्ता")), ["गोखले रस्ता", "Gokhale Path"]);
  const khadilkar = (mr) => crossing(place, { name: "Khadilkar Marg (Kandewadi Lane)", "name:mr": mr }, { name: "Tatya Gharpure Path" }).names.find(n => n.includes("Khadilkar Marg"));
  assert.deepEqual(khadilkar("खाडीलकर रस्ता ( कांदे वाडी )"), ["खाडीलकर रस्ता", "Khadilkar Marg"]);
  assert.deepEqual(khadilkar("खाडीलकर रस्ता ("), ["Khadilkar Marg"]);
});

test("Jerusalem keeps the mapped name first, its other script and the Latin line", () => {
  const place = { id: "il/jerusalem", center: [31.778, 35.2245], reach: 1000 };
  assert.deepEqual(crossing(place, { name: "דרך החורש", "name:en": "HaHoresh" }, { name: "החורש", "name:en": "HaHoresh" }).corners, []);
  assert.deepEqual(crossing(place, { name: "יריחו", "name:en": "Jericho" }, { name: "طريق أريحا", "name:he": "יריחו", "name:en": "Tariq Jericho" }).corners, []);
  const data = crossing(place, { name: "בן יהודה", "name:ar": "بن يهودا", "name:en": "Ben Yehuda" }, { name: "יפו" });
  assert.deepEqual(data.names[0], ["בן יהודה", "Ben Yehuda", "بن يهودا"]);
  assert.deepEqual(checkSigns({ ...file, ...data, style: "jerusalem" }, place), []);
  data.names[0][2] = "Another";
  assert.ok(checkSigns({ ...file, ...data, style: "jerusalem" }, place).length);
});

test("only one blade changes on a mixed corner and the same name reverts down the street", () => {
  const signs = { ...file, id: sf.id, names: [["Grant Avenue"], ["California Street"]] };
  const inside = [37.792458, -122.405953, 0, 10, 1, 100];
  const grant = street(signs, inside, 0, 10);
  assert.equal(grant.style, "san-francisco-chinatown");
  assert.equal(grant.name2, "都板街");
  assert.equal(grant.tall, measure(grant.style, { name: "Grant Avenue", name2: grant.name2 }).height);
  assert.equal(street(signs, inside, 1, 100).style, "san-francisco");
  assert.equal(street(signs, [37.798778, -122.407227, 0, 10, 1, 100], 0, 10).style, "san-francisco");
  const dubai = { ...file, id: "ae/dubai", style: "generic", names: [["شارع المجلس", "Al Majlis Street"]] };
  assert.equal(street(dubai, [25.220382, 55.300058], 0, 0).style, "dubai-zaabeel");
  assert.equal(street(dubai, [25.21, 55.31], 0, 0).style, "generic");
});

test("local blades stop at city limits without moving crossings or changing the fallback color", () => {
  for (const [id, name, lettering, font] of [
    ["us/oakland", "Watts Street", ">Watts</text>", "SMS Overpass"],
    ["us/redwood-city", "Jefferson Avenue", ">Jefferson Avenue</text>", "SMS Barlow Condensed"],
    ["id/bandung", "Jalan Braga", ">JALAN BRAGA</text>", "SMS DINish"],
  ]) {
    const folder = new URL(`../../../places/${id}/`, import.meta.url);
    const read = (f) => JSON.parse(readFileSync(new URL(`${f}.json`, folder)));
    const place = signPlace(folder.pathname, read("place")), data = read("signs");
    const index = data.names.findIndex(([s]) => s === name);
    const inside = data.corners.find((c) => !c[6] && (c[2] === index || c[4] === index));
    const outside = data.corners.find((c) => c[6]);
    assert.ok(inside && outside);
    assert.deepEqual(restyle(data, place), data);
    assert.equal(data.green, id.startsWith("us/") ? true : undefined);
    const { style } = street(data, inside, index, 0);
    assert.equal(style, id.split("/")[1]);
    assert.ok(toSVG(style, { name }).includes(lettering));
    assert.equal(fontsFor(style, { name })[0].family, font);
    assert.equal(street(data, outside, outside[2], 0).style, "generic");
  }
});

test("Atlanta uses six numbers and green, while a plain corner outside Berlin uses seven and no green", () => {
  const atlanta = { id: "us/atlanta", center: [33.75, -84.39], reach: 1000 };
  const style = signStyle(atlanta), data = crossing(atlanta, { name: "Beacon Street" }, { name: "Park Street" });
  assert.equal(style, "generic");
  assert.equal(data.corners[0].length, 6);
  assert.deepEqual(checkSigns({ ...file, ...data, style }, atlanta), []);
  assert.ok(checkSigns({ ...file, ...data, style, green: undefined }, atlanta).length);
  assert.ok(checkSigns({ ...file, ...data, style, corners: [[...data.corners[0], 1]] }, atlanta).length);
  const berlin = { id: "de/berlin", name: "Berlin", center: [52.67, 13.4], reach: 6000 };
  const mixed = { ...file, style: "berlin", nodes: [1, 2], names: [["One"], ["Two"], ["Αθηνάς", "Athinas"]],
    corners: [[...berlin.center, 0, 90, 1, 0], [52.69, 13.4, 0, 90, 2, 0, 1]] };
  assert.deepEqual(checkSigns(mixed, berlin), []);
  assert.ok(checkSigns({ ...mixed, green: true }, berlin).length);
  assert.ok(checkSigns({ ...mixed, corners: [mixed.corners[0].with(4, 2), mixed.corners[1]] }, berlin).length);
  assert.ok(checkSigns({ ...mixed, names: [["One"], ["Two"], ["Athinas", "Αθηνάς"]] }, berlin).length);
  assert.equal(signStyle({ id: "us/los-angeles", center: [34.09, -118.2] }, [34.09, -118.14]), "generic");
});

test("plain plates fit long names and leave device scripts to the device", () => {
  const name = "W".repeat(60);
  assert.ok(measure("generic", { name }).width <= 2.5);
  assert.match(toSVG("generic", { name, green: true }), new RegExp(`#00694b.*>${name}<`));
  for (const name of ["12 شارع الرشيد", "רחוב 3", "ถนนสุขุมวิท", "महात्मा गांधी मार्ग", "Αθηνάς", "လမ်း", "道", "길", "ქუჩა", "փողոց", "መንገድ"]) {
    assert.deepEqual(fontsFor("generic", { name }), []);
    const svg = toSVG("generic", { name, name2: "Main Street" });
    assert.match(svg, /#3d4a57.*letter-spacing="0".*font-kerning="normal".*>Main Street</);
    if (/[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(name)) assert.match(svg, /direction="rtl" text-anchor="end"/);
  }
});

test("the check rejects bad names, nodes, coordinates, indexes and bearings", () => {
  assert.deepEqual(checkSigns(file, sf), []);
  for (const bad of [{ license: "" }, { nodes: [] }, { names: [["Market Street"], [3]] }, { names: [["Market Street", null], ["Grant"]] }, { names: [["Market Street", "市場街"], ["Grant"]] }, { names: [["Market"], ["Market"]] }]) {
    assert.ok(checkSigns({ ...file, ...bad }, sf).length);
  }
  for (const [i, v] of [[0, NaN], [1, Infinity], [0, 37], [1, -122.5], [2, -1], [2, 1], [2, 0.1], [4, 2], [3, 360], [5, -1], [5, NaN], [6, 1]]) {
    const row = [...corner]; row[i] = v;
    assert.ok(checkSigns({ ...file, corners: [row] }, sf).length, String(row));
  }
});

const flat = () => 0, roads = roadsOf([[12, -400, 0, 400, 0], [10, 0, -400, 0, 400]]), world = worldOf([], flat, []);
const yes = () => true;
test("diagonally opposite posts carry the same two real-size blades, readable from either side", () => {
  const [{ plates, post }, opposite] = mountSigns(file, corner, [0, 0], world, roads, yes);
  assert.ok(post.x * opposite.post.x < 0 && post.z * opposite.post.z < 0);
  assert.deepEqual(opposite.plates.map((p) => p.index), plates.map((p) => p.index));
  assert.ok(roads.edge(post.x, post.z) >= 0.5 && Math.abs(post.x) > 5 && Math.abs(post.z) > 6);
  assert.ok(plates[0].y - plates[0].tall / 2 >= 2.89 && plates[0].y + plates[0].tall / 2 < plates[1].y - plates[1].tall / 2);
  for (const [i, p] of plates.entries()) {
    const size = measure(file.style, { name: file.names[i][0] });
    assert.equal(p.tall, size.height);
    const front = faceOf(p, 1), back = faceOf(p, -1);
    assert.equal(front.nx, -back.nx); assert.equal(front.nz, -back.nz);
    for (const { ax, az, bx, bz, nx, nz } of [front, back]) {
      const dx = bx - ax, dz = bz - az;
      assert.ok(Math.abs(i ? dx : dz) < 1e-8);
      assert.ok(Math.abs(dx * nz - dz * nx - size.width) < 1e-8);
    }
  }
});

test("a second carriageway beyond the crossing search still keeps signs off the island", () => {
  const divided = roadsOf([[12, -400, 0, 400, 0], [12, 400, 38, -400, 38], [10, 0, -400, 0, 400]]);
  for (const z of [0, -19]) {
    const mounts = mountSigns(file, corner, [0, z], world, divided, yes);
    assert.equal(mounts.length, 1);
    assert.ok(z === 0 ? mounts[0].post.z > 6 : mounts[0].post.z < -25);
  }
});

test("posts avoid lights, trees, walls and overhead roads and keep the other collisions", () => {
  const things = thingsOf(flat, roads), lights = signalsNear(roads, 0, 0, 100).map((s) => ({ ...s, r: 0.1, tall: 4.4 }));
  const place = (w) => mountSigns(file, corner, [0, 0], w, roads, things.clear)[0];
  const first = place(world).post;
  things.plant(new Int16Array([Math.round(first.x * 2), Math.round(-first.z * 2), 100]));
  things.stand(lights);
  const next = place(world).post;
  assert.ok([first, ...lights].every((p) => Math.hypot(next.x - p.x, next.z - p.z) >= 1.2));
  things.stand([next], true);
  const stops = (p) => things.push({ x: p.x, y: 0, z: p.z }, 0.35, 1.8);
  assert.ok(stops(next) && stops(lights[0]));
  things.stand(lights);
  assert.ok(stops(next));
  things.stand([], true);
  assert.ok(!stops(next) && stops(lights[0]));
  assert.equal(place(worldOf([], flat, [[40, -200, 0, 30, 200, 0, 30]])), undefined);
  const block = solidsOf({ buildings: [["w1", 20, -40, -40, 40, -40, 40, 40, -40, 40]] }, flat, true);
  assert.equal(place(worldOf(block, flat, [])), undefined);
});

test("walks supply curbs but neither walks, cycle lanes nor blue crossings can take a post", () => {
  const walk = [[8, 0, -200, 0, 200]], cycles = [[2, -200, 14, 200, 14]], blue = [[2, -200, -14, 200, -14]];
  const paths = { net: roadsOf([...walk, ...cycles, ...blue]), walks: walk.length }, road = roadsOf([[12, -200, 0, 200, 0]]);
  const pair = mountSigns(file, corner, [0, 0], world, road, yes, paths);
  assert.equal(pair.length, 2);
  for (const { post } of pair) assert.ok(paths.net.edge(post.x, post.z) >= 0.3 && Math.abs(post.x) > 4 && Math.abs(post.z) > 8);
  assert.equal(mountSigns(file, corner, [0, 0], world, roads, (x, z) => x > 0 && z > 0).length, 1);
});

const walls = solidsOf({ buildings: [["w1", 24, 14, 16, 60, 16, 60, 60, 14, 60]] }, flat, true);
function drawing(t) {
  t.mock.method(performance, "now", () => 0);
  const fonts = new Set(), loaded = Promise.withResolvers(), copies = [];
  const pen = { canvas: {}, setTransform() {}, clearRect() {}, scale() {}, save() {}, translate() {}, setLineDash() {}, measureText: (s) => ({ width: s.length * 10 }), fillRect() {}, strokeRect() {}, fillText() {}, fill() {}, stroke() {}, clip() {}, restore() {} };
  globalThis.document = { fonts, createElement: () => ({ getContext: () => pen }) };
  globalThis.location = { href: "https://example.org/" };
  globalThis.Path2D = class { roundRect() {} rect() {} };
  globalThis.FontFace = class {
    constructor(family, url, { weight }) { Object.assign(this, { family, url, weight }); }
    async load() { await loaded.promise; this.status = "loaded"; return this; }
  };
  t.after(() => { delete globalThis.document; delete globalThis.location; delete globalThis.Path2D; delete globalThis.FontFace; });
  const renderer = { initTexture() {}, copyTextureToTexture(_, sheet) { copies.push(sheet); } }, scene = new THREE.Scene();
  return { renderer, scene, fonts, copies, loaded, pen };
}

test("a long Seattle blade fits the post without changing its design or proportions", () => {
  const name = "South Roberto Maestas Festival Street", size = measure("seattle", { name });
  const blade = street({ ...file, style: "seattle", names: [[name]] }, corner, 0, 90);
  assert.equal(blade.style, "seattle");
  assert.equal(blade.wide, 2.5);
  assert.ok(Math.abs(blade.tall / blade.wide - size.height / size.width) < 1e-8);
});

test("an oversized Seattle blade falls back to green even without plain corners", async (t) => {
  const { renderer, scene, loaded, pen } = drawing(t), colors = [];
  const data = { ...file, id: "us/seattle", style: "seattle", names: [["W".repeat(60)], ["Martin Luther King Junior Way South"]] };
  assert.equal(street(data, corner, 0, 90).style, "generic");
  t.mock.method(pen, "fill", () => colors.push(pen.fillStyle));
  const signs = streetSigns(scene, world, roads, thingsOf(flat, roads), data, () => [0, 0], {}, true, "/viewer/");
  signs.follow(renderer, 0, 0, walls);
  loaded.resolve();
  await new Promise(resolve => setImmediate(resolve));
  signs.follow(renderer, 0, 0, walls);
  signs.dispose();
  assert.ok(colors.includes("#00694b"));
});

test("station names fit by font size, and Tube signs wait for Transit Sans", async (t) => {
  const { renderer, scene, fonts, loaded, pen } = drawing(t), text = [], solids = [];
  pen.measureText = () => ({ width: 900 });
  pen.fillText = (...args) => text.push([pen.font, ...args]);
  const stations = [[16, 16, "nyc", "14th Street–Union Square", 0], [26, 16, "tube", "Oxford Circus", 0]];
  const signs = streetSigns(scene, world, roads, thingsOf(flat, roads), { ...file, corners: [], stations }, (p) => p, {}, true, "/viewer/");
  const follow = () => signs.follow(renderer, 0, 0, solids, null);
  follow();
  assert.equal(text.length, 2);
  assert.match(text[0][0], /^700 [\d.]+px Helvetica,/);
  assert.ok(parseFloat(text[0][0].split(" ")[1]) < 43);
  assert.match([...fonts][0].url, /DaikonicTransitSans-VF\.woff2/);
  loaded.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  follow();
  assert.match(text[2][0], /Daikonic Transit Sans/);
  assert.equal(text[2][1], "OXFORD CIRCUS STATION");
  assert.ok(text.every((row) => row.length === 4));
  signs.dispose();
  assert.equal(fonts.size, 0);
});

test("stations share pictures only within a system and railings coexist with corner posts", async (t) => {
  const { renderer, scene, loaded, copies } = drawing(t), things = thingsOf(flat, roads), solids = [];
  const stations = [[16, 16, "bart", "Market Street", 0, 1], [26, 16, "muni", "Market Street", 0], [36, 16, "bart", "Market Street", 0]];
  const terrain = new THREE.ShaderMaterial(), paving = new THREE.ShaderMaterial();
  const signs = streetSigns(scene, world, roads, things, { ...file, corners: [[0, 0, 0, 90, 1, 0]], stations }, (p) => p, {}, true, "/viewer/", undefined, { terrain, paving: [paving], pits: [] });
  const follow = () => signs.follow(renderer, 0, 0, solids, null);
  follow(); loaded.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  follow();
  await new Promise((resolve) => setImmediate(resolve));
  follow();
  assert.equal(copies.length, 4);
  const hit = (x, z) => things.push({ x, y: 0, z }, 0.25, 1.6);
  assert.ok(hit(15, 13.2) && hit(17, 15.5));
  assert.ok(!hit(16, 16) && !hit(25, 14));
  const { post } = mountSigns(file, corner, [0, 0], world, roads, yes)[0];
  assert.ok(hit(post.x, post.z));
  assert.deepEqual(terrain.uniforms.uPit.value, paving.uniforms.uPit.value);
  const level = (d) => world.floor(16, 0, 16 - d);
  assert.ok(level(0.1) < 0 && level(0.1) > level(1.4) && level(1.4) > level(2.8));
  const body = { x: 16.9, y: level(2.8), z: 13.2 };
  assert.ok(world.push(body, 0.25, 1.6) && body.x < 16.9);
  signs.follow(renderer, 500, 500, solids, null);
  assert.equal(level(2.8), 0);
  follow(); follow(); // Four pictures, two uploads per frame.
  assert.ok(level(2.8) < 0);
  signs.dispose();
  assert.equal(level(2.8), 0);
  assert.equal(terrain.defines.PITS, undefined);
  assert.ok(!hit(15, 13.2) && !hit(post.x, post.z));
});

test("one street can have both Waikiki and Honolulu blades without sharing their pictures", async (t) => {
  const { renderer, scene, loaded, copies, pen, fonts } = drawing(t), here = worldOf(walls, flat, []);
  const roadsNear = roadsOf([[12, -400, 0, 400, 0], [10, 0, -400, 0, 400], [10, -180, -400, -180, 400]]);
  const mixed = { ...file, style: "waikiki", corners: [[0, 0, 0, 90, 1, 0], [-90, 0, 0, 90, 1, 0, 1]] };
  const things = thingsOf(flat, roadsNear), stand = t.mock.method(things, "stand"), text = t.mock.method(pen, "fillText");
  const signs = streetSigns(scene, here, roadsNear, things, mixed, (p) => p, {}, true, "/viewer/");
  const follow = () => signs.follow(renderer, 0, 0, walls);
  follow();
  assert.deepEqual([...fonts].map((f) => f.family), ["SMS Roboto Slab"]);
  loaded.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  follow(); follow();
  assert.equal(copies.length, 4);
  assert.equal(stand.mock.calls.at(-1).arguments[0].length, 4);
  assert.equal(scene.children[0].geometry.drawRange.count, 48 * 6);
  const labels = text.mock.calls.map((c) => c.arguments[0]);
  assert.ok(labels.includes("MARKET"));
  signs.dispose();
});

test("the nearest crossings win, with two posts per crossing but only one picture per name", async (t) => {
  const { renderer, scene, copies } = drawing(t), line = [-60, -30, 0, 30, 60], solids = [];
  const net = roadsOf(line.flatMap((n) => [[6, -200, n * 2, 200, n * 2], [6, n * 2, -200, n * 2, 200]]));
  const corners = line.flatMap((x) => line.map((z) => [x, z, 0, 90, 1, 0]));
  const things = thingsOf(flat, net), signs = streetSigns(scene, world, net, things, { ...file, corners }, (p) => p, {}, true, "/viewer/");
  t.after(() => signs.dispose());
  const stand = t.mock.method(things, "stand");
  signs.follow(renderer, 0, 0, solids);
  await new Promise((resolve) => setImmediate(resolve));
  signs.follow(renderer, 0, 0, solids);
  const [posts] = stand.mock.calls.at(-1).arguments;
  assert.equal(posts.length, 50);
  assert.ok(posts.some((p) => Math.hypot(p.x, p.z) < 6));
  assert.ok(posts.every((p) => Math.hypot(p.x, p.z) < 91));
  assert.equal(copies.length, 2);
  assert.equal(scene.children.length, 1);
});

test("the phone sheet fills by distinct faces, then reuses them without overflowing the mesh", async (t) => {
  const { scene, renderer, copies } = drawing(t), solids = [], line = [-90, -60, -30, 0, 30, 60, 90];
  const net = roadsOf(line.flatMap((n) => [[6, -300, n * 2, 300, n * 2], [6, n * 2, -300, n * 2, 300]]));
  const distance = ([x, z]) => Math.hypot(x - 1, z - 2.3);
  const points = line.flatMap((x) => line.map((z) => [x, z])).sort((a, b) => distance(a) - distance(b));
  const names = Array.from({ length: 18 }, (_, i) => [`Main ${i}`]);
  const corners = points.map(([x, z], i) => [x, z, i < 9 ? 2 * i : 0, 90, i < 9 ? 2 * i + 1 : 1, 0]).reverse();
  const things = thingsOf(flat, net), stand = t.mock.method(things, "stand");
  const signs = streetSigns(scene, world, net, things, { ...file, style: "los-angeles", names, corners }, (p) => p, {}, true, "/viewer/");
  t.after(() => signs.dispose());
  const follow = () => signs.follow(renderer, 1, 2.3, solids);
  follow();
  await new Promise((resolve) => setImmediate(resolve));
  for (let i = 0; i < 20; i++) follow();
  assert.equal(copies.length, 32);
  assert.equal(copies[0].image.width * copies[0].image.height, 32 * 384 * 96);
  const posts = stand.mock.calls.at(-1).arguments[0], { geometry } = scene.children[0];
  assert.equal(posts.length, 64);
  assert.equal(geometry.drawRange.count, geometry.index.count);
  const at = ([x, z]) => posts.some((p) => Math.hypot(p.x - x, p.z - z) < 7);
  assert.ok(points.slice(0, 8).every(at));
  assert.ok(!at(points[8]) && at(points[9]) && !at(points.at(-1)));
});

test("a busy frame leaves nearby corners for the next frame without losing their pictures", async (t) => {
  const { scene, renderer, copies } = drawing(t), solids = [], things = thingsOf(flat, roads);
  let clock = 0;
  performance.now.mock.mockImplementation(() => clock);
  const spot = () => { clock += 0.7; return [0, 0]; };
  const signs = streetSigns(scene, world, roads, things, file, spot, {}, false, "/viewer/");
  t.after(() => signs.dispose());
  const follow = () => signs.follow(renderer, 0, 0, solids);
  follow();
  assert.ok(clock <= 2);
  assert.equal(copies.length, 0);
  for (let i = 0; i < 4; i++) {
    const before = clock;
    follow();
    assert.ok(clock - before <= 2);
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(copies.length, 2);
  assert.equal(copies[0].image.width * copies[0].image.height, 64 * 384 * 96);
  assert.equal(scene.children[0].geometry.drawRange.count, 24 * 6);
});

test("New York plate posts reserve space even when their list arrives after the first frame", (t) => {
  const things = thingsOf(flat, roads);
  const posts = postsOf(new THREE.Scene(), roads, world, {}, [], () => {}, false, things.stand);
  t.after(() => posts.dispose());
  posts.follow(0, 0, 0.1);
  assert.ok(things.clear(10, 10));
  const before = things.revision;
  posts.named(() => [{ x: 10, z: 10 }]);
  posts.follow(0, 0, 0.1);
  assert.ok(things.revision > before);
  assert.equal(things.clear(10, 10), false);
  assert.ok(things.push({ x: 10, y: 0, z: 10 }, 0.35, 1.8));
});

test("walking past a crossing keeps both posts through lamp updates unless their spots fill", async (t) => {
  const { renderer, scene, copies } = drawing(t), things = thingsOf(flat, roads), solids = [];
  const [preferred] = mountSigns(file, corner, [0, 0], world, roads, yes);
  let extra = [preferred.post], current = [], changes = 0;
  const lights = postsOf(scene, roads, world, {}, [], () => {}, false, (list) => {
    changes++;
    things.stand([...list, ...extra]);
  });
  const stand = things.stand;
  t.mock.method(things, "stand", (list, names) => { if (names) current = list; stand(list, names); });
  const signs = streetSigns(scene, world, roads, things, file, () => [0, 0], {}, true, "/viewer/");
  t.after(() => { signs.dispose(); lights.dispose(); });
  const follow = (x) => { lights.follow(x, 0, 0.1); signs.follow(renderer, x, 0, solids); };
  follow(-100);
  await new Promise((resolve) => setImmediate(resolve));
  follow(-100);
  assert.equal(current.length, 2);
  assert.equal(copies.length, 2);
  assert.equal(scene.children.at(-1).geometry.drawRange.count, 24 * 6);
  const initial = current;
  extra = [];
  for (let x = -90; x <= 100; x += 10) {
    follow(x);
    assert.deepEqual(current, initial, `at ${x} m`);
  }
  assert.equal(changes, 3);
  assert.equal(copies.length, 2);
  extra = [initial[0]];
  follow(-40);
  assert.equal(changes, 4);
  assert.ok(current.includes(initial[1]));
  assert.ok(current.every((p) => Math.hypot(p.x - extra[0].x, p.z - extra[0].z) >= 1.2));
});

test("only nearby signs load fonts, wait for them, and release the sheet and fonts on leaving", async (t) => {
  const { renderer, scene, fonts, copies, loaded } = drawing(t);
  const signs = streetSigns(scene, worldOf(walls, flat, []), roads, thingsOf(flat, roads), { ...file, style: "berlin" }, () => [0, 0], {}, true, "https://maps.example/places/../viewer/");
  const follow = (x) => signs.follow(renderer, x, 0, walls);
  follow(500);
  assert.equal(fonts.size, 0);
  follow(0);
  assert.equal(fonts.size, 1);
  assert.match([...fonts][0].url, /maps\.example\/viewer\/dinish-.*\.woff2/);
  assert.equal(copies.length, 0);
  loaded.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  follow(0);
  assert.equal(copies.length, 2);
  assert.equal(copies[0], copies[1]);
  assert.equal(scene.children[0].geometry.drawRange.count, 24 * 6);
  let released = false;
  copies[0].addEventListener("dispose", () => { released = true; });
  signs.dispose();
  assert.ok(released && !scene.children.length && !fonts.size);
});

test("removing an underground hall keeps the original numbers of adjoining buildings", () => {
  const scene = { gone: [1], buildings: [["w1"], ["w2"], ["w3"]] };
  const drawn = withoutBuildings(scene, new Set(["w2"]));
  assert.deepEqual(drawn.gone, [1, 2]);
  assert.deepEqual(drawn.buildings, [["w1"], ["w3"]]);
});

test("San Francisco's corners fit its map and put posts on its sidewalks", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/us/san-francisco/${f}.json`, import.meta.url)));
  const place = read("place"), file = read("signs"), scene = read("scene");
  assert.deepEqual(checkSigns(file, { ...place, reach: scene.reach }), []);
  const ground = groundOf(scene.hills), project = flatten(place.center), roads = roadsOf(scene.roads);
  const world = worldOf(solidsOf(scene, ground, true), ground, scene.decks ?? []);
  let standing = 0;
  for (const c of file.corners.slice(0, 100)) {
    const [x, y] = project(c);
    for (const { post } of mountSigns(file, c, [x / 2, -y / 2], world, roads, yes)) {
      assert.ok(roads.edge(post.x, post.z) >= 0.5);
      assert.ok(!world.push({ ...post }, post.r, post.tall));
      standing++;
    }
  }
  assert.ok(standing > 0);
});
