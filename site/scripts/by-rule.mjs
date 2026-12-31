// What lands by itself because somebody chose that for its kind, on /dev/queue/rules. kinds.mjs has the kinds and reads what was chosen, and auto-merge.mjs asks this for merge trains only.
// Without the repository variable RULES set to "on" there is no such thing, and only small changes land by themselves. Site and map code also needs SECOND_READ, because a stronger Claude has to pass it first.
// It only reads the files of a pull request, never runs them, and writes nowhere.
import { closed } from "./buildings-lane.mjs";
import { privateIn } from "./findings.mjs";
import { asks, kindsOf, readRules, readTakenBack, textAsks } from "./kinds.mjs";
import { dataReasons, factsPath, LARGE, namedAnew } from "./place-words.mjs";
import { must } from "./pull-request.mjs";
import { odd } from "./train.mjs";

/** @typedef {{ people: Map<string, string>, rules: import("./kinds.mjs").Rules, back: import("./kinds.mjs").TakenBack[], secondRead: boolean }} Chosen */
/** What people chose, as a question that is asked at most once, or null while RULES isn't "on". Every round and every try to land makes a new one. No answer is no answer for all, so whatever no person cleared waits. `table` gives "Who can merge".
 *  @param {() => Promise<Map<string, string>>} table @param {(inside: string) => Promise<any>} ask @param {Record<string, string | undefined>} [env]
 *  @returns {(() => Promise<Chosen>) | null} */
export function rulesOnce(table, ask, env = process.env) {
  if (env.RULES !== "on") return null;
  let now;
  return () => now ??= Promise.all([table().then(async (people) => ({ people, rules: await readRules(ask, people) })), readTakenBack(ask)]).then(([{ people, rules }, back]) => ({ people, rules, back, secondRead: env.SECOND_READ === "on" }));
}
/** Whether what GitHub lists of an open pull request is only of kinds that land by themselves, so that it is worth reading in full. */
export const worthReading = ({ number, author, files }, { people, rules, back }) => !asks(number, kindsOf(files?.nodes?.length === files?.totalCount ? files.nodes.map((f) => f.path) : null, { author: author?.login, people, live: () => true }), rules, back);

const PLACE = /^places\/(([a-z]{2})\/[a-z0-9-]+)\//, BYTES = 2_000_000, PHONE = /\+\d[\d ()-]{7,}\d/;
/** What only a person may change about a place: which homes stay private, who looks after it, why it may be on the map, and where it is. */
const PERSONAL = ["private", "maintainers", "approved", "country"];
const parsed = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
/** Why what is inside these files asks a person, or null. `old` has main's text of each file that main has. Files that `npm run check` alone can judge have no text. The same rules as for small changes and for the trial of whole places, and a few for words and code.
 *  @param {{ path: string, text: string | null }[]} files @param {Map<string, string>} old @param {string} author */
export function insideAsks(files, old, author) {
  const place = files.filter((f) => PLACE.test(f.path)), rest = files.filter((f) => !PLACE.test(f.path));
  if (place.length) {
    const [, id, country] = PLACE.exec(place[0].path), path = `places/${id}/place.json`, before = parsed(old.get(path)), after = place.find((f) => f.path === path);
    if (after) {
      const now = parsed(after.text), key = before && now ? PERSONAL.find((k) => JSON.stringify(before[k]) !== JSON.stringify(now[k])) : "text";
      if (key) return `it changes "${key}" in ${path}`;
    }
    const no = dataReasons(place.filter((f) => !LARGE.test(f.path)), { id, fresh: false, author, country, before, old })[0] ?? namedAnew(place, old);
    if (no) return no;
  }
  if (rest.reduce((n, f) => n + Buffer.byteLength(f.text ?? ""), 0) > BYTES) return "its files are large";
  for (const { path, text } of rest) {
    if (text === null) return `${path} can't be read`;
    const why = textAsks(path, text, old.get(path) ?? null);
    if (why) return why;
    const had = new Set((old.get(path) ?? "").split("\n")), fresh = text.split("\n").filter((l) => !had.has(l)).join("\n"), link = closed(fresh)[0];
    if (link) return `${path} links to a closed map or site: ${link}`;
    if (/\.(?:md|json)$/.test(path) && (privateIn(fresh).length || PHONE.test(fresh))) return `${path} may have a phone number or an email address`;
  }
  return null;
}

