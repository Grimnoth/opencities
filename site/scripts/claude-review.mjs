// Lets Claude read a pull request, and writes what it found as a check named "claude-review" and as one comment. The rules are in .github/claude-review.md.
//   node site/scripts/claude-review.mjs 663 --look   says which kind it is and what it would send, without asking Claude
//   node site/scripts/claude-review.mjs --new --look  lists the versions that no review has read yet
//   node site/scripts/claude-review.mjs 663 --card   asks Claude, prints its answer with the card for /dev/queue, and writes nothing on GitHub
//   node site/scripts/claude-review.mjs 663          does it, and --new does it for all of those. Only the job in .github/workflows/claude-review.yml runs this
// Claude gets no tools and nothing from a pull request ever runs here, so a trick in a pull request can at most change this one answer.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { UNSURE } from "./clearing.mjs";
import { couldBe, headlineMark, headlineOf, nameOk } from "./headline.mjs";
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
/** Made by a command from open map data, or not text. They are far too large to read, and `npm run check` tests them. A map that belongs to a city, in `examples/<name>/map`, has the same files, and `site/tests/example-maps.test.mjs` tests those. */
const MADE = /^(?:places\/[^/]+\/[^/]+|examples\/[^/]+\/map)\/((scene|facts|street|about|road-facts|rails|lifts|sights|postboxes|gardens|christmas|signs|furniture|piers|solar|fences|stairs)\.json|(models|near|interiors)\/.*)$|\.(bin|webp|jpe?g|png|glb|gif|ico|woff2?|pbf)$|(^|\/)package-lock\.json$/;

