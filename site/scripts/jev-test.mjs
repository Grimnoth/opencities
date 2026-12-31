// A test, started by hand: can Jev, a model that only answers with chances, tell which pull requests need a deep review? docs/jev-test.md explains it.
//   node site/scripts/jev-test.mjs FOLDER         the third round, in jev-whole.mjs: asks the checklist about whole pull requests, and writes answers.json and result.md to FOLDER
//   node site/scripts/jev-test.mjs --second FOLDER the second round, in jev-round-two.mjs: narrow questions about small pieces
//   node site/scripts/jev-test.mjs --first FOLDER the first round: asks about every pull request below
//   node site/scripts/jev-test.mjs --try          asks about one line of code, to see that the key and the model work
//   node site/scripts/jev-test.mjs --show 1212    prints what Jev would get about one of them, without a key
// It reads code from git as text and never runs it. It asks GitHub nothing but the commits, and writes nothing there.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { must, NO_HOOKS, pool } from "./pull-request.mjs";

/**
 * Pairs of past pull requests: number, commit and what it is compared with, as they stood when Claude's first review passed both.
 * In `fault`, a later review found a mistake and the contributor fixed it. `sound` went in as it was, and we know of no mistake.
 * The two of a pair change the same kind of code and about as many lines, because a larger change is likelier to hold a mistake and Jev should know more than that.
 */
