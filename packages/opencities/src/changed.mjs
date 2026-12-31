// Stricter checks for what a pull request changes. Older files keep what they had, so nobody has to fix someone else's work first.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LANGUAGES } from "./builder/languages.mjs";

/** Whoever maintains the project may add files to anyone's pull request. */
export const OWNERS = ["william-wei-zhu"];
const WIKI = /(^|\.)(wikipedia|wikidata)\.org$/i, METERS = 111320;
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
const quiet = (f) => { try { return f(); } catch { return null; } };

/** The commit this work started from: `BASE` if it is set, or where it left the project's main branch. */
export function baseOf() {
  if (process.env.BASE) return git("rev-parse", "--verify", `${process.env.BASE}^{commit}`).trim();
  for (const main of ["upstream/main", "origin/main", "main"]) { const at = quiet(() => git("merge-base", "HEAD", main).trim()); if (at) return at; }
  return null;
}
/** Every file that differs from a commit, saved in git or not. Deleted files are left out. */
export const changedSince = (base) => [...new Set([...git("diff", "--name-only", "--diff-filter=d", "-z", base).split("\0"), ...git("ls-files", "--others", "--exclude-standard", "-z").split("\0")])].filter(Boolean);
/** The places whose checks a change can alter, or null when it can alter every place's: anything but places, words, the site and a city's own file may be part of the checks. Deleted files count too. */
export function placesTouched(files) {
  if (files.some((f) => !/^(places|site|live|docs)\/|^packages\/opencities\/(tests|src\/builder\/cities)\/|\.md$/.test(f))) return null;
  return [...new Set(files.flatMap((f) => /^places\/[^/]+\/[^/]+(?=\/)/.exec(f) ?? []))].sort();
}
/** Every file that a commit's branch changed, deleted ones included. */
export const allChangedSince = (base) => git("diff", "--name-only", "--no-renames", "-z", base).split("\0").filter(Boolean);
/** A JSON file as it was at a commit, or null if it is new. */
export const before = (base, path) => quiet(() => JSON.parse(git("show", `${base}:${path}`)));

/** Puts a folder as it was at a commit into a folder of its own, lets `use` read it there, and removes it. Null when it is new. */
export function asBefore(base, folder, use) {
  if (quiet(() => git("cat-file", "-e", `${base}:${folder}/place.json`)) === null) return null;
  const at = mkdtempSync(join(tmpdir(), "before-"));
  try {
    // An index of its own, so neither the real one nor the files on disk change. A checkout on GitHub holds no old files yet, and this fetches them all at once.
    const to = join(at, folder); mkdirSync(to, { recursive: true });
    execFileSync("git", ["-c", "core.sparseCheckout=false", `--work-tree=${to}`, "read-tree", "-u", "--reset", `${base}:${folder}`], { env: { ...process.env, GIT_INDEX_FILE: join(at, "index") }, stdio: ["ignore", "ignore", "pipe"] });
    return use(to);
  } finally { rmSync(at, { recursive: true, force: true }); }
}

const isWiki = (url) => WIKI.test(quiet(() => new URL(url).hostname) ?? "");

/** Whether a file newly cites Wikipedia or Wikidata. That is allowed, and a better page is welcome. */
export const citesWiki = (x, old) => { const had = new Set([old?.source, ...(old?.shapeSources ?? []), ...Object.values(old?.facts ?? {}).map((f) => f?.source)]); return [x.source, ...(x.shapeSources ?? []), ...Object.values(x.facts ?? {}).map((f) => f?.source)].some((s) => isWiki(s) && !had.has(s)); };

