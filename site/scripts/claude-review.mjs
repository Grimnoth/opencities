// Lets Claude read a pull request, and writes what it found as a check named "claude-review" and as one comment. The rules are in .github/claude-review.md.
//   node site/scripts/claude-review.mjs 663 --look   says which kind it is and what it would send, without asking Claude
//   node site/scripts/claude-review.mjs --new --look  lists the versions that no review has read yet
//   node site/scripts/claude-review.mjs 663          does it, and --new does it for all of those. Only the job in .github/workflows/claude-review.yml runs this
// Claude gets no tools and nothing from a pull request ever runs here, so a trick in a pull request can at most change this one answer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { must, REPO, run } from "./pull-request.mjs";

/** Which Claude reads which kind, and how hard it thinks. This decides the cost, so it is Haiku for all of them (William, December 27, 2026). Changes to the whole site also get a full review on William's Mac or by Andy. */
export const MODELS = {
  small: { model: "claude-haiku-5-5", effort: "medium", rules: "Buildings and small changes to one place" },
  city: { model: "claude-haiku-5-5", effort: "medium", rules: "Cities" },
  app: { model: "claude-haiku-5-5", effort: "medium", rules: "The whole site" },
};
const CONTEXT = "claude-review", MARK = "<!-- claude-review -->";
/** About 200,000 tokens. What doesn't fit is named, and then a person has to look. */
const MOST = 600_000;

