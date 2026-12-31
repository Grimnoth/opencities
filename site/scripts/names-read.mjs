// Lets Claude read the names that a pull request brings to a place, because the map sometimes names a home after the people who live there.
// claude-review.mjs asks it, only while the repository variable NAMES_READ is `on`. The review itself never sees these files, because they are far too large.
// The answer holds map ids and nothing else, so no name of a private person can end up on GitHub.

const FILE = /^(places\/[^/]+\/[^/]+)\/(facts|street)\.json$/;
/** Letters, more than all of Tokyo has. A pull request with more goes to a person. */
const MOST = 1_500_000;

/** Whether a pull request changes a file that holds names from the map. */
export const holdsNames = (files) => files.some((f) => FILE.test(f.filename) && f.status !== "removed");

/**
 * The new names of each place that `files` change, one per line with its map id and kind, and the place each id is in.
 * `now` reads a file of the pull request, by what GitHub lists of it, and `main` a path on main, where null means that there is none.
 */
export async function newNames(files, { now, main }) {
  // Only here, because auto-merge.mjs loads this file too, in a job that checks out nothing but site/.
  const { namesToRead } = await import("../../packages/opencities/src/private.mjs");
  const places = [...new Set(files.filter((f) => f.status !== "removed").map((f) => FILE.exec(f.filename)?.[1]).filter(Boolean))], ids = new Map(), lines = [];
  for (const place of places) {
    const both = async (name) => {
      const path = `${place}/${name}.json`, changed = files.find((f) => f.filename === path), old = await main(path).then((text) => (text === null ? {} : JSON.parse(text)));
      return { old, new: changed?.status === "removed" ? {} : changed ? JSON.parse(await now(changed)) : old };
    };
    const [facts, street] = await Promise.all([both("facts"), both("street")]);
    const { homes, shops } = namesToRead({ facts: facts.new, shops: street.new.shops }, { facts: facts.old, shops: street.old.shops });
    for (const { id, kind, name } of [...homes, ...shops]) { ids.set(id, place); lines.push({ id, line: JSON.stringify([id, kind, name]) }); }
  }
  return { ids, lines, tooMany: lines.reduce((sum, { line }) => sum + line.length, 0) > MOST };
}

/** What the answer has to look like: ids only. */
export const NAMES_SCHEMA = {
  type: "object", additionalProperties: false, required: ["homes"],
  properties: { homes: { type: "array", items: { type: "string" }, description: "The map ids, such as w123456, of the lines that may say who lives in a home. Empty when there are none" } },
};

/** What a review says about the ids that Claude named. An id that wasn't in the list is left out. */
export function homesFound(said, ids) {
  const found = [...new Set(said)].filter((id) => ids.has(id)), places = [...new Set(found.map((id) => ids.get(id)))];
  return places.map((place) => {
    const here = found.filter((id) => ids.get(id) === place), some = here.slice(0, 30);
    return {
      file: `${place}/facts.json and street.json`,
      problem: `${here.length === 1 ? "A name" : `${here.length} names`} may say who lives in a home: ${some.join(", ")}${here.length > some.length ? ` and ${here.length - some.length} more` : ""}.`,
      change: "Read each one. Take out those that name the people who live there, as \"Keep private homes out\" in AGENTS.md says, and never write the name here. For the others, say why they are fine.",
    };
  });
}

/** Adds what the names said to the review's own answer. A name can only make a pass a doubt: whether somebody lives there is for a person to decide. `ask` is the question for the card, which never holds a name. */
export function withHomes(answer, found) {
  if (!found.length) return answer;
  const ask = { question: "Are the names that Claude picked out fine to show, because they don't say who lives there?", fact: found[0].problem };
  return {
    ...answer, ask, verdict: answer.verdict === "pass" ? "unsure" : answer.verdict, findings: [...found, ...answer.findings],
    ...(answer.card && { card: { ...answer.card, recommend: "Not yet", why: "Some new names may say who lives in a home. The author reads them first, and takes out those that do." } }),
  };
}
