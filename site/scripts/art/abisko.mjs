// The chairlift up Nuolja in Abisko, drawn in code. It carries people to Aurora Sky Station.
// The stations and all 12 pylons stand where OpenStreetMap has them. Their height and shape, the sag of the cable and the space between the chairs are estimated from the openly licensed photos listed in SOURCES.md in Abisko's folder.
// Run with: node site/scripts/art/abisko.mjs. Run it after npm run new.
process.env.PLACE = "abisko";
const { kit, read } = await import("./stockholm-kit.mjs"), { project } = await import("../../../packages/opencities/src/builder/geo.mjs");

/** The two stations and the pylons between them, from the valley to the top. All stand within a meter of one line. */
const LINE = [18.7687206, 18.7673316, 18.7641603, 18.7621182, 18.7555038, 18.7517975, 18.7483714, 18.7444104, 18.7403008, 18.7386127, 18.7351247, 18.7308206, 18.7277829, 18.7233924].map((lon, i, l) => ({ lat: 68.3617507 + ((68.3617655 - 68.3617507) * (lon - l[0])) / (l.at(-1) - l[0]), lon }));
/** In meters: how high the cable hangs, how far it is from the middle, how far apart the chairs are, and the least room under a cable. */
const HIGH = 8.4, SIDE = 2, CHAIRS = 48, ROOM = 5;
const STEEL = "metal #6d7472", ROPE = "paint #3a3d3f", SEAT = "paint #a5463a";
const { to } = project(read("place.json").center), at = LINE.map((q) => to(q).map((v) => v / 2)), [a, b] = [at[0], at.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A model may reach 500 m from its own spot, so the lift is two of them. */
const halves = [0.25, 0.75].map((t) => kit({ o: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], trim: STEEL, pane: "glass #2d353a", bars: STEEL }));
// Along the lift from its lower station, with heights above the ground there.
const [low, high] = halves, zero = low.land(-long / 4, 0), step = low.land(long / 2, 0) - high.land(0, 0), land = (u, v) => low.land(u - long / 4, v) - zero;
const posts = at.map((q, i) => { const u = Math.hypot(q[0] - a[0], q[1] - a[1]), end = !i || i === at.length - 1; return { u, z: land(u, 0) + (end ? 4 : HIGH), end }; });
const bar = (m, p, q, wide) => { const up = (p[0] + q[0]) / 2 > long / 2, k = up ? high : low, on = ([u, v, z]) => k.P(u - long * (up ? 0.75 : 0.25), v, z + zero - (up ? step : 0)); k.s.bar(m, on(p), on(q), wide); };
/** How high the cable is somewhere between two posts. */
const rope = (p, q, t) => p.z + (q.z - p.z) * t - 4 * 0.018 * (q.u - p.u) * t * (1 - t);
// Where the hill rises between two posts, both get taller.
for (let i = 1; i < posts.length; i++) {
  const [p, q] = [posts[i - 1], posts[i]];
  let lift = 0;
  for (let t = 0.15; t < 0.9; t += 0.05) lift = Math.max(lift, land(p.u + (q.u - p.u) * t, 0) + ROOM - rope(p, q, t));
  if (!p.end) p.z += lift; if (!q.end) q.z += lift;
}
for (const { u, z, end } of posts) {
  const foot = Math.min(land(u, -4), land(u, 4)) - 0.6;
  for (const e of [-1, 1]) bar(STEEL, [u, e * (end ? 1 : 3.9), foot], [u, e * (end ? 1 : 2.5), z + 0.35], end ? 0.4 : 0.45);
  bar(STEEL, [u, -2.7, z + 0.35], [u, 2.7, z + 0.35], 0.45);
}
for (const e of [-SIDE, SIDE]) for (let i = 1; i < posts.length; i++) {
  const [p, q] = [posts[i - 1], posts[i]], n = Math.max(2, Math.round((q.u - p.u) / 45)), spot = (t) => [p.u + (q.u - p.u) * t, e, rope(p, q, t)];
  for (let k = 0; k < n; k++) bar(ROPE, spot(k / n), spot((k + 1) / n), 0.09);
}
let chairs = 0;
for (const e of [-SIDE, SIDE]) for (let u = posts[0].u + 20 + (e > 0 ? CHAIRS / 2 : 0); u < posts.at(-1).u - 12; u += CHAIRS) {
  const i = posts.findIndex((q) => q.u > u), [p, q] = [posts[i - 1], posts[i]], z = rope(p, q, (u - p.u) / (q.u - p.u));
  bar(STEEL, [u, e, z], [u, e, z - 2.1], 0.1); bar(SEAT, [u, e - 0.6, z - 2.5], [u, e + 0.6, z - 2.5], 0.42); chairs++;
}
// `partly` keeps the second half from taking the place of the first, because both belong to one lift. `terrainFit` keeps the feet where `land` put them.
for (const [k, part, building] of [[low, "lower", "w26415064"], [high, "upper", "w26415064"]]) await k.save({ far: 4000, id: `nuolja-chairlift-${part}`, name: "Nuolja chairlift", building, partly: true, terrainFit: true, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/abisko.mjs", credit: "Landmark drawings for OpenCities, by jgerell", notes: "Drawn in code. The stations and pylons stand where OpenStreetMap has them. Their shape and height, the cable and the chairs are estimated from openly licensed photos, listed in SOURCES.md." });
console.log(`${posts.length} posts, ${chairs} chairs, ${Math.round(long)} m long. Taller posts: ${posts.map((p) => (p.z - land(p.u, 0)).toFixed(1)).join(" ")}`);
