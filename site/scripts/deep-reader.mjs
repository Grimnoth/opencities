// The deep reader, a trial: a second Claude that may run the code of a pull request, once every other check has passed. docs/deep-reader.md explains it.
//   node site/scripts/deep-reader.mjs --pick              prints which pull request is next, or nothing
//   node site/scripts/deep-reader.mjs --trees 663 COMMIT FOLDER   puts the project with and without the change into FOLDER
//   node site/scripts/deep-reader.mjs --read FOLDER       reads it, and writes the answer to FOLDER/answer.json
// It has no rights to write on GitHub: no comment, no status, no label. The key and the code of a pull request never meet: the code runs only in the container of sandbox.mjs.
import { createHmac } from "node:crypto";
import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { filesOf, kindOf, plain, readGitHub, rulesFor, textOf, UNSURE } from "./claude-review.mjs";
import { must, NO_HOOKS } from "./pull-request.mjs";
import { open } from "./sandbox.mjs";

/** Dollars for a million tokens. A model that isn't here can't be used, because then nobody could stop it at `MOST`. */
export const PRICES = {
  "claude-sonnet-5-6": { in: 2, out: 10, read: 0.1, write: 2.5 },
  "claude-opus-5-6": { in: 4, out: 20, read: 0.2, write: 5 },
};
/** One reading: dollars and questions to Claude at most. One a run and one run an hour, so a day costs about 24 times `MOST` at the very most. */
export const MOST = 0.6, TURNS = 30;
/** How much of a pull request goes into the question, about 35,000 tokens. It opens the rest in the container: the first reading got 288,000 letters at once, which took $0.45 of its $0.60, so it could run one command. */
export const SHOWN = 100_000;
/** How many of each kind the deep reader would read for good. The trial reads `DEEP_READER_SHARE` of that, a tenth unless it says otherwise. */
export const SHARES = { shared: 1, script: 0.25, data: 0.05 };

const OWN = /^(places\/|packages\/opencities\/src\/builder\/cities\/|site\/scripts\/art\/)|\.md$/;
const QUIET = /(^|\/)tests\/|\.(webp|png|jpe?g|glb|bin)$|^packages\/opencities\/src\/plants\//;
/** `shared` can change other cities or the site, `script` is one place with code of its own, `data` is the rest. */
export function groupOf(paths) {
  if (paths.some((f) => f.startsWith(".github/") || (!OWN.test(f) && !QUIET.test(f)))) return "shared";
  return paths.some((f) => /\.(mjs|js|ts|tsx)$/.test(f) && !QUIET.test(f)) ? "script" : "data";
}
/** What a person decides whatever a reader says: rights, keys, privacy, licenses, costs and the scripts that merge. */
const PERSON = [
  [/^\.github\//, "workflows"], [/(^|\/)package(-lock)?\.json$/, "dependencies"], [/^(LICENSE|SECURITY\.md|ATTRIBUTION\.md)$|(^|\/)SOURCES\.md$/, "licenses and credits"],
  [/^site\/scripts\/(auto-merge|by-rule|clearing|claude-review|decided|deep-reader(-test)?|finish|kinds|place-words|pull-request|sandbox|take-back|train)\.mjs$/, "what merges"],
  [/^live\/|^site\/src\/(lib\/(analytics|decide|live|mcp-count|sign-in)|app\/api\/)/, "privacy and sign-in"],
];
export const personFor = (paths) => PERSON.filter(([r]) => paths.some((f) => r.test(f))).map(([, why]) => why);

/** A number from 0 to 1 that belongs to this commit. It needs the key, so an author can't work out beforehand which commits are read. */
export const luck = (sha, key) => createHmac("sha256", key).update(sha).digest().readUInt32BE() / 2 ** 32;
export function shareOf(text) {
  const share = Number(text || 0.1);
  if (!(share > 0 && share <= 1)) throw new Error("DEEP_READER_SHARE is a number from 0 to 1, such as 0.1");
  return share;
}
/** Whether everything else has had its say on this version. A doubt of the first review counts, because that is where a second one helps. */
export function ready(statuses, runs) {
  const first = statuses.find((s) => s.context === "claude-review"), own = runs.filter((r) => r.app?.slug === "github-actions");
  if (!(first?.state === "success" || (first?.state === "pending" && first.description === UNSURE))) return false;
  return ["places", "tests", "build"].every((name) => { const all = own.filter((r) => r.name === name); return all.length > 0 && all.every((r) => r.conclusion === "success"); });
}
export const nameFor = (number, sha) => `deep-reader-${number}-${sha}`;

/** The pull request that has waited longest and that nobody has read in depth at its newest version. The luck comes first, because it costs no question to GitHub. */
export async function pick({ key, share, read, all = [] }) {
  const pulls = all.length ? all : await read("pulls?state=open&base=main&sort=updated&direction=desc&per_page=100");
  const lucky = pulls.filter((p) => !p.draft && luck(p.head.sha, key) < share).sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  for (const p of lucky.slice(0, 40)) {
    const { files, all: whole } = await filesOf({ ...p, changed_files: Infinity }, read);
    const group = groupOf(files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean)));
    // A list that GitHub cut short may hide shared code.
    if (luck(p.head.sha, key) >= share * SHARES[whole ? group : "shared"]) continue;
    // Only our own runs on main count, because a pull request's own checks could save a file under this name.
    const { artifacts } = await read(`actions/artifacts?name=${nameFor(p.number, p.head.sha)}&per_page=100`);
    if (artifacts.some(({ workflow_run: r }) => r?.head_branch === "main" && r.head_repository_id === r.repository_id)) continue;
    const { statuses } = await read(`commits/${p.head.sha}/status?per_page=100`), { check_runs: runs } = await read(`commits/${p.head.sha}/check-runs?per_page=100`);
    if (ready(statuses, runs)) return { number: p.number, sha: p.head.sha };
  }
  return null;
}

