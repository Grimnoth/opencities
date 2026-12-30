// Takes what a maintainer copied on /dev/queue, and clears exactly the commits they said Go to for the next merge train.
//   npm run decided -- decisions.json        only says what it would do
//   npm run decided -- decisions.json --go NUMBER@COMMIT   clears exactly that one, and --go can come more than once: it comments whose Go it was, looks again, and runs npm run finish -- NUMBER --train --at COMMIT
// It decides nothing about what may land: it asks the rules in auto-merge.mjs, and finish.mjs asks them again. docs/decision-cards.md says what it leaves to a person.
import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { claudeCardOf, clean, newestCard, trustedOf } from "../src/lib/decisions.ts";
import { MARK, ask, clearWords, mayClear, mergersOf, pullUrl, ranOn, readPull, still } from "./auto-merge.mjs";
import { UNSURE } from "./claude-review.mjs";
import { REPO, handedOver, mainRemote, must, run } from "./pull-request.mjs";
import { changes, sinceRead } from "./train.mjs";

const FORMAT = "opencities-decisions/1", isSha = (v) => typeof v === "string" && /^[0-9a-f]{40}$/.test(v), MOST = 100, BYTES = 1_000_000, same = (a, b) => a?.toLowerCase() === b?.toLowerCase();

/** The decisions in the copied text, and when the board was read. The board always copies them whole, so one odd entry refuses them all.
 *  Nothing under `shown` is given on, and neither is `by`: anybody can write both. How many questions it has only ever stops a Go. `now` is GitHub's time, because GitHub also dates what people say. */
export function decisionsIn(text, now) {
  const no = (why) => { throw new Error(`This isn't what the page copies: ${why}. Nothing was done.`); }, plain = (o) => o && typeof o === "object" && !Array.isArray(o);
  if (!Number.isFinite(now)) throw new Error("GitHub didn't say what time it is, so nothing was done. Try again in a moment.");
  let all;
  try { all = JSON.parse(text); } catch { no("it isn't JSON"); }
  if (!plain(all) || all.format !== FORMAT) no(`its format isn't ${FORMAT}`);
  if (all.repo !== REPO) no(`it isn't about ${REPO}`);
  const read = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(all.read) ? Date.parse(all.read) : NaN;
  if (Number.isNaN(read)) no("it doesn't say when the board was read");
  // A time to come would hide what somebody says until then.
  if (!(read <= now)) no("it says that the board was read at a time that is still to come");
  if (!Array.isArray(all.decisions) || all.decisions.length > MOST) no(`it has no list of at most ${MOST} decisions`);
  const seen = new Set();
  const decisions = all.decisions.map((d, i) => {
    const ok = plain(d) && Number.isSafeInteger(d.number) && d.number > 0 && d.id === `pr-${d.number}` && d.url === pullUrl(d.number) && isSha(d.sha) && isSha(d.head)
      && typeof d.stale === "boolean" && (d.card === null || typeof d.card === "string") && typeof d.choice === "string" && (d.note === null || typeof d.note === "string")
      && Array.isArray(d.shown?.questions) && Array.isArray(d.settled) && d.settled.every((n) => Number.isSafeInteger(n) && n >= 1 && n <= d.shown.questions.length);
    if (!ok) no(`decision ${i + 1} is incomplete or odd`);
    if (seen.has(d.number)) no(`#${d.number} is in it twice`);
    seen.add(d.number);
    return { number: d.number, sha: d.sha, head: d.head, stale: d.stale, card: d.card, choice: d.choice, note: d.note, open: d.shown.questions.length - new Set(d.settled).size };
  });
  // GitHub's times have no part of a second, so whatever was said in the same second counts as later.
  return { read: Math.floor(read / 1000) * 1000, decisions };
}