/** Main's text of those files that it has at `main`, for those that `files` have as text. */
async function textsAt(cwd, main, files) {
  // With main's facts of the place, because a name that they have isn't new.
  const texts = files.filter((f) => f.text !== null).map((f) => f.path), paths = [...new Set([...texts, ...texts.filter((p) => PLACE.test(p)).map(factsPath)])], out = new Map();
  if (!paths.length) return out;
  const there = (await must("git", ["ls-tree", "-r", "-z", "--name-only", main, "--", ...paths], { cwd })).split("\0").filter(Boolean);
  for (const p of there) out.set(p, await must("git", ["show", `${main}:${p}`], { cwd }));
  return out;
}
/** Whether main has these places. */
const placesAt = async (cwd, main, ids) => new Set((ids.length ? await must("git", ["ls-tree", "--name-only", main, "--", ...ids.map((id) => `places/${id}/place.json`)], { cwd }) : "").split("\n").flatMap((p) => PLACE.exec(p)?.[1] ?? []));

/** What was chosen says about one pull request: null when only the rules for small changes decide, `why` when a person has to look, or else the `kinds` that let it go on to GitHub's checks and Claude's review.
 *  `changed` is what joining it changes on `main`, from git. GitHub has to list all its files, each only added or changed, and git nothing else.
 *  `read` gives the pull request's own files, and `second` why the second read doesn't let its code through. With `quick` it only reads the files ahead. `have` and `texts` are only for the tests.
 *  @param {any} pr
 *  @param {{ rules: () => Promise<Chosen>, changed?: { mode: string, path: string }[] | null, main?: string | null, cwd?: string, quick?: boolean, back?: boolean, read: (pr: any) => Promise<any[]>, second: (pr: any) => Promise<string | null>, have?: typeof placesAt, texts?: typeof textsAt }} how
 *  @returns {Promise<{ why: string, kinds?: undefined } | { why: null, kinds: string[] } | null>} */
export async function byRule(pr, { rules, changed = null, main = null, cwd = ".", quick = false, back = false, read, second, have = placesAt, texts = textsAt }) {
  const chosen = await rules(), list = pr.files?.nodes ?? [], author = pr.author?.login, at = main ?? "HEAD";
  // One that takes a change back has rules of its own, but somebody can still ask to see it first.
  if (back) return chosen.rules.first.includes(pr.number) ? { why: "somebody wants to be asked about it first" } : null;
  const paths = list.length === pr.files?.totalCount && list.every((f) => f.changeType === "ADDED" || f.changeType === "MODIFIED") ? list.map((f) => f.path) : null;
  const live = await have(cwd, at, [...new Set((paths ?? []).flatMap((p) => PLACE.exec(p)?.[1] ?? []))]), kinds = kindsOf(paths, { author, people: chosen.people, live: (id) => live.has(id) });
  const why = asks(pr.number, kinds, chosen.rules, chosen.back);
  if (why || !paths) return { why: why ?? "GitHub doesn't list all its files" };
  if (kinds.every((k) => k === "small")) return null;
  const files = await read(pr), old = await texts(cwd, at, files);
  if (files.length !== paths.length) return { why: "it has just changed" };
  if (files.some((f) => f.mode !== "100644")) return { why: "it adds a link or a program" };
  if (!changed) return { why: "it doesn't join main cleanly" };
  const more = odd(changed, paths);
  if (more) return { why: more };
  if (kinds.includes("code") && !quick) {
    const no = chosen.secondRead ? await second(pr) : "site and map code needs a second read, and that is switched off";
    if (no) return { why: no };
  }
  const no = insideAsks(files, old, author);
  return no ? { why: no } : { why: null, kinds };
}
