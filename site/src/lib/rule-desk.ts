import { mergersOf } from "../../scripts/clearing.mjs";
import { brakeOf, firstContext, firstWords, knownContext, readRules, readTakenBack, ruleContext, RULES_AT, RULES_URL, ruleWords } from "../../scripts/kinds.mjs";
import { PROJECT } from "./queue.ts";
import { lifts, type Change, type Changed, type RulesNow } from "./rules.ts";

// What /api/rules reads and writes for "Don't ask me again". The rules are statuses on GitHub, each in the name of whoever made it, so nothing is kept here. scripts/kinds.mjs says what they mean, as the merge trains read them.

export type Desk = {
  /** Reads from GitHub's GraphQL with the site's own token. */
  ask: (query: string) => Promise<unknown>;
  /** The same with the person's token, or null when GitHub doesn't take that any more. */
  asMe: (query: string) => Promise<unknown>;
  /** Writes to GitHub as the person. */
  write: (path: string, body: Record<string, unknown>) => Promise<{ ok: boolean; status: number }>;
  /** The number of the account that signed in, which stays the same when somebody else takes its name. */
  id: number; wait?: (ms: number) => Promise<unknown>;
};

/** What GitHub calls the access that can write. */
const WRITES = ["WRITE", "MAINTAIN", "ADMIN"];
const TABLE = `page: object(expression: "main:docs/reviewing.md") { ... on Blob { text } }`;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

type Page = { text: string | null } | null;
const repositoryOf = (ask: Desk["ask"]) => async (inside: string): Promise<any> => ((await ask(`{ ${PROJECT} { ${inside} } }`)) as { repository: unknown }).repository;
function peopleOf(page: Page) {
  const people: Map<string, string> = mergersOf(page?.text ?? "");
  // A table that names nobody was most likely not read, and that is no answer.
  if (!people.size) throw new Error("GitHub didn't give Who can merge");
  return people;
}
async function standing(ask: Desk["ask"], people: Map<string, string>, secondRead: boolean): Promise<RulesNow> {
  const asks = repositoryOf(ask), [rules, back] = await Promise.all([readRules(asks, people), readTakenBack(asks)]);
  return { rules, back, everything: [...people].filter(([, what]) => what === "all").map(([who]) => who), secondRead };
}
/** Everything as it stands on GitHub now. It throws when GitHub doesn't say, and never guesses. */
export const readNow = async (ask: Desk["ask"], secondRead: boolean): Promise<RulesNow> => standing(ask, peopleOf((await repositoryOf(ask)(TABLE)).page), secondRead);

/** Whether this can be asked for here. Code needs a second read before it lands, so without one nothing turns it on. */
export const allowed = (c: Change, secondRead: boolean) => secondRead || !("kind" in c && c.kind === "code" && c.on);

function statusOf(c: Change, login: string) {
  const status = (context: string, yes: boolean, description: string) => ({ context, state: yes ? "success" : "failure", description, target_url: RULES_URL });
  if ("kind" in c) return status(ruleContext(c.kind), c.on, ruleWords(c.kind, c.on, login));
  if ("first" in c) return status(firstContext(c.first), c.on, firstWords(c.first, c.on, login));
  return status(knownContext(c.known), c.words !== null, c.words ?? `taken away by ${login}`);
}
/** Whether things already are as this change would have them. A kind that asks again because one was taken back isn't, so choosing it again writes a new status, whose time starts the count anew. */
function stands(c: Change, { rules, back }: RulesNow): boolean {
  if ("kind" in c) return rules.kinds[c.kind].on === c.on && !brakeOf(c.kind, rules.kinds[c.kind], back);
  if ("first" in c) return rules.first.includes(c.first) === c.on;
  return (rules.known.find((k) => k.number === c.known)?.words ?? null) === c.words;
}
/** GitHub calls a number that no pull request has an error, not an empty answer. */
const noSuch = (e: Error) => { if (/Could not resolve to a PullRequest/.test(e.message)) return { pullRequest: null }; throw e; };

/** Makes one change in the person's own name, and says how everything stands then. It writes only what is missing, and throws when GitHub can't be read. */
export async function change(c: Change, desk: Desk, secondRead: boolean): Promise<Changed> {
  const { ask, asMe, id, wait = pause } = desk;
  const people = peopleOf((await repositoryOf(ask)(TABLE)).page);
  let open = true;
  if ("first" in c && c.on) {
    const { pullRequest: p } = await repositoryOf(ask)(`pullRequest(number: ${c.first}) { state baseRefName }`).catch(noSuch);
    open = p?.state === "OPEN" && p.baseRefName === "main";
  }
  const now = await standing(ask, people, secondRead);
  // The person's own token says who they are and what GitHub lets them do. It is asked last, so that it still holds when the status is written.
  const mine = await asMe(`{ viewer { databaseId login } ${PROJECT} { viewerPermission } }`) as { viewer: { databaseId: number; login: string }; repository: { viewerPermission: string | null } } | null;
  if (!mine) return { why: "signin" };
  if (mine.viewer.databaseId !== id || !WRITES.includes(mine.repository.viewerPermission ?? "")) return { why: "role" };
  // Whatever anybody else writes there wouldn't count, and could hide what somebody chose.
  if (lifts(c) && people.get(mine.viewer.login.toLowerCase()) !== "all") return { why: "role" };
  if (!open) return { why: "closed" };
  if (stands(c, now)) return now;

  const path = `statuses/${RULES_AT}`;
  // The name is spelled as GitHub spells it, because a rule counts only in the very words of whoever made it.
  const r = await desk.write(path, statusOf(c, mine.viewer.login)).catch(() => ({ ok: false, status: 0 }));
  if (!r.ok) {
    console.warn(`/api/rules: GitHub answered ${r.status} to ${path}`);
    return { why: r.status === 401 ? "signin" : "github" };
  }
  // GitHub can be a moment behind what it has just taken.
  for (let again = 0; again <= 3; again++) {
    if (again) await wait(1000);
    const then = await standing(ask, people, secondRead);
    if (stands(c, then)) return then;
  }
  return { why: "github" };
}