/** Whose GitHub repository a 3D model comes from. Someone else may import it, and the maker still gets the credit. */
const makerOf = (x) => (x.faces && /^https:\/\/github\.com\/([^/]+)\/[^/]+/i.exec(x.source ?? "")?.[1]) || null;
/** Whether a 3D model was imported from its maker's own project. Models drawn for OpenCities, in any copy of this repository, weren't. */
export const isImported = (x) => typeof x.by === "string" && makerOf(x)?.toLowerCase() === x.by.toLowerCase() && !/^https:\/\/github\.com\/[^/]+\/opencities(?=[/.#?]|$)/i.test(x.source);

/** What is wrong with one contributed file, compared with how it was.
 *  @param {any} x @param {any} old @param {{ author?: string, maintainers?: string[] }} [who] */
export function checkContribution(x, old, { author, maintainers = [] } = {}) {
  const bad = [], fresh = (get) => get(x) !== undefined && JSON.stringify(get(x)) !== JSON.stringify(old ? get(old) : undefined);
  const added = Object.keys(x.facts ?? {}).filter((k) => fresh((b) => b.facts?.[k])), extra = added.filter((k) => k !== "height" && !(typeof x.facts[k]?.corrects === "string" && x.facts[k].corrects.trim()));
  if (extra.length) bad.push(`please remove ${extra.join(", ")}. The site looks facts up by itself, so you only need to give the height. If the site shows a wrong one, keep yours and add "corrects": "what the site said"`);
  if (author && !old && ![author, ...maintainers, ...OWNERS, makerOf(x)].some((n) => n?.toLowerCase() === x.by?.toLowerCase())) bad.push(`"by" is ${x.by}, but ${author} opened the pull request. Use your GitHub username, or list both people in "maintainers" in place.json. For a 3D model that you imported, use the owner of the repository in "source"`);
  return bad;
}

/** Ground heights of a map in meters, by half meters from its center. */
function groundOf({ half, across, steps }) {
  const up = new Float64Array(across * across), cell = (2 * half) / (across - 1);
  let h = 0;
  for (let i = 0; i < up.length; i++) up[i] = (h += steps[i]) / 10;
  const near = (v) => Math.max(0, Math.min(across - 1, Math.round(v)));
  return ([x, y]) => up[near((half - y / 2) / cell) * across + near((x / 2 + half) / cell)];
}
const middle = (ring) => [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length);
/** How much higher the ground is under a spot than all around it, 300 m away. Satellites see roofs, so a tower can stand on a hill that isn't there. */
export function swellAt(hills, at) {
  const ground = groundOf(hills), round = Array.from({ length: 16 }, (_, i) => ground([at[0] + 600 * Math.cos((i * Math.PI) / 8), at[1] + 600 * Math.sin((i * Math.PI) / 8)]));
  return ground(at) - Math.max(...round);
}

/** Things to look at in a new or changed place. They never fail the check. */
export function adviseOn(place, scene, { facts = {}, sights = {}, outlines, shaped }) {
  const look = [], ideas = [], { mapped, drawn } = place.counts ?? {}, landmarks = Array.isArray(place.landmarks) ? place.landmarks : [], kx = METERS * Math.cos((place.center[0] * Math.PI) / 180);
  const spots = landmarks.map((l) => {
    if (l.shape?.[0]) { const [a, b] = l.shape[0].ends; return [((a[1] + b[1]) / 2 - place.center[1]) * kx * 2, ((a[0] + b[0]) / 2 - place.center[0]) * METERS * 2]; }
    const ring = outlines.get(l.id)?.[0];
    return ring?.length ? middle(ring) : null;
  });
  landmarks.forEach((l, i) => {
    if (!l.wikidata && !facts[l.id]?.wikidata && !sights[l.id]?.wikidata) look.push(`${l.name} has no "wikidata" number, so its name can't be translated`);
    else if (LANGUAGES.every((k) => !l.names?.[k])) look.push(`${l.name} has no names in other languages. Run "npm run languages"`);
    for (let j = 0; j < i; j++) if (spots[i] && spots[j]) {
      const apart = Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]) / 2;
      if (apart < 200) look.push(`${landmarks[j].name} and ${l.name} are ${Math.round(apart)} m apart, so arriving at one may check off both`);
    }
    if (!l.id?.startsWith("n") && !l.shape && ![l.id, ...(l.also ?? [])].some((id) => shaped.has(id))) ideas.push(l.name);
  });
  // Maps built before December 30, 2026 dropped what they had no room for.
  if (mapped > drawn * 1.25 && !scene.joinedFrom) look.push(`the map knows ${mapped} buildings here and only ${drawn} are drawn, so streets far from the center may stand empty. "npm run houses" adds the rest`);
  if (scene.hills && place.kind === "city") {
    const tall = (scene.buildings ?? []).filter((b) => b[1] > 0).toSorted((a, b) => b[1] - a[1]).slice(0, 30).map(([id, , ...f]) => [facts[id]?.name ?? id, [f[0], f[1]]]);
    const swells = [...landmarks.map((l, i) => [l.name, spots[i]]), ...tall].filter(([, at]) => at).map(([name, at]) => [name, swellAt(scene.hills, at)]).filter(([, m]) => m > 8).toSorted((a, b) => b[1] - a[1]);
    if (swells.length) look.push(`the ground rises ${Math.round(swells[0][1])} m under ${swells[0][0]}${swells.length > 1 ? ` and ${swells.length - 1} other tall building${swells.length > 2 ? "s" : ""}` : ""}. If there is no hill in real life, set "bare" in its file in builder/cities/`);
  }
  look.push(...checkRopes(scene));
  return { look, ideas };
}

/** Bridges that hang from cables, and that this map draws as a plain road or with cables that nothing hangs from. */
export function checkRopes(scene) {
  const look = [], beams = scene.beams ?? [], plain = (scene.unhung ?? []).map(([id, name]) => name || id);
  if (plain.length) look.push(`${plain.join(", ")} hang${plain.length > 1 ? "" : "s"} from cables, but ${plain.length > 1 ? "are" : "is"} drawn as a plain road. Describe the well-known ones in "bridges/", then run "npm run bridges"`);
  // Cables are the decks under 2 m wide. Their ropes end on them, at one of their corners.
  const bald = (scene.decks ?? []).filter(([width, ...f]) => width < 2 && !beams.some((b) => { for (let i = 0; i < f.length; i += 3) if (Math.hypot(b[5] - f[i], b[6] - f[i + 1]) < 4 || Math.hypot(b[2] - f[i], b[3] - f[i + 1]) < 4) return true; return false; }));
  if (bald.length) look.push(`${bald.length} main cable${bald.length > 1 ? "s have" : " has"} no ropes down to the road. Describe the bridge in "bridges/", then run "npm run bridges"`);
  return look;
}
