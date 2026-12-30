// Measures the sizes of the places that a pull request changes, for the check on GitHub. A computer without a graphics card can't say how fast a place opens, but its sizes are the same everywhere.
//   node site/scripts/sizes.mjs                 the places changed since the parent of HEAD, after `npm run prepare-data -w site`
//   node site/scripts/sizes.mjs gb/fareham      these places
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

/** The limits from "Speed" in BUILDING.md that don't depend on the computer. */
export const LIMITS = { "shapes MB": 250, "page MB": 150, "data to open MB": 2.5 };
/** Below this share of every limit, a normal city needs no speed test by the reviewer. */
export const ROOMY = 0.75;
/** At most this many places, and this many minutes for each. */
const MOST = 4, MINUTES = 8;

/** The places among changed files, the ones with the most changes first. Buildings on their own don't count. */
export function placesIn(files) {
  const count = new Map();
  for (const f of files) { const id = f.match(/^places\/([a-z0-9-]+\/[a-z0-9-]+)\/(?!buildings\/)/)?.[1]; if (id) count.set(id, (count.get(id) ?? 0) + 1); }
  return [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
/** The changed places that are measured. */
export const measured = (files) => placesIn(files).slice(0, MOST);
/** What a reviewer should know about one place, in a few words. Without sizes, it didn't finish. */
export function verdict(sizes) {
  if (!sizes) return "Too big to measure here. Measure this on a Mac";
  const share = Object.entries(LIMITS).map(([k, most]) => [k, sizes[k] / most]), over = share.filter(([, s]) => s > 1);
  if (over.length) return `Over the limit: ${over.map(([k]) => `${k} ${sizes[k]}, at most ${LIMITS[k]}`).join("; ")}`;
  return share.every(([, s]) => s <= ROOMY) ? "Well within the limits" : "Within the limits, but close to one. Measure this on a Mac";
}

/** Serves the finished files, compressed like the real site. A place comes without its neighbors: on a slow computer they arrive during the measurement, or after it, so its size would change from run to run. */
function serve(folder) {
  const TYPES = { ".js": "text/javascript", ".json": "application/json", ".wasm": "application/wasm", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
  return new Promise((done) => {
    const server = createServer((q, r) => {
      const file = join(folder, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)));
      let body; try { body = readFileSync(file); } catch { return void r.writeHead(404).end(); }
      const type = TYPES[extname(file)] ?? "application/octet-stream", small = /json|javascript|wasm/.test(type);
      if (file.endsWith("place.json")) body = JSON.stringify({ ...JSON.parse(body), beside: undefined });
      if (small) body = gzipSync(body);
      r.writeHead(200, { "content-type": type, "content-length": body.length, ...(small && { "content-encoding": "gzip" }) }).end(body);
    }).listen(0, () => done(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../..", import.meta.url)), files = join(root, "site/public"), asked = process.argv.slice(2);
  const changed = asked.length ? asked : placesIn(execFileSync("git", ["diff", "--name-only", "--no-renames", "HEAD^1", "HEAD"], { cwd: root, encoding: "utf8", maxBuffer: 1e8 }).split("\n"));
  const there = (id, folder) => existsSync(join(folder, "places", id, "place.json")), places = changed.filter((id) => there(id, root)), rows = [];
  const server = await serve(files), folder = mkdtempSync(join(tmpdir(), "sizes-"));
  for (const id of places.slice(0, MOST).filter((id) => there(id, files))) {
    const out = join(folder, "sizes.json"); rmSync(out, { force: true });
    // The files are served from this process, so it can't stand still while the browser runs.
    await new Promise((done) => {
      const run = spawn(process.execPath, [join(root, "site/scripts/speed.mjs"), id], { env: { ...process.env, SITE: `http://localhost:${server.address().port}`, SIZES: out }, stdio: "ignore", detached: true });
      const stop = setTimeout(() => { try { process.kill(-run.pid, "SIGKILL"); } catch {} }, MINUTES * 60e3);
      run.on("exit", () => { clearTimeout(stop); done(); });
    });
    rows.push([id, existsSync(out) ? JSON.parse(readFileSync(out, "utf8"))[0] : null]);
  }
  server.close(); rmSync(folder, { recursive: true, force: true });
  const heads = Object.keys(LIMITS), lines = rows.map(([id, r]) => `| ${id} | ${heads.map((k) => r?.[k] ?? "").join(" | ")} | ${verdict(r)} |`);
  const more = places.slice(MOST), summary = rows.length
    ? `### Sizes on a phone\n\n| Place | ${heads.join(" | ")} | |\n|${" --- |".repeat(heads.length + 2)}\n${lines.join("\n")}\n| Limit | ${Object.values(LIMITS).join(" | ")} | |\n\n${more.length ? `Not measured: ${more.join(", ")}.\n\n` : ""}How fast a place opens can't be measured here. That number comes from the contributor.\n`
    : "### Sizes on a phone\n\nNothing to measure. If a place did change, the other checks say why it couldn't be prepared.\n";
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    for (const [id, r] of rows) console.log(`::${r && !verdict(r).startsWith("Over") ? "notice" : "warning"} title=Sizes of ${id}::${r ? `${heads.map((k) => `${k} ${r[k]}`).join(", ")}. ` : ""}${verdict(r)}`);
  }
}
