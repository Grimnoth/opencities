// One test of the deep reader on 20 old pull requests, ten of them with a mistake that a review found later. docs/deep-reader.md has the plan and the marks it has to reach.
//   node site/scripts/deep-reader-test.mjs --trees first|rest FOLDER   asks GitHub for them. It needs a token and never sees the key
//   node site/scripts/deep-reader-test.mjs --read first|rest FOLDER    lets Claude read them, one after the other. It has the key and no token
// Only the workflow deep-reader-test.yml runs it, by hand. It uses the key of Claude's review instead of one of its own, so the list and the money are fixed here.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { nameFor, readIn, report, trees } from "./deep-reader.mjs";
import { PAIRS } from "./jev-test.mjs";
import { readGitHub } from "./claude-review.mjs";

/** Dollars for the whole test, and the most that one reading can cost: a first question of the largest size, and a last one after it. */
export const TOTAL = 12, ONE = 0.9;
/** The first ten pairs of the test before this one: a pull request at the commit with a mistake, and one of the same kind and size without a known one. */
export const CASES = PAIRS.slice(0, 10).flatMap((p) => [{ number: p.fault[0], sha: p.fault[1], mistake: true }, { number: p.sound[0], sha: p.sound[1], mistake: false }]);
/** The first one shows that everything works before the others cost anything. It ran on December 31, 2026, and had room for a single command, so it is read once more at the end. */
export const PARTS = { first: CASES.slice(0, 1), rest: [...CASES.slice(1), CASES[0]] };
/** What a part may spend. Together it is never more than the total: the first one cost $0.45, rounded. */
export const FIRST = 0.46;
export const budgetOf = (part) => (part === "first" ? ONE : TOTAL - FIRST);
export const artifactOf = (part) => `deep-reader-test-${part}`;

/** Each part runs once. Only our own runs on main count, as in `pick`. */
export async function once(part, read) {
  const { artifacts } = await read(`actions/artifacts?name=${artifactOf(part)}&per_page=100`);
  if (artifacts.some(({ workflow_run: r }) => r?.head_branch === "main" && r.head_repository_id === r.repository_id)) throw new Error(`The part "${part}" has already run, and it runs only once`);
}
/** Reads the cases while there is money left for a whole reading, and stops when the first three hardly ran anything, because then something is wrong with the reader. One that broke off may have cost something that nobody counted, so it counts in full. */
export async function readAll(cases, budget, one, save = () => {}) {
  const answers = [];
  let spent = 0;
  for (const c of cases) {
    const idle = answers.length >= 3 && answers.slice(0, 3).every((a) => !(a.commands > 2));
    if (idle) { answers.push({ ...c, verdict: null, summary: "Stopped, because the first three hardly ran anything", findings: [], cost: 0 }); continue; }
    if (spent + ONE > budget + 1e-9) { answers.push({ ...c, verdict: null, summary: "No money left for it", findings: [], cost: 0 }); continue; }
    const a = await one(c).catch((e) => ({ verdict: null, summary: `It couldn't be read: ${e?.name ?? "an error"}`, findings: [], cost: 0 }));
    spent += a.verdict === null && !a.cost ? ONE : a.cost;
    answers.push({ ...a, ...c });
    save(answers);
  }
  return { answers, spent };
}
/** How many of each kind it stopped, passed or left open. Whether a stop names the real mistake is for somebody who reads it. */
export function counts(answers) {
  const of = (mistake) => { const all = answers.filter((a) => a.mistake === mistake), n = (v) => all.filter((a) => a.verdict === v).length; return { stop: n("stop"), unsure: n("unsure"), pass: n("pass"), none: n(null) }; };
  return { mistake: of(true), sound: of(false) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, part, folder] = process.argv.slice(2), cases = Object.hasOwn(PARTS, part ?? "") ? PARTS[part] : null, at = (c) => join(folder, nameFor(c.number, c.sha));
  if (!cases || !folder) throw new Error("Say --trees or --read, then first or rest, then a folder");
  mkdirSync(folder, { recursive: true });
  if (what === "--trees") {
    const read = (path, ...more) => readGitHub(path, { token: process.env.GH_TOKEN ?? "", pages: more.includes("--paginate") });
    await once(part, read);
    for (const c of cases) {
      await trees(String(c.number), c.sha, at(c), read);
      // The description is there only for some of them and could tell which ones, so none goes along.
      const file = join(at(c), "pull.json");
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), body: "" }));
    }
  } else if (what === "--read") {
    const save = (answers) => writeFileSync(join(folder, "answers.json"), JSON.stringify(answers, null, 2));
    save([]);
    const { answers, spent } = await readAll(cases, budgetOf(part), async (c) => {
      const a = await readIn(at(c));
      // As a code, because GitHub obeys some lines in a log and these words may repeat a pull request's.
      console.log(`report ${c.number} ${Buffer.from(report(a)).toString("base64")}`);
      return a;
    }, save);
    save(answers);
    const said = `${JSON.stringify(counts(answers))}, at most $${spent.toFixed(2)}`;
    console.log(said);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${said}\n`);
  } else throw new Error("Say --trees or --read");
}
