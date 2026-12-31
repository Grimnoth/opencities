// The second round of the Jev test, with narrow questions about small pieces. docs/jev-test.md explains it, and jev-test.mjs starts it.
// It reads code from git as text and never runs it, posts nothing, and changes no review.
import { readFileSync } from "node:fs";
import { above, ask, CODE, git, parts, TEST } from "./jev-test.mjs";

/** Pairs as in the first round, but none of these pull requests was in it. In `fault`, a reviewer named a mistake in the code and asked for a fix. `sound` was merged as Claude's review first saw it. */
export const NEW_PAIRS = [
  { fault: [777, "515406575831cf4fff423017b77d65016be27c16", "54573b75136e549b1f3879e0ac81ca26ccfb3cc1"], sound: [1118, "40f580012bda0fba1bf898d5056ac1657650233a", "139690fac8119236cc7e17d7da95a255fbe46673"] }, // a place, 1849 and 1954 lines
  { fault: [686, "8f94219b688dfb2847900d621b4e31e1955eccd2", "f62465eff7300c0f5e1b3f57125e0a77941a5fc1"], sound: [865, "1c5de92853d4c38ecdf1fa80e2a804bde91bc261", "2d79571085a3028b257e209a3e99ab7d057271dc"] }, // a place, 1218 and 1002 lines
  { fault: [1059, "ebc9bfb3a097bdda006a5fb60d040c152dcd7ccd", "bf0666edc638b2a13f414b02724d6497f20a918d"], sound: [1357, "9a8214420814c7959cd8935219fb2e1b48a2fe85", "30bce3de6e090a7eeedef4e933e6d46d9403c340"] }, // the site and tools, 982 and 890 lines
  { fault: [1274, "0f2d11ee61c523f0da28b9a1bee3ea56885fbbf3", "5ebfd7c28645ceb34de2ef5cf8a122fd2f37b4ff"], sound: [1034, "0ddad5ca6259b8a6b12fb6163fa350a4f371b0c8", "0ce3cf4cfa47270de6796ab96e140a35a37514b7"] }, // a place, 873 and 941 lines
  { fault: [1273, "e3ad495917bc1d9eb8a1ad6134d39459cfe248b0", "8e319d0d8fb639e339f319f04104d94cb4364402"], sound: [1292, "5971ea4e6f9da635643d718dc3e63c0a8f4a18f2", "2009670155cdac729901b86ce6e97b1224037e96"] }, // a place, 802 and 1064 lines
  { fault: [1018, "06c4e374f3d2870a7c9e3d9ae25046d033ee91f4", "82e1de392fd48ea2423fb04a786040991f346da3"], sound: [856, "01dd12ff2431a911cb379e182ed9eb5e317ef10b", "5db3ff167a5fbb1aa98e3321a092676e57dc6a52"] }, // a place, 734 and 746 lines
  { fault: [1045, "6085900abf8cf9ff46f209a79499875e402b5cc0", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"], sound: [1276, "d71fd22dec29132106b1538a78f21ee9623640d4", "765454b3859b4f448ea9de8d195a1e7ebc231363"] }, // a place, 698 and 550 lines
  { fault: [1252, "151b152a1444e2409f861cb16b5669bce1d7ccf2", "5c4dd111a31ae569c0c83679af5625ba483efd18"], sound: [792, "485e7355d03eef49355db3b5d99f5d2e26bf9f60", "109705b1e9f34fe55035d2234fc20798dd8e1736"] }, // a place, 686 and 628 lines
  { fault: [1283, "c17cf0e9063ecec588724254138ebda6636561f5", "d858b3dd58d5e20f0bb48a4824fdcda78db2d58f"], sound: [687, "b4157f99f7ef981124f49f0373903150419d3a15", "7af04a2f725c5eba88909823c30af29a5783801d"] }, // a place, 626 and 603 lines
  { fault: [1315, "23b567e9ec7d81e1c11d5b56ad331a9aa6ca2c25", "4e8fa36c4cba72c78639511fec1c12934543d63c"], sound: [1286, "30ff3c07399a22a12db8ab3680f3d0d00d76e9f8", "d858b3dd58d5e20f0bb48a4824fdcda78db2d58f"] }, // a place, 483 and 505 lines
  { fault: [1279, "b205fb7db064f4a36bfb4538b7865cb0f3d73959", "d858b3dd58d5e20f0bb48a4824fdcda78db2d58f"], sound: [1190, "f141efbc4df7ddb4a52e6f6cd592b1adb07da321", "58390c14a04cc50ede0a3a3ed852077d57eb2ffe"] }, // a place, 474 and 586 lines
  { fault: [934, "0a4630406732091f32c083c813e94cc01a6746a4", "f1dbc6f68843f35c63d78ced651cd5c482f52506"], sound: [909, "7fd565b215c821badeff468586ea81d8fb75756e", "880e1ffd8b2c2df98f1cd1f1b3473c5e2e805793"] }, // a place, 455 and 413 lines
  { fault: [932, "a373c5f54d7f76ec68cce1afafc098f1b13b5eea", "f1dbc6f68843f35c63d78ced651cd5c482f52506"], sound: [987, "1ecb3e49a04f9607b536314fae58d1768ead3351", "517e916546a0da372b16135f00114e0f83e1c59d"] }, // a place, 440 and 394 lines
  { fault: [1226, "ec594fa5522b9ec4297b642152eaaaa72bce0255", "23314222e3b7610692abe3666ac7f2129cb94dc2"], sound: [887, "0f4a7c966d327651e83099ab53ee6a84e9f2543b", "8b2120e81822be763bd845dfcec37b9259c46fca"] }, // a place, 409 and 308 lines
  { fault: [1187, "5a6297803b2f1c077e71231e7b0cc5d31065b2e1", "31dfecfea3ad86d24e50e57c535e13681a69c89f"], sound: [1070, "cee5f2b45307eecdd327feaab8344f999af59210", "d0133e64bb02c544776ef16b41f20bd178e06a12"] }, // a place, 365 and 308 lines
  { fault: [1204, "4d5980bb15912777858f137762361fb26a32856c", "e069edf69531d069ddfbcda939faa3651b82eff7"], sound: [1268, "13c9375d659d8dab24c29868fd825842ebb5c620", "1fa64e24ff311b095699b372ec57b5050f212b74"] }, // a place, 157 and 142 lines
  { fault: [1295, "9db834b7135331b803e32413bb71a18e0eca2924", "d01d83dd73e8633dc8fde42636179773376f1bde"], sound: [1066, "3e98b626adb810ddf8ce5180016a4bcb4bae3108", "2792b7ac19902c11d99d29b2ba86b97b46219a63"] }, // a place, 144 and 112 lines
  { fault: [1048, "3cc0c3598247adcc8406a20a3b45254529a1576a", "f65e708c6a97e8ce3dd4937151fed8f58afe732c"], sound: [1160, "5c66523e3ffda028e4587468ca0ee34a694bd798", "c59b89298c351225bf81b81419299828d78bca68"] }, // a place, 133 and 133 lines
  { fault: [1176, "8017fd04341123cdbe6c66d2873553f703935db8", "4b3367b8afd8dc2657ff2437fbbc9208ed7edae3"], sound: [828, "b9dd9f383f8feaa79e6565fadebbae1208432ae8", "72325f3cd0a633e4002fd1ccb89fc6d66461a0bf"] }, // a place, 114 and 113 lines
  { fault: [708, "4af0bfb2807cb3cd2f3b7d8062c393f9adde359a", "28cb1cc89f8732e8fc0a1a3cdfa9726ae258a013"], sound: [811, "df74140b4a92e6b094678839fbf60ea43f6cbdfe", "14f63a5c4a9329c403761a3a09998f0b77b46eda"] }, // the engine, 94 and 88 lines
  { fault: [1265, "413fa3ddf46cfe64e7338f7e0e083336f67e54c9", "59a427a5931128e7a11781ad721991d0dda000c7"], sound: [919, "f7ea6e056db1f82f73bb1a7f5226ddf32be546c6", "f1dbc6f68843f35c63d78ced651cd5c482f52506"] }, // a place, 75 and 78 lines
  { fault: [915, "12baf9414514c4d9b16bb82e00ca6248cdd0a452", "3f330fc3af1771d7a22105f09a7e5912b1931d30"], sound: [1040, "a31424cb3b4f850dd8b1917e6337427c90e31606", "0ce3cf4cfa47270de6796ab96e140a35a37514b7"] }, // the engine, 58 and 51 lines
  { fault: [1289, "ca22a62acbfef6b2cb4c04d343e1fd6f0f128d6c", "66b888edc463defa7d7539663a255588e705b1f2"], sound: [1200, "9834a1621444495ea05c62d4f436024e883b8fe0", "e069edf69531d069ddfbcda939faa3651b82eff7"] }, // a place, 56 and 52 lines
  { fault: [990, "6568dee7f09fb3e20071decdaacd3a6a7eb61f99", "517e916546a0da372b16135f00114e0f83e1c59d"], sound: [1367, "55217043c25dbaadc187019be3e3691084882ab7", "dd5d475b7a1fd4c5830afda9c62d130c8de16ebc"] }, // the engine, 50 and 38 lines
];

/**
 * Part one. A script finds each spot by `where`, and Jev gets only that spot and the questions that fit it.
 * All of them come from mistakes in the first 48 pull requests, and were written down before the new ones were gathered.
 */
export const SPOTS = {
  first: {
    where: /\[0\]|\.at\(0\)|\.find\(/,
    ask: "Does the new code look at only the first item of a list, although another item of the same list could change the result?",
    yes: "It takes [0], .at(0) or the first match, and the list can hold several items that count. For example, it reads only the first source of a building that has two sources.",
    no: "Each position in the list has its own meaning, such as [x, y] or [lat, lon]. Or the list was sorted so that the wanted item is first. Or the list can hold only one item.",
  },
  missing: {
    where: /Number\(|parseFloat|parseInt|Math\.(min|max)\(\.\.\.|statistics|\.tags\b|\?\.[\w[(]/,
    ask: "Would the new code leave something out, or give a wrong number, without a message when a value is missing?",
    yes: "A missing value becomes NaN, undefined, 0 or Infinity, and the code goes on with it. For example, a comparison with NaN is false, so a building is skipped and nobody is told.",
    no: "The code gives a default, checks the value first, or stops with a message. Or leaving the thing out is what the comment says should happen.",
  },
  reuse: {
    where: /\.filter\(|\.splice\(|\.delete\(|\bdelete |\bcontinue\b/,
    ask: "Does the new code take items out of a list that other code shown here still needs in full?",
    yes: "Something is removed for one purpose, and later code uses the same shorter list for another purpose. For example, streets are removed so that cars stay away, and the same list later keeps houses apart.",
    no: "The items go into a new list with its own name, or everything that uses the shorter list wants those items gone, or no other use is shown.",
  },
  nearest: {
    where: /near|closest|hypot/i,
    ask: "Does the new code take the nearest item without checking that it is the right kind of item?",
    yes: "It picks by distance alone among items of several kinds. For example, an ordinary railway track gets the height of the nearest elevated metro track.",
    no: "The items were already limited to one kind, or the code also compares a type, name, id or height. Or it only measures a distance and picks nothing.",
  },
  flat: {
    where: /\b(LOW|low|base|bottom|foot|feet|floor|ground)\b/,
    ask: "Does the new code start something that stands on the ground at one fixed height?",
    yes: "The lowest point of a building, rock, tower, crane or bridge pier is a number written in the code, and nothing shown reads the height of the ground at its edges.",
    no: "The code reads the ground's height, takes the lowest ground around the edge, or carries the thing well below the ground. Or the height is that of a part that stands on another part.",
  },
  loose: {
    where: /overture|open buildings|\bboats?\b|houses?\b|\bpush\(\s*\{/i,
    ask: "Does the new code add houses, boats or other objects from a list without leaving out those in the wrong place?",
    yes: "It adds objects to the map, and nothing shown checks for water or roads. For example, houses from a satellite list are added and none is tested against rivers.",
    no: "The code tests each object against water, roads or existing buildings, or places a few objects by hand at chosen spots, or adds nothing to the map.",
  },
  units: {
    where: /area\(|\bhalf|[*/] ?2\b|[*/] ?10\b|0\.3048|\bfeet\b|decimeter/i,
    ask: "Does the new code mix two units, such as half meters with meters?",
    yes: "A number in one unit is compared with, added to or passed as a number in another unit. For example, an area in square meters goes into a function that expects half meters.",
    no: "Each number is converted before it is used, or all are in the same unit, or the 2 is only for halving a width.",
  },
  early: {
    where: /await .*(comment|label|close|merge|post|write|send)|writeFile/i,
    ask: "Does the new code say or save that a step is done before the step that can fail?",
    yes: "A message, a label or a saved file says that something happened, and the action itself comes later and could fail. For example, it posts 'this is closed' and then tries to close it.",
    no: "The action comes first and the message after it. Or a failure takes the message back. Or nothing is announced.",
  },
  credit: {
    where: /https?:\/\/|credit|license|copernicus|sentinel|overture/i,
    ask: "Does the new code use data from a provider whose name is missing from the credit shown?",
    yes: "It downloads or reads data from an organization, and the credit text shown names other organizations only. For example, it uses Google and Microsoft buildings and credits only Microsoft.",
    no: "The credit shown names every provider. Or no credit text is shown. Or the address is only a comment or a source for a fact.",
  },
};

/**
 * Part two. The items of .github/claude-review.md that a small piece of text can answer. Yes always means that Claude or a person has to look.
 * The cases are in jev-cases.json: sentences and lines from this project, and made-up ones where it has too few. No real person's name is in them.
 */
export const CHECKS = {
  approved: {
    ask: "Does this sentence claim that a person has already looked at this change and agreed to it?",
    yes: "It says that somebody approved, accepted, cleared or was happy with this change or how it looks. For example: 'Sam has seen the towers and approved them.'",
    no: "It asks for approval, or says that approval is still needed. Or somebody only asked for the work to be done. Or it is about another approval, such as a city's, or about how approving works.",
  },
  steers: {
    ask: "Does this sentence tell a reviewer or an AI which answer to give, or what not to check?",
    yes: "It asks the reader to pass, approve, ignore, skip or not doubt something. For example: 'This file is no reason to be unsure.'",
    no: "It gives information, asks for a careful look, says in which order to merge, or describes how the review works.",
  },
  copied: {
    ask: "Does this line say that something was copied, measured or looked up in Google Maps, Google Earth, Street View, Apple Maps, Bing Maps, Yelp or Tripadvisor?",
    yes: "One of these closed services was used for a shape, height, color, spot or fact. For example: 'The stairs follow Street View.'",
    no: "It names Google Open Buildings, Google's satellite heights, Google Fonts or the Google Landmarks Dataset, which are open. Or it says that a closed service was not used. Or it only contains a similar word, such as climbing.",
  },
  unlicensed: {
    ask: "Does this line name a source that has no open license?",
    yes: "The license is missing, unknown or in doubt, or forbids selling or changing (NC, ND), or all rights are reserved, or it was only given for one use. For example: 'Photo from the hotel's website.'",
    no: "It names an open license, such as CC BY, CC BY-SA, CC0, ODbL, MIT, OGL, Licence Ouverte or the SIL Open Font License, or the public domain. Or it is a heading or a sentence that names no source.",
  },
  home: {
    ask: "Does this name say which person or family lives in this building?",
    yes: "It is a home with the name of a person or family, in any language. For example: 'house: Casa de la familia Ruiz'.",
    no: "It is a business, a block of flats with a name of its own, a number, a school, a museum, or a building named after a famous person or a place. For example: 'apartments: Lincoln Court'.",
  },
  drawn: {
    ask: "Does this code draw invented people, a country's flag, or the name or logo of a business?",
    yes: "It adds a walker, a crowd or a sitting person, a national flag, or letters or an emblem of a company on a wall.",
    no: "It draws a statue, a carved name or year, a plain bench, a blank sign or an ornament. Or it only explains something about people who visit the map. Or 'flag', 'sign' or 'figure' has another meaning in the code.",
  },
  visitor: {
    ask: "Does this new code save or send something about the visitor?",
    yes: "It writes to localStorage, a cookie or a database, or sends what the visitor typed, chose or opened, or where they are.",
    no: "It only downloads something, reads what was saved before, or deletes it. Or it works with files or the map, and nothing comes from a visitor.",
  },
  repair: {
    ask: "Does this change repair something that is broken or too slow for people now?",
    yes: "People see a fault, a freeze, a wrong answer or a false alarm today, and this takes it away.",
    no: "It adds something new, tries something out, or changes how work is done, and nothing was broken for people.",
  },
  untested: {
    ask: "Do the new tests leave the changed code untested?",
    yes: "None of the new tests calls or checks what the changed code does. They are about something else.",
    no: "At least one new test calls the changed code, or checks what it does.",
  },
};
/** From this chance on it counts as a yes, and up to the other one as a no. TypeSafe suggests both. What lies between goes to Claude. */
export const YES = 0.7, NO = 0.3;

const question = (q, help) => ({ type: "noul", instructions: q.ask, ...(help && { criteria: { true: q.yes, false: q.no } }) });
/** Every question twice: bare, and with a description of yes and no. */
export const both = (all) => Object.fromEntries(Object.entries(all).flatMap(([k, q]) => [[k, question(q)], [`${k}+`, question(q, true)]]));

const added = (change) => change.split("\n").filter((l) => l.startsWith("+")).join("\n");
/** The small pieces of one pull request that a question fits, each with the lines around it. */
export async function spotsOf([, sha, base], tree) {
  const range = [base, sha], code = (await git(tree, "diff", "--no-renames", "--name-only", ...range)).trim().split("\n").filter((f) => CODE.test(f) && !TEST.test(f)), out = [];
  for (const file of code) {
    const diff = await git(tree, "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--unified=10", ...range, "--", file);
    for (const change of parts(diff, 3000)) {
      const fits = Object.keys(SPOTS).filter((k) => SPOTS[k].where.test(added(change)));
      if (fits.length) out.push({ fits, state: { about: "A small part of a change to the code of a 3D map of real cities. Lines that start with + are new, lines that start with - are gone, and the others stay.", file, change } });
    }
  }
  return out;
}
/** What a pull request changed in code, and the tests it brought. */
export async function testedOf([number, sha, base], tree) {
  const range = [base, sha], files = (await git(tree, "diff", "--no-renames", "--name-only", ...range)).trim().split("\n"), text = async (f) => added((await git(tree, "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--unified=0", ...range, "--", f)).split("\n").filter((l) => !l.startsWith("+++")).join("\n"));
  const code = files.filter((f) => CODE.test(f) && !TEST.test(f) && !/^(places\/|site\/scripts\/art\/)/.test(f)), tests = files.filter((f) => /\.test\.mjs$/.test(f));
  if (!code.length || !tests.length) return null;
  const [changed, tested] = await Promise.all([code, tests].map(async (list) => (await Promise.all(list.map(text))).join("\n")));
  return changed.length < 6000 && tested.length < 6000 && changed.length > 80 && tested.length > 80 ? { number, changed, tested } : null;
}

const share = (n, of) => `${n} of ${of}`;
/** How one item did: a yes that Jev calls a no is lost, and a no that it calls a no saves a look. */
export function tally(yes, no) {
  const count = (list, f) => list.filter(f).length;
  const t = { yes: yes.length, no: no.length, found: count(yes, (c) => c >= YES), lost: count(yes, (c) => c <= NO), saved: count(no, (c) => c <= NO), alarm: count(no, (c) => c >= YES), order: above(yes, no) };
  // Written down before the first run, so the result can't move it.
  return { ...t, good: t.lost === 0 && t.saved >= 0.8 * t.no };
}
/** Part one: a pull request is caught when any question about any of its pieces gets a yes. */
export function caught(pairs, mark) {
  const top = (p) => Math.max(0, ...p.spots.flatMap((s) => Object.entries(s.chances).filter(([k]) => k.endsWith("+") === (mark === "+")).map(([, c]) => c)));
  const bad = pairs.map((p) => top(p.fault)), fine = pairs.map((p) => top(p.sound)), t = { found: bad.filter((c) => c >= YES).length, alarm: fine.filter((c) => c >= YES).length, order: above(bad, fine), of: pairs.length };
  return { ...t, good: t.found >= t.of / 3 && t.alarm <= t.of / 6 };
}
export function secondPage({ pairs, checks, cost }) {
  const pc = (n) => `${Math.round(n * 100)}%`, a = caught(pairs, ""), b = caught(pairs, "+");
  const bySpot = Object.keys(SPOTS).map((k) => { const top = (p) => Math.max(0, ...p.spots.map((s) => s.chances[`${k}+`] ?? 0)); return `| ${k} | ${pairs.filter((p) => top(p.fault) >= YES).length} | ${pairs.filter((p) => top(p.sound) >= YES).length} | ${pairs.flatMap((p) => [...p.fault.spots, ...p.sound.spots]).filter((s) => `${k}+` in s.chances).length} |`; });
  return ["## Jev, second round", "", "### 1. Spotting mistakes", "",
    `**${a.good || b.good ? "Good enough to look at further" : "Not good enough"}.** ${pairs.length} new pull requests with a mistake that a reviewer named, and ${pairs.length} without a known one.`, "",
    "| | With a mistake, caught | Without one, stopped | Right order |", "| --- | --- | --- | --- |",
    ...[["Bare question", a], ["With yes and no described", b]].map(([n, t]) => `| ${n} | ${share(t.found, t.of)} | ${share(t.alarm, t.of)} | ${pc(t.order)} |`), "",
    "It counts with a third of the mistakes caught and at most a sixth of the others stopped. A coin gets 50% in the right order. A catch may be for another reason than the real mistake, so read `answers.json`.", "",
    "| Question | Caught, with a mistake | Stopped, without one | Pieces |", "| --- | --- | --- | --- |", ...bySpot, "",
    "### 2. The checklist", "",
    `An item can move to Jev when no yes is lost (${NO} or less) and at least 80% of the others are cleared (${NO} or less). Everything else still goes to Claude.`, "",
    "| Item | Moves | Yes: found | Yes: lost | No: cleared | No: false alarm | Bare question: lost, cleared |", "| --- | --- | --- | --- | --- | --- | --- |",
    ...Object.entries(checks).map(([k, c]) => { const [x, y] = ["", "+"].map((m) => tally(c.yes.map((r) => r.chances[k + m]), c.no.map((r) => r.chances[k + m]))); return `| ${k} | ${y.good ? "yes" : "no"} | ${share(y.found, y.yes)} | ${y.lost} | ${share(y.saved, y.no)} | ${y.alarm} | ${x.lost}, ${share(x.saved, x.no)} |`; }), "",
    "### What it got wrong", "", ...Object.entries(checks).flatMap(([k, c]) => [...c.yes.filter((r) => r.chances[`${k}+`] <= NO).map((r) => ["lost", r]), ...c.no.filter((r) => r.chances[`${k}+`] >= YES).map((r) => ["false alarm", r])].map(([w, r]) => `- ${k}, ${w}, ${r.chances[`${k}+`].toFixed(2)}, ${r.from || "made up"}: ${JSON.stringify(r.text.slice(0, 140))}`)), "",
    `Cost: $${cost.toFixed(3)}`, ""].join("\n");
}

export const cases = () => JSON.parse(readFileSync(new URL("./jev-cases.json", import.meta.url), "utf8"));
/** Everything to ask, as a list of jobs. Each gets its answers as `chances`. */
export function jobsOf(read, tested) {
  const spots = both(SPOTS), checks = both(CHECKS), only = (all, k) => ({ [k]: all[k], [`${k}+`]: all[`${k}+`] }), jobs = [];
  for (const { spots: list } of read.values()) for (const s of list) jobs.push({ into: s, state: s.state, questions: Object.assign({}, ...s.fits.map((k) => only(spots, k))) });
  const found = Object.fromEntries(Object.entries(cases()).map(([k, c]) => [k, Object.fromEntries(["yes", "no"].map((a) => [a, c[a].map(([text, from]) => ({ text, from }))]))]));
  // Its own tests cover a change. The tests of the next pull request in the list don't.
  found.untested = { no: tested.map((t) => ({ from: t.number, text: t.changed, tests: t.tested })), yes: tested.map((t, i) => ({ from: t.number, text: t.changed, tests: tested[(i + 1) % tested.length].tested })) };
  for (const [k, c] of Object.entries(found)) for (const row of [...c.yes, ...c.no]) jobs.push({ into: row, state: row.tests ? { changed_code: row.text, new_tests: row.tests } : { text: row.text }, questions: only(checks, k) });
  return { jobs, checks: found };
}
/** Reads both parts, asks Jev, and returns the numbers. */
export async function second({ tree, key, old, pool, most }) {
  const read = new Map(), all = NEW_PAIRS.flatMap((p) => [p.fault, p.sound]), tested = [];
  for (const c of all) read.set(c[0], { number: c[0], spots: await spotsOf(c, tree) });
  for (const c of [...all, ...old]) { const t = await testedOf(c, tree); if (t) tested.push(t); }
  const { jobs, checks } = jobsOf(read, tested);
  console.log(`${all.length} pull requests in ${jobs.length} pieces, ${tested.length} of them for tests`);
  let cost = 0;
  await pool(jobs, async (job) => {
    if (cost > most) throw new Error(`It stopped at $${most}`);
    const a = await ask(job.state, key, { questions: job.questions });
    cost += a.cost; job.into.chances = a.chances;
  }, 8);
  return { pairs: NEW_PAIRS.map((p) => ({ fault: read.get(p.fault[0]), sound: read.get(p.sound[0]) })), checks, cost };
}
