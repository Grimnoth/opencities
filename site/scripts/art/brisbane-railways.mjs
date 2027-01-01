// Run from brisbane-streets.mjs, after the tracks have been laid. A station
// building across the tracks is a concourse, not a solid block. The heights
// and the positions of the supports are estimates. Keep the map's outlines.
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { clipBox } from "../../../packages/opencities/src/builder/shapes.mjs";
import { boxOf } from "../../../packages/opencities/src/builder/geo.mjs";
import { onRoads } from "../../../packages/opencities/src/builder/standing.mjs";
import { ROOF } from "../../../packages/opencities/src/engine/parts.ts";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";
import { numbersOf } from "../../../packages/opencities/src/engine/squares.ts";

// First corners in half metres for outlines joined by the builder, including
// Taringa (way 563010664), Fairfield, Eagle Junction and Oxford Park.
const halls = new Set(["w627699967", "w62203611", "w635895539", "w1331518008", "w1497797692", "w1507478207", "w1507478244", "r18935996",
  "w1244003701", "w1363029065", "r17575621", "-9350,-5395", "-278,-9088", "4120,11931", "4193,11909", "-10421,12728"]);
// The wash, open platform roofs and sheds in the yards have trains inside.
const sheds = new Set(["w43945883", "w1296805917", "w1531566468", "w23616236", "w23616242", "w32839435", "w32839471", "w32839486",
  "w32844353", "w1301467086", "w1301468367", "w1433426929", "w1073522507", "w543431355", "1923,6928", "6520,15044"]);
const key = (id, line) => id || line.slice(0, 2).join();
const points = (line) => Array.from({ length: line.length / 2 }, (_, i) => line.slice(i * 2, i * 2 + 2));

export function overTracks(scene, rails) {
  const up = groundFrom(scene.hills, true), gone = new Set(scene.gone), numbers = numbersOf(scene.buildings.length, scene.gone);
  const tracks = rails.tracks.flatMap((row) => {
    const line = lineOf(row, 1);
    return line.slice(1).flatMap((b, i) => {
      const a = line[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
      return Array.from({ length: n + 1 }, (_, j) => {
        const t = j / (n || 1);
        return [2 * (a.x + t * (b.x - a.x)), -2 * (a.z + t * (b.z - a.z)), a.y + t * (b.y - a.y), row[0]];
      });
    });
  });
  // Carry the road on an open deck until it clears the last track. The
  // map sometimes ends the bridge at the centre of the outermost line.
  const low = tracks.filter((q) => q[3] < 2);
  scene.banks = scene.banks.filter((i) => {
    const [width, ...road] = scene.decks[i];
    for (let j = 3; j < road.length; j += 3) {
      const [x, y, h, u, v, k] = road.slice(j - 3, j + 3), dx = u - x, dy = v - y, margin = width + 4;
      if (low.some(([e, n, z]) => {
        if (e < Math.min(x, u) - margin || e > Math.max(x, u) + margin || n < Math.min(y, v) - margin || n > Math.max(y, v) + margin) return false;
        const t = Math.min(1, Math.max(0, ((e - x) * dx + (n - y) * dy) / (dx * dx + dy * dy || 1)));
        return h + (k - h) * t > 2 * (z + 5) && Math.hypot(x + t * dx - e, y + t * dy - n) < margin;
      })) return false;
    }
    return true;
  });
  // A pier and the crossbeam that rests on it must both miss the train.
  scene.posts = scene.posts.filter(([x, y, h, turn, width]) => {
    const c = Math.cos(turn), s = Math.sin(turn), side = width > 9 ? width / 4 : 0;
    return !tracks.some(([e, n, z]) => {
      if (Math.abs(e - x) + Math.abs(n - y) > 2 * width + 12 || h < 2 * z) return false;
      const along = Math.abs((e - x) * c + (n - y) * s) / 2;
      const across = Math.abs((n - y) * c - (e - x) * s) / 2;
      return along < 2.5 && (Math.abs(across - side) < 2.3 || (across < width / 2 + 1.5 && h / 2 - z < 8.4));
    });
  });
  // Convert only these blocks to sections. The numbers of the other
  // buildings, which determine their colours, must stay unchanged.
  scene.buildings = scene.buildings.filter(([id, height, ...line], i) => {
    const name = key(id, line);
    if (!halls.has(name) && !sheds.has(name)) return true;
    gone.add(numbers[i]);
    scene.parts.push([height, 0, 0, 0, 0, 0, "", "", 300000 + numbers[i], id, ...line]);
    return false;
  });
  scene.gone = [...gone].sort((a, b) => a - b);
  const posts = [], raised = new Set(scene.parts.filter((p) => p[1]).map((p) => p[8]));
  for (const part of scene.parts) {
    const [height, base, , , , , , , group, id, ...line] = part, name = key(id, line);
    // The north end of Toowong Village spans the tracks too.
    const mall = id === "w48029268" && line[0] === -7261;
    if (base || raised.has(group) || (!mall && !halls.has(name) && !sheds.has(name))) continue;
    const ring = points(line), [w, s, e, n] = boxOf(ring);
    const near = tracks.filter(([x, y]) => x > w - 6 && x < e + 6 && y > s - 6 && y < n + 6);
    const foot = ring.reduce((sum, q) => sum + up(q), 0) / ring.length;
    // The wire is 5.7 m above the track. Round the underside up to the
    // next half metre and allow for a change of grade along the platform.
    const floor = Math.ceil(2 * (Math.max(...near.map((p) => p[2])) + 6.2 - foot));
    if (!Number.isFinite(floor)) throw Error("Check the tracks under " + name);
    if (mall) {
      part[1] = Math.max(1, floor);
      // Keep the shops on the ground south of the station.
      const lower = clipBox(ring, [w, s, e, -3350]).map((q) => q.map(Math.round));
      posts.push([part[1], 0, 0, 0, 0, 2, "", "", group, id, ...lower.flat()]);
      continue;
    }
    const shed = sheds.has(name);
    part[1] = Math.max(1, floor);
    part[0] = shed ? part[1] + 1 : Math.max(height, part[1] + 7);
    part[2] = ROOF.arcade;
    part[5] = shed ? 3 : 2;
    part[6] = shed ? "#9aabb0" : "#d7d4ca";
    part[7] ||= "#acb7bb";
    const placed = [];
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % ring.length], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 6);
      for (let j = 0; j < count; j++) {
        const [x, y] = a.map((v, k) => Math.round(v + (b[k] - v) * j / count));
        if (placed.some(([u, v]) => Math.hypot(u - x, v - y) < 17) || near.some(([u, v]) => Math.hypot(u - x, v - y) < 4.6)) continue;
        placed.push([x, y]);
        const d = 1;
        posts.push([part[1], 0, 0, 0, 0, 3, "#93989a", "", group, id, x-d,y-d, x+d,y-d, x+d,y+d, x-d,y+d]);
      }
    }
  }
  // At Yeronga and Rocklea the footbridge crosses a road as well.
  const onRoad = onRoads([...scene.roads, ...scene.decks.map(([w, ...r]) => [w, ...r.filter((_, i) => i % 3 !== 2)])]
    .map(([w, ...r]) => [w, points(r)]));
  scene.parts.push(...posts.filter((p) => p[6] !== "#93989a" || !onRoad([p[10] + 1, p[11] + 1])));
}