const SMALL = /^places\/[a-z]{2}\/[a-z0-9-]+\/((buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
const APP = [/^packages\/opencities\/src\/engine\/(?!styles\.ts$)/, /^packages\/opencities\/src\/[^/]+$/, /(^|\/)package(-lock)?\.json$/, /^site\/(?!public\/|scripts\/art\/|scripts\/check-regions\.mjs$|tests\/)/, /^live\//, /^\.github\//, /^(LICENSE|SECURITY\.md|CLAUDE\.md)$/];
/** Made by a command from open map data, or not text. They are far too large to read, and `npm run check` tests them. */
const MADE = /^places\/[^/]+\/[^/]+\/((scene|facts|street|about|road-facts|rails|sights|postboxes|christmas|signs|furniture)\.json|(models|near|interiors)\/.*)$|\.(bin|webp|jpe?g|png|glb|gif|ico|woff2?|pbf)$|(^|\/)package-lock\.json$/;

export const kindOf = (paths) => (paths.some((f) => APP.some((r) => r.test(f))) ? "app" : paths.length && paths.every((f) => SMALL.test(f)) && new Set(paths.map((f) => f.split("/").slice(0, 3).join("/"))).size === 1 ? "small" : "city");
/** The part for everyone and the part for this kind. */
export function rulesFor(kind, page) {
  const parts = Object.fromEntries(page.split(/^## /m).slice(1).map((p) => [p.slice(0, p.indexOf("\n")).trim(), p.slice(p.indexOf("\n")).trim()]));
  if (!parts.Everyone || !parts[MODELS[kind].rules]) throw new Error("A part of .github/claude-review.md is missing");
  return `${parts.Everyone}\n\n## This pull request: ${MODELS[kind].rules}\n\n${parts[MODELS[kind].rules]}`;
}
/** Marks every line from a pull request with "| ", so that nothing in it can pass for a heading or a note of this script, or for the end of the pull request. */
const theirs = (s) => s.split(/\r\n|[\n\r\v\f\x1c-\x1e\u0085\u2028\u2029]/).map((line) => `| ${line.replace(/<(?=\W*pull_request)/gi, "&lt;")}`).join("\n");
/** Only this script writes these two in a data file. A file that has one itself goes to a person. */
const NOTE = /[\u27e6\u27e7]/;
const numbers = (v) => (Array.isArray(v) ? v.every(numbers) : typeof v === "number");
/** A data file without its long lists of numbers, such as outlines, which `npm run check` tests. Every word, height and color stays, and parts that are then the same are written once. */
export function shorter(json) {
  const short = (v) => {
    if (typeof v === "string" && NOTE.test(v)) throw new Error("It has a mark of this script");
    if (!v || typeof v !== "object") return v;
    if (!Array.isArray(v) && NOTE.test(Object.keys(v).join())) throw new Error("It has a mark of this script");
    if (!Array.isArray(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)]));
    const many = v.flat(Infinity).length;
    if (many > 4 && numbers(v)) return `⟦${many} numbers⟧`;
    const seen = new Map();
    for (const x of v) { const text = JSON.stringify(short(x)); seen.set(text, (seen.get(text) ?? 0) + 1); }
    return [...seen].map(([text, times]) => (times > 1 ? { "⟦times⟧": times, "⟦each⟧": JSON.parse(text) } : JSON.parse(text)));
  };
  return JSON.stringify(short(JSON.parse(json)));
}
/** What Claude reads of a file, after a note of ours where it needs one. GitHub leaves out the changes of a large one, and then `whole` is the new version of all of it. Undefined when there is nothing to read. */
function shown({ filename, patch, changes, whole }) {
  if (patch !== undefined || !changes) return theirs(patch ?? "");
  if (whole === undefined) return undefined;
  if (!filename.endsWith(".json")) return `(GitHub doesn't show what changed, so this is the whole new file)\n${theirs(whole)}`;
  try { return `(GitHub doesn't show what changed, so this is the whole new file, with long lists of numbers left out. Only our notes are in ⟦ ⟧)\n${theirs(shorter(whole))}`; } catch { return undefined; }
}
/** The pull request as text. `unread` lists the files that Claude should have seen and couldn't. */
export function textOf({ title, body, files }) {
  const made = files.filter((f) => MADE.test(f.filename)), unread = [];
  const names = (list) => theirs(list.map((f) => JSON.stringify(f)).join("\n").slice(0, 20_000));
  let text = `=== Title and description\n${theirs(JSON.stringify({ title, description: body ?? "" }))}`, room = MOST - text.length;
  // Code first, so data is what gets left out when it is too much.
  for (const f of [...files].sort((a, b) => a.filename.startsWith("places/") - b.filename.startsWith("places/"))) {
    if (made.includes(f)) continue;
    const words = shown(f), part = `\n\n=== A file, ${f.status}: its name, then what is in it\n${theirs(JSON.stringify(f.filename))}\n${words}`;
    if (words === undefined || part.length > room) { unread.push(f.filename); continue; }
    text += part; room -= part.length;
  }
  if (made.length) text += `\n\n=== Not shown, because a command made them from open map data or they aren't text. signs.json holds street names, never businesses. Other steps test the map data and scan it for private data, so a file in this list is no reason to be unsure\n${names(made.map((f) => f.filename))}`;
  if (unread.length) text += `\n\n=== Not shown, because they are too large\n${names(unread)}`;
  return { text, unread };
}
/** Words from Claude may repeat words from a pull request, so they can't call anyone, link anywhere or hide anything. */
export const plain = (s) => String(s).replace(/<!--|-->/g, "").replace(/[<>]/g, (c) => (c === "<" ? "&lt;" : "&gt;")).replace(/@/g, "@\u200b").replace(/https?:\/\//gi, "").replace(/[[\]!]/g, "\\$&").slice(0, 1200);

const SCHEMA = {
  type: "object", additionalProperties: false, required: ["findings", "summary", "verdict"],
  properties: {
    findings: { type: "array", items: { type: "object", additionalProperties: false, required: ["file", "problem", "change"], properties: { file: { type: "string" }, problem: { type: "string", description: "What is wrong, with the exact words quoted" }, change: { type: "string", description: "What to change" } } } },
    summary: { type: "string", description: "One plain sentence for the contributor" },
    verdict: { type: "string", enum: ["pass", "stop", "unsure"] },
  },
};
/** A pending check is either still being read, which this says, or waits for a person. */
const READING = "Claude is reading it";
/** What GitHub shows. Only a clear pass counts as one: a doubt, or a file that Claude couldn't read, goes to a person. A doubt shows as waiting, because nothing has failed. */
export function resultOf(answer, unread) {
  if (answer.verdict === "stop") return { state: "failure", says: "Claude found something to change" };
  if (answer.verdict !== "pass") return { state: "pending", says: "Claude isn't sure, so a person decides" };
  if (unread.length) return { state: "error", says: `Claude couldn't read ${unread.length} large files, so a person decides` };
  return { state: "success", says: "Claude found nothing to stop it" };
}

/** At most this many in one round, and this many at the same time. The rest wait for the next round. */
const ROUND = 25, TOGETHER = 5;
/** The pull requests whose newest version still needs a review, the longest waiting first. A review that has said "reading" for half an hour was cut off. */
export function waiting(pulls, now = Date.now()) {
  const since = (p) => [p.createdAt, p.commits.nodes[0]?.commit.checkSuites.nodes[0]?.createdAt, p.timelineItems.nodes[0]?.createdAt].filter(Boolean).sort().at(-1);
  return pulls.filter((p) => {
    const seen = p.commits.nodes[0]?.commit.status?.contexts.find((c) => c.context === CONTEXT);
    return !p.isDraft && (!seen || (seen.state === "PENDING" && seen.description === READING && now - Date.parse(seen.createdAt) > 30 * 60_000));
  }).sort((a, b) => since(a).localeCompare(since(b))).map((p) => p.number);
}
async function allOpen() {
  const [owner, name] = REPO.split("/"), pulls = [];
  for (let after = null; ;) {
    const query = `query($after:String){repository(owner:"${owner}",name:"${name}"){pullRequests(first:50,after:$after,states:OPEN){pageInfo{hasNextPage endCursor} nodes{number isDraft createdAt timelineItems(last:1,itemTypes:READY_FOR_REVIEW_EVENT){nodes{... on ReadyForReviewEvent{createdAt}}} commits(last:1){nodes{commit{status{contexts{context state description createdAt}} checkSuites(first:1){nodes{createdAt}}}}}}}}}`;
    const { nodes, pageInfo } = JSON.parse(await must("gh", ["api", "graphql", "-f", `query=${query}`, ...(after ? ["-f", `after=${after}`] : [])])).data.repository.pullRequests;
    pulls.push(...nodes);
    if (!pageInfo.hasNextPage) return pulls;
    after = pageInfo.endCursor;
  }
}
async function everyNew(look) {
  const numbers = waiting(await allOpen());
  console.log(numbers.length ? `To read: ${numbers.map((n) => `#${n}`).join(" ")}` : "Every new version has been read");
  if (look) return;
  // One that fails doesn't stop the others.
  const read = async (n) => { try { await main(String(n), false); } catch (e) { console.error(`#${n}: ${e.message}`); process.exitCode = 1; } };
  for (let i = 0; i < Math.min(numbers.length, ROUND); i += TOGETHER) await Promise.all(numbers.slice(i, Math.min(i + TOGETHER, ROUND)).map(read));
}

export async function askClaude(kind, rules, text) {
  const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk");
  const { model, effort } = MODELS[kind];
  const stream = new Anthropic().beta.messages.stream({
    model, max_tokens: 32_000, thinking: { type: "adaptive" }, output_config: { effort, format: { type: "json_schema", schema: SCHEMA } },
    system: [{ type: "text", text: rules, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `<pull_request>\n${text}\n</pull_request>\n\nReview the pull request above by your rules.` }],
  });
  const reply = await stream.finalMessage();
  console.log(`${reply.model}: ${reply.stop_reason}, ${JSON.stringify(reply.usage)}`);
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return JSON.parse(reply.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

/** The files a pull request changes, compared with the newest main. GitHub's list of a pull request can be old: after a join with main it still had main's own changes in it, and Claude took them for the contributor's. The comparison names 300 files at most, so a larger pull request still gets that list. `all` says whether any are missing. */
export async function filesOf(pull, api) {
  const { files } = await api(`compare/${encodeURIComponent(pull.base.ref)}...${pull.head.sha}`).catch(() => ({}));
  if (files && files.length < 300) return { files, all: true };
  const listed = (await api(`pulls/${pull.number}/files?per_page=100`, "--paginate", "--slurp")).flat();
  return { files: listed, all: listed.length >= pull.changed_files };
}

async function main(number, look) {
  if (!/^[1-9]\d{0,6}$/.test(number ?? "")) throw new Error("Say which pull request, such as 663");
  const api = async (path, ...more) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`, ...more]));
  const pull = await api(`pulls/${number}`), sha = pull.head.sha;
  if (pull.state !== "open" || pull.draft) return console.log(`#${number} is ${pull.draft ? "a draft" : pull.state}, so there is nothing to review`);
  const { files, all } = await filesOf(pull, api);
  // As data only: the text is never run. A file that was deleted has nothing to read.
  for (const f of files) if (f.patch === undefined && f.changes && f.status !== "removed" && !MADE.test(f.filename)) { const got = await run("gh", ["api", `repos/${REPO}/git/blobs/${f.sha}`, "-H", "Accept: application/vnd.github.raw+json"]); if (got.ok) f.whole = got.said; }
  const kind = kindOf(files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean))), rules = rulesFor(kind, readFileSync(join(fileURLToPath(import.meta.url), "../../../.github/claude-review.md"), "utf8")), { text, unread } = textOf({ title: pull.title, body: pull.body, files });
  if (!all) unread.push("more files than GitHub lists");
  if (look) return console.log(JSON.stringify({ number: pull.number, kind, model: MODELS[kind].model, files: files.length, characters: rules.length + text.length, unread }));
  const status = (state, description) => api(`statuses/${sha}`, "-X", "POST", "-f", `state=${state}`, "-f", `context=${CONTEXT}`, "-f", `description=${description.slice(0, 140)}`);
  await status("pending", READING);
  let answer;
  try { answer = await askClaude(kind, rules, text); } catch (e) {
    await status("error", "Claude couldn't review it, so a person decides");
    throw e;
  }
  // Somebody pushed meanwhile: that version gets a review of its own.
  if ((await api(`pulls/${number}`)).head.sha !== sha) { await status("error", "There is a newer version"); return console.log("There is a newer version, so this answer doesn't count"); }
  const { state, says } = resultOf(answer, unread);
  const findings = answer.findings.slice(0, 5).map((f) => `- **${plain(f.file)}:** ${plain(f.problem)} ${plain(f.change)}`);
  const body = [MARK, `**${says}.** ${plain(answer.summary)}`, findings.join("\n"), "_Written by an AI, which can be wrong. If it is, say so here, and a person decides._"].filter(Boolean).join("\n\n");
  const old = (await api(`issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat().find((c) => c.user?.login === "github-actions[bot]" && c.body?.startsWith(MARK));
  // Also when all is well, so everybody sees that Claude was here (William, December 27, 2026). A newer version changes the same comment, which sends no new email.
  if (old) await api(`issues/comments/${old.id}`, "-X", "PATCH", "-f", `body=${body}`);
  else await api(`issues/${number}/comments`, "-X", "POST", "-f", `body=${body}`);
  await status(state, says);
  console.log(`#${number} ${kind}: ${says}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await (process.argv.includes("--new") ? everyNew(process.argv.includes("--look")) : main(process.argv[2], process.argv.includes("--look")));
