// What the map says about each street of a scene: its name, which way traffic goes, lanes, speed limit, sidewalks and bike lanes.
// A scene keeps only the lines of its streets, so each one is found again on the map by where it lies. Nothing is guessed:
// a street gets a fact only if everything the map has along all of it says the same, and otherwise the fact is left out.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fingerprint } from "../engine/road-facts.ts";
import { drivesLeft } from "../engine/traffic.ts";
import { project } from "./geo.mjs";
import { SETTS } from "./paved.mjs";
import { drawnOf, readStreets, roadsIn } from "./streets.mjs";

/** Tags about cars, the most exact first. They win over the ones for everybody. */
const CARS = ["motorcar", "motor_vehicle", "vehicle"];
const first = (t, keys) => keys.map((k) => t[k]).find((v) => v !== undefined);
/** Whether every tag that says more about `key` is one of the harmless ones. The map has a word for every exception, such as another limit in one lane or at night, so one that we don't know makes the plain value uncertain. */
const plain = (t, key, harmless) => Object.keys(t).every((k) => !k.startsWith(`${key}:`) || harmless.test(k.slice(key.length + 1)));

/** Which way traffic goes: 1 along the line, -1 against it, 0 both, or "varies" where it changes with the time of day. It doesn't say who may drive there. */
function wayIn(t) {
  const tag = first(t, [...CARS.map((k) => `oneway:${k}`), "oneway"]);
  // `oneway:lanes:conditional` turns a single lane around for the morning, as before the Lincoln Tunnel.
  const when = Object.keys(t).filter((k) => /^(oneway(:(motorcar|motor_vehicle|vehicle|lanes))?|(motorcar|motor_vehicle|vehicle):(forward|backward)):conditional$/.test(k));
  if (/^(reversible|alternating)$/.test(tag) || when.some((k) => /\d:\d\d/.test(t[k]))) return "varies";
  if (when.length) return undefined; // Another exception, such as one for deliveries.
  // The map's own rules make these two one-way without a tag.
  const said = { yes: 1, true: 1, 1: 1, "-1": -1, no: 0, false: 0, 0: 0 }[tag ?? (t.junction === "roundabout" || t.highway === "motorway" ? "yes" : "")];
  if (tag !== undefined && said === undefined) return undefined; // A word that we don't know could mean either way.
  const [notAlong, notAgainst] = ["forward", "backward"].map((to) => first(t, CARS.map((k) => `${k}:${to}`)) === "no");
  if (notAlong === notAgainst) return notAlong ? undefined : said;
  const only = notAgainst ? 1 : -1;
  return said && said !== only ? undefined : only;
}

/** Whether any tag hints that something other than a bike comes against the traffic of a one-way street, usually a bus in a lane of its own. When in doubt it does, and then nobody knows which lanes are whose. */
function comesAgainst(t, way) {
  const same = way === 1 ? /^(yes|true|1)$/ : /^-1$/, back = way === 1 ? /:backward(:|$)/ : /:forward(:|$)/;
  return Object.entries(t).some(([k, v]) => !/^traffic_sign|(^|:)(bicycle|cycleway|foot|sidewalk|emergency)(:|$)/.test(k) && (
    /^oneway(:|$)|^busway:.+:oneway$/.test(k) ? !same.test(v) : (/^busway/.test(k) && /^opposite/.test(v)) || (back.test(k) && !/^(no|none|0)$/.test(v))));
}

/** All lanes together, or [along, against] and the shared ones in the middle, where that is certain. */
function lanesIn(t) {
  const written = ["lanes", "lanes:forward", "lanes:backward", "lanes:both_ways"].map((k) => t[k]), [all, along, against, middle = 0] = written.map((v) => v && Number(v)), way = wayIn(t);
  if (written.some((v) => v !== undefined && !/^\d\d?$/.test(v)) || !plain(t, "lanes", /^((forward|backward|both_ways)$|(bus|psv|taxi|hov|hgv|bicycle|motorcycle)(:|$))/)) return undefined;
  if (way === "varies") return all || undefined;
  const each = (a, b) => (middle ? [a, b, middle] : [a, b]);
  if (along !== undefined && against !== undefined) return along + against > 0 && (all ?? along + against + middle) === along + against + middle ? each(along, against) : all || undefined;
  if (!all) return undefined;
  // One count gives the other, but not when that sends lanes against a one-way street where nothing else comes against it.
  const oneSided = (way === 1 || way === -1) && !comesAgainst(t, way), left = all - middle;
  if (along !== undefined && left > along && !(oneSided && way === 1)) return each(along, left - along);
  if (against !== undefined && left > against && !(oneSided && way === -1)) return each(left - against, against);
  return !middle && oneSided && ((way === 1 ? along : against) ?? all) === all ? (way === 1 ? [all, 0] : [0, all]) : all;
}

