// Thanks people for merged pull requests, with a link to their work and to their certificate. `npm run finish` does this by itself.
//   npm run thank -- 56 59 63          for pull requests that were merged by hand
//   npm run thank -- 56 --show         only prints the words
// It doesn't wait for a change to go live. Until the site says that it is, the words say that it soon will be.
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isLive, mainRemote, mergeOf, must, REPO, run } from "./pull-request.mjs";

const SITE = "https://opencities.dev";
export const certificateOf = (user, number) => `contributors/${user}/${number}`;
/** Names come from contributors, so they can't mention anyone or make a link. */
const plain = (s) => String(s).replace(/[@<>[\]`*\\]/g, "").replace(/\s+/g, " ").trim();
const list = (names) => new Intl.ListFormat("en", { type: "conjunction" }).format(names);

/** The words, from what the pull request changed: `places` with their name, address, whether they are new, their landmarks, and what was added or improved in them. With `soon` the change was only just merged and isn't live yet. */
export function thanksOf({ user, number, places, soon }) {
  const fresh = places.filter((p) => p.added), works = places.flatMap((p) => p.works.map((w) => ({ ...w, place: p }))), link = (p) => `${SITE}/${p.slug}`, end = [`Would you like to add more? Start here: ${SITE}/contribute`], certificate = `${SITE}/${certificateOf(user, number)}`;
  const hello = `Thank you, @${user}!`;
  if (soon) end.unshift("The links work as soon as your change is live, usually within the hour.");
  if (fresh.length) {
    const names = list(fresh.map((p) => plain(p.name))), sights = fresh.length === 1 ? fresh[0].landmarks.slice(0, 3).map(plain) : [];
    const many = fresh.length > 1, news = soon ? `${many ? "are" : "is"} on ${many ? "their" : "its"} way to the map` : `${many ? "are" : "is"} live now`;
    return [`${hello} ${list(fresh.map((p) => plain(p.full)))} ${news}: ${fresh.map(link).join(" ")}`, ...(sights.length ? [`${soon ? "Soon anyone can" : "Anyone can now"} explore it in 3D, and tour landmarks such as ${list(sights)}.`] : []), `You now have a certificate for putting ${names} on the map in 3D. Feel free to share it: ${certificate}`, ...end].join("\n\n");
  }
  // Whoever imports a building gets no certificate for it. Its maker is the contributor. The words name them without an @, because nobody writes to a maker for us.
  const makers = [...new Set(works.map((w) => plain(w.maker ?? "")))];
  if (works.length && makers.every((m) => m && m.toLowerCase() !== user.toLowerCase())) return `${hello} You imported ${works.length} ${works.length > 1 ? "buildings" : "building"} by ${list(makers)}, who ${makers.length > 1 ? "are" : "is"} credited on the map and among our contributors.`;
  const share = `You now have a certificate for this work. Feel free to share it: ${certificate}`;
  if (works.length) {
    const lines = works.slice(0, 10).map((w) => `- ${plain(w.name)}, ${plain(w.place.name)}: ${link(w.place)}${w.building ? `?building=${w.building}` : ""}`), more = works.length - lines.length;
    return [`${hello} Your work is ${soon ? "on its way to" : "live on"} the map now:`, [...lines, ...(more ? [`- and ${more} more`] : [])].join("\n"), share, ...end].join("\n\n");
  }
  if (places.length) return [`${hello} Your improvements to ${list(places.map((p) => plain(p.name)))} are ${soon ? "on their way to the map" : "live"} now: ${places.map(link).join(" ")}`, share, ...end].join("\n\n");
  return [`${hello} Your work is ${soon ? "on its way to the live site" : "part of OpenCities now"}: ${SITE}`, share, ...end].join("\n\n");
}

/** Whose own project a 3D model came from. The same rule as `isImported` in packages/opencities/src/changed.mjs, written here because jobs with a key run this file, and everything they import needs a person's look. */
const makerOf = (w) => { const [, owner, repo] = /^https:\/\/github\.com\/([^/]+)\/([^/.#?]+)/i.exec((w.faces && w.source) ?? "") ?? []; return owner && repo.toLowerCase() !== "opencities" && owner.toLowerCase() === w.by?.toLowerCase() ? w.by : undefined; };

/** What a merge brought to each place. Only the files that the pull request itself changed count, because a merge can bring in other people's work too. */
async function placesOf(commit, cwd, head) {
  const { fullName } = await import("../src/lib/brand.ts"), out = new Map();
  const read = async (f) => { const r = await run("git", ["show", `${commit}:${f}`], { cwd }); try { return r.ok ? JSON.parse(r.said) : null; } catch { return null; } };
  const own = new Set((await must("git", ["diff", "--no-renames", "--name-only", "-z", `${commit}^1...${head}`], { cwd })).split("\0"));
  const parts = (await must("git", ["diff", "--no-renames", "--name-status", "-z", `${commit}^1`, commit], { cwd })).split("\0");
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [, id, rest] = /^places\/([^/]+\/[^/]+)\/(.+)$/.exec(parts[i + 1]) ?? [];
    if (!id || parts[i] === "D" || !own.has(parts[i + 1])) continue;
    if (!out.has(id)) { const p = await read(`places/${id}/place.json`); out.set(id, p && { slug: id.split("/")[1], name: p.name, full: fullName({ ...p, id }), added: false, landmarks: (p.landmarks ?? []).map((l) => l.name), works: [] }); }
    const place = out.get(id);
    if (!place) continue;
    if (rest === "place.json" && parts[i] === "A") place.added = true;
    if (/^(buildings|models|bridges|businesses)\/[^/]+\.json$/.test(rest)) {
      const w = await read(parts[i + 1]), building = rest.startsWith("buildings/") ? w?.id : rest.startsWith("models/") ? w?.building : null;
      if (w?.name && !place.works.some((o) => o.name === w.name)) place.works.push({ name: w.name, building: /^[wrn]\d+$/.test(building ?? "") ? building : null, maker: makerOf(w) });
    }
  }
  return [...out.values()].filter(Boolean);
}
export const wordsFor = async (user, number, commit, cwd, head, soon) => thanksOf({ user, number, places: await placesOf(commit, cwd, head), soon });

/** Whether somebody already sent this person their certificate, or these same words. */
export const thanked = (comments, user, number, words) => comments.some((c) => c.body.trim() === words || (c.author?.login !== user && new RegExp(`${certificateOf(user, number)}(?!\\d)`, "i").test(c.body)));

/** Whether the words have to say "soon": always, unless the site says that the merge is live. */
export const notLiveYet = async (commit, cwd, live = isLive) => (await live(commit, cwd)) !== "live";

/** Posts a comment, unless it is there already. `head` is the pull request's newest commit, `own` is a text that somebody wrote for it instead of the usual words, `me` is who posts, `soon` says that it isn't live yet, and `note` is a line for the end. Without `soon` it asks the site. `before` runs right before it posts, and can still stop it.
 *  @param {{ number: number | string, user: string, commit?: string, head?: string, cwd?: string, own?: string, me?: string, soon?: boolean, note?: string }} what
 *  @param {{ gh?: typeof must, live?: typeof isLive, write?: typeof wordsFor, before?: () => Promise<any> }} [ways] */
export async function thank({ number, user, commit, head, cwd, own, me, soon, note }, { gh = must, live = isLive, write = wordsFor, before = async () => {} } = {}) {
  me ??= await gh("gh", ["api", "user", "--jq", ".login"], { cwd });
  if (me === user && !own) return "✓ your own pull request, so nobody to thank";
  const words = own ?? [await write(user, number, commit, cwd, head, soon ?? (await notLiveYet(commit, cwd, live))), ...(note ? [note] : [])].join("\n\n"), { comments, labels = [] } = JSON.parse(await gh("gh", ["pr", "view", String(number), "-R", REPO, "--json", "comments,labels"], { cwd }));
  if (labels.some((l) => l.name === "taken-back")) return "! It was taken back, so nobody was thanked";
  if (own ? comments.some((c) => c.author?.login === me && c.body.trim().startsWith(own)) : thanked(comments, user, number, words)) return "✓ already thanked";
  await before();
  return `✓ thanked: ${await gh("gh", ["pr", "comment", String(number), "-R", REPO, "--body", words], { cwd })}`;
}

/** Waits for the certificate, which works once the site knows about the merge. */
async function certified(user, number) {
  for (const end = Date.now() + 8 * 60_000; ;) {
    const ok = await fetch(`${SITE}/${certificateOf(user, number)}`, { signal: AbortSignal.timeout(20_000), headers: { "cache-control": "no-cache" } }).then(async (r) => r.ok && (await r.text()).includes(user), () => false);
    if (ok || Date.now() > end) return ok;
    await new Promise((r) => setTimeout(r, 6000));
  }
}

/** The merge of pull request `number` on the main repository's main, read from there also in a fork's copy, or null. */
export async function mergeOnMain(number, head, cwd, fetch = (a) => must("git", a, { cwd })) {
  const remote = await mainRemote(cwd), main = `refs/remotes/${remote}/main`;
  await fetch(["fetch", "-q", "--no-tags", remote, `+refs/heads/main:${main}`, `pull/${number}/head`]);
  return mergeOf(head, main, cwd, number);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { show: { type: "boolean" } } });
  if (!positionals.length || positionals.some((n) => !/^\d+$/.test(n))) { console.error("Name the merged pull requests, such as: npm run thank -- 56 59"); process.exit(1); }
  const cwd = dirname(await must("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: import.meta.dirname }));
  let failed = false;
  for (const number of new Set(positionals)) try {
    const pr = JSON.parse(await must("gh", ["pr", "view", number, "-R", REPO, "--json", "author,state,headRefOid,mergeCommit"], { cwd })), user = pr.author.login;
    if (pr.state !== "MERGED") throw new Error("it isn't merged");
    const commit = (await mergeOnMain(number, pr.headRefOid, cwd)) ?? pr.mergeCommit?.oid;
    if (!commit) throw new Error("GitHub doesn't name the merge yet");
    if (values.show) { console.log(`#${number}\n${await wordsFor(user, number, commit, cwd, pr.headRefOid, await notLiveYet(commit, cwd))}\n`); continue; }
    if (!(await certified(user, number))) throw new Error(`the certificate doesn't work yet: ${SITE}/${certificateOf(user, number)}`);
    console.log(`#${number} ${await thank({ number, user, commit, head: pr.headRefOid, cwd })}`);
  } catch (e) { failed = true; console.error(`#${number} not thanked: ${e.message}`); }
  if (failed) process.exit(1);
}