export const kindOf = (paths) => (paths.some((f) => APP.some((r) => r.test(f))) ? "app" : paths.length && paths.every((f) => SMALL.test(f)) && new Set(paths.map((f) => f.split("/").slice(0, 3).join("/"))).size === 1 ? "small" : "city");
/** The part for everyone and the part for this kind, and with `card` also the one about the card. */
export function rulesFor(kind, page, card = false) {
  const parts = Object.fromEntries(page.split(/^## /m).slice(1).map((p) => [p.slice(0, p.indexOf("\n")).trim(), p.slice(p.indexOf("\n")).trim()]));
  if (!parts.Everyone || !parts[MODELS[kind].rules] || (card && !parts["The card"])) throw new Error("A part of .github/claude-review.md is missing");
  return `${parts.Everyone}\n\n## This pull request: ${MODELS[kind].rules}\n\n${parts[MODELS[kind].rules]}${card ? `\n\n## The card\n\n${parts["The card"]}` : ""}`;
}
/** Marks every line from a pull request with "| ", so that nothing in it can pass for a heading or a note of this script, or for the end of the pull request. */
const theirs = (s) => s.split(/\r\n|[\n\r\v\f\x1c-\x1e\u0085\u2028\u2029]/).map((line) => `| ${line.replace(/<(?=\W*pull_request)/gi, "&lt;")}`).join("\n");
/** Only this script writes these two in a data file. A file that has one itself goes to a person. */
const NOTE = /[\u27e6\u27e7]/;
/** Whether an object in a valid data file has the same key twice, also when one is written as a code. JSON.parse keeps only the last one, so nobody would see the first. */
function twice(json) {
  const open = [];
  for (const [text, colon] of json.matchAll(/"[^"\\]*(?:\\.[^"\\]*)*"(\s*:)?|[{}[\]]/g)) {
    if (text === "{" || text === "[") open.push(new Set());
    else if (text === "}" || text === "]") open.pop();
    else if (colon) {
      const key = JSON.parse(text.slice(0, -colon.length)), keys = open.at(-1);
      if (keys.has(key)) return true;
      keys.add(key);
    }
  }
  return false;
}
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
  const all = JSON.parse(json);
  if (twice(json)) throw new Error("It has the same key twice");
  return JSON.stringify(short(all));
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
    headline: { type: "string", description: "A headline for the contributor's certificate, at most 60 characters, for a picture of what changed: their GitHub username, a verb in the past tense, then the place, building or bridge that the files change, named as in its file. For example \"tbrecheisen added Mesa\" or \"andyszy rebuilt the Bishop Museum in Honolulu\". No country, person, business, number, link or praise, and nothing that only the description says. Leave it out when you aren't sure." },
  },
};
const words = (description) => ({ type: "string", description });
/** The same answer with a few words more, for the card on /dev/queue. They come last, so Claude has given its verdict before it writes them. */
export const WITH_CARD = {
  ...SCHEMA, required: [...SCHEMA.required, "card"],
  properties: { ...SCHEMA.properties, card: { type: "object", additionalProperties: false, required: ["does", "glance", "questions", "risk", "recommend", "why", "draft"], properties: { does: words("What changes when it goes in"), glance: words("The same for a glance on a phone: what changes, in plain words, in one line of at most 90 characters. Leave out what the title says already"), questions: { type: "array", items: words("One question whose answer changes what gets merged") }, risk: words("What could go wrong"), recommend: { type: "string", enum: ["Go", "Not yet", "No"] }, why: words("Why you recommend that"), draft: words("A draft of a comment to the author, or nothing") } } },
};
/** Changes to the whole site also get a turn, for the order in which people review them. It comes after the verdict, so it can't change it. */
const ORDER = { type: "object", additionalProperties: false, required: ["turn", "why"], properties: { turn: { type: "string", enum: ["first", "normal", "later", "skip"] }, why: words("One short sentence for the contributor") } };
export function schemaFor(kind, card = false) {
  const schema = card ? WITH_CARD : SCHEMA;
  if (kind !== "app") return schema;
  const { findings, summary, verdict, ...rest } = schema.properties;
  return { ...schema, required: [...SCHEMA.required, "order", ...(card ? ["card"] : [])], properties: { findings, summary, verdict, order: ORDER, ...rest } };
}
/** The label for each turn. Any other turn has none. docs/reviewing.md says what they mean, and no script that merges reads them. */
export const LABELS = { first: "goes-first", later: "goes-later" };
/** The label and the line for the comment, both null without a usable turn. What Claude stopped waits for its contributor, so it never goes first. */
export function orderOf({ order, verdict }, kind) {
  const none = { label: null, line: null };
  if (kind !== "app" || !["first", "normal", "later"].includes(order?.turn) || typeof order.why !== "string") return none;
  const turn = order.turn === "first" && verdict === "stop" ? "normal" : order.turn;
  return { label: LABELS[turn] ?? null, line: `**Order of review:** ${turn}. ${plain(order.why.replace(/\s+/g, " ").trim().slice(0, 300))}` };
}
/** Puts the one label on and takes the other off. Only the order depends on them, so a failure is only printed. */
export async function setLabel(label, has, api, number) {
  for (const l of Object.values(LABELS)) try {
    if (l === label && !has.includes(l)) await api(`issues/${number}/labels`, "-X", "POST", "-f", `labels[]=${l}`);
    if (l !== label && has.includes(l)) await api(`issues/${number}/labels/${l}`, "-X", "DELETE");
  } catch (e) { console.error(`The label ${l} didn't change: ${e.message}`); }
}
/**
 * The answer to a question with a card in it. The card comes last, so when it was cut off or is broken, the review before it is whole, and counts as it would without cards.
 * Null when the review itself isn't whole.
 */
export function answerIn(text) {
  const whole = (a) => Array.isArray(a?.findings) && typeof a.summary === "string" && SCHEMA.properties.verdict.enum.includes(a.verdict);
  const parsed = (json) => { try { const a = JSON.parse(json); return whole(a) ? a : null; } catch { return null; } };
  const all = parsed(text);
  if (all) return all;
  // The end of the verdict among the answer's own keys. Words that look like it inside a finding or a sentence are part of one string here, so they don't count.
  let depth = 0, last = "";
  for (const { 0: part, index } of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}[\]]/gs)) {
    if (part === "{" || part === "[") depth++;
    else if (part === "}" || part === "]") depth--;
    else if (depth === 1) {
      const answer = last === '"verdict"' ? parsed(`${text.slice(0, index + part.length)}}`) : null;
      if (answer) return answer;
      last = part;
    }
  }
  return null;
}
/** The start of Claude's card inside its comment. site/src/lib/decisions.ts looks for the same words. A maintainer's card has another marker, so the two can't be mistaken for each other. */
const CARD = "<!-- opencities:claude-card v1\n";
/** At most `most` letters of a text. A longer one ends after a whole word, with three dots, so nobody reads half a word. */
const endsAt = (text, most) => (text.length <= most ? text : `${text.slice(0, most - 1).replace(/\s+\S*$/u, "")}…`);
/**
 * Claude's card for /dev/queue, at the end of its comment, where GitHub doesn't show it. Empty when a part is missing: a card never changes or stops a review.
 * It names the commit and the review it belongs to. What Claude found and couldn't read comes from the review, not from more questions.
 * Every line of Claude's starts with "Claude found" or "Claude couldn't read", so none can pass for one that the page adds from GitHub. The draft is for a person to send: nothing here does.
 */
