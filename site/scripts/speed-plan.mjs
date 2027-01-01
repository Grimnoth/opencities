/**
 * Which pull requests need a speed test on a real graphics chip, and in which places. Nothing here touches a browser or a file.
 * GitHub counts what every change draws. Those numbers come out the same every time, but they can't see a slower shader, so a change to
 * the drawing code is always timed. It is timed where people would see it, and in Paris and London only when it can be seen everywhere.
 */
export const EVERYWHERE = ["fr/paris", "gb/london"];
/** At most this many places are timed, because a test of each takes minutes on a real computer. */
export const MOST_TIMED = 4;
export const place = (s) => typeof s === "string" && /^[a-z]{2}\/[a-z0-9-]{1,60}$/.test(s);
const ENGINE = "packages/opencities/src/engine/";
const WALK = { walk: true }, NIGHT = { night: true };
/**
 * Where to see each part of the viewer: a place that has a lot of it. The first line that fits a file counts.
 * A file without a line can change every place. When you add a file that only some places use, add a line here.
 */
export const SEEN = [
  [/^(rails|rail-shaders|gates|timetable|viaducts)\./, ["pl/warsaw"]],
  [/^(gondolas|gondola-shaders)\./, ["sg/singapore"]],
  [/^(piers|pier-kinds|boats|boat-kinds|boat-shapes)\./, ["au/sydney"]],
  [/^(neon|boards|shows)\./, ["us/las-vegas"], NIGHT],
  [/^(houses|house-fronts|house-roofs)\.|^fronts\//, ["fr/rouen"]],
  [/^(falls|summit)\./, ["us/yosemite"]],
  [/^(tunnel|tunnel-light)\./, ["us/san-francisco"]],
  [/^(pit)\./, ["fr/rouen"]],
  [/^(interior|room)\./, ["it/rome"]],
  [/^(fence|fence-kinds)\.|^explore\/fences\./, ["gb/edinburgh"], WALK],
  [/^explore\/power\./, ["ca/calgary"], WALK],
  [/^stair-kinds\.|^explore\/stairs\./, ["it/rome"], WALK],
  [/^garden-kinds\.|^explore\/(garden|meadow)\./, ["us/chicago", "gb/london"], WALK],
  [/^explore\/(furniture|furniture-shapes|street-furniture)\./, ["de/berlin"], WALK],
  [/^postbox-kinds\.|^explore\/(postboxes|signs\/|plate|street-signs)/, ["gb/london"], WALK],
  [/^explore\/ski\./, ["fr/ecrins"], WALK],
  [/^explore\//, EVERYWHERE, WALK],
  [/^(light|spill|masts|bloom|festive|area-window)\./, EVERYWHERE, NIGHT],
];

/** Whether a changed file is code that draws. Guides and licenses beside it aren't. */
export const draws = (file) => file.startsWith(ENGINE) && /\.(ts|js|mjs|webp|woff2)$/.test(file) && !file.endsWith(".d.ts");

/** Where the drawing code among these files is seen, the places for the most files first, but the ones for everything before all others. */
export function seenIn(files) {
  const count = new Map(), how = { walk: false, night: false };
  for (const file of files.filter(draws)) {
    const [, places, flags] = SEEN.find(([path]) => path.test(file.slice(ENGINE.length))) ?? [null, EVERYWHERE];
    for (const id of places) count.set(id, (count.get(id) ?? 0) + (places === EVERYWHERE ? 1000 : 1));
    Object.assign(how, flags);
  }
  return { places: [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, MOST_TIMED), ...how };
}

/** So much more in one part of the route is worth a look: both the share and the number have to be reached. Smaller steps never showed in our timings. */
const JUMP = { draws: { share: 0.3, least: 50, name: "draw calls" }, triangles: { share: 0.2, least: 0.5e6, name: "triangles" } };
/** A new place has nothing to compare with. London and Warsaw draw about this much, and are fast enough. */
const HEAVY = { draws: 600, triangles: 10e6 };
const say = (key, n) => key === "draws" ? String(Math.round(n)) : `${(n / 1e6).toFixed(1)} million`;

/** What stands out in the counts of one place, or null. `base` is missing for a new place. */
export function jump(base, head) {
  if (!head) return null;
  for (const part of Object.keys(head.parts)) for (const key of Object.keys(JUMP)) {
    const now = head.parts[part][key], was = base?.parts[part]?.[key], { share, least, name } = JUMP[key];
    if (was === undefined ? now > HEAVY[key] : now - was >= least && now >= was * (1 + share)) return was === undefined ? `${say(key, now)} ${name}` : `${name} went from ${say(key, was)} to ${say(key, now)}`;
  }
  return null;
}

/**
 * The answer for one pull request. `counted` is the `results` that frames.mjs wrote: one entry for each place and side, "a" for main and "b" for the branch.
 * `places` is empty when nothing has to be timed. `missing` are places that should have been counted.
 */
export function decide(files, counted, asked = []) {
  const { places, walk, night } = seenIn(files), why = [], of = (id, side) => counted.find((r) => r.place === id && r.side === side)?.visits[0];
  const code = files.filter(draws);
  if (code.length) why.push(`It changes how things are drawn, in ${code.slice(0, 3).map((f) => f.slice(ENGINE.length)).join(", ")}${code.length > 3 ? ` and ${code.length - 3} more files` : ""}.`);
  const jumped = asked.map((id) => [id, jump(of(id, "a"), of(id, "b"))]).filter(([, said]) => said);
  for (const [id, said] of jumped) why.push(`${id}: ${said}.`);
  // New drawing code often comes with places that use it, so the heaviest of those is timed as well.
  const heaviest = code.length ? asked.filter((id) => !places.includes(id) && of(id, "b")).sort((x, y) => most(of(y, "b")) - most(of(x, "b"))).slice(0, 1) : [];
  const all = [...new Set([...jumped.map(([id]) => id).slice(0, 2), ...heaviest, ...places])].slice(0, MOST_TIMED);
  return { places: all, walk, night, why, missing: asked.filter((id) => !of(id, "b")) };
}
const most = (visit) => Math.max(...Object.values(visit.parts).map((p) => p.triangles));

/** The answer in words, for the summary of the job. */
export function words({ places, walk, night, why, missing }, counted) {
  const rows = [...new Set(counted.map((r) => r.place))].map((id) => {
    const [a, b] = ["a", "b"].map((side) => counted.find((r) => r.place === id && r.side === side)?.visits[0]);
    const cell = (read, digits) => { const [x, y] = [a, b].map((v) => v && read(v).toFixed(digits)); return x === undefined ? y ?? "" : y === undefined || x === y ? x : `${x} → ${y}`; };
    return `| ${id} | ${cell((v) => Math.max(...Object.values(v.parts).map((p) => p.draws)), 0)} | ${cell((v) => most(v) / 1e6, 2)} | ${cell((v) => v.shapes / 1e6, 1)} |`;
  });
  const how = [walk && "on foot too", night && "after dark"].filter(Boolean).join(" and ");
  return [
    places.length ? `### Speed test needed in ${places.join(", ")}${how ? `, ${how}` : ""}` : missing.length ? "### Decide by hand: not every place could be counted" : "### No speed test needed",
    "", ...(why.length ? why : [`It changes no drawing code${missing.length ? "." : ", and it draws about as much as before."}`]),
    ...(missing.length ? ["", `Couldn't be counted: ${missing.join(", ")}.`] : []),
    ...(rows.length ? ["", "| Place, main → this | Draw calls | Million triangles | Shapes, MB |", "| --- | --- | --- | --- |", ...rows] : []), "",
  ].join("\n");
}
