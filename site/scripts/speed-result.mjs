// What the Mac mini hands back after a speed test, and the comment made of it. Its pages ran code from a pull request, so nothing but numbers gets through.
//   RESULT='{…}' node site/scripts/speed-result.mjs    posts it, on GitHub, from main. See .github/workflows/speed-result.yml
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { middle, slower } from "./frame-stats.mjs";

export const MARK = "<!-- speed-test -->";
/** What is timed, what a comment calls it, and how many milliseconds slower counts. */
const PARTS = { opens: ["Opens", 50], freeze: ["Longest freeze", 50], turn: ["Frame, turning", 1], low: ["Frame, low", 1], across: ["Frame, flying across", 1], walk: ["Frame, on foot", 1] };
const PLACE = /^[a-z]{2}\/[a-z0-9-]{1,60}$/, SHA = /^[0-9a-f]{40}$/;

/** A new object with only what we know, each number checked. Throws on anything odd, and never repeats the odd part. */
export function clean(raw) {
  const no = (what) => { throw new Error(`The result has a wrong ${what}`); };
  if (!raw || typeof raw !== "object") no("form");
  const { pr, head, base, night, places } = raw;
  if (!Number.isSafeInteger(pr) || pr < 1) no("number");
  if (typeof head !== "string" || typeof base !== "string" || !SHA.test(head) || !SHA.test(base)) no("commit");
  if (typeof night !== "boolean") no("time of day");
  if (!Array.isArray(places) || !places.length || places.length > 4) no("list of places");
  return { pr, head, base, night, places: places.map((p) => {
    if (typeof p?.place !== "string" || !PLACE.test(p.place)) no("place");
    const parts = {};
    for (const part of Object.keys(PARTS)) {
      const of = (side) => {
        const list = p.parts?.[part]?.[side];
        if (list === undefined) return undefined;
        if (!Array.isArray(list) || !list.length || list.length > 9 || !list.every((n) => typeof n === "number" && n >= 0 && n < 600_000)) no("time");
        return list.map((n) => +n.toFixed(2));
      };
      const a = of("a"), b = of("b");
      if (a && b && a.length !== b.length) no("number of visits");
      if (b) parts[part] = a ? { a, b } : { b };
    }
    if (!parts.opens) no("opening");
    return { place: p.place, parts };
  }) };
}

/** A freeze of 0 ms is a good one, but a share of nothing can't be worked out. */
const worse = ({ a, b }, least) => Boolean(a) && slower(a.map((n) => n || 1), b.map((n) => n || 1), least);

/** The comment. The first bold words also stand on the decision card, which leaves out a comment about any commit but the newest. */
export function comment({ head, base, night, places }, newest = head) {
  const rows = [], slow = [];
  for (const { place, parts } of places) for (const [part, times] of Object.entries(parts)) {
    const [name, least] = PARTS[part], bad = worse(times, least), ms = (list) => middle(list).toFixed(least > 1 ? 0 : 1);
    if (bad) slow.push(`${place} (${name.toLowerCase()})`);
    rows.push(`| ${place} | ${name} | ${times.a ? ms(times.a) : "new"} | ${ms(times.b)} | ${bad ? "slower" : ""} |`);
  }
  return [MARK, `**${slow.length ? `Slower in ${slow.slice(0, 3).join(", ")}${slow.length > 3 ? ` and ${slow.length - 3} more` : ""}` : "No slowdown found"}${newest === head ? "" : ", in an earlier version"}.** Timed on a Mac mini${night ? ", after dark" : ""}, taking turns between both versions.`, "",
    "| Place | Milliseconds | Main | This | |", "| --- | --- | --- | --- | --- |", ...rows, "",
    `Main \`${base}\`, head \`${head}\`. "Slower" means at least a tenth, in four of five pairs. A page can fake its own times, so this is advice and never an approval.`].join("\n");
}

async function post(result) {
  const repo = "william-wei-zhu/opencities";
  const api = async (path, method = "GET", body) => {
    const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, { method, signal: AbortSignal.timeout(20_000), headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: "application/vnd.github+json" }, body: body && JSON.stringify(body) });
    if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`);
    return r.json();
  };
  const pull = await api(`pulls/${result.pr}`);
  if (pull.state !== "open") return console.log("The pull request is closed, so nobody needs this result");
  let old;
  for (let page = 1; !old; page++) {
    const list = await api(`issues/${result.pr}/comments?per_page=100&page=${page}`);
    old = list.find((c) => c.user?.login === "github-actions[bot]" && c.body.startsWith(MARK));
    if (list.length < 100) break;
  }
  // A test takes up to an hour, and many pull requests get a push in that time. Their times still help, but never in place of the newest version's.
  if (pull.head.sha !== result.head && old?.body.includes(`head \`${pull.head.sha}\``)) return console.log("The newest version already has its times");
  const body = comment(result, pull.head.sha);
  await (old ? api(`issues/comments/${old.id}`, "PATCH", { body }) : api(`issues/${result.pr}/comments`, "POST", { body }));
  console.log(body);
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await post(clean(JSON.parse(process.env.RESULT)));