/** Folders of a place that the container gets besides those of the change, to see what shared code does elsewhere. */
const USUAL = ["places/us/boston", "places/fr/paris", "places/us/yosemite"];
/** The project with the change in `new` and without it in `old`. Git only writes the files: nothing from them runs here. */
export async function trees(number, sha, folder, read) {
  if (!/^[1-9]\d{0,6}$/.test(number) || !/^[0-9a-f]{40}$/.test(sha)) throw new Error("Give a number and a whole commit");
  const pull = await read(`pulls/${number}`), newest = pull.head.sha === sha;
  let from = "main", { merge_base_commit: base } = await read(`compare/main...${sha}`);
  // One that has merged is part of main, so it is compared with what main was then.
  if (base.sha === sha) { from = pull.base.sha; ({ merge_base_commit: base } = await read(`compare/${from}...${sha}`)); }
  if (base.sha === sha) throw new Error("This commit changes nothing");
  const { files, all } = await filesOf({ ...pull, head: { sha }, base: { ref: from }, changed_files: newest ? pull.changed_files : Infinity }, read);
  const paths = files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
  if (paths.some((f) => /^node_modules(\/|$)/.test(f))) throw new Error("It brings its own node_modules, so a person reads it");
  const places = [...new Set(paths.map((f) => f.match(/^places\/[a-z]{2}\/[a-z0-9-]+(?=\/)/)?.[0]).filter(Boolean))].slice(0, 20);
  mkdirSync(folder, { recursive: true });
  await must("git", ["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", sha, base.sha]);
  for (const [name, commit] of [["new", sha], ["old", base.sha]]) {
    const at = resolve(folder, name);
    await must("git", [...NO_HOOKS, "worktree", "add", "--quiet", "--detach", "--no-checkout", at, commit]);
    await must("git", ["-C", at, "sparse-checkout", "set", "--no-cone", "/*", "!/places/", ...[...places, ...USUAL].map((p) => `/${p}/`)]);
    await must("git", ["-C", at, ...NO_HOOKS, "checkout", "--quiet"]);
  }
  // The description of an older version may tell what was wrong with it, so then only the title goes along.
  writeFileSync(join(folder, "pull.json"), JSON.stringify({ number: pull.number, sha, base: base.sha, title: pull.title, body: newest ? pull.body : "", files, whole: all, group: groupOf(paths), kind: kindOf(paths), person: personFor(paths) }));
}

