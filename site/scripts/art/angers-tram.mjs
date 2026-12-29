// The six directions of Irigo's lines A, B and C in the Pays de la Loire extract.
// The route relation pairs each stop node with its platform edge on that side.
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { chainsOf, netOf } from "../../../packages/opencities/src/builder/trains.mjs";

const TRAM_ASKED = [
  ['way["railway"="tram"]'],
  ['relation["route"="tram"]["network"="Irigo"]'],
  ['node["railway"="tram_stop"]'],
];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Les Gares has two consecutive edges meeting on the bridge. At Belle-Beille
 * the two edges are on opposite sides, so keep the one closest to this stop. */
function platformAt(stop, lines) {
  const offset = (line) => Math.min(...line.map((p) => distance(p, stop)));
  return lines.reduce((a, b) => {
    if (distance(a.at(-1), b[0]) < 0.1) return [...a, ...b.slice(1)];
    return offset(a) < offset(b) ? a : b;
  });
}

// Sample each route in decimetres, at most five metres apart, for the
// platform heights and for locating the central arch of Pont Confluences.
function sample(path) {
  const line = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[i], q = path[i + 1] ?? p, n = Math.max(1, Math.ceil(distance(p, q) / 5));
    for (let j = 0; j < n; j++) {
      const t = j / n, x = Math.round((p.x + (q.x - p.x) * t) * 10) / 10, y = Math.round((p.y + (q.y - p.y) * t) * 10) / 10;
      if (!line.length || distance({ x, y }, line.at(-1))) line.push({ x, y });
    }
  }
  return line;
}

/** Read the tram alignments in metres east and north. They are only survey
 * data, not railway tracks. Read any mainline layers in the same pass. */
export function readSurvey(extract, { center, reach }, extra = []) {
  const [lat, lon] = center, d = reach * 1.1 / METERS, e = d / Math.cos(lat * Math.PI / 180);
  const [ways, relations, nodes, ...layers] = readExtract(extract, [...TRAM_ASKED, ...extra], [lat - d, lon - e, lat + d, lon + e]);
  const { exact } = project(center), flat = (p) => exact(p).map((v) => v / 2);
  const point = (p) => { const [x, y] = flat(p); return { x, y }; };
  const net = netOf(ways, flat, reach), byId = new Map(nodes.map((p) => [p.id, p]));
  const outside = (p) => Math.max(Math.abs(p.x), Math.abs(p.y)) > reach;
  const lines = [];
  for (const { id: ref, tags, members } of relations) {
    const name = tags.ref;
    if (!/^[ABC]$/.test(name)) continue;
    const ids = members.filter((m) => m.type === "way" && !m.role).map((m) => m.ref);
    const paths = chainsOf(ids, net);
    if (paths.length !== 1) throw Error(`Check the tracks of Irigo relation ${ref}`);
    const path = paths[0];
    const points = path.map((n, i) => {
      const { x, y, links } = net.nodes[n], next = path[i + 1] ?? path[i - 1];
      const link = links.map((j) => net.links[j]).find((l) => l.a === next || l.b === next);
      if (!ids.includes(link.way)) throw Error(`Unexpected connection on Irigo ${ref} via ${link.way}`);
      return { x, y };
    });
    // The automatic builder keeps one point beyond the boundary at either
    // end. End the northern branch at the map edge instead.
    if (outside(points[0])) points.shift();
    if (outside(points.at(-1))) points.pop();
    if (points.some(outside)) throw Error(`Irigo ${ref} leaves and re-enters the map`);

    const stops = [];
    let last = -1;
    for (const [i, m] of members.entries()) {
      if (m.type !== "node" || !m.role.startsWith("stop")) continue;
      const node = byId.get(m.ref);
      if (!node || outside(point(node))) continue;
      const stop = { name: node.tags.name, ...point(node) };
      const at = points.findIndex((p) => distance(p, stop) < 0.1);
      if (at <= last) throw Error(`Check stop ${m.ref} on Irigo ${ref}`);
      last = at;
      const platforms = [];
      for (let j = i + 1; members[j]?.role === "platform"; j++) {
        const line = members[j].geometry?.filter(Boolean).map(point);
        if (line?.length > 1) platforms.push(line);
      }
      if (platforms.length) stop.platform = platformAt(stop, platforms);
      stops.push(stop);
    }
    lines.push({ line: sample(points), stops });
  }
  if (lines.length !== 6) throw Error("Expected both directions of all three Irigo tram lines");
  return { lines, layers };
}
