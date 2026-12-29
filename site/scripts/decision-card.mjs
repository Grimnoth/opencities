// Posts or updates the decision card of a pull request for /dev/decisions, from a JSON file. The format is in docs/decision-cards.md.
//   node site/scripts/decision-card.mjs 1090 card.json             post it, or update your own card on that pull request
//   node site/scripts/decision-card.mjs 1090 card.json --dry-run   only print what it would post
//   --repo owner/name   another repository, for a trial; --old   allow a card about a commit that isn't the head any more
// card.json says which commit it describes, in "sha". It uses your `gh` login. The page shows the card only if you are in "Who can merge" in docs/reviewing.md.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cardOf, FIND, MARKER } from "../src/lib/decisions.ts";

const args = process.argv.slice(2), flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, name === "--repo" ? 2 : 1).at(-1); };
const repo = flag("--repo") ?? "william-wei-zhu/opencities", dry = !!flag("--dry-run"), old = !!flag("--old");
const [number, file] = args;
if (!/^\d+$/.test(number ?? "") || !file || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
  console.error("Usage: node site/scripts/decision-card.mjs <pull request number> <card.json> [--dry-run] [--repo owner/name] [--old]");
  process.exit(2);
}
const gh = (path, ...more) => execFileSync("gh", ["api", ...more, path], { encoding: "utf8", maxBuffer: 64 << 20 });
const api = (path, method, body) => execFileSync("gh", ["api", "-X", method, path, "--input", "-"], { encoding: "utf8", input: JSON.stringify(body) });

const pull = JSON.parse(gh(`repos/${repo}/pulls/${number}`));
if (pull.state !== "open") throw new Error(`#${number} is ${pull.state}, so it waits on nobody.`);
const card = JSON.parse(readFileSync(file, "utf8"));
// The card says which commit its agent looked at. Taking the head now could call an older look current.
if (typeof card.sha !== "string" || !/^[0-9a-f]{40}$/.test(card.sha)) throw new Error(`The card needs "sha": the whole commit you looked at. #${number} is now at ${pull.head.sha}.`);
if (card.sha !== pull.head.sha && !old) throw new Error(`The card is about ${card.sha}, and #${number} is now at ${pull.head.sha}. Look at the new commits and describe those, or add --old.`);

const body = `${MARKER}\n**${FIND}** for /dev/decisions, about commit ${card.sha.slice(0, 7)}. The format is in docs/decision-cards.md.\n\n\`\`\`json\n${JSON.stringify(card, null, 2)}\n\`\`\`\n`;
const read = cardOf(body);
if (!read) throw new Error("The page couldn't read this card: it needs a whole 40-letter sha and a summary. See docs/decision-cards.md.");
const lost = [
  (card.pictures ?? []).length > read.pictures.length && `${(card.pictures ?? []).length - read.pictures.length} picture(s), from a host the page doesn't show or over the limit`,
  card.recommendation && !read.recommendation && `the recommendation "${card.recommendation}", which isn't one of the options`,
  (card.options ?? []).length && read.options.join("|") !== card.options.join("|") && "some options, which became the plain Go / Not yet / No or were shortened",
].filter(Boolean);
for (const l of lost) console.warn(`Note: the page leaves out ${l}.`);

if (dry) { console.log(body); process.exit(0); }
const me = JSON.parse(gh("user")).login;
const all = JSON.parse(gh(`repos/${repo}/issues/${number}/comments?per_page=100`, "--paginate", "--slurp")).flat();
const mine = all.filter((c) => c.user?.login === me && c.body?.startsWith(MARKER));
// The page reads the last 30 comments, so a card further back is posted again at the end, and the old one goes.
const keep = mine.findLast((c) => all.indexOf(c) >= all.length - 30);
const done = JSON.parse(keep ? api(`repos/${repo}/issues/comments/${keep.id}`, "PATCH", { body }) : api(`repos/${repo}/issues/${number}/comments`, "POST", { body }));
for (const c of mine) if (c.id !== keep?.id) execFileSync("gh", ["api", "-X", "DELETE", `repos/${repo}/issues/comments/${c.id}`]);
console.log(`${keep ? "Updated" : "Posted"} the card: ${done.html_url}`);
