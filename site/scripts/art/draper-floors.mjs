// Lets people walk on the terrace of the Draper Utah Temple, down its stairs and into the sunken garden, and over the Bear Canyon Suspension Bridge. They lie higher than the map's own ground, so without this people would sink into the paving, or fall into the gully.
// It writes `floors` in scene.json. Run it last, after `npm run landmark`, because `npm run new` leaves them out.
//   node site/scripts/art/draper-floors.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { AT as BRIDGE, DECK, ENDS, WIDE as DECKWIDE } from "./draper-bridge.mjs";
import { AT, COURT, COURT_LOW, heightAt, park, STAIRS, terrace } from "./draper.mjs";
import { inside } from "./temple-kit.mjs";

const file = new URL("../../../places/us/draper/scene.json", import.meta.url), scene = JSON.parse(readFileSync(file, "utf8")), { center } = JSON.parse(readFileSync(new URL("place.json", file), "utf8")), { abs, ceil, cos, hypot, PI, round, sin } = Math, WIDE = 1.2, floors = [];
const spot = ([lat, lon]) => [(lon - center[1]) * 111320 * cos((center[0] * PI) / 180), (lat - center[0]) * 111320], [E, N] = spot(AT), zero = heightAt(AT), Z = park().level, up = (h) => round(h * 20) / 10, at = (e, n, h) => [round(e * 2), round(n * 2), up(h)];
/** The height of the paving at a spot over the temple's own spot, or null where the map's ground is right. */
const level = (x, y) => (inside([x, y], COURT) ? COURT_LOW + 0.05 : terrace(x, y) === null ? null : terrace(x, y) + 0.05);
for (let y = -40.8 + WIDE / 2; y < 25; y += WIDE) {
  let line = []; const end = () => { if (line.length > 1) floors.push([round(WIDE * 20) / 10, ...line.filter((q, i, l) => !i || i === l.length - 1 || abs(q[1] - (l[i - 1][1] + l[i + 1][1]) / 2) > 0.012).flatMap(([x, z]) => at(E + x, N + y, zero + Z(z)))]); line = []; };
  let last = null; for (let x = -31; x <= 51; x += 0.5) { const v = level(x, y); if (v === null || (last !== null && abs(v - last) > 0.4)) end(); if (v !== null) line.push([x, v]); last = v; } end();
}
for (const s of STAIRS) floors.push([round(s.wide * 20) / 10, ...at(E + s.a[0], N + s.a[1], zero + Z(s.from + 0.05)), ...at(E + s.b[0], N + s.b[1], zero + Z(s.to + 0.05))]);
for (const [a, b, h] of [[[-28.1, -15.4], [-28.1, -10.6], -2.5], [[35, 26.7], [32.7, 26.7], -2.3], [[42.2, 26.7], [40, 26.7], -1.08]]) floors.push([4.6, ...at(E + a[0], N + a[1], zero + Z(h + 0.06)), ...at(E + b[0], N + b[1], zero + Z(h + 0.06))]);
{ const [e, n] = spot(BRIDGE), [a, b] = ENDS, L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], many = ceil(L / 4), line = []; for (let i = -1; i <= many + 1; i++) { const u = i < 0 ? -2.6 : i > many ? L + 2.6 : (i * L) / many; line.push(...at(e + a[0] + d[0] * u, n + a[1] + d[1] * u, DECK - (i < 0 || i > many ? 0 : 0.18 * sin((u / L) * PI)))); } floors.push([round(DECKWIDE * 20) / 10, ...line]); }
writeFileSync(file, JSON.stringify({ ...scene, floors })); console.log(`${floors.length} floors to walk on, ${round(JSON.stringify(floors).length / 1024)} KB`);