export function cardIn(answer, { unread, sha, review, number }) {
  const c = answer.card ?? {}, cut = (v, most) => endsAt(String(v).trim(), most);
  if (!["does", "risk", "why"].every((k) => typeof c[k] === "string" && c[k].trim())) return "";
  const stopped = answer.verdict === "stop";
  const card = {
    sha, review, summary: cut(c.does, 600),
    evidence: [...(unread.length ? [cut(`Claude couldn't read ${unread.join(", ")}`, 300)] : []), ...answer.findings.slice(0, 5).map((f) => cut(`Claude found in ${f.file}: ${f.problem}`, 300))],
    questions: (Array.isArray(c.questions) ? c.questions : []).filter((q) => typeof q === "string" && q.trim()).slice(0, 3).map((q) => cut(q, 300)),
    risk: cut(c.risk, 400), ...(typeof c.glance === "string" && c.glance.trim() && { glance: cut(c.glance.replace(/\s+/g, " "), 90) }),
    first: [stopped && "Go means that Claude is wrong here, so say why in a comment.", (stopped || unread.length) && `No train takes it, so a person merges it with npm run finish -- ${number}.`].filter(Boolean).join(" "),
    // It can't be for what it stopped or hasn't read in full.
    recommendation: c.recommend === "Go" && (stopped || unread.length) ? "" : c.recommend, why: cut(c.why, 400), draft: typeof c.draft === "string" ? cut(c.draft, 800) : "",
  };
  // These letters as codes, so no word of a pull request can end the hidden part, call anyone or name another pull request.
  return `${CARD}${JSON.stringify(card).replace(/[<>&@#`]/g, (x) => `\\u00${x.charCodeAt(0).toString(16)}`)}\n-->`;
}
/** A pending check is being read, which this says, is read again soon, or waits for a person. */
export const READING = "Claude is reading it";
/** Two reviews that answer in the same moment cancel each other, so the next round reads that version once more. */
export const TWICE = "Two reviews answered at once, so Claude reads it again";
export { UNSURE };
/** What GitHub shows. Only a clear pass counts as one: a doubt, or a file that Claude couldn't read, goes to a person. A doubt shows as waiting, because nothing has failed. */
export function resultOf(answer, unread) {
  if (answer.verdict === "stop") return { state: "failure", says: "Claude found something to change" };
  // Before a doubt: a person may overrule a doubt, but only about what Claude read.
  if (unread.length) return { state: "error", says: `Claude couldn't read ${unread.length} large files, so a person decides` };
  if (answer.verdict !== "pass") return { state: "pending", says: UNSURE };
  return { state: "success", says: "Claude found nothing to stop it" };
}

const WORK = /^places\/[a-z]{2}\/[a-z0-9-]+\/(buildings|bridges|models)\/[^/]+\.json$/;
/** The names a suggested headline may use: those of the places and buildings, bridges and models that the pull request changes, as their files say at its newest version. Never a business's, so a headline can't advertise one, and only names that pass `nameOk`. */
export async function namesOf(files, read) {
  const kept = files.filter((f) => f.status !== "removed").map((f) => f.filename), places = [...new Set(kept.filter((f) => f.startsWith("places/")).map((f) => f.split("/").slice(0, 3).join("/")))];
  const paths = [...places.slice(0, 10).map((p) => [`${p}/place.json`, true]), ...kept.filter((f) => WORK.test(f)).slice(0, 10).map((p) => [p, false])];
  const found = [];
  // Five at a time, so a large pull request asks GitHub for at most 20 small files.
  for (let i = 0; i < paths.length; i += 5) found.push(...await Promise.all(paths.slice(i, i + 5).map(([p, place]) => read(p).then((json) => (nameOk(json?.name, place) ? json.name.normalize("NFC").trim() : null), () => null))));
  return [...new Set(found.filter(Boolean))];
}