/** The decisions that `--go` names, each as NUMBER@COMMIT, as somebody saw them in a run without it. A commit that isn't a plain Go in the file refuses them all, and nothing that isn't named can come in. */
export function chosen(decisions, names) {
  const no = (why) => { throw new Error(`${why}. Nothing was done.`); }, picked = names.map((name) => {
    const [, number, sha] = /^#?(\d+)@([0-9a-f]{40})$/.exec(name) ?? [], d = decisions.find((x) => String(x.number) === number);
    if (!number) no(`Name each one with its whole commit, as the run without --go shows: --go NUMBER@COMMIT, and not ${JSON.stringify(clean(name, 80))}`);
    if (d?.sha !== sha) no(`The file has no decision about #${number} at ${sha}`);
    const why = notGo(d);
    return why ? no(`#${number} can't be cleared: ${why}`) : d;
  });
  return decisions.filter((d) => picked.includes(d));
}

/** Why a decision isn't a plain Go to one commit, or null. */
export function notGo({ sha, head, stale, choice, note, open }) {
  if (note?.trim()) return "it has a note, which can change what the choice means. Read it, then do this one by hand";
  if (choice === "Not yet" || choice === "No") return `the choice is ${choice}`;
  if (choice !== "Go") return "the choice isn't a plain Go. Read it on its card, then do this one by hand";
  if (open) return `${open === 1 ? "a question on its card is" : `${open} questions on its card are`} still open. Settle that first, then tick it on the page and copy again`;
  return stale || sha !== head ? "its card was about an older commit. It needs a new card and a new decision" : null;
}

/** What GitHub says, as if `mark` were on the commit, and without the comments that `skip` names. A mark that somebody took back stays as it is. */
const asIf = (asks, mark, skip) => async (...question) => {
  const said = await asks(...question), pr = said.pullRequest, commit = pr?.commits?.nodes[0]?.commit;
  if (!commit || (commit.status?.context && commit.status.context.state !== "SUCCESS")) return said;
  const nodes = pr.comments?.nodes.filter((c) => !skip(c));
  return { ...said, pullRequest: { ...pr, ...(nodes && { comments: { totalCount: pr.comments.totalCount - pr.comments.nodes.length + nodes.length, nodes } }), commits: { ...pr.commits, nodes: [{ commit: { ...commit, status: { context: mark } } }] } } };
};
/** The board reads the last 30 comments too, so both see the same card. */
const ABOUT = `number state headRefOid author { login } assignees(first: 20) { nodes { login } } comments(last: 30) { nodes { id body url createdAt updatedAt lastEditedAt authorAssociation author { __typename login } editor { __typename login } } }
  commits(last: 1) { nodes { commit { oid status { claude: context(name: "claude-review") { state description targetUrl creator { __typename login } } } } } }`;

/** The comment that says on the pull request whose Go it was, before the mark, as the `land` skill asks. Everything in it was checked right before. */
export const wordsOf = ({ number, sha }, { me, read, unsure }) => `${me} said Go to commit ${sha} in the review queue, /dev/queue, as it was at ${new Date(read).toISOString()}. So this commit is being cleared for the next merge train.

- It is the newest commit, it joins \`main\` without conflicts, and it isn't on hold
- The change was read, joined with \`main\`, after \`npm run review -- ${number} --train\`
- The checks \`places\`, \`tests\` and \`build\` ran on it and passed
- ${unsure ? `Claude read it all and wasn't sure. ${me} says in a comment here why it may go in` : "Claude's review passed"}
- No maintainer wrote anything else since the board was read

Posted by \`npm run decided\`, with the login of ${me}. A new commit or another comment from a maintainer stops it, and so does \`npm run finish -- ${number} --not\`.`;

/** What becomes of a plain Go now: `clear` it, `read` it first, `leave` it to a person, or nothing because it is `done`. It only asks. `said` is for after our own comment, which then has to be there, and `marked` for after the mark, which then has to count.
 *  @param {{ number: number, sha: string, card: string | null }} decision
 *  @param {{ read: number, me: string, main: string, page: string, cwd: string, joined: (number: number, sha: string) => Promise<{ mode: string, path: string }[] | null>, asks?: any, ran?: typeof ranOn, reviewed?: (number: number, sha: string) => any, since?: typeof sinceRead, quick?: boolean, said?: boolean, marked?: boolean }} where
 *  @returns {Promise<{ what: string, why: string | null, say?: string, said?: string | null }>} */
