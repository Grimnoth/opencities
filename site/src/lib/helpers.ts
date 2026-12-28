import type { Pull } from "./merged.ts";

/** Who makes each AI model or tool, by the start of its name. */
const COMPANIES: [string, RegExp][] = [["Anthropic", /^Claude/], ["OpenAI", /^(GPT|Codex)/], ["Google", /^Gemini/], ["GitHub", /^GitHub Copilot/], ["Cognition", /^Devin/], ["xAI", /^Grok/], ["Mistral", /^Mistral/]];
export const companyOf = (name: string) => COMPANIES.find(([, is]) => is.test(name))?.[0] ?? name;

/** The usual name of what signed, or null for a person. */
function modelOf(signature: string): string | null {
  const s = signature.replace(/\(.*?\)|\[bot\]/g, "").trim();
  const claude = s.match(/^claude(?: code)?(?: (opus|sonnet|haiku|fable)(?: ([\d.]+))?)?$/i);
  if (claude) return ["Claude", claude[1] && claude[1][0].toUpperCase() + claude[1].slice(1).toLowerCase(), claude[2]].filter(Boolean).join(" ");
  if (/^(gpt-[\d.]+|gemini [\d.]+|grok [\d.]+)( [a-z][\w.-]*)*$/i.test(s) || /^(codex|gemini|grok)$/i.test(s)) return s.toLowerCase().replace(/^gpt/, "GPT").replace(/(^| )[a-z]/g, (c) => c.toUpperCase());
  if (/^(github )?copilot/i.test(s)) return "GitHub Copilot";
  if (/^devin(-ai-integration| ai)?$/i.test(s)) return "Devin";
  return /^mistral vibe/i.test(s) ? "Mistral Vibe" : null;
}

/** The AI models that signed a pull request: with a `Co-authored-by` line in a commit, with the `Generated with` line that their tool adds to the description, or with the start of the branch name that only their tool uses. Other words don't count, because a description can also name a reviewer. */
export function helpersIn(messages: string[], branch = "", description = ""): string[] {
  const all = [...new Set(messages.flatMap((m) => [...m.matchAll(/^co-authored-by:\s*([^<\n]+)/gim)].flatMap((x) => modelOf(x[1]) ?? [])).concat([...description.matchAll(/^\W*generated (?:with|by) \[?(claude code|codex|devin|mistral vibe)\b/gim)].flatMap((x) => modelOf(x[1]) ?? []), /^devin\//.test(branch) ? ["Devin"] : []))];
  return all.filter((n) => n !== "Claude" || !all.some((x) => x.startsWith("Claude ")));
}

export type Model = { name: string; company: string; rank: number; /** Merged pull requests it signed. */ merged: number; /** How many people it worked with. */ people: number; /** The places it helped to add, by id. */ places: string[] };
/** Every AI model by the merged work it signed. A pull request that two models signed counts for both. */
export function modelRanks(pulls: Pick<Pull, "user" | "files" | "ai">[]): Model[] {
  const all = new Map<string, { merged: number; people: Set<string>; places: Set<string> }>();
  for (const p of pulls) for (const name of p.ai ?? []) {
    const m = all.get(name) ?? { merged: 0, people: new Set(), places: new Set() };
    all.set(name, m); m.merged++; m.people.add(p.user.login.toLowerCase());
    for (const f of p.files) { const id = f.match(/^\+places\/([^/]+\/[^/]+)\/place\.json$/)?.[1]; if (id) m.places.add(id); }
  }
  const list = [...all].map(([name, m]) => ({ name, company: companyOf(name), merged: m.merged, people: m.people.size, places: [...m.places] })).sort((a, b) => b.merged - a.merged || a.name.localeCompare(b.name));
  return list.map(({ name, company, ...m }) => ({ name, company, rank: 1 + list.findIndex((x) => x.merged === m.merged), ...m }));
}

export type Models = { list: Model[]; /** Merged pull requests that name no AI. */ silent: number; /** All that GitHub has told about. */ total: number };
export function modelsOf(pulls: Pick<Pull, "user" | "files" | "ai">[]): Models {
  const told = pulls.filter((p) => p.ai);
  return { list: modelRanks(told), silent: told.filter((p) => !p.ai!.length).length, total: told.length };
}
