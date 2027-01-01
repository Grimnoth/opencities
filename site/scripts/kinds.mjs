// Which kinds of pull requests land by themselves, and which ask a person. People who can merge everything choose that on /dev/queue. run-train.mjs and claude-review.mjs use it while the repository variable RULES is on, and the site shows it.
// It is only words and lists: nothing here asks GitHub, git or the computer, so that a web server can run it too. Whatever is missing, odd or new asks a person.

/** Where the rules are kept: as statuses on the very first commit, which every version of main has. Nobody can edit or delete a status, and each one says who made it and when. The newest of a context counts, and `rulesOf` says whose. */
export const RULES_AT = "f2a0243e5700c4959fc96e01f9196a80592254c7", RULES_URL = "https://opencities.dev/dev/queue/rules";
/** The kinds that somebody can choose about, in the order of the page. Small changes land by themselves until somebody says otherwise, and all others ask until then. */
export const CHOICES = /** @type {const} */ (["small", "words", "tests", "models", "map", "code"]);
/** The kinds that always ask. `new` is a place that isn't on the map yet, `others` is a guide, a test or code by somebody who can't merge everything, and `always` is everything else. */
export const FIXED = /** @type {const} */ (["new", "others", "always"]);
/** @typedef {typeof CHOICES[number]} Choice */
/** @typedef {Choice | typeof FIXED[number]} Kind */
/** A kind before anybody asked who the author is. A guide only counts as `words` by somebody who can merge everything, so until then it has a name of its own.
 *  @typedef {Kind | "guides"} FileKind */