/** A plain number that holds all day and both ways. Where signs show miles, one without a unit may be a mistake, so it is left out. */
function speedIn(t, miles) {
  const [, n, unit] = /^(\d+)(?: ?(mph|km\/h))?$/.exec(t.maxspeed ?? "") ?? [];
  if (!(n > 0 && n <= 160) || (miles && !unit) || !plain(t, "maxspeed", /^(type|source|sign|advisory|enforcement|proposed|reason|description|bicycle|hgv|bus)(:|$)/)) return {};
  return unit === "mph" ? { mph: Number(n) } : { kmh: Number(n) };
}

/** What is at the left and right, 1 for yes, 0 for no and null for unknown. A tag that doesn't name a side only counts when it means both. */
function sidesIn(t, key, yes, no) {
  if (Object.keys(t).some((k) => k.startsWith(`${key}:`) && k.endsWith(":conditional"))) return undefined;
  const whole = { both: ["yes", "yes"], left: ["yes", "no"], right: ["no", "yes"], no: ["no", "no"], none: ["no", "no"] }[t[key]] ?? [];
  const found = ["left", "right"].map((side, i) => { const said = [t[`${key}:${side}`], t[`${key}:both`], whole[i]].filter((v) => v !== undefined).map((v) => (yes.test(v) ? 1 : no.test(v) ? 0 : null)); return said.length && said.every((v) => v === said[0]) ? said[0] : null; });
  return found.some((v) => v !== null) ? found : undefined;
}

/** Each fact, and how the map's tags say it. A bike lane is one that bikes have to themselves. */
const RULES = {
  name: (t) => t.name?.trim() || undefined,
  way: wayIn,
  lanes: lanesIn,
  sidewalk: (t) => sidesIn(t, "sidewalk", /^(yes|separate)$/, /^(no|none)$/),
  bikeLane: (t) => sidesIn(t, "cycleway", /^(lane|track|separate|opposite_lane|opposite_track)$/, /^(no|none|opposite|shared|shared_lane|share_busway|opposite_share_busway)$/),
  // A surface of its own for some lanes or a part of the street makes the plain one uncertain.
  surface: (t) => (SETTS.test(t.surface ?? "") && !/[;]/.test(t.surface) && plain(t, "surface", /^(note|colour|color|grade)(:|$)/) ? "setts" : undefined),
  drives: (t) => (/^(left|right)$/.test(t.driving_side) ? t.driving_side : undefined),
};
export const factsIn = (t, miles = false) => ({ ...Object.fromEntries(Object.entries(RULES).map(([k, rule]) => [k, rule(t)]).filter(([, v]) => v !== undefined)), ...speedIn(t, miles) });

/** The same facts for a line drawn the other way. */
const turned = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Array.isArray(v) ? [v[1], v[0], ...v.slice(2)] : k === "way" && v !== "varies" ? 0 - v : v]));

/** Cables and railways are drawn like streets, but thinner than any, in meters. */
const THIN = 4;
/** In half meters: how far a street may lie from the map's line, how much farther than the nearest one still counts as the same spot, how often to look, and how long a street of the map must run along. */
const NEAR = 2.5, SAME = 1, EVERY = 4, ALONG = 24, CELL = 64;
/**
 * Finds what the map has along a line. Gives numbers: twice a street's own, plus one if it runs the other way. Streets that lie on top of each other are
 * all found, and so are short ones in the middle. One that only leaves from the line, such as a slip road, isn't. If none of them is at some spot, the line isn't that street, and it finds none.
 */
export function finderOf(streets, p) {
  const grid = new Map(), lengths = streets.map(() => 0);
  streets.forEach((w, n) => {
    const line = w.geometry.map((q) => q && p.to(q));
    for (let i = 1; i < line.length; i++) {
      if (!line[i - 1] || !line[i]) continue; // Part of a street can lie outside a downloaded map.
      const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy), k = Math.ceil(long / CELL), cells = new Set();
      lengths[n] += long;
      for (let j = 0; j < k; j++) {
        const [x0, x1] = [j, j + 1].map((s) => ax + (dx * s) / k).sort((a, b) => a - b), [y0, y1] = [j, j + 1].map((s) => ay + (dy * s) / k).sort((a, b) => a - b);
        for (let x = Math.floor((x0 - NEAR) / CELL); x <= Math.floor((x1 + NEAR) / CELL); x++) for (let y = Math.floor((y0 - NEAR) / CELL); y <= Math.floor((y1 + NEAR) / CELL); y++) cells.add(`${x},${y}`);
      }
      for (const c of cells) { const s = [ax, ay, dx, dy, long, n]; if (grid.has(c)) grid.get(c).push(s); else grid.set(c, [s]); }
    }
  });
  const at = (x, y, ux, uy) => {
    const off = new Map();
    for (const [ax, ay, dx, dy, long, n] of grid.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) {
      const cos = (dx * ux + dy * uy) / long;
      if (Math.abs(cos) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (long * long))), d = Math.hypot(ax + dx * t - x, ay + dy * t - y), k = n * 2 + (cos < 0);
      if (d <= NEAR && d < (off.get(k) ?? Infinity)) off.set(k, d);
    }
    const least = Math.min(...off.values());
    return [...off].filter(([, d]) => d <= least + SAME).map(([k]) => k);
  };
  return (line) => {
    const met = new Map(), spots = [];
    let whole = 0;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const dx = line[i + 2] - line[i], dy = line[i + 3] - line[i + 1], long = Math.hypot(dx, dy), k = Math.ceil(long / EVERY);
      whole += long;
      // Both ends of the line count too, or a meter of the next street could hide there.
      if (i === 0) spots.push(at(line[0], line[1], dx / long, dy / long));
      if (i + 4 === line.length) spots.push(at(line[i + 2], line[i + 3], dx / long, dy / long));
      for (let j = 0; j < k; j++) {
        const t = (j + 0.5) / k, here = at(line[i] + dx * t, line[i + 1] + dy * t, dx / long, dy / long);
        if (!here.length) return [];
        spots.push(here);
        for (const n of here) met.set(n, (met.get(n) ?? 0) + long / k);
      }
    }
    const found = new Set([...met].filter(([n, along]) => along >= Math.min(ALONG, whole / 2, lengths[n >> 1] / 2)).map(([n]) => n));
    // An end that only another street reaches would get the facts of the longer part.
    return spots.every((here) => here.some((n) => found.has(n))) ? [...found] : [];
  };
}