export async function look({ number, sha, card: decided }, { read, me, main, page, cwd, joined, asks = ask, ran = ranOn, reviewed = (n, s) => handedOver(join(cwd, ".cache/review", String(n)), n, s, true), since = sinceRead, quick = false, said = false, marked = false }) {
  const { pullRequest: pr } = await asks(`pullRequest(number: ${number}) { ${ABOUT} }`), claude = pr.commits.nodes[0]?.commit.status?.claude, again = `npm run review -- ${number} --train`;
  const as = (what, why) => ({ what, why }), leave = (why) => as("leave", why);
  if (pr.state === "MERGED") return as("done", "it is merged already");
  if (pr.state !== "OPEN") return leave("it isn't open");
  if (pr.headRefOid !== sha) return leave("it has a newer commit than the one you decided on");
  const changed = await joined(number, sha), people = mergersOf(page);
  if (!changed) return leave("it doesn't join main cleanly");
  if (changed.some((c) => c.path.startsWith(".github/"))) return leave("it changes .github, and trains never take that. Merge it by hand");
  /** The train's own answer about this commit. */
  const train = async (question) => {
    let cleared = false;
    const why = await still({ number, sha }, changed, async (n, files) => { const now = await readPull(n, { quick, trains: true, table: async () => people, changed: files, main, cwd, since, asks: question }); cleared = !!now.cleared; return now; });
    return { why, cleared };
  };
  const real = await train(asks);
  if (marked && real.why) return leave(real.why);
  if (!marked && !real.why) return as("done", real.cleared ? "it is cleared already, and the next train takes it" : "it needs no clearing: the next train takes it by itself");
  if (!mayClear(people, me, pr.author?.login, changed.map((c) => c.path))) return leave(`${me} can't clear it: see "Who can merge" in docs/reviewing.md`);
  const others = pr.assignees.nodes.map((a) => a.login);
  if (others.length && !others.some((o) => same(o, me))) return leave(`it is assigned to ${others.join(" and ")}. Ask them first`);
  // The card can have changed after the board was read, and the copied text doesn't hold what the card says has to happen first.
  const comments = pr.comments.nodes, card = newestCard(comments, trustedOf(page), number);
  // A card by Claude is nobody's word, so a Go on it isn't a Go on a maintainer's card. GitHub says whose it is, not the file.
  if (!card && decided && claudeCardOf({ ...pr, commits: { nodes: pr.commits.nodes.map((n) => ({ commit: { ...n.commit, status: { context: claude ?? null } } })) } })?.url === decided) return leave("Claude wrote its card, and no maintainer has checked that. Read the change, then clear it by hand, or post a card of your own and decide again");
  if ((card?.url ?? null) !== decided || (card && !(Date.parse(card.at) < read))) return leave("its card isn't the one you decided on any more. Look at the page again");
  // The file says so too, but only GitHub can be believed.
  if (card && card.sha !== sha) return leave("its card is about another commit. It needs a new card and a new decision");
  if (card && !card.options.includes("Go")) return leave("its card has no plain Go. Read its choices, then do this one by hand");
  if (card?.first) return leave("its card names something that has to happen first. Once that is done, clear it by hand, or change the card and decide again");
  // Where Claude isn't sure, whoever clears it says why before. That comment has a fixed start, so no other word of theirs passes for it, such as one that takes the Go back.
  const unsure = claude?.state === "PENDING" && claude.description === UNSURE;
  const whys = unsure ? comments.filter((c) => same(c.author?.login, me) && (!c.editor || same(c.editor.login, me)) && c.body.startsWith(`Clearing ${sha}: `) && /\p{L}/u.test(c.body.slice(51))) : [];
  const say = wordsOf({ number, sha }, { me, read, unsure }), ours = comments.filter((c) => same(c.author?.login, me) && !c.lastEditedAt && c.body.replace(/\r/g, "").trim() === say);
  if (said && !ours.length) return leave("the comment that says whose Go it was is gone or changed");
  const known = (c) => [...whys, ...ours].some((w) => !!w.id && w.id === c.id && (w.lastEditedAt ?? null) === (c.lastEditedAt ?? null));
  // Dated when the board was read: whatever anybody said after that stops it, as it does after a real clearing.
  const mark = { context: MARK, state: "SUCCESS", createdAt: new Date(read).toISOString(), creator: { __typename: "User", login: me }, targetUrl: pullUrl(number), description: clearWords(number, me, main.slice(0, 12)) };
  const { why } = await train(asIf(asks, mark, known));
  if (why) return leave(`${why.replace("after it was cleared", "after the board was read")}${/label hold$/.test(why) ? ". If your Go means that it may go now, take the label off yourself, then run this again" : ""}`);
  if (unsure && !whys.length) return leave(`Claude isn't sure. Say why it may go in, in a comment of your own that starts with "Clearing ${sha}: ", then run this again`);
  const failed = await ran(number, sha);
  if (failed) return leave(failed);
  const seen = reviewed(number, sha), moved = !seen.why && await since(cwd, seen.main?.slice(0, 12), main, sha, changed);
  if (seen.why || moved) return as("read", moved ? `${moved}. Read it again: ${again}` : `nobody has read this commit here yet: ${again}`);
  return { ...as("clear", null), say, said: ours[0]?.url ?? null };
}

