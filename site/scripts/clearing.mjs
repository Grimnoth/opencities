// The rules about who may clear a pull request for a merge train, what a mark has to say, and what takes it off again. auto-merge.mjs, finish.mjs and decided.mjs use them, and so does the site itself, for Submit on /dev/queue.
// It is only words and lists: nothing here asks GitHub, git or the computer, so that a web server can run it too.
export const REPO = "william-wei-zhu/opencities";
/** What Claude's review says when it read everything and leaves it to a person. claude-review.mjs writes it. */
export const UNSURE = "Claude isn't sure, so a person decides";

/** The status that clears one exact commit for a merge train. `npm run finish -- 31 --train` sets it. */
export const MARK = "train";
export const MAINTAINER = /^(OWNER|MEMBER|COLLABORATOR)$/, same = (a, b) => a?.toLowerCase() === b?.toLowerCase();
/** What the words of "Who can merge" let a person clear: "Everything" is all of it, and "Cities and parks" only places, with their own code and the shared code that builds maps. Other words give nothing, so a new kind of row clears nothing until this learns it. */
/** @type {[RegExp, string][]} */
const SCOPES = [[/^Everything\b/, "all"], [/^Cities and parks\b/, "places"]];
/** The people in "Who can merge" in docs/reviewing.md, in small letters, and what they may clear. A page that can't be read names nobody. */
export function mergersOf(page) {
  const people = new Map(), part = page.split(/^## /m).find((p) => /^Who can merge\s*\n/.test(p)) ?? "";
  for (const [, who, what] of part.matchAll(/^\| (\*\*.+?) \| (.+) \|$/gm)) { const scope = SCOPES.find(([words]) => words.test(what))?.[1]; if (scope) for (const [, login] of who.matchAll(/\(`([a-z\d-]+)`\)/gi)) people.set(login.toLowerCase(), scope); }
  return people;
}
const PLACE = /^places\/([a-z]{2}\/[a-z0-9-]+)\/./, BUILDER = /^packages\/opencities\/src\/builder\/cities\/([a-z]{2})-([a-z0-9-]+)\.mjs$/, ART = /^site\/scripts\/art\/([a-z0-9-]+)\.(?:mjs|json|py)$/, DATA = /^packages\/opencities\/src\/builder\/cities\/data\/([a-z]{2})-([a-z0-9-]+)\.json$/, TEST = /^packages\/opencities\/tests\/([a-z0-9-]+)\.test\.mjs$/;
/** Tests that carry a place's name but test code outside its own file for the builder, some of it shared. So they never count as the place's own. The list needn't be complete: a missing one only lets a city reviewer clear that test along with its place, and every train still runs all tests. So a new place never stops a train over it. */
export const NOT_ITS_OWN = new Set("addis-ababa belfast berlin bordeaux brussels budapest buenos-aires ca-fernie calabasas cape-town cologne copenhagen dublin florence frankfurt giza hong-kong jerusalem kigali kyoto mar-del-plata melbourne munich phuket prague taipei tr-ankara trivandrum turku".split(" "));
/** Whether these `files` belong only to places: what is in their folders, and for a place that they change there, its own file for the builder, that file's data, its own test, and the drawing scripts that start with its name.
 *  `places` are all places on main, such as "us/boston". The name of a drawing script has no country and can begin like another place's, so it has to fit exactly one place, and a new place never takes one that fits a place on main. Without that list no script counts, and files that aren't all known never do.
 *  @param {string[] | null | undefined} files @param {string[]} [places] */
export function onlyPlaces(files, places = []) {
  if (!Array.isArray(files) || !files.length || files.some((f) => f.split("/").some((part) => part === ".." || part === "."))) return false;
  const changed = new Set(files.flatMap((f) => PLACE.exec(f)?.[1] ?? [])), known = new Set(places);
  // A new place counts once it has its place.json. A lone file in a folder that isn't a place can't claim a script.
  for (const id of changed) if (places.length && files.includes(`places/${id}/place.json`)) known.add(id);
  const builder = (f) => { const m = BUILDER.exec(f), id = m && `${m[1]}/${m[2]}`; return !!id && known.has(id) && changed.has(id); };
  // Data names its country, so the longest name that fits decides. A new place never takes data that fits a place on main.
  const data = (f) => {
    const [, country, name] = DATA.exec(f) ?? [], fit = (ids) => (name ? ids.filter((id) => name === id.slice(3) || name.startsWith(`${id.slice(3)}-`)).filter((id) => id.startsWith(`${country}/`)) : []), old = fit(places), [id] = (old.length ? old : fit([...known])).sort((a, b) => b.length - a.length);
    return !!id && changed.has(id);
  };
  const art = (f) => {
    const name = ART.exec(f)?.[1], fit = (ids) => (name ? ids.filter((id) => name === id.slice(3) || name.startsWith(`${id.slice(3)}-`)) : []), all = fit([...known]), old = fit(places);
    // A new place with the same name as one on main leaves it unclear whose it is.
    const fits = old.length ? all.filter((id) => old.includes(id) || old.some((o) => o.slice(3) === id.slice(3))) : all, longest = Math.max(...fits.map((id) => id.length)), [id, ...more] = fits.filter((i) => i.length === longest);
    return !!id && !more.length && changed.has(id);
  };
  // A test has the place's whole name, with or without its country, because many that only begin with one test shared code, such as chicago-trains.
  const own = (f) => {
    const name = TEST.exec(f)?.[1], [id, ...more] = name && !NOT_ITS_OWN.has(name) ? [...known].filter((i) => name === i.slice(3) || name === i.replace("/", "-")) : [];
    return !!id && !more.length && changed.has(id);
  };
  return files.every((f) => PLACE.test(f) || builder(f) || data(f) || art(f) || own(f));
}
/** The shared code that turns open map data into places: the builder without the files of single places, the plants, the command, their tests, and the page of lessons. The viewer, the site, the checks and every rule stay out of it. */
const MAPS = [/^packages\/opencities\/src\/builder\/(?!cities\/)[\w-]+(?:\/[\w-]+)*\.(?:mjs|json)$/, /^packages\/opencities\/src\/plants\/[\w-]+\.json$/, /^packages\/opencities\/bin\/opencities\.mjs$/, /^packages\/opencities\/tests\/[\w-]+\.test\.mjs$/, /^BUILDING\.md$/];
/** Whether these `files` are a place's, with or without shared code that builds maps. Such code alone doesn't count, because no place then shows what it is for.
 *  @param {string[] | null | undefined} files @param {string[]} [places] */
export function forPlaces(files, places = []) {
  if (onlyPlaces(files, places)) return true;
  const own = Array.isArray(files) ? files.filter((f) => !MAPS.some((m) => m.test(f))) : [];
  return own.some((f) => PLACE.test(f)) && onlyPlaces(own, places);
}
/** Whether this person may clear a pull request of that author that changes these `files`. Only those who may merge everything may clear their own, or anything that isn't for a place. */
export const mayClear = (people, login, author, files, places = []) => {
  const scope = people.get(login?.toLowerCase());
  return scope === "all" || (scope === "places" && !same(login, author) && forPlaces(files, places));
};
/** Where a mark points and what it says. Both name the pull request, so a mark for one never counts for another with the same commit. */
export const pullUrl = (number) => `https://github.com/${REPO}/pull/${number}`;
/** `main` is the first 12 characters of the main that the person had before them, so that a train can tell whether main has changed its files since. */
export const clearWords = (number, login, main) => `#${number} cleared by ${login} for the next merge train, on main ${main}`;
/** Who cleared pull request `number`, when, and on which main they `read` it, or null. GitHub gives only the newest mark of a commit, so a later one takes an earlier one back. Marks from before December 30, 2026 say "read on main", and still count. Whatever is missing or odd doesn't count. `places` are those on main, for `onlyPlaces`. */
export function clearedBy(mark, { number, author, files }, people, places = []) {
  const at = Date.parse(mark?.createdAt), by = mark?.creator, says = mark?.description?.replace(", read on main ", ", on main "), read = /, on main ([0-9a-f]{12,40})$/.exec(says ?? "")?.[1];
  return mark?.context === MARK && mark.state === "SUCCESS" && by?.__typename === "User" && mark.targetUrl === pullUrl(number) && read && says === clearWords(number, by.login, read) && mayClear(people, by.login, author, files, places) && Number.isFinite(at) ? { login: by.login, at, read } : null;
}
/** Every open pull request with its newest commit, from one complete list. GitHub doesn't name a pull request from another copy of the repository as one of its commit's, so only this list tells. `asks` asks GitHub about the repository. */
export async function openHeads(asks) {
  const nodes = [], totals = new Set();
  for (let after = "null"; after;) {
    const { pullRequests: p } = await asks(`pullRequests(first: 100, after: ${after}, states: OPEN) { totalCount nodes { number headRefOid } pageInfo { hasNextPage endCursor } }`);
    if (!p?.nodes) return null;
    nodes.push(...p.nodes); totals.add(p.totalCount);
    after = p.pageInfo?.hasNextPage && p.pageInfo.endCursor ? JSON.stringify(p.pageInfo.endCursor) : null;
  }
  return { totalCount: totals.size === 1 ? [...totals][0] : -1, nodes };
}
export const UNLISTED = "GitHub didn't list every open pull request";
/** Why a mark can't count when another open pull request has the same newest commit, or null. `open` is that list. One that is incomplete, lists a pull request twice, or changed while it was read, counts as no answer. So does one where this pull request isn't at `sha`. */
export function twinsOf(open, number, sha) {
  const nodes = open?.nodes;
  if (!nodes || nodes.length !== open.totalCount || new Set(nodes.map((p) => p.number)).size !== nodes.length) return UNLISTED;
  const own = nodes.find((p) => p.number === number), other = nodes.find((p) => p.number !== number && p.headRefOid === sha);
  return !own ? UNLISTED : own.headRefOid !== sha ? "it has just changed" : other ? `#${other.number} has the same commit` : null;
}
/** The part of a question to GitHub that says when labels came off a pull request, for `objection`. */
export const RELEASED = "released: timelineItems(last: 100, itemTypes: [UNLABELED_EVENT]) { nodes { ... on UnlabeledEvent { createdAt label { name } } } }";
/** Who spoke up or changed their words after it was cleared, or asked for changes that still stand. Whoever cleared it can overrule only their own.
 *  Taking the label "hold" off, also by whoever cleared it, ends what was cleared before: somebody stopped it for a reason, so a person says again that it may go. `released` is GitHub's answer to `RELEASED`, and without it nothing counts. */
export function objection({ author, comments, reviews, released }, cleared) {
  const after = (t) => !(Date.parse(t) < cleared.at), later = (at, edited) => after(at) || (edited != null && after(edited)), name = (x) => x.author?.login ?? "somebody", last = new Map();
  const word = comments.find((c) => MAINTAINER.test(c.authorAssociation) && name(c) !== "github-actions" && later(c.createdAt, c.lastEditedAt)) ?? reviews.find((r) => (MAINTAINER.test(r.authorAssociation) || !same(name(r), author)) && later(r.submittedAt, r.lastEditedAt));
  if (word) return `${name(word)} said something after it was cleared`;
  if (!Array.isArray(released?.nodes)) return "GitHub didn't say whether it was on hold";
  if (released.nodes.some((e) => e?.label?.name === "hold" && after(e.createdAt))) return "its label hold came off after it was cleared";
  for (const r of reviews) if (MAINTAINER.test(r.authorAssociation) && /^(APPROVED|CHANGES_REQUESTED|DISMISSED)$/.test(r.state)) last.set(name(r), r.state);
  const no = [...last].find(([who, state]) => state === "CHANGES_REQUESTED" && !same(who, cleared.login));
  return no ? `${no[0]} asked for changes` : null;
}
/** The reviewers who said "keeping this" in a comment, in small letters. @param {({ body: string, authorAssociation: string, author: { login: string } | null } | null)[]} comments */
export const keepersOf = (comments) => [...new Set(comments.flatMap((c) => (c?.author && MAINTAINER.test(c.authorAssociation) && /^\W*keeping this\b/i.test(c.body) ? [c.author.login.toLowerCase()] : [])))];
/** Whose assignment stops a Go by `me`: none when it is theirs too. For cities and buildings, which are `places`, only somebody who is keeping it.
 *  @param {string[]} owners @param {string | null | undefined} me @param {boolean} places @param {string[]} keepers @returns {string[]} */
export const heldBy = (owners, me, places, keepers) => (owners.some((o) => same(o, me)) ? [] : places ? owners.filter((o) => keepers.includes(o.toLowerCase())) : owners);