export const SCHEMA = {
  type: "object", additionalProperties: false, required: ["findings", "summary", "verdict"],
  properties: {
    findings: { type: "array", items: { type: "object", additionalProperties: false, required: ["file", "problem", "checked"], properties: { file: { type: "string" }, problem: { type: "string", description: "What goes wrong, and for whom" }, checked: { type: "string", description: "The command or the line that shows it, and what came out" } } } },
    summary: { type: "string", description: "One or two plain sentences: what was run, and the result" },
    verdict: { type: "string", enum: ["pass", "stop", "unsure"] },
  },
};
export const TOOL = {
  name: "run", strict: true, description: "Runs a shell command in /work/new and returns what it prints, with its exit code. Each command starts afresh, but files that it writes stay. It is stopped after 120 seconds, and long output is cut in the middle.",
  input_schema: { type: "object", additionalProperties: false, required: ["command"], properties: { command: { type: "string" } } },
};
export function costOf(model, u) {
  const p = PRICES[model];
  return ((u.input_tokens ?? 0) * p.in + (u.output_tokens ?? 0) * p.out + (u.cache_read_input_tokens ?? 0) * p.read + (u.cache_creation_input_tokens ?? 0) * p.write) / 1e6;
}
// The request stays the same but for these words, because any other change would make Claude read everything again at the full price.
const LAST = "This is the last answer that the budget allows. Run nothing more, and answer now from what you have seen. Use `unsure` when that isn't enough.";
/** Asks Claude, runs what it wants to run, and gives back its answer and what it cost. `ask` sends one request. Without a whole answer the verdict is null, never a pass. */
export async function readDeep({ ask, run, model, system, text, most = MOST, turns = TURNS }) {
  const messages = [{ role: "user", content: text }];
  let cost = 0, commands = 0, dearest = 0, last = false, again = true;
  for (let turn = 1; ; turn++) {
    const reply = await ask({
      model, max_tokens: 16_000, thinking: { type: "adaptive" }, output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } }, cache_control: { type: "ephemeral" },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }], tools: [TOOL], messages,
    });
    const paid = costOf(model, reply.usage);
    cost += paid; dearest = Math.max(dearest, paid);
    const none = (why) => ({ verdict: null, summary: why, findings: [], cost, commands, turns: turn });
    if (reply.stop_reason === "end_turn") {
      try {
        const a = JSON.parse(reply.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
        if (!Array.isArray(a.findings) || typeof a.summary !== "string" || !SCHEMA.properties.verdict.enum.includes(a.verdict)) throw new Error("not whole");
        return { ...a, cost, commands, turns: turn };
      } catch { return none("Its answer wasn't whole"); }
    }
    // An answer in the wrong form counts for nothing, and asking once more can help.
    if (reply.stop_reason === "schema_enforcement_failed" && again && cost < most) { again = false; continue; }
    if (reply.stop_reason !== "tool_use" || last) return none(`It stopped: ${reply.stop_reason}`);
    const results = [];
    for (const call of reply.content.filter((b) => b.type === "tool_use")) {
      commands++;
      const ok = call.name === TOOL.name && typeof call.input?.command === "string";
      results.push({ type: "tool_result", tool_use_id: call.id, ...(ok ? { content: await run(call.input.command) } : { content: "There is no such command", is_error: true }) });
    }
    // Leaves room for one more answer, as dear as the dearest so far.
    last = turn + 1 >= turns || cost + 2 * dearest >= most;
    messages.push({ role: "assistant", content: reply.content }, { role: "user", content: last ? [...results, { type: "text", text: LAST }] : results });
  }
}