/** Clears one in the order of the `land` skill: say whose Go it was, wait, look again, mark, and look once more. finish.mjs doesn't ask who wrote or took something back right before its mark, and a train can't tell later, so then the mark goes again: only the one that this run made, on the commit it was made for.
 *  @param {{ see: (more?: { said?: boolean, marked?: boolean }) => ReturnType<typeof look>, marks: () => Promise<{ id: number, state: string }[]>, post: (words: string) => Promise<string>, wait: () => Promise<unknown>, finish: () => Promise<{ mark: number | null, out: string }>, back: (mark: number) => Promise<{ ok: boolean, out: string }> }} how `marks` lists the `train` statuses of the commit, the newest first, `post` gives the address of the comment, and `finish` the id of its mark
 *  @returns {Promise<{ what: string, why: string | null }>} */
export async function clear({ see, marks, post, wait, finish, back }) {
  const first = await see();
  if (first.what !== "clear") return first;
  const url = first.said ?? await post(first.say ?? ""), bad = (why) => ({ what: "failed", why: `${clean(why, 600)}. Its comment says that it is being cleared, so write there what became of it: ${url}` });
  try {
    // A mark has to be later than every comment of a maintainer, also this one, and one from an earlier try can be just as new.
    await wait();
    const [before] = await marks(), again = await see({ said: true });
    if (again.what === "done") return again;
    if (again.what !== "clear") return bad(`it isn't cleared: ${again.why}`);
    const { mark, out } = await finish(), now = await see({ said: true, marked: true }).catch(() => null), last = await marks().catch(() => null);
    if (mark === null) return bad(last && last[0]?.id === before?.id ? `it wasn't cleared: ${out}` : "it may be cleared, but nobody can tell whether this run did that. Look at it now");
    const why = !now ? "GitHub didn't say whether somebody stepped in meanwhile" : now.what === "clear" || now.what === "done" ? null : now.why;
    if (last?.[0]?.id !== mark) return bad(`${why ?? "it was marked"}, and the newest mark that GitHub shows isn't the one this run made, so nothing was taken back. Look at it now`);
    // Under a failure, the clearing of somebody else wouldn't count any more either.
    const between = last[1]?.id !== before?.id ? last[1] : null;
    if (between?.state === "success") return bad(`${why ?? "it is cleared"}, and somebody else cleared it too meanwhile, so nothing was taken back. Look at it now`);
    if (!why && !between) return { what: "cleared", why: out };
    const gone = await back(mark);
    return bad(`${why ?? "somebody took it back meanwhile"}, so ${gone.ok ? "its mark was taken back" : `its mark has to go, but that failed: ${gone.out}`}. Look at it, then decide again`);
  } catch (e) { return bad(`GitHub or git couldn't say enough about it: ${e.message.split("\n").at(-1)}`); }
}