/** At most this many in one round, and this many at the same time. The rest wait for the next round. */
const ROUND = 25, TOGETHER = 5;
/** The pull requests whose newest version still needs a review, the longest waiting first. A review that has said "reading" for half an hour was cut off. */
export function waiting(pulls, now = Date.now()) {
  const since = (p) => [p.createdAt, p.commits.nodes[0]?.commit.checkSuites.nodes[0]?.createdAt, p.timelineItems.nodes[0]?.createdAt].filter(Boolean).sort().at(-1);
  return pulls.filter((p) => {
    const seen = p.commits.nodes[0]?.commit.status?.contexts.find((c) => c.context === CONTEXT);
    return !p.isDraft && (!seen || (seen.state === "PENDING" && (seen.description === TWICE || (seen.description === READING && now - Date.parse(seen.createdAt) > 30 * 60_000))));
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

export async function askClaude(kind, rules, text, card = false) {
  const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk");
  const { model, effort } = MODELS[kind];
  const stream = new Anthropic().beta.messages.stream({
    model, max_tokens: 32_000, thinking: { type: "adaptive" }, output_config: { effort, format: { type: "json_schema", schema: schemaFor(kind, card) } },
    system: [{ type: "text", text: rules, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `<pull_request>\n${text}\n</pull_request>\n\nReview the pull request above by your rules, and suggest a headline for its certificate as the answer's format says.` }],
  });
  const reply = await stream.finalMessage();
  console.log(`${reply.model}: ${reply.stop_reason}, ${JSON.stringify(reply.usage)}`);
  const said = reply.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  // Only for these two: with any other reason, such as a refusal, nothing that Claude wrote counts, as without cards.
  const answer = card && ["end_turn", "max_tokens"].includes(reply.stop_reason) ? answerIn(said) : null;
  if (answer) { if (!answer.card) console.log("The review is whole, but its card isn't, so there is no card"); return answer; }
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return JSON.parse(said);
}

/** The files a pull request changes, compared with the newest main. GitHub's list of a pull request can be old: after a join with main it still had main's own changes in it, and Claude took them for the contributor's. The comparison names 300 files at most, so a larger pull request still gets that list. `all` says whether any are missing. */
export async function filesOf(pull, api) {
  const { files } = await api(`compare/${encodeURIComponent(pull.base.ref)}...${pull.head.sha}`).catch(() => ({}));
  if (files && files.length < 300) return { files, all: true };
  const listed = (await api(`pulls/${pull.number}/files?per_page=100`, "--paginate", "--slurp")).flat();
  return { files: listed, all: listed.length >= pull.changed_files };
}

/** Writes an answer only when no other review of the same version has written since this one began. Two can still write in the same moment, so it looks again afterwards, and then the next round reads it once more. */
export async function answerOnce({ status, last }, mine, state, says) {
  if (!await last(mine)) return false;
  const { id } = await status(state, says);
  if (await last(id) && await last(mine, 1)) return true;
  await status("pending", TWICE);
  return false;
}

/** Reads GitHub without `gh`, which rewrites what looks like a control character in any JSON it prints: `\u0085` in a contributor's code came out as `^E`, and Claude called it a bug. With `pages`, a list of every page; with `raw`, the file's own text. */
export async function readGitHub(path, { pages = false, raw = false, token = "", ask = fetch } = {}) {
  const got = [];
  for (let url = `https://api.github.com/repos/${REPO}/${path}`; url;) {
    if (new URL(url).origin !== "https://api.github.com") throw new Error(`GitHub's next page for ${path} is somewhere else`);
    const r = await ask(url, { headers: { accept: `application/vnd.github${raw ? ".raw" : ""}+json`, ...(token && { authorization: `Bearer ${token}` }) }, signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`);
    got.push(raw ? await r.text() : await r.json());
    url = pages ? r.headers.get("link")?.match(/<([^>]+)>; rel="next"/)?.[1] : null;
  }
  return pages ? got : got[0];
}

async function main(number, look, dry = false) {
  if (!/^[1-9]\d{0,6}$/.test(number ?? "")) throw new Error(`${dry ? "A card is printed for one pull request only. " : ""}Say which pull request, such as 663`);
  const api = async (path, ...more) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`, ...more]));
  const token = process.env.GH_TOKEN || (await must("gh", ["auth", "token"])).trim(), read = (path, ...more) => readGitHub(path, { token, pages: more.includes("--paginate") });
  const pull = await read(`pulls/${number}`), sha = pull.head.sha;
  if (pull.state !== "open" || pull.draft) return console.log(`#${number} is ${pull.draft ? "a draft" : pull.state}, so there is nothing to review`);
  // Both answers of one review have the same link, so that auto-merge.mjs can tell them from another review's.
  const id = randomUUID(), status = (state, description) => api(`statuses/${sha}`, "-X", "POST", "-f", `state=${state}`, "-f", `context=${CONTEXT}`, "-f", `description=${description.slice(0, 140)}`, "-f", `target_url=https://github.com/${REPO}/pull/${number}#review-${id}`);
  // An older answer stops counting before anything else, so nothing merges on it while Claude reads this version again.
  const mine = look || dry ? null : (await status("pending", READING)).id;
  /** Whether any other review of this version has said something since this one's `id`. */
  const last = async (id, nth = 0) => (await api(`commits/${sha}/statuses?per_page=100`)).filter((s) => s.context === CONTEXT)[nth]?.id === id;
  const say = (state, says) => answerOnce({ status, last }, mine, state, says);
  const { files, all } = await filesOf(pull, read);
  // As data only: the text is never run. A file that was deleted has nothing to read.
  for (const f of files) if (f.patch === undefined && f.changes && f.status !== "removed" && !MADE.test(f.filename)) f.whole = await readGitHub(`git/blobs/${f.sha}`, { raw: true, token }).catch(() => undefined);
  const kind = kindOf(files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean))), card = dry || process.env.DECISION_CARDS === "on", rules = rulesFor(kind, readFileSync(join(fileURLToPath(import.meta.url), "../../../.github/claude-review.md"), "utf8"), card), { text, unread } = textOf({ title: pull.title, body: pull.body, files });
  if (!all) unread.push("more files than GitHub lists");
  if (look) return console.log(JSON.stringify({ number: pull.number, kind, model: MODELS[kind].model, files: files.length, characters: rules.length + text.length, unread }));
  let answer;
  try { answer = await askClaude(kind, rules, text, card); } catch (e) {
    if (!dry) await say("error", "Claude couldn't review it, so a person decides");
    throw e;
  }
  // Only a suggestion: anything that goes wrong here means no headline, and the review is posted as before. It reads at most 20 small
  // files, only for a headline whose words could pass, and gives up after 20 seconds in all. Before the checks below, so a newer review still wins.
  let headline = null;
  if (couldBe(answer.headline, pull.user.login)) try {
    const read = async (path) => JSON.parse((await run("gh", ["api", `repos/${REPO}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${sha}`, "-H", "Accept: application/vnd.github.raw+json"], { timeout: 10_000 })).said);
    const names = await Promise.race([namesOf(files, read), new Promise((_, no) => setTimeout(() => no(new Error("too slow")), 20_000).unref())]);
    headline = headlineOf(answer.headline, { user: pull.user.login, names });
  } catch (e) { console.log(`No headline: ${e.message}`); }
  console.log(`Headline: ${headline ? JSON.stringify(headline) : "none"}`);
  let hidden = "";
  try { if (card) hidden = cardIn(answer, { unread, sha, review: id, number }); } catch (e) { console.error(`No card: ${e.message}`); }
  const order = orderOf(answer, kind);
  if (dry) {
    const now = (await api(`commits/${sha}/statuses?per_page=100`)).find((s) => s.context === CONTEXT)?.description ?? null;
    // GitHub reads "##[" in a job's log as a command.
    return console.log(JSON.stringify({ number: pull.number, kind, now, says: resultOf(answer, unread).says, order, card: hidden ? JSON.parse(hidden.slice(CARD.length, -4)) : null, headline }, null, 2).replaceAll("##[", "# #["));
  }
  // Somebody pushed meanwhile: that version gets a review of its own.
  if ((await api(`pulls/${number}`)).head.sha !== sha) { await say("error", "There is a newer version"); return console.log("There is a newer version, so this answer doesn't count"); }
  // A review of the same version that started later has the last word.
  if (!await last(mine)) return console.log("Another review of this version started later, so this answer doesn't count");
  const { state, says } = resultOf(answer, unread);
  const findings = answer.findings.slice(0, 5).map((f) => `- **${plain(f.file)}:** ${plain(f.problem)} ${plain(f.change)}`);
  // The headline is hidden, for the certificate, which checks it again with what the merged pull request shows. Claude's card stays last.
  const body = [MARK, headline && headlineMark(headline), `**${says}.** ${plain(answer.summary)}`, findings.join("\n"), order.line, "_Written by an AI, which can be wrong. If it is, say so here, and a person decides._", hidden].filter(Boolean).join("\n\n");
  const old = (await api(`issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat().find((c) => c.user?.login === "github-actions[bot]" && c.body?.startsWith(MARK));
  // Also when all is well, so everybody sees that Claude was here (William, December 27, 2026). A newer version changes the same comment, which sends no new email.
  if (old) await api(`issues/comments/${old.id}`, "-X", "PATCH", "-f", `body=${body}`);
  else await api(`issues/${number}/comments`, "-X", "POST", "-f", `body=${body}`);
  if (!await say(state, says)) return console.log("Another review of this version started later, so this answer doesn't count");
  await setLabel(order.label, pull.labels.map((l) => l.name), api, number);
  console.log(`#${number} ${kind}: ${says}${order.label ? `, ${order.label}` : ""}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const look = process.argv.includes("--look"), dry = process.argv.includes("--card") || process.env.ONLY_CARD === "true";
  await (process.argv.includes("--new") && !dry ? everyNew(look) : main(process.argv[2], look, dry));
}
