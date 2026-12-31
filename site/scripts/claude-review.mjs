// Lets Claude read a pull request, and writes what it found as a check named "claude-review" and as one comment. The rules are in .github/claude-review.md.
//   node site/scripts/claude-review.mjs 663 --look   says which kind it is and what it would send, without asking Claude
//   node site/scripts/claude-review.mjs --new --look  lists the versions that no review has read yet
//   node site/scripts/claude-review.mjs 663 --card   asks Claude, prints its answer with the card for /dev/queue, and writes nothing on GitHub
//   node site/scripts/claude-review.mjs 663          does it, and --new does it for all of those. Only the job in .github/workflows/claude-review.yml runs this
// While the repository variable SECOND_READ is `on`, a stronger Claude then reads some site and map code again. See `secondRead`.
// While NAMES_READ is `on`, two more also read the new names of a place's homes and shops. See names-read.mjs.
// While RULES is `on`, both also get what always asks a person, and what was saved on /dev/queue as fine.
// Claude gets no tools and nothing from a pull request ever runs here, so a trick in a pull request can at most change these answers.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mergersOf, UNSURE } from "./clearing.mjs";
import { couldBe, headlineMark, headlineOf, nameOk } from "./headline.mjs";
import { CHOICES, kindsOf, readRules } from "./kinds.mjs";
import { mapRead, withMap } from "./map-read.mjs";
import { holdsNames, homesFound, NAMES_SCHEMA, newNames, withHomes } from "./names-read.mjs";
import { must, REPO, run } from "./pull-request.mjs";

/** Which Claude reads which kind, and how hard it thinks. This decides the cost, so it is Haiku for all of them (William, December 27, 2026). Changes to the whole site also get a full review on William's Mac or by Andy. */
export const MODELS = {
  small: { model: "claude-haiku-5-5", effort: "medium", rules: "Buildings and small changes to one place" },
  city: { model: "claude-haiku-5-5", effort: "medium", rules: "Cities" },
  app: { model: "claude-haiku-5-5", effort: "medium", rules: "The whole site" },
};
/** Which Claude gives the second read. At $2 a million tokens in and $10 out (Sonnet 5.6, December 2026), one of about the largest size, 200,000 tokens in and 32,000 out, costs about $0.72, and smaller ones less. */
export const SECOND = { model: "claude-sonnet-5-6", effort: "high" };
/** Who reads the names. Haiku reads all of them and picks out the doubtful ones, and Sonnet reads only those: on three places both found the same homes, but Haiku picked three times as many lines (December 30, 2026). By our estimate a new place costs 1 or 2 cents, instead of 10 with Sonnet alone. A change without new names costs nothing. */
export const NAMES = { all: { model: "claude-haiku-5-5", effort: "medium" }, doubtful: { model: "claude-sonnet-5-6", effort: "medium" } };
const CONTEXT = "claude-review", MARK = "<!-- claude-review -->";
export const SECOND_CONTEXT = "claude-second-read";
const SECOND_MARK = "<!-- claude-second-read -->";
/** About 200,000 tokens. What doesn't fit is named, and then a person has to look. */
const MOST = 600_000;
/** Letters of names in one question, about 70,000 tokens, for the same reason as `PART`. */
const NAMES_PART = 150_000;
/** One reading by the first Claude, about 85,000 tokens. Above 100,000 every token of a question costs five times as much (Haiku 5.5, December 2026), so a longer pull request is read in parts. */
export const PART = 240_000;

