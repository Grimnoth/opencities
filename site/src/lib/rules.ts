import { asks, brakeOf, byAuthor, CHOICES, FIXED, sentenceOf, type Choice, type FileKind, type Kind, type Rules, type TakenBack } from "../../scripts/kinds.mjs";
import type { Item } from "./decisions.ts";
import { conflicts, REQUIRED, TRAINS, type QueuePull } from "./queue.ts";

// "Don't ask me again" on /dev/queue: which kinds of pull requests land by themselves. scripts/kinds.mjs has the rules, and the merge trains use the same ones. /api/rules reads and changes them.
// All of it is off until opencities.dev has the variable RULES set to "on". Until then the page only shows, to people who are signed in, what each choice would let in. The trains have a variable of their own on GitHub.

export { CHOICES, FIXED, type Choice, type Kind, type Rules, type TakenBack };
/** What /api/rules says to anybody. `everything` are the lowercase names of those who can merge everything, whose own code may land by itself. Without `secondRead` code always asks, because nothing gives it the second read that it needs. `off` says that nothing of it is in effect. */
export type RulesNow = { rules: Rules; back: TakenBack[]; everything: string[]; secondRead: boolean; off?: true };
/** One change as the page sends it: a kind, a sentence for Claude that came from a pull request (null takes it away), or one pull request that somebody wants to decide about. */
export type Change = { kind: Choice; on: boolean } | { known: number; words: string | null } | { first: number; on: boolean };
/** Why a change wasn't made: nobody is signed in, they can't write to the repository on GitHub, that pull request isn't open, or GitHub didn't take it. */
export type Refused = { why: "signin" | "role" | "closed" | "github" };
/** What became of it: how everything stands now, or why not. */
export type Changed = RulesNow | Refused;

const numberOf = (n: unknown) => typeof n === "number" && Number.isSafeInteger(n) && n > 0 && n < 1e9;
/** A change that somebody sent, or null when it isn't one. */
export function changeOf(body: unknown): Change | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>, keys = Object.keys(b).sort().join();
  if (keys === "kind,on" && CHOICES.includes(b.kind as Choice) && typeof b.on === "boolean") return { kind: b.kind as Choice, on: b.on };
  if (keys === "first,on" && numberOf(b.first) && typeof b.on === "boolean") return { first: b.first as number, on: b.on };
  if (keys !== "known,words" || !numberOf(b.known)) return null;
  const words = b.words === null ? null : sentenceOf(b.words);
  return b.words === null || words ? { known: b.known as number, words } : null;
}

