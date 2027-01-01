// The newest reports from the buildings' pages, for maintainers: the buildings with the most reports first. See docs/reports.md.
//   FIRESTORE_PROJECT=... GOOGLE_TOKEN=$(gcloud auth print-access-token) npm run reports
//   npm run reports -- 50        reads the newest 50 instead of 200
import { pathToFileURL } from "node:url";
import { SITE } from "../src/lib/brand.ts";
import { firestore } from "../src/lib/firestore.ts";
import { pathOf } from "../src/lib/language.ts";
import { spotIn } from "../src/lib/report.ts";
import { newest } from "../src/lib/reports.ts";

/** One line for each building: how many reports, what they say, when the last one came, and its page. Under it is what people wrote. `reports` come newest first. */
export function linesOf(reports, site = SITE) {
  const all = new Map();
  for (const { report: r, at } of reports) {
    const key = `${r.place} ${r.on}`, one = all.get(key) ?? { r, at, n: 0, tags: new Map(), notes: [] };
    one.n++;
    for (const t of r.tags) one.tags.set(t, (one.tags.get(t) ?? 0) + 1);
    if (r.note) one.notes.push(r.note);
    all.set(key, one);
  }
  return [...all.values()].sort((a, b) => b.n - a.n || b.at - a.at).map(({ r, at, n, tags, notes }) => [`${n}  ${[...tags].sort((a, b) => b[1] - a[1]).map(([t, k]) => (k > 1 ? `${t} x${k}` : t)).join(", ")}  ${new Date(at).toISOString().slice(0, 10)}  ${spotIn(r.on) ? `${spotIn(r.on).kind}  ${site}${pathOf(r.place)}?at=${spotIn(r.on).at.join(",")},0,0` : `${site}${pathOf(r.place)}?building=${r.on}`}`, ...notes.map((x) => `     "${x}"`)].join("\n"));
}

async function main(asked) {
  const { FIRESTORE_PROJECT: project, GOOGLE_TOKEN: token, FIRESTORE_HOST: host } = process.env, most = Number(asked ?? 200);
  if (!project || (!token && !host)) throw new Error("Set FIRESTORE_PROJECT and GOOGLE_TOKEN first. See docs/reports.md.");
  if (!Number.isInteger(most) || most < 1 || most > 300) throw new Error("Give a number of reports from 1 to 300.");
  const reports = await newest(firestore(project, async () => token ?? "owner", host), most);
  console.log(reports.length ? linesOf(reports).join("\n") : "No reports yet.");
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main(process.argv[2]).catch((e) => { console.error(e.message); process.exit(1); });
