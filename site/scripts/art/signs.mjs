// What the scripts for lively streets share: the map's businesses with their floors, the walls at a street, and signs with the map's names. seoul-lights.mjs and osaka-lights.mjs use it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { storeyOf, TWICE } from "../../../packages/opencities/src/check.mjs";
import { footing, groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { cos, sin, PI, hypot, min, max, floor } = Math;
const n = (v, k = 1e7) => Math.round(v * k) / k;
/** The same number every time. */
export const roll = (k) => { const s = sin(k * 12.9898) * 43758.5453; return s - floor(s); };

/** Where the windows of a floor begin, as a part of its height, in engine/shaders.ts. */
export const SILL = 0.28;
/** How many upright letters a name takes on a blade, 0 when it is too long for one. A Latin letter on its side takes about half as much as an upright one. */
export const onBlade = (name) => { const many = [...name].reduce((t, c) => t + (/[ -~]/.test(c) ? 0.55 : 1), 0); return many <= 6 ? many : 0; };

/** Reads a place and hangs a board for each name. `box` is where the streets are, `all` is what is read for names, and `verticals` are the neighborhoods where names are drawn. `files` are the two answers of OpenStreetMap that .cache keeps. */
export async function signs({ place, box, all, verticals, files, sheets }) {
  const PLACE = new URL(`../../../places/${place}/`, import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
  const scene = json("scene.json"), { center: [lat0, lon0] } = json("place.json"), wide = 111320 * cos((lat0 * PI) / 180);
  const spot = ([x, y]) => [n(lat0 + y / 111320), n(lon0 + x / wide)], meters = (lat, lon) => [(lon - lon0) * wide, (lat - lat0) * 111320];

  /** What OpenStreetMap has, kept in .cache so a second run asks nothing. */
  async function read(file, ask) {
    const at = new URL(`../../../.cache/${file}`, import.meta.url);
    if (!existsSync(at)) {
      const got = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "user-agent": "OpenCities (https://opencities.dev)" }, body: new URLSearchParams({ data: `[out:json][timeout:100];${ask}out tags center;` }) });
      if (!got.ok) throw new Error(`The map service answered ${got.status}. Try again in a few minutes.`);
      mkdirSync(new URL(".", at), { recursive: true }); writeFileSync(at, await got.text());
    }
    return JSON.parse(readFileSync(at, "utf8")).elements.filter((e) => e.type === "node" && e.tags?.name);
  }
  const KINDS = ["amenity", "shop", "office", "leisure", "craft", "healthcare", "tourism"], NOT = /^(embassy|toilets|parking|bench|artwork|attraction|bicycle_rental|police|post_box|diplomatic)$/;
  const placed = (e) => ({ id: `n${e.id}`, name: e.tags.name.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim(), kind: KINDS.map((k) => e.tags[k]).find(Boolean), at: meters(e.lat, e.lon), storey: storeyOf(e.tags), floor: Object.fromEntries(["addr:floor", "level", "level:ref"].filter((k) => e.tags[k]).map((k) => [k, e.tags[k]])) });
  const businesses = (await read(files[0], `nwr["name"](${box});`)).filter((e) => KINDS.some((k) => e.tags[k] && !NOT.test(e.tags[k]))).map(placed);
  // Only places to eat, drink, shop and go out get a name. Clinics, offices, embassies and anything inside a mall or a station are left out.
  // Names stay in the neighborhoods that are known for signs stacked on many floors, never over the whole city.
  const known = (e) => verticals.some(({ box: [s, w, n, o] }) => e.lat >= s && e.lat <= n && e.lon >= w && e.lon <= o);
  const OUT = /^(cafe|bar|pub|nightclub|restaurant|fast_food|cinema|theatre|karaoke_box|internet_cafe)$/, upstairs = (await read(files[1], `(nwr["name"]["addr:floor"](${all});nwr["name"]["level"](${all}););`)).filter((e) => (OUT.test(e.tags.amenity ?? "") || e.tags.shop || e.tags.leisure === "bowling_alley") && e.tags.indoor !== "yes" && known(e)).map(placed).filter((s) => s.storey > 1);

  const area = (r) => r.reduce((t, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return t + (x * v - u * y); }, 0) / 2;
  const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const off = ([x, y], [[a, b], [c, d]]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  const two = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]);
  const [south, west, north, east] = box.split(",").map(Number), low = meters(south, west), high = meters(north, east);
  const buildings = scene.buildings.map(([id, top, ...f]) => ({ id, top: top / 2, ring: two(f) })).filter(({ ring: [[x, y]] }) => x > low[0] && x < high[0] && y > low[1] && y < high[1]).map((b) => ({ ...b, ring: area(b.ring) < 0 ? b.ring.reverse() : b.ring, here: businesses.filter((s) => inside(s.at, b.ring)) }));
  const roads = scene.roads.flatMap(([, ...f]) => two(f).map((p, i, l) => [l[i - 1], p]).slice(1));
  /** The floors of a building as the viewer draws them on its walls, in engine/shaders.ts: how high the ground floor is, how high each one above it, and how many there are. */
  const underOf = (b) => footing(ground, b.ring.map(([x, y]) => ({ x, y })));
  const drawn = (b) => { const tall = b.top + underOf(b).rise, base = tall > 12 ? 4.6 : 0, span = max(2.6, tall - base - (tall > 7 ? 1.2 : 0.3)), many = max(1, floor(span / 3.5 + 0.5)); return { first: base || span / many, high: span / many, floors: many + (base ? 1 : 0) }; };
  const highOf = (b) => drawn(b).high, startOf = (b, storey) => drawn(b).first + (storey - 2) * highOf(b), floorsOf = (b) => drawn(b).floors;

  /** The walls of a building that stand at a street, with open air in front of them. */
  function wallsOf(b, streets, reach, beside = buildings) {
    return b.ring.flatMap((p, i) => {
      const q = b.ring[(i + 1) % b.ring.length], long = hypot(q[0] - p[0], q[1] - p[1]), way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = [way[1], -way[0]], at = (t, o = 0) => [p[0] + way[0] * t + out[0] * o, p[1] + way[1] * t + out[1] * o];
      if (long < 2.5) return [];
      const mid = at(long / 2), near = min(...streets.map((s) => off(mid, s))), ahead = min(...streets.map((s) => off(at(long / 2, 2), s)));
      if (near > reach || ahead > near - 0.8 || beside.some((o) => o.id !== b.id && inside(at(long / 2, 2.2), o.ring))) return [];
      return [{ b, long, at, out, near, turn: n(((Math.atan2(out[0], out[1]) * 180) / PI + 360) % 360, 10) }];
    });
  }
  /** Whether a sign that sticks out here has open air around it. */
  const open = (w, t, reach, beside = buildings) => [0.5, reach].every((o) => !beside.some((b) => inside(w.at(t, o), b.ring)));

  // ---- Boards ----

  const pick = (k) => { let r = roll(k) * sheets.reduce((t, s) => t + s[1], 0); return sheets.find((s) => (r -= s[1]) < 0) ?? sheets[0]; };
  const colorsOf = (k) => { const [sheet, , with_] = pick(k); return [sheet, with_[floor(roll(k + 0.5) * with_.length)]]; };
  const lookOf = (k, dark) => (dark ? "edge" : ["soft", "soft", "soft", "soft", "plain", "halves", "edge"][floor(roll(k + 0.7) * 7)]);
  /** Some of them are switched off or dim, as in the photo of the avenue. */
  const glowOf = (k) => n([1, 1, 0.9, 1.1, 0.8, 0.65][floor(roll(k + 0.9) * 6)], 100);

  /** How far two short lines are from each other, 0 where they cross. */
  const apart = ([a, b], [c, d]) => { const turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0 ? 0 : min(off(a, [c, d]), off(b, [c, d]), off(c, [a, b]), off(d, [a, b])); };
  const boards = [], used = new Set(), hanging = [], ground = groundOf(scene.hills);
  /** The ground under a board, 1 m in front of its wall, where the viewer measures it. */
  const footOf = (w, t) => { const [x, y] = w.at(t, 1); return ground(x, -y); };
  /** How far a building's floors are above where they would be if the street in front were its ground. The viewer draws them from the lowest ground under it. */
  const liftOf = (w, t) => underOf(w.b).foot - footOf(w, t);
  /** Hangs a board, unless another one is in its way or it would hang in people's way. */
  const board = (w, t, up, size, hang, more) => {
    const [u, v] = size, line = hang === "blade" ? [w.at(t, 0.12), w.at(t, 0.12 + u)] : [w.at(t - u / 2, 0.14), w.at(t + u / 2, 0.14)], low = up + footOf(w, t);
    if (up < 2.5 || hanging.some((o) => low < o.low + o.tall + 0.02 && low + v + 0.02 > o.low && apart(line, o.line) < 0.3)) return false;
    hanging.push({ line, low, tall: v }); boards.push({ at: spot(w.at(t)), out: w.turn, up: n(up, 100), size: [n(u, 100), n(v, 100)], hang, ...more });
    return true;
  };

  // Names: the map's own, on the map's own floor.
  const PAINT = [[/^(cafe|coffee|bakery)$/, "#6b4128"], [/^(bar|pub|nightclub)$/, "#4a3570"], [/^(restaurant|fast_food)$/, "#a8382a"], [/^(massage|beauty|hairdresser|cosmetics)$/, "#31404c"]];
  const shops = json("street.json").shops.map((o) => ({ ...o, at: meters(...o.at) })), kept = [], named = [], left = [], everywhere = scene.buildings.map(([id, top, ...f]) => ({ id, top: top / 2, ring: two(f) })).map((b) => ({ ...b, ring: area(b.ring) < 0 ? b.ring.reverse() : b.ring }));
  for (const s of upstairs) {
    const skip = (why) => left.push(`${s.name} (${why})`), beside = everywhere.filter(({ ring: [[x, y]] }) => hypot(x - s.at[0], y - s.at[1]) < 160), at = beside.map((b) => ({ b, d: inside(s.at, b.ring) ? 0 : min(...b.ring.map((p, i) => off(s.at, [p, b.ring[(i + 1) % b.ring.length]]))) })).sort((p, q) => p.d - q.d)[0];
    if (!at || at.d > 2) { skip("no plain building here"); continue; }
    const b = at.b;
    if (s.storey > floorsOf(b)) { skip(`floor ${s.storey} is above its roof`); continue; }
    const near = roads.filter((l) => off(s.at, l) < 60), from = (w) => off(s.at, [w.at(0), w.at(w.long)]);
    // The wall at the street that is nearest. Deep inside a big building, a business has no wall of its own.
    const w = near.length ? wallsOf(b, near, 16, beside).filter((w) => w.long > 3.4 && from(w) < 14).sort((p, q) => from(p) + p.near * 0.5 - from(q) - q.near * 0.5)[0] : null;
    if (!w) { skip("no wall at a street"); continue; }
    // Two branches of a chain are further apart than this. The other one may be a shop at street level, which has its own sign.
    if (kept.some((o) => o.name === s.name && hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]) < TWICE) || shops.some((o) => o.id !== s.id && o.name === s.name && hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]) < TWICE)) { skip("mapped twice"); continue; }
    const key = `${b.id}/${s.storey}/${w.turn}`, second = used.has(key), color = PAINT.find(([r]) => r.test(s.kind))?.[1] ?? "#1f5273", more = { look: "plain", colors: [color, "#fff6e4"], name: s.name, id: s.id, floor: s.floor };
    if (boards.some((o) => o.id === s.id) || (second && w.long < 9)) { skip("another name hangs there"); continue; }
    const [px, py] = w.at(0), [qx, qy] = w.at(1), foot = max(0, min(w.long, (s.at[0] - px) * (qx - px) + (s.at[1] - py) * (qy - py)));
    // On a steep slope it isn't clear which floor people there call the first.
    // The shops at street level have their own signs up to 4.5 m, so a board starts a little above those and still ends on its own floor.
    // A blade needs room for a name of at least 1.6 m. A flat sign fits between the floor and the windows above it, or it would hang across them.
    const hangs = (t, [wide, tall], hang) => {
      const flat = hang === "wall", lift = liftOf(w, t), start = startOf(b, s.storey) + lift, up = max(start + (flat ? 0.08 : 0.2), 4.7), high = min(tall, start + highOf(b) * (flat ? SILL : 1) - 0.1 - up);
      if (Math.abs(lift) > highOf(b) / 2) skip("steep ground");
      else if (high < (flat ? 0.6 : min(tall, 1.6))) skip(flat ? "no room between the shop signs and the windows" : "no room above the shop signs");
      else if (board(w, t, up, [wide, high], hang, more)) return true;
      else skip("another name hangs there");
    };
    // A short name goes on a blade, with Latin words on their side, and a long one flat along the wall.
    const letters = onBlade(s.name);
    if (letters) { const t = second ? w.long - 0.6 : max(0.6, min(w.long - 0.6, foot)); if (!open(w, t, 1.2, beside)) { skip("no room in front"); continue; } if (!hangs(t, [0.9, max(1.6, min(2.8, highOf(b) - 0.3, 0.9 * letters + 0.4))], "blade")) continue; }
    else { const long = min(w.long - 0.8, 12, max(2.6, [...s.name].reduce((t, c) => t + (/[ -~]/.test(c) ? 0.36 : 0.62), 0.6))); if (second) { skip("another name hangs there"); continue; } if (!hangs(w.long < 20 ? w.long / 2 : max(long / 2 + 0.3, min(w.long - long / 2 - 0.3, foot)), [long, 0.95], "wall")) continue; }
    kept.push(s); used.add(key); used.add(`${b.id}/${s.storey}`); named.push(s.name);
  }

  /** Hangs a row of boards without a name, and says how many. */
  const rowOf = (w, t, many, k, kind) => {
    const lift = liftOf(w, t), FLOOR = highOf(w.b); let hung = 0;
    // One board to a floor, a tall one over two floors, or a slim row with two boxes to a floor and hardly a gap, as on the right of the 2022 photo.
    const slim = kind === "slim", rows = slim ? 2 : 1;
    for (let i = 0, storey = 2; i < many * rows && storey <= floorsOf(w.b); i++) {
      const id = k + i * 1.7, colors = slim && roll(id + 0.1) < 0.6 ? sheets[0].slice(0, 1).concat(sheets[0][2][floor(roll(id + 0.5) * 4)]) : colorsOf(id), tall = kind === "tall" && storey + 1 <= floorsOf(w.b) && i % 2 === 0, reach = slim ? 0.75 : kind === "boxes" ? 1.05 : 0.85 + roll(id + 0.2) * 0.3, round = kind === "round" && i % 2 === 0;
      const high = slim ? FLOOR / 2 - 0.06 : round ? 1.1 : tall ? FLOOR * 2 - 0.12 : kind === "boxes" ? FLOOR - 0.08 : 2.2 + roll(id + 0.3) * 0.9;
      if (!used.has(`${w.b.id}/${storey}`) && open(w, t, reach + 0.4)) hung += board(w, t, startOf(w.b, storey) + 0.12 + lift + (slim && i % 2 ? FLOOR / 2 : 0), [round ? 1.1 : reach, high], "blade", { ...(round && { round }), look: round ? "edge" : lookOf(id, colors[0] === "#1a1c3c"), colors, glow: glowOf(id) });
      if (!slim || i % 2) storey += tall ? 2 : 1;
    }
    return hung;
  };

  /** The same window once. */
  const once = (fronts) => fronts.filter((f, i) => fronts.findIndex((o) => `${o.from}/${o.to}` === `${f.from}/${f.to}`) === i);

  /** Writes lights.json with one thing to a line. */
  const write = (lights) => { const lists = JSON.stringify; writeFileSync(new URL("lights.json", PLACE), `{\n${Object.entries(lights).map(([k, v]) => `  ${lists(k)}: ${Array.isArray(v) ? `[\n${v.map((o) => `    ${lists(o)}`).join(",\n")}\n  ]` : lists(v)}`).join(",\n")}\n}\n`); };
  return { boards, board, buildings, colorsOf, floorsOf, highOf, inside, meters, named, left, off, once, open, rowOf, spot, startOf, wallsOf, water: scene.water.map(two), write };
}