/** What all of these say. */
const agreed = ([one = {}, ...others]) => Object.fromEntries(Object.entries(one).filter(([k, v]) => others.every((f) => JSON.stringify(f[k]) === JSON.stringify(v))));
/** Each different text once, the most used first, because the lowest numbers take the least room. `none` always comes first. */
function listed(texts, none) {
  const uses = new Map([[none, Infinity]]);
  for (const s of texts) uses.set(s, (uses.get(s) ?? 0) + 1);
  return [...uses].sort((a, b) => b[1] - a[1]).map(([s]) => s);
}

/** What `road-facts.json` says about a scene's streets, from the map's own. `known` are the contributed bridges, whose roads may run through a tower. */
export function roadFactsFrom(ways, scene, { id, center, known = [] }) {
  const p = project(center), streets = drawnOf(ways, known, p), usual = drivesLeft(id) ? "left" : "right", written = (limit) => streets.filter((w) => limit.test(w.tags.maxspeed ?? "")).length, miles = written(/mph$/) > 0 && written(/mph$/) >= written(/^\d+$/);
  // The usual side of the street is said once, for the whole place.
  const told = streets.flatMap((w) => { const { drives, ...rest } = factsIn(w.tags, miles), f = drives && drives !== usual ? { ...rest, drives } : rest; return [f, turned(f)]; });
  const find = finderOf(streets, p);
  const texts = (lines) => lines.map(([width, ...line]) => { const { name = "", ...kind } = width < THIN ? {} : agreed(find(line).map((n) => told[n])); return [name, JSON.stringify(kind)]; });
  const roads = texts(scene.roads), decks = texts((scene.decks ?? []).map((d) => d.filter((_, i) => !i || i % 3))), all = [...roads, ...decks];
  const [names, kinds] = [listed(all.map(([n]) => n), ""), listed(all.map(([, k]) => k), "{}")], [name, kind] = [names, kinds].map((l) => new Map(l.map((s, i) => [s, i])));
  const column = (rows) => ({ name: rows.map(([n]) => name.get(n)), kind: rows.map(([, k]) => kind.get(k)) });
  return { source: "OpenStreetMap contributors", license: "ODbL", read: new Date().toISOString().slice(0, 10), drives: usual, fits: fingerprint(scene), names, kinds: kinds.map((k) => JSON.parse(k)), roads: column(roads), decks: column(decks) };
}

/** Writes `road-facts.json` for streets that were read already. */
export function writeRoadFacts(folder, place, scene, { ways, known }, say) {
  const file = roadFactsFrom(ways, scene, { ...place, known }), isStreet = [...scene.roads, ...(scene.decks ?? [])].map(([width]) => width >= THIN), names = [...file.roads.name, ...file.decks.name].filter((_, i) => isStreet[i]), kinds = [...file.roads.kind, ...file.decks.kind].filter((_, i) => isStreet[i]).map((k) => file.kinds[k]);
  writeFileSync(join(folder, "road-facts.json"), `${JSON.stringify(file)}\n`);
  const share = (list, is) => `${Math.round((100 * list.filter(is).length) / list.length || 0)}%`;
  say(`Street facts of ${folder}: of ${names.length} pieces of street, ${share(names, Boolean)} have a name, ${share(kinds, (k) => k.way !== undefined)} a direction, ${share(kinds, (k) => k.lanes)} lanes and ${share(kinds, (k) => k.mph ?? k.kmh)} a speed limit.`);
}

/** Reads what the map says about a place's streets, and changes nothing else. `extract` is a downloaded map, which saves asking at all, and `ways` are the ones that a new place has just read. */
export async function addRoadFacts(folder, say, { extract, read, ways } = {}) {
  const [place, scene] = ["place.json", "scene.json"].map((f) => JSON.parse(readFileSync(join(folder, f), "utf8")));
  if (place.kind !== "city") throw new Error("Only a city's streets have facts.");
  const { found, known } = await readStreets(folder, place, extract ? roadsIn(extract) : read, ways);
  writeRoadFacts(folder, place, scene, { ways: found, known }, say);
}