async function main() {
  const stop = (m) => { console.error(m); process.exit(1); };
  if (process.argv.at(-1) === "--go") stop("Name each one that you mean: --go NUMBER@COMMIT. A run without --go shows them.");
  const { values: { go }, positionals: [file, ...more] } = parseArgs({ allowPositionals: true, options: { go: { type: "string", multiple: true } } });
  if (!file || more.length) stop("Name the file with what you copied on /dev/queue: npm run decided -- decisions.json");
  if (statSync(file).size > BYTES) stop(`${file} is too large for what the page copies.`);
  const cwd = dirname(await must("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: import.meta.dirname })), git = (...a) => must("git", a, { cwd });
  const remote = await mainRemote(cwd), me = await must("gh", ["api", "user", "-q", ".login"], { cwd });
  const { read, decisions: all } = decisionsIn(readFileSync(file, "utf8"), Date.parse(/^date: *(.+?)\r?$/im.exec(await must("gh", ["api", "--include", "rate_limit"], { cwd }))?.[1] ?? "")), decisions = go ? chosen(all, go) : all;
  const fetch = (...what) => git("fetch", "-q", "--no-tags", remote, `+refs/heads/main:refs/remotes/${remote}/main`, ...what), newest = () => git("rev-parse", `refs/remotes/${remote}/main`);
  console.log(`${go ? `${decisions.length} of the ` : ""}${all.length} decisions from the page as it was at ${new Date(read).toISOString()}. You are ${me} on GitHub, and that decides what you can clear.\n`);
  const ready = [], count = { clear: 0, cleared: 0, read: 0, leave: 0, done: 0, failed: 0 };
  for (const d of decisions) {
    const script = (...a) => run(process.execPath, ["--experimental-strip-types", "--no-warnings", join(import.meta.dirname, "finish.mjs"), String(d.number), ...a], { cwd });
    const see = async (more = {}) => {
      await fetch(`refs/pull/${d.number}/head`);
      const main = await newest(), page = await git("show", `${main}:docs/reviewing.md`);
      return look(d, { read, me, main, page, cwd, ...more, joined: async (n, sha) => { const t = await run("git", ["merge-tree", "--write-tree", main, sha], { cwd }); return t.ok ? changes(cwd, main, t.said.split("\n")[0]) : null; } });
    };
    /** @type {{ what: string, why: string | null }} */
    let r = { what: "leave", why: notGo(d) };
    if (!r.why) try {
      r = !go ? await see() : await clear({
        see, back: (mark) => script("--not", "--at", d.sha, "--mark", String(mark)), wait: () => new Promise((done) => setTimeout(done, 10_000)),
        finish: async () => { const { out } = await script("--train", "--at", d.sha), id = new RegExp(`--not --at ${d.sha} --mark (\\d+)$`, "m").exec(out)?.[1]; return { mark: id ? Number(id) : null, out }; },
        marks: async () => JSON.parse(await must("gh", ["api", `repos/${REPO}/commits/${d.sha}/statuses?per_page=100`], { cwd })).filter((s) => s.context === MARK).map((s) => ({ id: s.id, state: s.state })),
        post: (words) => must("gh", ["pr", "comment", String(d.number), "--repo", REPO, "--body", words], { cwd }),
      });
    } catch (e) { r = { what: "failed", why: `GitHub or git couldn't say enough about it: ${e.message.split("\n").at(-1)}` }; }
    // A reason can name a file, and a pull request chooses its files' names.
    const why = clean(r.why, 900);
    if (r.what === "failed") process.exitCode = 1;
    if (r.what === "clear") ready.push(`--go ${d.number}@${d.sha}`);
    console.log({ clear: `✓ #${d.number} would be cleared at ${d.sha}`, cleared: `✓ #${d.number}: ${why}`, read: `? #${d.number} has to be read first: ${why}`, done: `= #${d.number} needs nothing: ${why}`, leave: `- #${d.number} is left alone: ${why}`, failed: `✗ #${d.number}: ${why}` }[r.what]);
    count[r.what]++;
  }
  console.log(`\n${go ? `${count.cleared} cleared` : `${count.clear} would be cleared`}, ${count.read} to read first, ${count.leave} left alone, ${count.done} with nothing to do${count.failed ? `, ${count.failed} that went wrong: look at those with a ✗` : ""}.${go ? "" : " Nothing was changed."}${ready.length ? ` To clear exactly those with a ✓, run it again with:\n${ready.join(" ")}` : ""}`);
}
// The real path: macOS keeps its temporary folder behind a link, and Node names this file without it.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) await main().catch((e) => { console.error(e.message); process.exit(1); });
