// Puts each place's large files on Cloudflare R2, and writes their address into its place.json. `prepare.mjs` runs it.
// It does nothing unless MAPS_URL is set, so forks, local copies and their pull requests keep every file on the site.
//   MAPS_URL              the bucket's public address, such as https://maps.opencities.dev
//   R2_ENDPOINT           https://<account>.r2.cloudflarestorage.com/<bucket>
//   R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY   a key that may write to that bucket only
//   MAPS_ONLY=1           leaves the large files off the site once they are on R2. Without it, the site keeps a copy
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { AwsClient } from "aws4fetch";

/** The site's own pages read the other files, so those stay. */
const LARGE = /^(squares\/.+|near\/.+|scene\.json|street\.json|furniture\.json|signs\.json|road-facts\.json|trees\.bin|christmas\.json|lights\.json|lights-[\w-]+\.webp|(near|mid|far|beyond)(-small|-first)?\.webp)$/;
export const isLarge = (name) => LARGE.test(name);
const TYPES = { ".json": "application/json", ".webp": "image/webp", ".bin": "application/octet-stream" };
const AT_ONCE = 32, TRIES = 4;
/** How many places are looked up on R2 at the same time. */
const PLACES = 16;

/** A place's large files, and a folder named after what is in them, so a file there never changes. */
export function largeFiles(folder) {
  const names = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(folder.length + 1).replaceAll("\\", "/")).filter(isLarge).sort();
  const hash = createHash("sha256");
  for (const name of names) { const data = readFileSync(join(folder, name)); hash.update(`${name}\0${data.length}\0`).update(data); }
  return { names, made: hash.digest("hex").slice(0, 16) };
}

async function each(list, work, most = AT_ONCE) {
  const rest = [...list];
  await Promise.all(Array.from({ length: Math.min(most, rest.length) }, async () => { while (rest.length) await work(rest.shift()); }));
}

/** The bucket, for whoever has its key. */
export function bucketOf(env = process.env) {
  if (!env.R2_ENDPOINT || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) return null;
  const aws = new AwsClient({ accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY, service: "s3", region: "auto", retries: 0 });
  const ask = async (path, init) => {
    for (let n = 1; ; n++) {
      const r = await aws.fetch(`${env.R2_ENDPOINT.replace(/\/$/, "")}${path}`, { ...init, signal: AbortSignal.timeout(60_000) }).catch((error) => { if (n === TRIES) throw error; });
      if (r && (r.ok || r.status === 404)) return r;
      if (r && (n === TRIES || (r.status < 500 && r.status !== 429))) throw new Error(`R2 answered ${r.status} for ${init?.method ?? "GET"} ${path}`);
      await new Promise((go) => setTimeout(go, 300 * 2 ** n));
    }
  };
  return {
    ask,
    has: async (key) => (await ask(`/${key}`, { method: "HEAD" })).ok,
    put: async (key, body, type, cache = "public, max-age=31536000, immutable") => { const r = await ask(`/${key}`, { method: "PUT", body, headers: { "Content-Type": type, "Cache-Control": cache } }); if (!r.ok) throw new Error(`R2 answered ${r.status} for ${key}`); },
  };
}

/** Sends what is new. `known` are the places whose address on R2 is sure already, and whose large files aren't here. `tell` hears the address of every other place that uses R2. A place that can't be sent keeps its files on the site, so R2 being down never stops a new version. */
export async function sendMaps(to, ids, env = process.env, say = console.log, { known = new Map(), tell = async (_id, _at) => {} } = {}) {
  if (!env.MAPS_URL) return;
  const url = env.MAPS_URL.replace(/\/$/, ""), bucket = bucketOf(env), used = [], left = [];
  let sent = 0;
  // Asking R2 takes far longer than reading the files, so many places are looked up at once. What is new is then sent one place at a time.
  const found = new Map();
  await each(ids, async (id) => {
    if (known.has(id)) { found.set(id, { names: [], at: known.get(id), there: true }); return; }
    const { names, made } = largeFiles(join(to, id)), at = `${id}/${made}`;
    try {
      // `done` is written last, so a folder that was only half sent is never used.
      // Without the key, as in a preview, a place uses R2 only if its files are already there.
      const there = bucket ? await bucket.has(`${at}/done`) : (await fetch(`${url}/${at}/done`, { method: "HEAD", signal: AbortSignal.timeout(10_000) })).ok;
      found.set(id, { names, at, there });
    } catch (error) { found.set(id, { names, at, error }); }
  }, PLACES);
  for (const id of ids) {
    const folder = join(to, id), { names, at, there, error: failed } = found.get(id);
    try {
      if (failed) throw failed;
      if (!there) {
        if (!bucket) { left.push(id); continue; }
        await each(names, (name) => bucket.put(`${at}/${name}`, readFileSync(join(folder, name)), TYPES[extname(name)] ?? "application/octet-stream"));
        await bucket.put(`${at}/done`, "", "text/plain");
        sent++;
      }
      if (bucket && !known.has(id)) await tell(id, at);
    } catch (error) { left.push(id); say(`! ${id} keeps its large files on the site: ${error.message}`); continue; }
    used.push(at);
    const file = join(folder, "place.json");
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), files: `${url}/${at}` }));
    if (env.MAPS_ONLY === "1") for (const name of ["squares", "near", ...names.filter((n) => !n.includes("/"))]) if (existsSync(join(folder, name))) rmSync(join(folder, name), { recursive: true });
  }
  // What each version uses, so `npm run maps` knows which folders are still needed.
  if (bucket) await bucket.put(`builds/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, JSON.stringify(used), "application/json", "no-store").catch((error) => say(`! The list of used folders wasn't saved: ${error.message}`));
  say(`${used.length} places use R2, ${sent} of them new or changed${left.length ? `. ${left.length} stay on the site` : ""}`);
}
