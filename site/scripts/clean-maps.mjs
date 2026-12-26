// Lists the map folders on R2 that no version of the site has used for 30 days: npm run maps
// Add `-- --delete` to delete them. It needs the R2 settings from maps.mjs in the environment.
import { pathToFileURL } from "node:url";
import { bucketOf } from "./maps.mjs";

const DAYS = 30, DAY = 86400_000;

/** Which folders can go: not used by the newest version or any from the last 30 days, and not sent in the last day, when a version may still be on its way. */
export function unused(folders, builds, now = Date.now()) {
  const sorted = [...builds].sort((a, b) => b.at - a.at);
  if (!sorted.length) return [];
  const needed = new Set(sorted.filter((b, i) => i === 0 || now - b.at < DAYS * DAY).flatMap((b) => b.used));
  return [...folders].filter(([name, { at }]) => !needed.has(name) && now - at > DAY).map(([name]) => name);
}

/** Every file in the bucket whose name starts with this. */
export async function listed(bucket, prefix = "") {
  const all = [], text = (s) => s.replace(/&(amp|lt|gt|quot|apos);/g, (_, k) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[k]);
  for (let next = null; ; ) {
    const xml = await (await bucket.ask(`?${new URLSearchParams({ "list-type": "2", prefix, ...(next && { "continuation-token": next }) })}`)).text(), field = (x, k) => new RegExp(`<${k}>([^<]*)</${k}>`).exec(x)?.[1];
    if (!xml.includes("<ListBucketResult")) throw new Error("R2 didn't list its files.");
    for (const [, x] of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) all.push({ key: text(field(x, "Key")), size: Number(field(x, "Size")), at: Date.parse(field(x, "LastModified")) });
    if (field(xml, "IsTruncated") !== "true") return all;
    next = text(field(xml, "NextContinuationToken"));
  }
}

export async function clean(bucket, really, say = console.log, now = Date.now()) {
  const files = await listed(bucket), folders = new Map(), builds = [];
  for (const f of files) {
    const [a, b, made] = f.key.split("/");
    if (a === "builds") { builds.push({ at: f.at, key: f.key }); continue; }
    if (!/^[0-9a-f]{16}$/.test(made ?? "")) continue; // Not a map folder, such as music
    const own = folders.get(`${a}/${b}/${made}`) ?? { at: 0, size: 0, keys: [] };
    own.at = Math.max(own.at, f.at); own.size += f.size; own.keys.push(f.key);
    folders.set(`${a}/${b}/${made}`, own);
  }
  const recent = builds.sort((a, b) => b.at - a.at).filter((b, i) => i === 0 || now - b.at < DAYS * DAY);
  for (const b of recent) { const r = await bucket.ask(`/${b.key}`); if (!r.ok) throw new Error(`${b.key} couldn't be read, so nothing was deleted.`); b.used = await r.json(); }
  const old = unused(folders, recent, now), mb = (list) => Math.round(list.reduce((n, k) => n + folders.get(k).size, 0) / 1e6);
  say(`${folders.size} map folders, ${mb([...folders.keys()])} MB. ${old.length} are no longer used, ${mb(old)} MB`);
  for (const name of old) {
    say(`  ${name}`);
    // `done` goes first, so a new version never counts on a folder that is half gone.
    if (really) for (const key of folders.get(name).keys.sort((a, b) => b.endsWith("/done") - a.endsWith("/done"))) await bucket.ask(`/${key}`, { method: "DELETE" });
  }
  if (old.length && !really) say("Nothing was deleted. Add -- --delete to delete them.");
  return old;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const bucket = bucketOf();
  if (!bucket) throw new Error("Set R2_ENDPOINT, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY first. See site/scripts/maps.mjs.");
  await clean(bucket, process.argv.includes("--delete"));
}