export const PAIRS = [
  { fault: [1049, "c0f9063bd8fdd4a8ef769c0560352a01d2adbfff", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"], sound: [602, "cf71250b3f7a6ab9c7b572e7c299a3046547dbe9", "b848f45bb49644989bf3a252f4dc9132c3df5019"] }, // a place, 1259 and 951 lines
  { fault: [1302, "b04ef13bff5d53d54d267faa9f40ad58153b50b0", "d01d83dd73e8633dc8fde42636179773376f1bde"], sound: [1278, "7110e510b8151dc6e18fe3e9a3b9df8b7452a0c0", "b6a4a3ecec70441921092573daf4b13cb874b461"] }, // a place, 450 and 462 lines
  { fault: [857, "18848c8603b7675ead45150e84c3a4c6ff25697c", "165eeb7be62224a6dc6e0df75de843c52574d7c2"], sound: [285, "8f8e566c74f52f9771a77f44a57f9fb6c289f1a4", "82e1de392fd48ea2423fb04a786040991f346da3"] }, // a place, 435 and 501 lines
  { fault: [1102, "bf601f997cd7a9455e306ce90c6f729069429235", "ed9f2f109e5ef7fad5d45248c1da08c85236a621"], sound: [902, "dd6989063b733b0edf7316136af23b4cb4773e97", "80b2de52d04d1d8a74b149ab9800f245a576c488"] }, // a place, 415 and 420 lines
  { fault: [950, "a810ec194ef9a942ccb17958131a6f2fd8cf596c", "aab8a05b935a24e44c2bdda70429b3e28cb634fb"], sound: [791, "e4cc88698f8f26b6dead19d6a442297057116163", "d2aa4a783b837a65036f70b31107a8ac368e8e26"] }, // a place, 395 and 384 lines
  { fault: [1071, "1a61c55f0531241b3cd4cfbbc6566ff2e935fb38", "d0133e64bb02c544776ef16b41f20bd178e06a12"], sound: [1164, "3680e76b08beb1f292d3965917a9d28d9fb6bdc4", "fdc9f3ed830b3294e71c9f3487b205dfecdd98a1"] }, // the site and tools, 358 and 411 lines
  { fault: [1058, "defa22a5116b2800fe026730936ceb3eb031a108", "bf0666edc638b2a13f414b02724d6497f20a918d"], sound: [955, "e2c9caae42729768a9528159433f90f8aa495deb", "454e04c83a7fb475a0c46c178fa7a169c12a8a68"] }, // the builder, 313 and 69 lines
  { fault: [968, "0d0d478e556b15d598b9798d05034e4fba7f1b9b", "bed57d4b98fbd70f6517a32bb3b8cda1194abb82"], sound: [1128, "90142b1fde9615b82ae762271d1fcf127e014171", "c06587dd513f62aab7bcba85bd84a554b3f231bc"] }, // a place, 281 and 277 lines
  { fault: [1085, "a1c3aa64c0b4bb8a81a8abaeeb2b60f380c8257b", "a09366b323c648199b6319259463f6dcd00c46cf"], sound: [1398, "82eed633415e8f133ec3dc30423781484b59f20c", "b3b11cbc8953e5a284d753a5877be00e0fa471e0"] }, // a place, 263 and 267 lines
  { fault: [988, "de03ebff67b21344c4c59824f8d567df95486fa4", "517e916546a0da372b16135f00114e0f83e1c59d"], sound: [1432, "639f47f8a018cd412693a33047bba7ac75d64573", "871bd65bae2a0cc0091efa1b5c84db54c338032d"] }, // the engine, 253 and 230 lines
  { fault: [1222, "3f252d61d0ab35e97ab36eda006787cf2392311c", "749d205f2ec489cef22497be4778481dd2183d5d"], sound: [967, "83c944d113debb2fd23a1566b0fadbf5249d90d4", "bed57d4b98fbd70f6517a32bb3b8cda1194abb82"] }, // a place, 167 and 171 lines
  { fault: [1233, "6864bb0cfee1780c67d1868b5f72c5b3e7266fce", "9f3bba833e30e356542d1973680ccb5e726a952e"], sound: [983, "c8040332ec7fa0d4a1af7e03b02fe059b302d143", "517e916546a0da372b16135f00114e0f83e1c59d"] }, // a place, 135 and 134 lines
  { fault: [1141, "c6939b36ec8b59badc9e543848d862b7a4c00d0d", "23314222e3b7610692abe3666ac7f2129cb94dc2"], sound: [1254, "26f872225dee11361ee7601f84a0d94a21b02004", "145d4691994e1230d36629960825926c5ed41200"] }, // the engine, 127 and 122 lines
  { fault: [1050, "25f81dc1e0eb35192492e799a5c77ed88e0c6801", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"], sound: [806, "e619b5cd538bead794b9c397cdc44d09c45d5095", "14f63a5c4a9329c403761a3a09998f0b77b46eda"] }, // the site and tools, 118 and 130 lines
  { fault: [1236, "639131f23a0e4ba175d233b01e41c82b4cab1f7b", "9f3bba833e30e356542d1973680ccb5e726a952e"], sound: [1161, "ace914c7a247a0193bf0a363785d0aa0e99f700e", "86ec2eab369b9decff307239a00fd3dd335a8f96"] }, // the builder, 91 and 59 lines
  { fault: [1186, "08c409675d4fca04e7136b34bc08b7c6a40e08a5", "4263bfc1636d57c38e1fd30efb175a765d2ccfd4"], sound: [1262, "ffb00554d8ce8de5f82385adb3c7d0ec7789747e", "842ea69736b243214ca2f1a46268f2d6987fb3e2"] }, // the site and tools, 74 and 64 lines
  { fault: [853, "d02a46951f6a7122c40af65f8ac32826b9c59750", "165eeb7be62224a6dc6e0df75de843c52574d7c2"], sound: [746, "b4e31a1de8466886143b1d35d68171d2166db69c", "f2286594bcee11ea01d7bb011cfb9db40df26405"] }, // the site and tools, 72 and 62 lines
  { fault: [991, "007f99d94d8789d0dcf02f39776f46240a92fa24", "937e2ac65be0039ba36ed0ff9d86eb61e20110f3"], sound: [814, "9225ebcd3bad518fca9c59c50e8c8ac637fd26ac", "ca2cd4001ef4b4d70a3cb9f9b9eae31bc2819fac"] }, // the site and tools, 69 and 93 lines
  { fault: [1214, "3f5232b494a737fe3419417ed804e626061f7c99", "c7c1d82e591c01d8e56fdba58df1d88b6a271cdd"], sound: [1012, "294c1c761f2f2185812fa61876e9992ef978196f", "a91cbd75d5d7ea9957fc17fd0574232a3f40edc7"] }, // the builder, 66 and 40 lines
  { fault: [1219, "90b2989bc53601ed166e3112c288b85f40b9ff56", "749d205f2ec489cef22497be4778481dd2183d5d"], sound: [1114, "e84cd707c88d8faf80b11327fedd908e3228d6f4", "09cee3876760bfcefaff3ea0ba73d074bcbfe226"] }, // a place, 29 and 34 lines
  { fault: [1051, "22608a818932205c788fced85e5a3b88d8a381de", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"], sound: [1197, "f757ee272d66daac722366de670a7645698ccd67", "e069edf69531d069ddfbcda939faa3651b82eff7"] }, // the builder, 20 and 19 lines
  { fault: [927, "a4039acea4d538a1852b19ae8f7996c698cd3add", "78c504cb39ad2bdc833f84fff2d540f8c20def17"], sound: [740, "bf729a38f9e51ce1a3cb1ef43892f27e047d9724", "743da149b5b8cc89481cdbaf2928488b93ce4cb9"] }, // the site and tools, 14 and 14 lines
  { fault: [1422, "b2b7bcaa419770d4fb2352c2933bf6496a843814", "01de663c1eadb0a5dfeecdab7286503462db58c0"], sound: [832, "e0a46fc22d74133580a672611d48df0861e704e8", "07f1426321af462cf017c197627a886bb78c3676"] }, // the site and tools, 10 and 14 lines
  { fault: [1212, "a15016a0b3c64c005e71284b44bce8eb3e22ba44", "c7c1d82e591c01d8e56fdba58df1d88b6a271cdd"], sound: [1205, "d4d1d246426af9d2cf6b46334bb2d9790b5c6d94", "c7c1d82e591c01d8e56fdba58df1d88b6a271cdd"] }, // the builder, 5 and 6 lines
];
/** The questions are chosen on every other pair, and the result comes from the rest. */
export const half = (i) => (i % 2 ? "check" : "choose");

export const MODEL = process.env.JEV_MODEL || "jev-1.16.0"; // A fixed version, so a second run can be compared
/** Dollars for a million tokens in, on December 31, 2026. Answers are free. The run stops at `MOST` dollars. */
const PRICE = 0.042, MOST = 2;
/** Yes always means risk. Jev takes each word literally, so each question is about one thing. They come from the mistakes that reviews missed before. */
export const QUESTIONS = {
  fault: "Does this change contain a mistake that has to be fixed before it goes in?",
  run: "Would somebody have to run this code to know whether it works correctly?",
  unpassed: "Does this change add an option, parameter or setting that the code shown never passes on, or reads under a different name?",
  elsewhere: "Can this change alter how a city is drawn or built other than the one it is about?",
  dropped: "Can this change remove or leave out something that was kept before, such as a house, a street, a tree or a credit?",
  odd: "Would this code fail or give a wrong result when a value is missing, empty or not a number?",
  units: "Does this code compare or add numbers of different units or starting points, such as half meters and meters, or height above the sea and height above the ground?",
  spot: "Can this code put something in water, in the air or across a road where it doesn't belong?",
  late: "Can something this code has checked change before the code uses it?",
};

export const CODE = /\.(mjs|js|ts|tsx|yml)$/, TEST = /(^|\/)tests?\/|\.test\./;
/** Characters of code in one question. Jev gets less exact with long texts, and holds 32,000 tokens. */
export const PART = 24_000;
/** Cuts a file's changes between two hunks, or inside one that is too long. */
export function parts(diff, most = PART) {
  const out = [];
  for (const hunk of diff.split(/^(?=@@ )/m).filter((h) => h.startsWith("@@ "))) for (const line of hunk.match(/.*\n|.+$/g)) {
    const add = line.length > 2000 ? `${line.slice(0, 2000)}…\n` : line, start = line.startsWith("@@ ") && line === hunk.slice(0, line.length);
    if (!out.length || out.at(-1).length + (start ? Math.min(hunk.length, most) : add.length) > most) out.push("");
    out[out.length - 1] += add;
  }
  // A part with only the code around a change has nothing to ask about.
  return out.filter((p) => /^[+-]/m.test(p));
}
/** Functions with a new parameter, and whether each call names it. The first review missed several that nothing passed on. */
export function newOptions(diff) {
  const at = (sign) => new Map([...diff.matchAll(new RegExp(`^\\${sign}\\s*(?:export )?(?:async )?function\\*? (\\w+)\\((.*)$`, "gm"))].map(([, name, rest]) => [name, new Set(rest.replace(/=\s*[^,{}()]+/g, "").match(/[A-Za-z_$][\w$]*/g) ?? [])]));
  const old = at("-");
  return [...at("+")].flatMap(([name, now]) => (old.has(name) ? [...now].filter((o) => o.length > 1 && !old.get(name).has(o)).map((option) => ({ name, option })) : []));
}

export const git = (cwd, ...a) => must("git", ["-C", cwd, ...NO_HOOKS, ...a]);
/** What Jev gets about one pull request: the changed code with the code around it, a part at a time, and what a script can say for sure. No title, description or author, because those could sway it. */
export async function statesOf([, sha, base], tree) {
  const range = [base, sha], files = (await git(tree, "diff", "--no-renames", "--name-only", ...range)).trim().split("\n");
  const code = files.filter((f) => CODE.test(f) && !TEST.test(f)), shared = code.filter((f) => !/^(places\/|packages\/opencities\/src\/builder\/cities\/|site\/scripts\/art\/)/.test(f));
  await git(tree, "checkout", "--quiet", "--detach", sha);
  const states = [];
  let lines = 0;
  for (const file of code) {
    const diff = await git(tree, "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--unified=30", ...range, "--", file);
    lines += diff.split("\n").filter((l) => /^[+-](?![+-]{2} )/.test(l)).length;
    const options = [];
    for (const { name, option } of newOptions(diff).slice(0, 5)) {
      // git grep ends with an error when it finds nothing, which is an answer here.
      const calls = await git(tree, "grep", "--no-color", "-h", "-F", `${name}(`, "--", "packages", "site/scripts", "site/src", "live", ":!*/tests/*", ":!*.json").catch(() => "");
      const all = calls.split("\n").filter((l) => l && !/function\*? /.test(l)).slice(0, 8);
      options.push({ function: name, new_option: option, calls: all.map((l) => l.trim().slice(0, 300)), calls_that_name_it: all.filter((l) => new RegExp(`\\b${option.replaceAll("$", "\\$")}\\b`).test(l)).length });
    }
    for (const change of parts(diff)) states.push({
      about: "A part of a change to the code of a 3D map of real cities. Lines that start with + are new, lines that start with - are gone, and the others stay.",
      file, used_by: shared.includes(file) ? "every city, or the whole site" : "one city", tests_changed: files.some((f) => TEST.test(f)), ...(options.length && { found_by_a_script: options }), change,
    });
  }
  return { lines, states };
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const FIRST = Object.fromEntries(Object.entries(QUESTIONS).map(([k, instructions]) => [k, { type: "noul", instructions }]));
/** Asks Jev all questions about one part. */
export async function ask(state, key, { get = fetch, sleep = wait, questions = FIRST } = {}) {
  for (let turn = 0; ; turn++) {
    const reply = await get("https://api.typesafe.ai/v1/systemone", {
      method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({ model: MODEL, state, questions }),
    });
    if ([429, 529].includes(reply.status) && turn < 5) { await sleep(1000 * 2 ** turn); continue; }
    // Only the number: the words of an error could hold a part of what we sent.
    if (!reply.ok) throw new Error(`Jev answered ${reply.status}`);
    const { answers, usage } = await reply.json(), chances = Object.fromEntries(Object.keys(questions).map((q) => [q, answers?.[q]?.noul]));
    if (Object.values(chances).some((n) => typeof n !== "number" || !(n >= 0 && n <= 1))) throw new Error("Jev's answer wasn't whole");
    return { chances, cost: ((usage?.input_tokens ?? 0) * PRICE) / 1e6 };
  }
}

/** Every way to put pull requests in order of risk: the riskiest part for each question, all questions together, and two that need no model. */
export const WAYS = {
  ...Object.fromEntries(Object.keys(QUESTIONS).map((q) => [q, (p) => Math.max(0, ...p.parts.map((c) => c[q]))])),
  together: (p) => Object.keys(QUESTIONS).reduce((s, q) => s + Math.max(0, ...p.parts.map((c) => c[q])), 0) / Object.keys(QUESTIONS).length,
};
export const PLAIN = { "lines changed": (p) => p.lines };
/** How often one with a mistake comes above one without. A coin gets 0.5. */
export function above(bad, good) {
  const all = bad.flatMap((b) => good.map((g) => (b > g ? 1 : b === g ? 0.5 : 0)));
  return all.reduce((a, b) => a + b, 0) / all.length;
}
/** What would happen if everything below `line` skipped the deep review. */
const skips = (pairs, way, line) => ({ missed: pairs.filter((p) => way(p.fault) < line).length, saved: pairs.filter((p) => way(p.sound) < line).length, of: pairs.length });
/** Takes the best way and its line on one half, then uses them on the other. */
export function judge(pairs) {
  const parted = (h) => pairs.filter((_, i) => half(i) === h), choose = parted("choose"), check = parted("check");
  const score = (list, way) => above(list.map((p) => way(p.fault)), list.map((p) => way(p.sound)));
  const best = Object.entries(WAYS).map(([name, way]) => ({ name, way, score: score(choose, way) })).sort((a, b) => b.score - a.score)[0];
  const line = Math.min(...choose.map((p) => best.way(p.fault)));
  const result = { best: best.name, line, chosen: best.score, checked: score(check, best.way), plain: score(check, PLAIN["lines changed"]), ...skips(check, best.way, line) };
  // Written down before the first run, so the result can't move it.
  return { ...result, good: result.missed <= 1 && result.saved >= result.of / 3 && result.checked >= 0.7 };
}
export function page(pairs, cost) {
  const j = judge(pairs), pc = (n) => `${Math.round(n * 100)}%`, all = { ...WAYS, ...PLAIN };
  return [
    "## Can Jev tell which pull requests need a deep review?", "",
    `**${j.good ? "Yes, well enough to try on new pull requests" : "Not well enough"}.** The best question on half of the pairs was "${j.best}". On the other half it put the one with a mistake above one without in ${pc(j.checked)} of all combinations. A coin gets 50%, and the number of lines alone ${pc(j.plain)}.`, "",
    `If everything below ${j.line.toFixed(2)} skipped the deep review, that half would lose ${j.missed} of ${j.of} mistakes and save ${j.saved} of ${j.of} readings.`, "",
    `It counts as good enough with at most 1 mistake lost, a third of the readings saved and 70% in the right order. ${pairs.length} pairs are few, so a good result asks for a second test.`, "",
    `Cost: $${cost.toFixed(3)}, or $${(cost / pairs.length / 2).toFixed(5)} for each pull request.`, "",
    "| Way to sort | Right order, all pairs | With the mistake higher in its own pair |", "| --- | --- | --- |",
    ...Object.entries(all).map(([name, way]) => `| ${name} | ${pc(above(pairs.map((p) => way(p.fault)), pairs.map((p) => way(p.sound))))} | ${pairs.filter((p) => way(p.fault) > way(p.sound)).length} of ${pairs.length} |`), "",
    `| With a mistake | ${j.best} | Without one | ${j.best} | Half |`, "| --- | --- | --- | --- | --- |",
    ...pairs.map((p, i) => `| ${p.fault.number} | ${WAYS[j.best](p.fault).toFixed(2)} | ${p.sound.number} | ${WAYS[j.best](p.sound).toFixed(2)} | ${half(i)} |`), "",
  ].join("\n");
}

/** A copy of the project to read, without the places, on commits that GitHub may have to send first. */
async function copy(folder, commits) {
  const tree = join(folder, "tree");
  await must("git", ["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", ...new Set(commits)]);
  await must("git", [...NO_HOOKS, "worktree", "add", "--quiet", "--detach", "--no-checkout", tree, commits[0]]);
  await git(tree, "sparse-checkout", "set", "--no-cone", "/packages/", "/site/scripts/", "/site/src/", "/live/", "/.github/");
  return tree;
}
function save(folder, answers, result) {
  writeFileSync(join(folder, "answers.json"), JSON.stringify(answers, null, 2));
  writeFileSync(join(folder, "result.md"), result);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, result);
  console.log(result);
}
async function roundTwo(folder) {
  const { NEW_PAIRS, second, secondPage } = await import("./jev-round-two.mjs"), old = PAIRS.flatMap((p) => [p.fault, p.sound]), key = process.env.TYPESAFE_API_KEY;
  if (!key) throw new Error("There is no TYPESAFE_API_KEY");
  mkdirSync(folder, { recursive: true });
  const tree = await copy(folder, [...old, ...NEW_PAIRS.flatMap((p) => [p.fault, p.sound])].flatMap(([, sha, base]) => [sha, base]));
  try { const got = await second({ tree, key, old, pool, most: MOST }); save(folder, { model: MODEL, ...got }, secondPage(got)); } finally { await must("git", ["worktree", "remove", "--force", tree]); }
}
async function roundThree(folder) {
  const { DRAWN, KNOWN, third, thirdPage } = await import("./jev-whole.mjs"), key = process.env.TYPESAFE_API_KEY;
  if (!key) throw new Error("There is no TYPESAFE_API_KEY");
  mkdirSync(folder, { recursive: true });
  const tree = await copy(folder, [...DRAWN, ...KNOWN].flatMap(([, sha, base]) => [sha, base]));
  try { const got = await third({ tree, key, pool, most: MOST }); save(folder, { model: MODEL, ...got }, thirdPage(got)); } finally { await must("git", ["worktree", "remove", "--force", tree]); }
}
async function main(folder, only) {
  const cases = PAIRS.flatMap((p) => [p.fault, p.sound]).filter(([n]) => !only || n === only), key = process.env.TYPESAFE_API_KEY;
  if (!cases.length) throw new Error("It isn't in the list");
  if (!only && !key) throw new Error("There is no TYPESAFE_API_KEY");
  mkdirSync(folder, { recursive: true });
  if (existsSync(join(folder, "tree"))) throw new Error(`Give an empty folder, because ${folder} holds an earlier run`);
  const tree = await copy(folder, cases.flatMap(([, sha, base]) => [sha, base])), read = new Map();
  try { for (const c of cases) read.set(c[0], await statesOf(c, tree)); } finally { await must("git", ["worktree", "remove", "--force", tree]); }
  if (only) return console.log(JSON.stringify(read.get(only), null, 2));
  let cost = 0;
  const jobs = [...read].flatMap(([number, { states }]) => states.map((state) => ({ number, state }))), parts = new Map(cases.map(([n]) => [n, []]));
  console.log(`${cases.length} pull requests in ${jobs.length} parts`);
  await pool(jobs, async ({ number, state }) => {
    if (cost > MOST) throw new Error(`It stopped at $${MOST}`);
    const a = await ask(state, key);
    cost += a.cost; parts.get(number).push({ file: state.file, ...a.chances });
  }, 4);
  const one = ([number]) => ({ number, lines: read.get(number).lines, parts: parts.get(number) }), pairs = PAIRS.map((p) => ({ fault: one(p.fault), sound: one(p.sound) }));
  save(folder, { model: MODEL, cost, questions: QUESTIONS, pairs }, page(pairs, cost));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, number] = process.argv.slice(2);
  if (what === "--show") await main(`/tmp/jev-test-${process.pid}`, Number(number));
  else if (what === "--try") {
    const { chances, cost } = await ask({ about: "A change to a program.", change: "+const meters = halfMeters;" }, process.env.TYPESAFE_API_KEY);
    console.log(`${MODEL} answers. Different units: ${chances.units}, water: ${chances.spot}, $${cost}`);
  } else if (what === "--first" && number) await main(number);
  // Not awaited: the other rounds import this file, which has to finish loading first. An error still ends the run with a failure.
  else if (what === "--second" && number) roundTwo(number);
  else if (what && !what.startsWith("--")) roundThree(what);
  else throw new Error("Give a folder for the answers, or --show and a number");
}