/** Whether it would have gone in without a person, and why not. This is what the trial is for. */
export function wouldMerge({ verdict, person, whole }) {
  const why = [verdict !== "pass" && (verdict === "stop" ? "it found something to change" : verdict ? "it wasn't sure" : "it gave no answer"), person.length && `a person decides about ${person.join(", ")}`, !whole && "GitHub didn't list every file"].filter(Boolean);
  return { would: !why.length, why };
}
/** For the summary of the run. Words of Claude can repeat words of a pull request, so they can't link, call anyone or start a heading. */
export function report(a) {
  const line = (s) => plain(String(s).replace(/\s+/g, " ")).replace(/[`*_#|]/g, "\\$&");
  return [
    `### Pull request ${a.number}, commit ${a.sha.slice(0, 9)}`, "",
    `**${a.would ? "Would have gone in by itself" : `Would have waited for a person: ${a.why.join("; ")}`}.** Nothing was changed on GitHub.`, "", line(a.summary), "",
    ...a.findings.slice(0, 5).map((f) => `- **${line(f.file)}:** ${line(f.problem)} Checked: ${line(f.checked)}`), "",
    `${a.group}, ${a.model}, ${a.commands} commands, $${a.cost.toFixed(2)}`, "",
  ].join("\n");
}

/** Reads what `trees` put into the folder, and gives back the answer that it saves there. */
export async function readIn(folder) {
  const model = process.env.DEEP_READER_MODEL || "claude-sonnet-5-6", pull = JSON.parse(readFileSync(join(folder, "pull.json"), "utf8"));
  if (!PRICES[model]) throw new Error(`There is no price for ${model}`);
  const page = (f) => readFileSync(join(fileURLToPath(import.meta.url), "../../../.github", f), "utf8"), task = page("deep-reader.md").split(/^## The task$/m)[1];
  if (!task?.trim()) throw new Error("The task in .github/deep-reader.md is missing");
  const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk");
  const claude = new Anthropic(), { text, unread } = textOf(pull, SHOWN), modules = resolve("node_modules"), folders = [];
  for (const name of ["new", "old"]) {
    const at = resolve(folder, name);
    // The place for our packages has to be a folder of ours, never a link from the pull request.
    if (lstatSync(join(at, "node_modules"), { throwIfNoEntry: false })) throw new Error("It brings its own node_modules, so a person reads it");
    if (existsSync(modules)) mkdirSync(join(at, "node_modules"));
    folders.push([at, `/work/${name}`, true], ...(existsSync(modules) ? [[modules, `/work/${name}/node_modules`, false]] : []));
  }
  const box = await open(`deep-reader-${pull.number}`, folders);
  let answer;
  try {
    answer = await readDeep({
      model, run: box.run, ask: (q) => claude.messages.stream(q).finalMessage(), system: `${rulesFor(pull.kind, page("claude-review.md"))}\n\n## Your task\n\n${task.trim()}`,
      text: `<pull_request>\n${text}\n</pull_request>\n\n${unread.length ? "Some files are only named above. Open those that matter in /work/new, and compare them with /work/old.\n\n" : ""}Review the pull request above in depth.`,
    });
  } catch (e) {
    // Only the kind of error: its words could hold a part of the question.
    answer = { verdict: null, summary: `It broke off: ${e?.name ?? "an error"} ${e?.status ?? ""}`.trim(), findings: [], cost: 0, commands: 0, turns: 0 };
  } finally { await box.stop(); }
  const { number, sha, group, person, whole } = pull, all = { number, sha, group, model, ...answer, ...wouldMerge({ ...answer, person, whole }) };
  writeFileSync(join(folder, "answer.json"), JSON.stringify(all, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report(all));
  // No words from Claude or the pull request in the log, because GitHub obeys some lines there.
  console.log(`#${number} ${all.verdict ?? "no answer"}, would merge: ${all.would}, ${all.commands} commands, $${all.cost.toFixed(2)}`);
  return all;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, ...rest] = process.argv.slice(2), read = (path, ...more) => readGitHub(path, { token: process.env.GH_TOKEN ?? "", pages: more.includes("--paginate") });
  if (what === "--pick") {
    if (!process.env.DEEP_READER_KEY) throw new Error("There is no DEEP_READER_KEY");
    const next = await pick({ key: process.env.DEEP_READER_KEY, share: shareOf(process.env.DEEP_READER_SHARE), read });
    console.log(next ? `Next: #${next.number}` : "Nothing to read");
    if (next && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `number=${next.number}\nsha=${next.sha}\n`);
  } else if (what === "--trees") await trees(rest[0] ?? "", rest[1] ?? "", rest[2] ?? "", read);
  else if (what === "--read" && rest[0]) await readIn(rest[0]);
  else throw new Error("Say --pick, --trees or --read");
}