const PLACE = /^places\/([a-z]{2}\/[a-z0-9-]+)\/(.+)$/;
const SMALL = /^(?:(?:buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
const MODELS = /^(?:models\/[a-z0-9-]+\.json|near\/[a-z0-9-]+\.bin|interiors\/[a-z0-9-]+\.(?:json|glb))$/;
const MAP = /^(?:(?:place|scene|facts|street|furniture|signs|road-facts|about|border|sights|sites|christmas|rails|gardens|style|lights)\.json|trees\.bin|lights-[a-z]+(?:-small)?\.webp|(?:near|mid|far|beyond)(?:-small)?\.webp|preview(?:-small\.webp|\.jpg))$/;
const GUIDES = /^(?:(?:README|BUILDING|STYLE)\.md|docs\/(?:[a-z0-9-]+\/)*[A-Za-z0-9.-]+\.md)$/;
const WORDS = /^site\/src\/i18n\/[a-z-]+\.json$/;
const TESTS = /^(?:(?:site|packages\/opencities)\/tests\/[a-z0-9-]+\.test\.mjs|site\/scripts\/art\/[a-z0-9./-]+\.(?:mjs|json))$/;
const CODE = /^(?:site\/src\/(?:app|components|lib)|packages\/opencities\/src\/(?:engine|builder|plants))\/[a-z0-9./[\]_-]+\.(?:ts|tsx|mjs|css)$/i;
/** What always asks among those: whatever decides what lands, signs people in, keeps or counts something about visitors, holds a secret, costs money or draws the map. A file that reads the computer's settings asks too, which `textAsks` finds. */
const DECIDES = [
  /^docs\/(?:reviewing|decision-cards|shared-map)\.md$/,
  /^site\/tests\/(?:alone|auto-merge|buildings-lane|by-rule|claude-review|clearing|decide|kinds|merged|place-words|release|review-tools|rules|second-read|sign-in|take-back|train)\.test\.mjs$/,
  /^site\/src\/app\/(?:api|dev|privacy|\[place\]\/(?:dev|privacy))\//,
  /^site\/src\/components\/(?:account|dev|review|rules|submit|swipe)\.tsx$/,
  /^site\/src\/lib\/(?:analytics|ask|daily|dashboard|database|decide|decided|decisions|dev|dev-page|explorers|firestore|github|invite|limits|live|mail|mcp|mcp-count|metrics|more|queue|report|reports|rule-desk|rules|sign-in|wish-desk|wishes)\.ts$/,
  // What the jobs with a key to main or to Claude run too. The tests follow their imports.
  /^(?:site\/src\/lib\/(?:brand|countries|language|pull|titled)\.ts|packages\/opencities\/src\/builder\/languages\.mjs)$/,
];
// What draws the map in every city. A mistake there slows all of them down, and nothing here can tell whether we timed the change ourselves.
const ALWAYS = [...DECIDES, /^packages\/opencities\/src\/engine\//];
/** Whether a file helps to decide what lands and who may land it, or signs people in. The jobs and scripts, their tests and settings, every page in docs, and our skills count too, so a person reads such a file again whenever `main` changed it. Drawing scripts don't. */
export const decides = (path) => odd(path) || /^\.|^docs\/|^CONTRIBUTING\.md$|^site\/(?:scripts\/(?!art\/)|tests\/)|(?:^|\/)(?:package(?:-lock)?|tsconfig)\.json$|^[^/]*\.config\.\w+$|^site\/[^/]*$/.test(path) || DECIDES.some((x) => x.test(path));
const odd = (path) => path.split("/").some((part) => part === "" || part === "." || part === "..");

/** The kind of one file. Only its path counts, never what the pull request says about itself.
 *  @returns {FileKind} */
function kindOfFile(path, live) {
  if (odd(path)) return "always";
  const place = PLACE.exec(path);
  if (place) return !live(place[1]) ? "new" : SMALL.test(place[2]) ? "small" : MODELS.test(place[2]) ? "models" : MAP.test(place[2]) ? "map" : "always";
  if (ALWAYS.some((x) => x.test(path))) return "always";
  return WORDS.test(path) ? "words" : GUIDES.test(path) ? "guides" : TESTS.test(path) ? "tests" : CODE.test(path) ? "code" : "always";
}
/** What a pull request's files are, whoever its author is. The site's lists keep this, because they don't know who can merge. `whole` says that these are all its files and that each was only added or changed.
 *  @param {string[]} files @param {boolean} whole @param {(id: string) => boolean} [live] @returns {FileKind[]} */
export function kindsIf(files, whole, live = () => true) {
  if (!whole || !files.length) return ["always"];
  const all = new Set(files.map((f) => kindOfFile(f, live)));
  // Each place is somebody's own work, so one that changes two isn't only what its files are.
  if (new Set(files.flatMap((f) => PLACE.exec(f)?.[1] ?? [])).size > 1) all.add("always");
  return [...all];
}
/** What people run on their own computers, or follow there, such as the commands in a guide. It lands by itself only when its author can merge everything. */
const TRUSTED = ["guides", "tests", "code"];
/** Every kind that a pull request is, in the order above, now that its author is known. Nothing else looks at the author, so the merge trains and the site's lists can't disagree about one.
 *  @param {FileKind[]} kinds @param {string | null | undefined} author @param {Map<string, string>} people those of "Who can merge" @returns {Kind[]} */
export function byAuthor(kinds, author, people) {
  const mine = !!author && people.get(author.toLowerCase()) === "all", all = new Set(kinds.map((k) => (!mine && TRUSTED.includes(k) ? "others" : k === "guides" ? "words" : k)));
  return [...CHOICES, ...FIXED].filter((k) => all.has(k));
}
/** The kinds of a pull request. `files` are all its paths, or null when they aren't all known, and `live` says whether main has a place.
 *  @param {string[] | null} files
 *  @param {{ author: string | null | undefined, people: Map<string, string>, live: (id: string) => boolean }} about
 *  @returns {Kind[]} */
export const kindsOf = (files, { author, people, live }) => byAuthor(kindsIf(files ?? [], !!files, live), author, people);

/** What Claude reads before it goes in: buildings, detailed models, and the map and facts of one place that is already live (William, January 1, 2027). Everything else has a person who decides, so reading it too would only cost money. */
const READ = ["small", "models", "map"];
/** Whether Claude reads a pull request of these kinds. Also one whose kind somebody chose to let land by itself, so that nothing ever does unread. */
export const claudeReads = (kinds, rules = null) => kinds.length > 0 && kinds.every((k) => READ.includes(k) || !!rules?.kinds[k]?.on);
/** The same from the files alone, for whoever asks whether a person's Go has to wait for Claude. `files` are all paths, also old names, or null when they aren't all known, and `places` those on main. Without `places` every one counts as live, so that Claude is asked for.
 *  @param {string[] | null | undefined} files @param {string[]} places */
export const waitsForClaude = (files, places) => claudeReads(kindsIf(files ?? [], !!files, (id) => !places.length || places.includes(id)));

/** The context of a rule about a kind, and what its status has to say, word for word. */
export const ruleContext = (kind) => `rule/${kind}`;
export const ruleWords = (kind, on, login) => `${kind}: ${on ? "lands by itself" : "asks a person"}, says ${login}`;
/** The context of a sentence that Claude knows from then on. It has the number of the pull request that the question came from, so each has at most one. */
export const knownContext = (number) => `known/${number}`;
/** The context that keeps one pull request from landing by itself, whatever its kind, until somebody gives it a Go. */
export const firstContext = (number) => `first/${number}`;
export const firstWords = (number, on, login) => `#${number}: ${on ? "ask me first" : "as its kind"}, says ${login}`;
/** The most that GitHub keeps of a status's words. */
export const LONGEST = 140;
/** A sentence as it can be kept, or null. */
export const sentenceOf = (words) => { const s = typeof words === "string" ? words.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim() : ""; return s.length >= 10 && s.length <= LONGEST ? s : null; };

/** @typedef {{ context?: string, state?: string, description?: string | null, targetUrl?: string | null, createdAt?: string, creator?: { login?: string, __typename?: string } | null }} Status */
/** @typedef {{ on: boolean, by: string | null, at: number | null }} Rule */
/** @typedef {{ kinds: Record<Choice, Rule>, known: { number: number, words: string, by: string, at: number }[], first: number[] }} Rules */
/** What the statuses of that commit say. GitHub takes one from anybody who can write to the repository, also without our page, so `people`, from "Who can merge", decides which count: only somebody who can merge everything lets a kind or a held pull request land by itself, or tells Claude something. Anybody may make more of them ask. Without those people nobody can tell, so all of them ask. Only a person's count. One by a program, or with other words, turns its rule off, also for small changes, because it could hide what somebody chose. For GitHub "Rule/Small" and "rule/small" are the same context, so the later one hides the other.
 *  @param {Status[] | null | undefined} statuses @param {Map<string, string> | null | undefined} people
 *  @returns {Rules} */
export function rulesOf(statuses, people) {
  if (!people?.size) statuses = null;
  const trusted = (who) => people?.get(who?.toLowerCase()) === "all";
  const by = (s) => (s.creator?.__typename === "User" && s.creator.login && s.targetUrl === RULES_URL && Number.isFinite(Date.parse(s.createdAt ?? "")) ? s.creator.login : null);
  const kinds = /** @type {Record<Choice, Rule>} */ ({});
  for (const kind of CHOICES) {
    const all = (statuses ?? []).filter((s) => s.context?.toLowerCase() === ruleContext(kind)), [s] = all, who = s && by(s), says = (on) => !!who && (!on || trusted(who)) && s.description === ruleWords(kind, on, who);
    kinds[kind] = !statuses ? { on: false, by: null, at: null } : !all.length ? { on: kind === "small", by: null, at: null }
      : { on: all.length === 1 && s.state === "SUCCESS" && says(true), by: says(true) || says(false) ? who : null, at: who ? Date.parse(s.createdAt ?? "") : null };
  }
  const known = (statuses ?? []).flatMap((s) => {
    const number = /^known\/([1-9]\d{0,8})$/.exec(s.context ?? "")?.[1], who = by(s), words = sentenceOf(s.description);
    return number && who && trusted(who) && words && words === s.description && s.state === "SUCCESS" ? [{ number: Number(number), words, by: who, at: Date.parse(s.createdAt ?? "") }] : [];
  });
  // Here too whatever isn't plainly over goes on.
  const first = (statuses ?? []).flatMap((s) => { const number = Number(/^first\/([1-9]\d{0,8})$/i.exec(s.context ?? "")?.[1]), who = by(s); return number && !(who && trusted(who) && s.state === "FAILURE" && s.description === firstWords(number, false, who)) ? [number] : []; });
  return { kinds, known: known.sort((a, b) => b.at - a.at), first };
}

/** @typedef {{ number: number, kinds: Kind[], at: number }} TakenBack */
/** The change that made a kind ask again, or null: one that landed after somebody chose, and was taken back. Choosing again starts anew. Small changes have William's own limit, two among the last ten.
 *  @param {Choice} kind @param {Rule} rule @param {TakenBack[]} back */
export const brakeOf = (kind, rule, back) => (kind === "small" || !rule.on ? null : back.find((b) => b.kinds.includes(kind) && !(b.at < (rule.at ?? 0))) ?? null);

const WHY = { new: "it adds a place", others: "it changes a guide, a test or code, and its author can't merge everything", always: "it changes something that always asks a person" };
const NAMES = { small: "small changes", words: "guides and words", tests: "tests and drawing scripts", models: "detailed 3D models", map: "a place's map and facts", code: "site and map code" };
/** Why pull request `number` asks a person, or null when somebody chose that every one of its kinds lands by itself. Code also needs a second read, which readPull in auto-merge.mjs asks about.
 *  @param {number} number @param {Kind[]} kinds @param {Rules | null} rules @param {TakenBack[] | null} back what was taken back, or null when nobody could tell
 *  @returns {string | null} */
export function asks(number, kinds, rules, back) {
  if (!kinds.length || !rules || !back) return "nobody could read the rules";
  if (rules.first.includes(number)) return "somebody wants to be asked about it first";
  for (const kind of kinds) {
    if (!(kind in NAMES)) return WHY[kind] ?? WHY.always;
    const choice = /** @type {Choice} */ (kind), rule = rules.kinds[choice], brake = brakeOf(choice, rule, back);
    if (!rule?.on) return `${NAMES[kind]} ask a person`;
    if (brake) return `${NAMES[kind]} ask a person again, because #${brake.number} was taken back`;
  }
  return null;
}

/** Every way that this code has to get at the computer's settings, where the keys are. A comment that only looks like one asks too. */
const SETTINGS = /\bprocess\b[^\n;]{0,12}\benv\b|\benv\b[^;]{0,200}=\s*(?:\w+\s*\.\s*)?process\b|["'`](?:node:)?process["'`]|\bimport\.meta\.env\b/;
/** Why what is inside a file asks a person although its kind doesn't, or null. The site's prompts are there because people paste them into a coding agent. `before` is its text on main, or null for a new file. */
export function textAsks(path, text, before) {
  if (CODE.test(path) || TESTS.test(path)) return [text, before ?? ""].some((t) => SETTINGS.test(t)) ? `${path} reads the computer's settings` : null;
  if (!/^site\/src\/i18n\//.test(path)) return null;
  try {
    const now = JSON.parse(text), old = JSON.parse(before ?? "{}"), key = [...new Set([...Object.keys(now), ...Object.keys(old)])].find((k) => /^(?:privacy|account|dev|prompt)/.test(k) && JSON.stringify(now[k]) !== JSON.stringify(old[k]));
    return key ? `${path} changes what the site says ${key.startsWith("privacy") ? "about privacy" : key.startsWith("account") ? "about signing in" : key.startsWith("prompt") ? "to coding agents" : "about decisions"}` : null;
  } catch { return `${path} can't be read`; }
}

/** What GitHub has to say about that commit for `rulesOf`. */
const RULE = "context state description targetUrl createdAt creator { __typename login }";
/** The rules as GitHub has them now. `asks` asks it about the repository. No answer means that every kind asks.
 *  @param {(inside: string) => Promise<any>} asks @param {Map<string, string>} people @returns {Promise<Rules>} */
export async function readRules(asks, people) {
  const { object } = await asks(`object(oid: "${RULES_AT}") { ... on Commit { oid status { contexts { ${RULE} } } } }`);
  return rulesOf(object?.oid === RULES_AT ? object.status?.contexts ?? [] : null, people);
}
/** Everything that was ever taken back, with its kinds as if its author could merge everything and its place were on the map, because either may have changed since. One with files that GitHub doesn't list all counts for every kind.
 *  @param {(inside: string) => Promise<any>} asks @returns {Promise<TakenBack[]>} */
export async function readTakenBack(asks) {
  const back = /** @type {TakenBack[]} */ ([]);
  for (let after = "null"; after;) {
    const { pullRequests: p } = await asks(`pullRequests(first: 100, after: ${after}, states: MERGED, labels: ["taken-back"]) { nodes { number mergedAt files(first: 100) { totalCount nodes { path } } } pageInfo { hasNextPage endCursor } }`);
    for (const n of p.nodes) back.push({ number: n.number, at: Date.parse(n.mergedAt), kinds: n.files?.nodes?.length && n.files.nodes.length === n.files.totalCount ? byAuthor(kindsIf(n.files.nodes.map((f) => f.path), true), "x", new Map([["x", "all"]])) : [...CHOICES] });
    after = p.pageInfo.hasNextPage ? JSON.stringify(p.pageInfo.endCursor) : null;
  }
  return back;
}