const SMALL = /^places\/[a-z]{2}\/[a-z0-9-]+\/((buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
const APP = [/^packages\/opencities\/src\/engine\/(?!styles\.ts$)/, /^packages\/opencities\/src\/[^/]+$/, /(^|\/)package(-lock)?\.json$/, /^site\/(?!public\/|scripts\/art\/|scripts\/check-regions\.mjs$|tests\/)/, /^live\//, /^\.github\//, /^(LICENSE|SECURITY\.md|CLAUDE\.md)$/];
/** Made by a command from open map data, or not text. They are far too large to read, and `npm run check` tests them. A map that belongs to a city, in `examples/<name>/map`, has the same files, and `site/tests/example-maps.test.mjs` tests those. */
const MADE = /^(?:places\/[^/]+\/[^/]+|examples\/[^/]+\/map)\/((scene|facts|street|about|road-facts|rails|lifts|sights|postboxes|gardens|christmas|signs|furniture|piers|solar|fences|power|stairs|footpaths)\.json|(models|near|interiors)\/.*)$|\.(bin|webp|jpe?g|png|glb|gif|ico|woff2?|pbf)$|(^|\/)package-lock\.json$/;

export const kindOf = (paths) => (paths.some((f) => APP.some((r) => r.test(f))) ? "app" : paths.length && paths.every((f) => SMALL.test(f)) && new Set(paths.map((f) => f.split("/").slice(0, 3).join("/"))).size === 1 ? "small" : "city");
const partsOf = (page) => Object.fromEntries(page.split(/^## /m).slice(1).map((p) => [p.slice(0, p.indexOf("\n")).trim(), p.slice(p.indexOf("\n")).trim()]));
const MISSING = "A part of .github/claude-review.md is missing", ALWAYS = "What always asks a person", SAID = "Answers that people gave";
/** The answers that people gave, when there are any, and after them what always asks a person, so that the rules have the last word. */
function asksPart(parts, said) {
  if (!parts[ALWAYS] || (said.length && !parts[SAID])) throw new Error(MISSING);
  return `${said.length ? `\n\n## ${SAID}\n\n${parts[SAID]}\n\n${said.join("\n")}` : ""}\n\n## ${ALWAYS}\n\n${parts[ALWAYS]}`;
}
/** The part for everyone and the part for this kind, and with `card` also the one about the card. `said` is what `peopleSaid` gives: null while RULES is off, and then nothing else goes along. */
export function rulesFor(kind, page, card = false, said = null) {
  const parts = partsOf(page);
  if (!parts.Everyone || !parts[MODELS[kind].rules] || (card && !parts["The card"])) throw new Error(MISSING);
  return `${parts.Everyone}\n\n## This pull request: ${MODELS[kind].rules}\n\n${parts[MODELS[kind].rules]}${said ? asksPart(parts, said) : ""}${card ? `\n\n## The card\n\n${parts["The card"]}` : ""}`;
}
/** The second read gets the same rules as the first, a part of its own after them, and always what asks a person. */
export function secondRules(page, said = null) {
  const parts = partsOf(page);
  if (!parts["The second read"]) throw new Error(MISSING);
  return `${rulesFor("app", page)}\n\n## The second read\n\n${parts["The second read"]}${asksPart(parts, said ?? [])}`;
}
/** The names are read by a part of their own, and by nothing else. */
export function namesRules(page) {
  const { Names } = partsOf(page);
  if (!Names) throw new Error(MISSING);
  return Names;
}
const rulesPage = () => readFileSync(join(fileURLToPath(import.meta.url), "../../../.github/claude-review.md"), "utf8");
/** Asks GitHub about the repository with its GraphQL, and gives the repository back. */
async function asks(inside) {
  const [owner, name] = REPO.split("/");
  return JSON.parse(await must("gh", ["api", "graphql", "-f", `query={ repository(owner: "${owner}", name: "${name}") { ${inside} } }`])).data.repository;
}
/** While the repository variable RULES is `on`, what people who can merge everything saved as fine, newest first. Each is a JSON string, so that none looks like a heading or ends the list. None when it can't be read, and null while RULES is off. */
export async function peopleSaid({ asks, reviewing }, on = process.env.RULES) {
  if (on !== "on") return null;
  try {
    const shown = async (inside) => { const repository = await asks(inside); if (!repository?.object) throw new Error("GitHub doesn't show the rules"); return repository; };
    return (await readRules(shown, mergersOf(await reviewing()))).known.slice(0, 50).map((k) => JSON.stringify(k.words));
  } catch (e) { console.log(`Without the answers that people gave: ${e.message}`); return []; }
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
/** The code that git gives to an empty file. */
const EMPTY = "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391";
/** Whether GitHub left out what is in a file. In a large pull request it says "0 changes" for the last files, new ones too, so that number proves nothing. For one that was deleted it does. */
const leftOut = ({ patch, changes, status, sha }) => patch === undefined && sha !== EMPTY && (status !== "removed" || !!changes);
/** What Claude reads of a file, after a note of ours where it needs one. GitHub leaves out the changes of a large one, and then `whole` is the new version of all of it. Undefined when there is nothing to read. */
function shown(file) {
  const { filename, patch, whole } = file;
  if (!leftOut(file)) return theirs(patch ?? "");
  if (whole === undefined) return undefined;
  if (!filename.endsWith(".json")) return `(GitHub doesn't show what changed, so this is the whole new file)\n${theirs(whole)}`;
  try { return `(GitHub doesn't show what changed, so this is the whole new file, with long lists of numbers left out. Only our notes are in ⟦ ⟧)\n${theirs(shorter(whole))}`; } catch { return undefined; }
}
/** The pull request as text. `unread` lists the files that Claude should have seen and couldn't. */
export function textOf({ title, body, files }, most = MOST) {
  const made = files.filter((f) => MADE.test(f.filename)), unread = [];
  const names = (list) => theirs(list.map((f) => JSON.stringify(f)).join("\n").slice(0, 20_000));
  let text = `=== Title and description\n${theirs(JSON.stringify({ title, description: body ?? "" }))}`, room = most - text.length;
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
/**
 * The text of `textOf` in parts that Claude reads one by one: nothing is left out, and one part when it is short. A cut comes before a file, or else after a line, or inside a line that is too long.
 * Each later part begins with the title and description again, where they are short enough, and every line from the pull request keeps its "| ".
 */
export function inParts(text, most = PART) {
  if (text.length <= most) return [text];
  const START = "\n\n=== A file, ", first = text.indexOf(START), head = first > 0 && first < most / 4 ? text.slice(0, first) : "", parts = [];
  let left = text, before = "";
  while (left.length) {
    const room = most - before.length;
    let at = left.length;
    if (at > room) {
      at = left.lastIndexOf(START, room);
      if (at < room / 2) at = left.lastIndexOf("\n", room);
      if (at < room / 2) at = room - (/[\ud800-\udbff]/.test(left[room - 1]) ? 1 : 0);
    }
    parts.push(before + left.slice(0, at));
    const inside = left[at] !== "\n", file = left.startsWith(START, at) ? null : text.slice(0, text.length - left.length + at).split(START).at(-1).split("\n")[1];
    left = left.slice(at);
    before = `${head}${file ? `\n\n=== The rest of a file that began in the part before: its name, then what is in it\n${file.slice(0, 1000)}\n${inside ? "| " : ""}` : ""}`;
  }
  return parts.map((part, i) => `=== Part ${i + 1} of ${parts.length} of this pull request. The others are read by themselves, so nothing is missing because you don't see it here. Whoever reads your answer doesn't know about parts, so never mention them, or a file that you don't see\n${part}`);
}
/** One answer from those of all parts. The strictest one speaks for all, so it passes only when every part does, and its findings come first. */
export function together(answers) {
  if (answers.length === 1) return answers[0];
  const strict = ["stop", "unsure", "pass"], sorted = [...answers].sort((a, b) => strict.indexOf(a.verdict) - strict.indexOf(b.verdict)), [worst] = sorted;
  const does = answers.map((a) => a.card?.does).filter((d) => typeof d === "string").join(" ");
  return { ...worst, findings: sorted.flatMap((a) => a.findings), headline: answers[0].headline, ...(worst.card && { card: { ...worst.card, does } }) };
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
  properties: { ...SCHEMA.properties, card: { type: "object", additionalProperties: false, required: ["does", "glance", "question", "fact", "risk", "recommend", "why", "draft"], properties: { does: words("What changes when it goes in"), glance: words("The same for a glance on a phone: what changes, in plain words, in one line of at most 90 characters. Leave out what the title says already"), question: words("When your verdict is unsure, the one question that a person has to answer, in at most 120 characters, so that yes means Go. Empty otherwise"), fact: words("What the answer hangs on, as you read it, in one plain sentence of at most 140 characters. Empty without a question"), risk: words("What could go wrong"), recommend: { type: "string", enum: ["Go", "Not yet", "No"] }, why: words("Why you recommend that"), draft: words("A draft of a comment to the author, or nothing") } } },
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
/** What is true of every card: that Claude only reads, and that it reads in parts. Nobody can decide anything by it. */
const ALWAYS_SO = [/^I (?:could|can|ca|did|have)(?: ?not|n['’]t) (?:open|run|see|view|look|walk|visit|test|check|verif|measure|confirm)/i, /\b(?:this|the other|another|other) parts? of (?:the|this) (?:diff|change|pull request)|\bin (?:the other|another) part\b/i];
/** Claude's words without the sentences that are true of every card, or `none` when nothing else is left. */
export const telling = (text, none) => text.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((s) => !ALWAYS_SO.some((x) => x.test(s))).join(" ").trim() || none;
/**
 * What a person has to answer before this can go in, most important first, and what the first answer hangs on. Nothing when Claude passed or stopped it.
 * It never comes back empty for a doubt: without a question of its own, the first finding is what to decide about. `ask` is one that a script adds, such as `withHomes`.
 */
function openIn(answer, unread, line) {
  const { question, fact } = answer.card, doubt = answer.verdict === "unsure", asks = [];
  if (doubt && answer.ask) asks.push(answer.ask);
  if (doubt && line(question)) asks.push({ question, fact });
  if (unread.length) asks.push({ question: `Is what's in the ${unread.length === 1 ? "file" : `${unread.length} files`} that Claude couldn't read all right?`, fact: `Not read: ${unread.join(", ")}` });
  if (doubt && !asks.length) asks.push({ question: "Is it all right as it is?", fact: answer.findings[0]?.problem ?? answer.summary });
  return { questions: asks.map((a) => line(a.question)), fact: line(asks[0]?.fact, 160) };
}
/**
 * Claude's card for /dev/queue, at the end of its comment, where GitHub doesn't show it. Empty when a part is missing: a card never changes or stops a review.
 * It names the commit and the review it belongs to. What Claude found and couldn't read comes from the review, not from more questions.
 * Every line of Claude's starts with "Claude found" or "Claude couldn't read", so none can pass for one that the page adds from GitHub. The draft is for a person to send: nothing here does.
 */
export function cardIn(answer, { unread, sha, review, number }) {
  const c = answer.card ?? {}, cut = (v, most) => endsAt(String(v).trim(), most);
  if (!["does", "risk", "why"].every((k) => typeof c[k] === "string" && c[k].trim())) return "";
  const { questions, fact } = openIn({ ...answer, card: c }, unread, (v, most = 140) => (typeof v === "string" ? cut(v.replace(/\s+/g, " "), most) : ""));
  const stopped = answer.verdict === "stop", later = answer.verdict === "pass" ? ", for the author to correct now or later" : "";
  const card = {
    sha, review, summary: cut(c.does, 600),
    evidence: [...(unread.length ? [cut(`Claude couldn't read ${unread.join(", ")}`, 300)] : []), ...answer.findings.slice(0, 5).map((f) => cut(`Claude found in ${f.file}${later}: ${f.problem}`, 300))],
    questions, ...(fact && { fact }),
    risk: cut(telling(c.risk, "Claude saw none in the text."), 400), ...(typeof c.glance === "string" && c.glance.trim() && { glance: cut(c.glance.replace(/\s+/g, " "), 90) }),
    first: [stopped && "Go means that Claude is wrong here, so say why in a comment.", (stopped || unread.length) && `No train takes it, so a person merges it with npm run finish -- ${number}.`].filter(Boolean).join(" "),
    // It can't be for what it stopped or hasn't read in full.
    recommendation: c.recommend === "Go" && (stopped || unread.length) ? "" : c.recommend, why: cut(telling(c.why, c.why), 400), draft: typeof c.draft === "string" ? cut(c.draft, 800) : "",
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

const pathsOf = (files) => files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
/** Whether a second read is for a pull request with these `files`, which are all of them, or null: site or map code by somebody who can merge everything, and nothing that goes to a person anyway. A new place does, and here its new place.json says that it is one. */
export function secondFor(files, author, people) {
  const live = (id) => !files.some((f) => f.filename === `places/${id}/place.json` && /^(added|renamed|copied)$/i.test(f.status));
  const kinds = kindsOf(files && pathsOf(files), { author, people, live });
  return kinds.includes("code") && kinds.every((k) => /** @type {readonly string[]} */ (CHOICES).includes(k));
}
/** Whether a commit still needs its second read for the first review at `link`. `seen` is the newest `claude-second-read` on it: none, one for an older first review, or one that was cut off. */
const due = (seen, link, now = Date.now()) => !seen || seen.targetUrl !== link || (/^pending$/i.test(seen.state) && seen.description === READING && now - Date.parse(seen.createdAt) > 30 * 60_000);
/** The open pull requests that still need a second read, the longest since their first review passed first. `people` are those of "Who can merge". `secondRead` looks at each of them again. */
export function secondWaiting(pulls, people, now = Date.now()) {
  return pulls.flatMap((p) => {
    const contexts = p.commits.nodes[0]?.commit.status?.contexts ?? [], byJob = (context) => contexts.find((c) => c.context === context && c.creator?.login === "github-actions");
    const first = byJob(CONTEXT), listed = p.files?.nodes ?? [];
    const files = listed.length === p.files?.totalCount ? listed.map((f) => ({ filename: f.path, status: f.changeType })) : null;
    const needs = !p.isDraft && p.baseRefName === "main" && first?.state === "SUCCESS" && first.targetUrl?.startsWith(reviewUrl(p.number, "")) && due(byJob(SECOND_CONTEXT), first.targetUrl, now) && secondFor(files, p.author?.login, people);
    return needs ? [{ number: p.number, since: first.createdAt }] : [];
  }).sort((a, b) => a.since.localeCompare(b.since)).map((p) => p.number);
}
/** At most this many second reads in a round. */
const SECONDS = 10;
/** The job has 30 minutes, so no second read starts after 20. The next round does it. */
const tooLate = () => process.uptime() > 20 * 60;
/** Gives second reads in order, a few at once, until enough were given or it is too late. One that `read` passes over doesn't count. */
export async function inTurns(numbers, read, late = tooLate) {
  for (let i = 0, done = 0; i < numbers.length && done < SECONDS && !late();) {
    const some = numbers.slice(i, i + Math.min(TOGETHER, SECONDS - done));
    i += some.length;
    done += (await Promise.all(some.map(read))).filter(Boolean).length;
  }
}

/** The question about the open pull requests. With `second`, also what a second read is chosen by. */
export function openQuery(second = false) {
  const [owner, name] = REPO.split("/");
  return `query($after:String){repository(owner:"${owner}",name:"${name}"){pullRequests(first:50,after:$after,states:OPEN){pageInfo{hasNextPage endCursor} nodes{number isDraft createdAt ${second ? "baseRefName author{login} files(first:100){totalCount nodes{path changeType}} " : ""}timelineItems(last:1,itemTypes:READY_FOR_REVIEW_EVENT){nodes{... on ReadyForReviewEvent{createdAt}}} commits(last:1){nodes{commit{status{contexts{context state description createdAt${second ? " targetUrl creator{login}" : ""}}} checkSuites(first:1){nodes{createdAt}}}}}}}}}`;
}
async function allOpen(second = false) {
  const query = openQuery(second), pulls = [];
  for (let after = null; ;) {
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
  const tools = await github();
  // One that fails doesn't stop the others.
  const each = async (n, does) => { try { return await does(); } catch (e) { console.error(`#${n}: ${e.message}`); process.exitCode = 1; return true; } };
  const read = (n) => each(n, () => main(String(n), false, false, tools, false));
  for (let i = 0; i < Math.min(numbers.length, ROUND); i += TOGETHER) await Promise.all(numbers.slice(i, Math.min(i + TOGETHER, ROUND)).map(read));
  if (process.env.SECOND_READ !== "on") return;
  // Asked anew, so that this round's passes are among them, and also those from before the switch or from a second read that was cut off.
  const again = secondWaiting(await allOpen(true), mergersOf(await tools.reviewing()));
  console.log(again.length ? `To read again: ${again.map((n) => `#${n}`).join(" ")}` : "No second read is waiting");
  await inTurns(again, (n) => each(n, () => secondRead(n, tools)));
}

/** One question about a pull request: what Claude replied, and the words in it. */
async function question({ model, effort }, schema, rules, text, end) {
  const { default: Anthropic } = await import(process.env.ANTHROPIC_SDK ? pathToFileURL(process.env.ANTHROPIC_SDK).href : "@anthropic-ai/sdk");
  const stream = new Anthropic().beta.messages.stream({
    model, max_tokens: 32_000, thinking: { type: "adaptive" }, output_config: { effort, format: { type: "json_schema", schema } },
    system: [{ type: "text", text: rules, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `<pull_request>\n${text}\n</pull_request>\n\nReview the pull request above by your rules${end}` }],
  });
  const reply = await stream.finalMessage();
  console.log(`${reply.model}: ${reply.stop_reason}, ${JSON.stringify(reply.usage)}`);
  return { reply, said: reply.content.filter((b) => b.type === "text").map((b) => b.text).join("") };
}

export async function askClaude(kind, rules, text, card = false) {
  const { reply, said } = await question(MODELS[kind], schemaFor(kind, card), rules, text, ", and suggest a headline for its certificate as the answer's format says.");
  // Only for these two: with any other reason, such as a refusal, nothing that Claude wrote counts, as without cards.
  const answer = card && ["end_turn", "max_tokens"].includes(reply.stop_reason) ? answerIn(said) : null;
  if (answer) { if (!answer.card) console.log("The review is whole, but its card isn't, so there is no card"); return answer; }
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return JSON.parse(said);
}

/** The second read asks for the review alone, without a headline, a turn or a card. Only a finished, whole answer counts. */
export async function askSecond(rules, text) {
  const { headline: _, ...properties } = SCHEMA.properties;
  const { reply, said } = await question(SECOND, { ...SCHEMA, properties }, rules, text, ".");
  const answer = reply.stop_reason === "end_turn" ? answerIn(said) : null;
  if (!answer) throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return answer;
}

/** Asks one Claude about some of the names, and gives back their ids. Only a finished answer counts. */
async function askSome(who, rules, text) {
  const { reply, said } = await question(who, NAMES_SCHEMA, rules, text, ".");
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude gave no usable answer: ${reply.stop_reason}`);
  return JSON.parse(said).homes;
}
/** Asks about the names alone, a line for each: first about all of them, in parts, and then about those that seemed doubtful. */
export async function askNames(rules, lines, ask = askSome) {
  const written = (some) => theirs(some.map(({ line }) => line).join("\n")), parts = [];
  for (const one of lines) {
    if (!parts.length || parts.at(-1).room < one.line.length) parts.push({ room: NAMES_PART, lines: [] });
    parts.at(-1).lines.push(one); parts.at(-1).room -= one.line.length + 3;
  }
  const picked = new Set((await Promise.all(parts.map((p) => ask(NAMES.all, rules, written(p.lines))))).flat()), doubtful = lines.filter(({ id }) => picked.has(id));
  return doubtful.length ? ask(NAMES.doubtful, rules, written(doubtful)) : [];
}
/** What the new names of a place's homes and shops add to the review. Nothing unless the repository variable NAMES_READ is `on`. When they can't be read, that is a doubt too, so a person decides. */
export async function namesRead(files, { all = true, now, main, ask = askNames, rules = () => namesRules(rulesPage()), on = process.env.NAMES_READ }) {
  if (on !== "on" || !holdsNames(files)) return [];
  const doubt = (problem) => [{ file: "facts.json and street.json", problem, change: "A person has to read the new names, as \"Keep private homes out\" in AGENTS.md says." }];
  try {
    if (!all) return doubt("GitHub doesn't list all files, so Claude didn't read the names.");
    const { ids, lines, tooMany } = await newNames(files, { now, main });
    if (tooMany) return doubt("There are too many new names for Claude to read.");
    return ids.size ? homesFound(await ask(rules(), lines), ids) : [];
  } catch (e) {
    // Never the message of a JSON error, because it can quote the file, and so a name.
    console.error(`The names couldn't be read: ${e instanceof SyntaxError ? "a file isn't valid JSON" : e.message}`);
    return doubt("Claude couldn't read the new names.");
  }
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

/** Both answers of one review have the same link, so that auto-merge.mjs can tell them from another review's. */
const reviewUrl = (number, id) => `https://github.com/${REPO}/pull/${number}#review-${id}`;
/** The first review's pass of this very pull request, written by GitHub's own job. */
const passed = (s, number) => s?.state === "success" && s.creator?.login === "github-actions[bot]" && s.creator.id === 41898282 && !!s.target_url?.startsWith(reviewUrl(number, ""));
/** The pull request as `textOf` writes it, from what `filesOf` listed. */
async function textFor(pull, { files, all }, blob) {
  // As data only: the text is never run. A file that was deleted has nothing to read.
  for (const f of files) if (leftOut(f) && f.status !== "removed" && !MADE.test(f.filename)) f.whole = await blob(f.sha).catch(() => undefined);
  const { text, unread } = textOf({ title: pull.title, body: pull.body, files });
  if (!all) unread.push("more files than GitHub lists");
  return { text, unread };
}
/** How this script reads and writes GitHub. A round shares one, so that what people said is asked once. */
async function github() {
  const api = async (path, ...more) => JSON.parse(await must("gh", ["api", `repos/${REPO}/${path}`, ...more]));
  const token = process.env.GH_TOKEN || (await must("gh", ["auth", "token"])).trim(), read = (path, ...more) => readGitHub(path, { token, pages: more.includes("--paginate") });
  const reviewing = () => readGitHub("contents/docs/reviewing.md?ref=refs/heads/main", { raw: true, token });
  let said;
  const readMain = (path) => readGitHub(`contents/${path}?ref=refs/heads/main`, { raw: true, token });
  return { api, read, readMain, reviewing, blob: (sha) => readGitHub(`git/blobs/${sha}`, { raw: true, token }), said: () => (said ??= peopleSaid({ asks, reviewing })) };
}
const statusOn = (api, sha, context, url) => (state, description) => api(`statuses/${sha}`, "-X", "POST", "-f", `state=${state}`, "-f", `context=${context}`, "-f", `description=${description.slice(0, 140)}`, "-f", `target_url=${url}`);
const statusesOf = async (api, sha, context) => (await api(`commits/${sha}/statuses?per_page=100`)).filter((s) => s.context === context);
const findingsOf = (answer) => answer.findings.slice(0, 5).map((f) => `- **${plain(f.file)}:** ${plain(f.problem)} ${plain(f.change)}`).join("\n");
/** Changes the job's own comment that starts with `mark`, or writes it. */
async function comment(api, number, mark, body) {
  const old = (await api(`issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat().find((c) => c.user?.login === "github-actions[bot]" && c.body?.startsWith(mark));
  if (old) await api(`issues/comments/${old.id}`, "-X", "PATCH", "-f", `body=${body}`);
  else await api(`issues/${number}/comments`, "-X", "POST", "-f", `body=${body}`);
}

/**
 * A stronger Claude reads site and map code again, when the first review passed this very commit. `secondFor` says for which pull requests.
 * Only while the repository variable SECOND_READ is `on`. It reads everything itself, so that a later round can do it too, and anything missing, odd or unreadable
 * means no second read. `reviewing` reads "Who can merge" from main. Its answer is a check of its own, with the first one's link, so that a second read can't
 * pass for that of another review. Says whether it gave one.
 */
export async function secondRead(number, { api, read, blob, reviewing, said, ask = askSecond, late = tooLate, on = process.env.SECOND_READ }) {
  if (on !== "on" || late()) return false;
  const pull = await read(`pulls/${number}`), sha = pull.head.sha;
  if (pull.state !== "open" || pull.draft || pull.base?.ref !== "main") return false;
  const statuses = await api(`commits/${sha}/statuses?per_page=100`), first = statuses.find((s) => s.context === CONTEXT);
  if (!passed(first, number)) return false;
  const url = first.target_url, seen = statuses.find((s) => s.context === SECOND_CONTEXT && s.creator?.login === "github-actions[bot]");
  if (!due(seen && { targetUrl: seen.target_url, state: seen.state, description: seen.description, createdAt: seen.created_at }, url)) return false;
  let people;
  try { people = mergersOf(await reviewing()); } catch (e) { console.log(`#${number}: no second read, because "Who can merge" couldn't be read: ${e.message}`); return false; }
  const listed = await filesOf(pull, read);
  if (!secondFor(listed.all ? listed.files : null, pull.user?.login, people)) return false;
  const { text, unread } = await textFor(pull, listed, blob);
  const rules = secondRules(rulesPage(), await said()), status = statusOn(api, sha, SECOND_CONTEXT, url);
  // As with the first: an older answer stops counting before anything else.
  const mine = (await status("pending", READING)).id, last = async (id, nth = 0) => (await statusesOf(api, sha, SECOND_CONTEXT))[nth]?.id === id;
  const say = (state, says) => answerOnce({ status, last }, mine, state, says);
  const moved = async () => (await api(`pulls/${number}`)).head.sha !== sha;
  try {
    // What it couldn't read goes to a person without a question, which costs nothing, and isn't tried again.
    if (unread.length) { const { state, says } = resultOf({}, unread); await say(state, says); return true; }
    const answer = await ask(rules, text);
    if (await moved()) { await say("error", "There is a newer version"); return true; }
    if (!await last(mine)) return true;
    // A pass that still names something isn't "nothing found".
    const { state, says } = resultOf(answer.verdict === "pass" && answer.findings.length ? { verdict: "unsure" } : answer, []);
    await comment(api, number, SECOND_MARK, [SECOND_MARK, `**Second read: ${says}.** ${plain(answer.summary)}`, findingsOf(answer), `_A stronger AI read ${sha.slice(0, 7)} again. It can be wrong. If it is, say so here, and a person decides._`].filter(Boolean).join("\n\n"));
    // Asked right before a success: the first review still has to say yes, and nobody may have pushed.
    if (state === "success") {
      const [now] = await statusesOf(api, sha, CONTEXT);
      if (!passed(now, number) || now.target_url !== url) { await say("error", "The first review changed, so a person decides"); return true; }
      if (await moved()) { await say("error", "There is a newer version"); return true; }
    }
    await say(state, says);
    console.log(`#${number} second read: ${says}`);
    return true;
  } catch (e) {
    await say("error", "Claude couldn't review it, so a person decides");
    throw e;
  }
}

async function main(number, look, dry = false, tools, again = true) {
  if (!/^[1-9]\d{0,6}$/.test(number ?? "")) throw new Error(`${dry ? "A card is printed for one pull request only. " : ""}Say which pull request, such as 663`);
  tools ??= await github();
  const { api, read, readMain, blob, said } = tools;
  const pull = await read(`pulls/${number}`), sha = pull.head.sha;
  if (pull.state !== "open" || pull.draft) return console.log(`#${number} is ${pull.draft ? "a draft" : pull.state}, so there is nothing to review`);
  const id = randomUUID(), status = statusOn(api, sha, CONTEXT, reviewUrl(number, id));
  // An older answer stops counting before anything else, so nothing merges on it while Claude reads this version again.
  const mine = look || dry ? null : (await status("pending", READING)).id;
  /** Whether any other review of this version has said something since this one's `id`. */
  const last = async (id, nth = 0) => (await statusesOf(api, sha, CONTEXT))[nth]?.id === id;
  const say = (state, says) => answerOnce({ status, last }, mine, state, says);
  const listed = await filesOf(pull, read), { files } = listed, { text, unread } = await textFor(pull, listed, blob);
  const kind = kindOf(pathsOf(files)), card = dry || process.env.DECISION_CARDS === "on", rules = rulesFor(kind, rulesPage(), card, await said());
  if (look) return console.log(JSON.stringify({ number: pull.number, kind, model: MODELS[kind].model, files: files.length, characters: rules.length + text.length, parts: inParts(text).length, unread }));
  const onMain = (path) => readMain(path).catch((e) => { if (/ answered 404 /.test(e.message)) return null; throw e; });
  let answer, seen;
  try {
    const [reviewed, homes, map] = await Promise.all([Promise.all(inParts(text).map((part) => askClaude(kind, rules, part, card))).then(together), namesRead(files, { all: listed.all, now: (f) => blob(f.sha), main: onMain }), mapRead(number, sha, files, listed.all)]);
    seen = map;
    answer = withMap(withHomes(reviewed, homes), map);
  } catch (e) {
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
  // The headline is hidden, for the certificate, which checks it again with what the merged pull request shows. Claude's card stays last.
  const body = [MARK, headline && headlineMark(headline), `**${says}.** ${plain(answer.summary)}`, findingsOf(answer), seen.notes.length && `**For the reviewer:**\n${seen.notes.map((n) => `- ${plain(n)}`).join("\n")}`, order.line, "_Written by an AI, which can be wrong. If it is, say so here, and a person decides._", hidden].filter(Boolean).join("\n\n");
  // Also when all is well, so everybody sees that Claude was here (William, December 27, 2026). A newer version changes the same comment, which sends no new email.
  await comment(api, number, MARK, body);
  if (!await say(state, says)) return console.log("Another review of this version started later, so this answer doesn't count");
  await setLabel(order.label, pull.labels.map((l) => l.name), api, number);
  console.log(`#${number} ${kind}: ${says}${order.label ? `, ${order.label}` : ""}`);
  // A round gives the second reads after all of its first reviews. See `everyNew`.
  if (again) await secondRead(number, tools);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const look = process.argv.includes("--look"), dry = process.argv.includes("--card") || process.env.ONLY_CARD === "true";
  await (process.argv.includes("--new") && !dry ? everyNew(look) : main(process.argv[2], look, dry));
}
