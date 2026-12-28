// The National Railway Museum: its Great Hall and Station Hall, drawn in code. Run: node site/scripts/art/railway-museum.mjs places/gb/york
// Plans are from OpenStreetMap, and the shapes and heights of the roofs from the Environment Agency's laser scan.
// The Great Hall was rebuilt in the 20th century and its design may still be protected, so it is a simple shape, with plain walls and roofs.
// The brick, and the windows of Station Hall, follow openly licensed photos on Geograph (https://www.geograph.org.uk/photo/8132114 and /8361456).
import { M, around, bays, mix, york } from "./york-kit.mjs";

const { max, round } = Math, BRICK = "brick #8b5344", DARK = "brick #7a493d", PANEL = "paint #c3b391", ROOF = "slate #72777b", SKY = "paint #b9c4c9", WHITE = "paint #e6e2d6", GLASS = "slate #46525a", GLOW = "lamp #d9b472", DOOR = "paint #7c2b2a", STONE = "stone #cbbd9d";
const parts = {
  "railway-museum": { home: [53.9607, -1.0967], turn: 126.335 - 180, building: "w59292078", name: "National Railway Museum", replaces: [] },
  "railway-museum-station-hall": { home: [53.9607, -1.0967], turn: 12.885, building: "w59292065", name: "Station Hall", replaces: [] },
};
for (const [id, spot] of Object.entries(parts)) {
  const d = york(), { k } = d;
  /** A hall from `u0` to `u1` and `v0` to `v1`, with tall arched or plain windows between brick piers. */
  const hall = (u0, u1, v0, v1, eave, { ridge = 0, along = "u", wall = BRICK, bay = 7, arch = true, top = eave - 1.6, foot = 1.6, sky = 0, doors = [] } = {}) => {
    around([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]).forEach((f, i) => {
      const n = max(1, round(f.long / bay)), mids = bays(0, f.long, n), w = Math.min(3.2, (f.long / n) * 0.5), holes = mids.map((c, j) => ({ u0: c - w / 2, u1: c + w / 2, y0: doors.includes(`${i}-${j}`) ? 0.05 : foot, y1: top, arch, rise: 0.6, deep: 0.35, fill: (q, e) => {
        if (doors.includes(`${i}-${j}`)) { k.pane(DOOR, f, q.u0, q.u1, q.y0, q.y1, e); return; }
        k.pane((i + j) % 4 === 1 ? GLOW : GLASS, f, q.u0, q.u1, q.y0, q.y1, e); for (const x of [0.25, 0.5, 0.75]) k.block(WHITE, f, mix(q.u0, q.u1, x) - 0.05, mix(q.u0, q.u1, x) + 0.05, q.y0, q.y1, e, e + 0.06); for (let y = q.y0 + 1.1; y < q.y1 - 0.5; y += 1.1) k.block(WHITE, f, q.u0, q.u1, y - 0.04, y + 0.04, e, e + 0.06);
      } }));
      k.wall(wall, f, 0, f.long, 0, eave, 0, id !== "railway-museum" && top > foot ? holes : []); d.band(STONE, f, 0, f.long, eave - 0.1, 0.35, 0.2);
      for (let j = 0; j <= n; j++) { const c = Math.min(f.long - 0.4, max(0.4, (j * f.long) / n)); k.block(wall === PANEL ? BRICK : DARK, f, c - 0.4, c + 0.4, 0, eave - 0.45, 0, 0.18); }
    });
    if (!ridge) { k.lid(ROOF, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], eave); return; }
    d.ridged(ROOF, u0, u1, v0, v1, eave, ridge, { along, wall });
    // Strips of glass on both sides of the ridge.
    if (sky && id !== "railway-museum") { const flat = along === "u", [a0, a1, c0, c1] = flat ? [u0, u1, v0, v1] : [v0, v1, u0, u1], c = (c0 + c1) / 2, z = (t) => mix(ridge, eave, t) + 0.08, m = max(1, round((a1 - a0) / 9)); for (const a of bays(a0, a1, m)) for (const e of [c0, c1]) { const p = (x, t) => (flat ? [x, mix(c, e, t), z(t)] : [mix(c, e, t), x, z(t)]); d.roof(SKY, p(a - 2.6, 0.08), p(a + 2.6, 0.08), p(a + 2.6, sky), p(a - 2.6, sky)); } }
  };
  if (id === "railway-museum") {
    hall(-27.4, 91.5, -24.6, 49.2, 11.3, { ridge: 19.8, sky: 0.42, bay: 9, foot: 3.2, top: 8.4, doors: ["1-3", "3-4"] });
    hall(91.5, 141, 24.6, 74, 9.2, { wall: PANEL, arch: false, bay: 8, foot: 4.6, top: 7.4, doors: ["1-2"] }); hall(35, 91.5, 49.2, 73, 9.4, { wall: PANEL, arch: false, bay: 8, foot: 4.6, top: 7.4 }); hall(42, 130, 73.5, 82.6, 4.6, { arch: false, bay: 8, foot: 1.2, top: 3.2 });
    hall(-35.5, -27.4, -39, -14, 6.6, { bay: 5, arch: false, foot: 1, top: 4.4 }); hall(-25, 19.5, -47.7, -24.6, 7.8, { wall: PANEL, arch: false, bay: 6, foot: 1, top: 5.4, doors: ["0-3"] }); hall(-29.7, -12.9, -60.2, -47.7, 4.6, { bay: 5, arch: false, foot: 1, top: 3.2 });
  } else {
    hall(-104, 4.4, -186, -170, 6.6, { ridge: 10.2, sky: 0.5, bay: 7.5 }); hall(-104, 4.4, -170, -158, 6.6, { ridge: 9.4, sky: 0.5, bay: 7.5 }); hall(-104, 4.4, -158, -145.5, 6.6, { ridge: 9.4, sky: 0.5, bay: 7.5 }); hall(-104, 4.4, -145.5, -128.4, 6.6, { ridge: 9.9, sky: 0.5, bay: 7.5 });
    hall(-104, 4.6, -128.4, -119.7, 5, { bay: 7.5, foot: 1, top: 3.6 }); hall(4.4, 14.7, -174.9, -142.7, 8.2, { ridge: 12.2, along: "v", bay: 5, foot: 1, top: 6, doors: ["1-3"] }); hall(-112.6, -104, -162.3, -154.5, 5.6, { bay: 4, foot: 1, top: 4 });
  }
  let count = 0; for (const p of k.s.sets.values()) count += p.length / 9; console.log(id, round(count), "triangles");
  await d.place(process.argv[2], { ...spot, id, notes: id === "railway-museum" ? "A simple shape, because the hall was rebuilt in the 20th century and its design may be protected. The plan is from OpenStreetMap, and the heights and roofs are read from the Environment Agency's laser scan. Windows, doors and glass in the roof are left out." : "The plan is from OpenStreetMap, and the heights and roofs are read from the Environment Agency's laser scan. Windows, doors, glass in the roof and colors are estimated from openly licensed photos on Geograph." });
}
