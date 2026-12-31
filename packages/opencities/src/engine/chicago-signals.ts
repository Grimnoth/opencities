import * as THREE from "three";
import { lineOf, type Rails } from "./rails.ts";

// Tower 18 at Lake and Wells. © OpenStreetMap contributors, ODbL 1.0, 2026-12-31.
// https://api.openstreetmap.org/api/0.6/nodes.json?nodes=12337278832,12337278835,12337278834,12337278836
// Signal nodes on the four approaches used in regular service, with the
// bearing of travel from railway:signal:direction and each track's way.
const HOMES = [
  [41.8857561, -87.6334691, 270], // n12337278832, Loop westbound
  [41.8857191, -87.6343919, 90],  // n12337278835, Lake eastbound
  [41.8854436, -87.6339181, 358], // n12337278834, Wells northbound
  [41.8861181, -87.6339838, 178], // n12337278836, Wells southbound
];
const JUNCTION = 80, STEP = 2;

type Movement = {
  route: number; at: number; lead: number; turn: boolean;
  path: { x: number; z: number }[];
  conflicts: { other: Movement; until: number }[];
  approach: number; tail: number;
};

/** Match a signal by track and direction, not by the order of the lines in rails.json. */
function approaches(data: Rails, [lat, lon]: [number, number]) {
  const wide = 111320 * Math.cos(lat * Math.PI / 180);
  const homes = HOMES.map(([a, o, bearing]) => ({
    x: (o - lon) * wide, z: (lat - a) * 111320, y: 0, angle: -bearing * Math.PI / 180,
    moves: [] as Movement[], aspect: 0,
  }));
  data.routes.forEach((r, route) => {
    if (!["Green", "Pink", "Brown", "Purple", "Orange"].includes(r.name)) return;
    const line = lineOf(r.line), meters = [0];
    for (let i = 1; i < line.length; i++) meters.push(meters[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
    for (const home of homes) {
      const dx = -Math.sin(home.angle), dz = -Math.cos(home.angle);
      let at = 0, best = 1, y = 0;
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], x = b.x - a.x, z = b.z - a.z, length = meters[i] - meters[i - 1];
        if (x * dx + z * dz <= 0.95 * length) continue;
        const t = Math.max(0, Math.min(1, ((home.x - a.x) * x + (home.z - a.z) * z) / (length * length)));
        const off = Math.hypot(a.x + t * x - home.x, a.z + t * z - home.z);
        if (off < best) { best = off; at = meters[i - 1] + t * length; y = a.y + t * (b.y - a.y); }
      }
      if (best === 1 || at + JUNCTION > meters.at(-1)!) continue;
      // Sample across the junction once, every two meters. A turn leaves
      // the approach's axis well before the far side of the junction.
      let i = 1;
      const path = Array.from({ length: 1 + JUNCTION / STEP }, (_, j) => {
        const s = at + STEP * j;
        while (meters[i] < s) i++;
        const a = line[i - 1], b = line[i], t = (s - meters[i - 1]) / (meters[i] - meters[i - 1] || 1);
        return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) };
      });
      const end = path.at(-1)!, turn = Math.abs((end.x - home.x) * dz - (end.z - home.z) * dx) > 15;
      home.y = y;
      home.moves.push({ route, at, lead: 90 * meters.at(-1)! / r.long, turn, path, conflicts: [], approach: Infinity, tail: Infinity });
    }
  });
  const moves = homes.flatMap((h) => h.moves);
  // Only crossing or shared tracks conflict. Opposite Green Line trains
  // can pass together. Remember when the other train's tail clears us.
  for (const move of moves) for (const other of moves) {
    const last = other.path.findLastIndex((p) => move.path.some((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 2.5 ** 2));
    if (last >= 0) move.conflicts.push({ other, until: STEP * (last + 1) });
  }
  return homes.filter((h) => h.moves.length);
}

/** A visual estimate of CTA home signals, not dispatch instructions.
 * https://www.chicago-l.org/operations/signals/signals.html */
export function chicagoSignals(data: Rails, center: [number, number]) {
  const homes = approaches(data, center), group = new THREE.Group();
  const paint = new THREE.MeshBasicMaterial(), steel = new THREE.Color(0.34, 0.36, 0.35), black = new THREE.Color(0.07, 0.08, 0.09);
  const red = new THREE.Color(1, 0.035, 0.015), green = new THREE.Color(0.04, 1, 0.38);
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(), paint, homes.length * 9);
  const lights = new THREE.InstancedMesh(new THREE.CircleGeometry(0.125, 12), paint, homes.length * 2);
  const base = new THREE.Matrix4(), piece = new THREE.Matrix4();
  let count = 0;
  const box = (color: THREE.Color, y: number, z: number, w: number, h: number, d: number, angle = 0) => {
    piece.makeRotationZ(angle).scale(new THREE.Vector3(w, h, d)).setPosition(0, y, z);
    posts.setMatrixAt(count, piece.premultiply(base));
    posts.setColorAt(count++, color);
  };
  homes.forEach(({ x, y, z, angle }, i) => {
    // +X to the driver's right, +Z facing the arriving train.
    base.makeRotationY(angle).setPosition(x + 2.08 * Math.cos(angle), y, z - 2.08 * Math.sin(angle));
    box(steel, 0.13, 0, 0.38, 0.18, 0.4);
    box(steel, 1.36, 0, 0.12, 2.4, 0.12);
    for (const [j, up] of [2.53, 1.93].entries()) {
      box(black, up, 0.13, 0.42, 0.51, 0.27);
      box(black, up + 0.18, 0.35, 0.36, 0.035, 0.19);
      lights.setMatrixAt(2 * i + j, piece.makeTranslation(0, up, 0.27).premultiply(base));
      lights.setColorAt(2 * i + j, red);
    }
    box(black, 1.41, 0.09, 0.31, 0.32, 0.07);
    for (const sign of [-1, 1]) box(steel, 1.41, 0.13, 0.04, 0.27, 0.01, sign * 0.7);
  });
  if (homes.length) group.add(posts, lights);
  return {
    group,
    update(busy: readonly (readonly [number, number][])[]) {
      for (const home of homes) for (const move of home.moves) {
        move.approach = move.tail = Infinity;
        for (const [from, to] of busy[move.route] ?? []) {
          if (to < move.at) continue;
          // The occupied range includes the 90 m in front used by gates.
          const ahead = move.at + move.lead - to;
          if (ahead > 0) move.approach = Math.min(move.approach, ahead);
          else move.tail = Math.min(move.tail, from - move.at);
        }
      }
      for (let i = 0; i < homes.length; i++) {
        const home = homes[i];
        let aspect = 0;
        for (const move of home.moves) {
          if (move.approach === Infinity) continue;
          if (move.conflicts.some(({ other, until }) => other.tail <= until || other.approach < move.approach || (other.approach === move.approach && other.route < move.route))) continue;
          aspect = move.turn ? 2 : 1;
          break;
        }
        if (home.aspect === aspect) continue;
        home.aspect = aspect;
        // Both red for stop; green over red for straight, red over green for a turn.
        lights.setColorAt(2 * i, aspect === 1 ? green : red);
        lights.setColorAt(2 * i + 1, aspect === 2 ? green : red);
        lights.instanceColor!.needsUpdate = true;
      }
    },
    dispose() {
      group.removeFromParent();
      for (const mesh of [posts, lights]) { mesh.dispose(); mesh.geometry.dispose(); }
      paint.dispose();
    },
  };
}