const people = (now: RulesNow) => new Map(now.everything.map((who) => [who, "all"]));
/** Whether a change lets more land by itself, or tells Claude something, so that only somebody who can merge everything may make it. */
export const lifts = (c: Change): boolean => "kind" in c ? c.on : "first" in c ? !c.on : c.words !== null;
/** Whether somebody may choose. Anybody who can write to the repository on GitHub may make more ask a person, and `more` is for whatever `lifts`. */
export const mayChoose = (who: { login: string; writes?: boolean } | null | undefined, now: RulesNow | null, more = true): boolean => !!who?.writes && (!more || !!now?.everything.includes(who.login.toLowerCase()));
/** The kinds of a pull request on the page's lists, which don't know who can merge. */
export const kindsBy = (p: { kinds?: FileKind[]; author: string | null }, now: RulesNow): Kind[] => byAuthor(p.kinds?.length ? p.kinds : ["always"], p.author, people(now));
/** Whether a kind lands by itself now, and the number that was taken back if that made it ask again. */
export function standsNow(kind: Choice, now: RulesNow): { on: boolean; back: number | null } {
  const rule = now.rules.kinds[kind], back = brakeOf(kind, rule, now.back)?.number ?? null;
  return { on: rule.on && !back && (kind !== "code" || now.secondRead), back };
}
/** Whether a pull request lands by itself once its checks and Claude pass. `plus` are kinds as if somebody had just chosen them, for the question before that. Somebody who wrote on it or took it off a train decides about it. */
export function byItself(p: Pick<QueuePull, "number" | "author" | "helper"> & { kinds?: FileKind[] }, now: RulesNow | null, plus: Choice[] = []): boolean {
  if (!now || p.helper) return false;
  const kinds = kindsBy(p, now), rules = { ...now.rules, kinds: { ...now.rules.kinds } };
  for (const k of plus) rules.kinds[k] = { on: true, by: null, at: Infinity };
  return (now.secondRead || !kinds.includes("code")) && asks(p.number, kinds, rules, now.back) === null;
}
/** Why one that could land by itself waits for a person after all: the second read left it to one, or nothing has come of it since its checks passed and its kinds were chosen, in the time that a merge train can take. Some things only show inside its files, such as an email address, and the page doesn't read those. */
export function stopped(p: Pick<QueuePull, "author" | "since" | "second"> & { kinds?: FileKind[] }, now: RulesNow, at: number): "second" | "slow" | null {
  const kinds = kindsBy(p, now), chosen = kinds.map((k) => now.rules.kinds[k as Choice]?.at ?? 0);
  return leftBySecond(p, kinds) ? "second" : at - Math.max(p.since ?? at, ...chosen) > TRAINS ? "slow" : null;
}
const leftBySecond = (p: Pick<QueuePull, "second">, kinds: Kind[]) => !!p.second && kinds.includes("code");
/** Which of these would land by themselves right away if somebody chose these kinds, and don't now. */
export const letsIn = (list: Item[], now: RulesNow, plus: Choice[]): number[] => list.filter((i) => !["hold", "author", "train"].includes(i.state ?? "") && !conflicts(i) && i.claude === "pass" && REQUIRED.every((name) => i.checks.find((c) => c.name === name)?.result === "pass")
  && !byItself(i, now) && byItself(i, now, plus) && !leftBySecond(i, kindsBy(i, now))).map((i) => i.number);
/** The same for a list that somebody reads before anything is on: code counts too, as if it had its second read. */
export const wouldLetIn = (list: Item[], now: RulesNow, plus: readonly Choice[]): Item[] => { const all = new Set(letsIn(list, now.off ? { ...now, secondRead: true } : now, [...plus])); return list.filter((i) => all.has(i.number)); };
/** The kinds that a Go could stop asking about: those of this pull request that ask now, or null when one of them always does. */
export function offers(p: { kinds?: FileKind[]; author: string | null }, now: RulesNow): Choice[] | null {
  const kinds = kindsBy(p, now), left = kinds.filter((k): k is Choice => (CHOICES as readonly Kind[]).includes(k));
  return left.length < kinds.length || (kinds.includes("code") && !now.secondRead) ? null : left.filter((k) => !standsNow(k, now).on);
}
/** Whether "Don't ask me again" appears beside a Go: for a question that Claude left open, or for kinds that ask now. */
export const offersRule = (p: Parameters<typeof offers>[0] & Pick<QueuePull, "claude">, now: RulesNow | null, allowed: boolean): boolean => !!now && allowed && (p.claude === "unsure" || !!offers(p, now)?.length);

/** `ruleAsk` says why the rules bring one to a person. */
export type RuleItem = Item & { ruleAsk?: "first" | "kinds" | "second" };
/** Moves one between the tabs of /dev/queue as the rules say. `at` is when GitHub was asked. */
export function rulesTab(i: Item, now: RulesNow | null, at: number): RuleItem {
  if (!now || i.state === "hold" || i.state === "author" || i.state === "train") return i;
  if (now.rules.first.includes(i.number)) return i.tab === "auto" ? { ...i, tab: "person", ask: { k: "kind" }, ruleAsk: "first" } : i;
  if (conflicts(i) || i.claude !== "pass" || i.checks.some((c) => c.name !== "sizes" && c.result !== "pass")) return i;
  if (byItself(i, now)) {
    const stop = i.small ? null : stopped(i, now, at);
    // What the second read found stands against the first read's yes, so it doesn't belong under "Claude says go".
    return stop ? { ...i, tab: "person", ask: { k: stop === "slow" ? "slow" : "kind" }, ...(stop === "second" && { ruleAsk: stop, section: i.section === "go" ? "decide" : i.section }) } : { ...i, tab: "auto", ask: null };
  }
  return i.tab === "auto" && i.small ? { ...i, tab: "person", ask: { k: "kind" }, ruleAsk: "kinds" } : i;
}
