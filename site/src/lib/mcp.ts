// What the MCP server at /api/mcp says. The route gives it the files, so tests can run it without the site.
import { fullName, type Listed, search, SITE } from "./brand.ts";
import { GUIDES, WAYS } from "./guides.ts";
import { english, pathOf } from "./language.ts";
import { contributePrompt } from "./prompts.ts";

/** `place` reads a file from the prepared places, and `repo` one from the repository. */
export type Files = { place(path: string): Promise<string>; repo(path: string): Promise<string> };
type Facts = Record<string, { name?: string; year?: string; architect?: string; wikidata?: string; height?: number }>;
const id = { type: "string", description: "Place id, such as us/chicago" };

const reads = (title: string) => ({ title, annotations: { title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } });
export const TOOLS = [
  { name: "how_to_build", ...reads("How to build with OpenCities"), description: "How to put a real city or national park in 3D into someone's own game, app, map or analysis: the package, its exact calls, working code and the credit to show. Call this first when somebody wants to build something.", inputSchema: { type: "object", properties: { place: { ...id, description: "Place id, such as us/chicago, to get its position too" }, using: { type: "string", enum: Object.keys(WAYS), description: `${Object.entries(WAYS).map(([k, w]) => `${k}: ${w.what}`).join(". ")}. three when left out` } } } },
  { name: "list_places", ...reads("List places"), description: "The cities and national parks on OpenCities, one on each line: id, name, position and page. Give a query to find one.", inputSchema: { type: "object", properties: { query: { type: "string", description: "Part of a place's, state's or country's name, in any of the site's languages" } } } },
  { name: "find_buildings", ...reads("Find buildings"), description: "Search a place's buildings by name. Returns map ids and known facts.", inputSchema: { type: "object", properties: { place: id, query: { type: "string", description: "Part of a building's name" } }, required: ["place", "query"] } },
  { name: "find_work", ...reads("Find something to improve"), description: "Named buildings in a place that nobody has improved yet, tallest first. Good first contributions.", inputSchema: { type: "object", properties: { place: id }, required: ["place"] } },
  { name: "how_to_contribute", ...reads("How to contribute"), description: "Step-by-step instructions for adding or improving a place, area, building, business or the look of the map on OpenCities itself.", inputSchema: { type: "object", properties: { place: { ...id, description: "Place id, for anything inside an existing place" }, subject: { type: "string", description: "What to add or improve, such as add Portland, Maine" } } } },
];

async function guide(files: Files, using: keyof typeof WAYS, place?: Listed) {
  const at = place && `at: [${place.center.join(", ")}]`;
  const steps = [
    "Use the package `opencities` as the guide below shows. Don't guess its calls: they are all in here.",
    place ? `The place is \`${place.id}\`, ${fullName(place)}. Its middle is \`${at}\`.` : "Place ids look like `us/chicago`. Call list_places with a query to find one, and to be sure that it exists.",
    "Start small, with a radius of 1000 meters or less. A whole city is heavy on phones.",
    "Show the credit wherever people can see the city. The data's license requires it. `credit` has it ready, and the finished map shows it by itself.",
    "Open the result through a web server, such as `npx serve`, and look at it before you say that it works. If you can't, say so.",
  ];
  const parts = await Promise.all([GUIDES[0], ...WAYS[using].files].map(async (path) => { const text = (await files.repo(path)).trim(); return path.endsWith(".md") ? text : `# ${path}\n\n\`\`\`${path.split(".").at(-1)}\n${text}\n\`\`\``; }));
  return [`# Build with OpenCities\n\nThis is for ${WAYS[using].what}.\n\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`, ...parts].join("\n\n");
}

async function call(files: Files, name: string, a: Record<string, unknown>) {
  const read = async <T>(path: string) => JSON.parse(await files.place(path)) as T;
  const places = () => read<Listed[]>("index.json");
  const find = async (id: unknown) => { const p = (await places()).find((q) => q.id === id || pathOf(q.id) === `/${id}`); if (!p) throw new Error(`No place "${String(id).slice(0, 60)}". Call list_places for the ids.`); return p; };
  if (name === "how_to_build") {
    const using = a.using ?? "three";
    if (typeof using !== "string" || !Object.hasOwn(WAYS, using)) throw new Error(`"using" is one of ${Object.keys(WAYS).join(", ")}.`);
    return guide(files, using as keyof typeof WAYS, a.place ? await find(a.place) : undefined);
  }
  if (name === "list_places") {
    const query = typeof a.query === "string" ? a.query.slice(0, 100) : "", found = search(await places(), query);
    if (!found.length) return `No place matches "${query}". Call list_places without a query for all of them, or how_to_contribute to add it.`;
    return found.map((p) => `${p.id} | ${fullName(p)} | ${p.center.join(", ")} | ${SITE}${pathOf(p.id)}`).join("\n");
  }
  if (name === "how_to_contribute") {
    return contributePrompt(english, { place: a.place ? await find(a.place) : undefined, subject: typeof a.subject === "string" ? a.subject.slice(0, 200) : undefined });
  }
  if (name !== "find_buildings" && name !== "find_work") throw new Error(`No tool called ${name}.`);
  const p = await find(a.place), facts = await read<Facts>(`${p.id}/facts.json`), edits = await read<{ buildings: Record<string, unknown> }>(`${p.id}/edits.json`);
  const rows = Object.entries(facts).filter(([, f]) => f.name).map(([id, f]) => ({ id, ...f, improved: id in edits.buildings, view: `${SITE}${pathOf(p.id)}?building=${id}` }));
  if (name === "find_work") return rows.filter((r) => !r.improved).sort((x, y) => (y.height ?? 0) - (x.height ?? 0)).slice(0, 20);
  const q = String(a.query ?? "").toLowerCase().trim();
  if (!q) throw new Error("\"query\" is empty.");
  return rows.filter((r) => r.name!.toLowerCase().includes(q)).slice(0, 20);
}

export type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: { name?: string; arguments?: Record<string, unknown>; protocolVersion?: string } };
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

export async function answer(m: Message, files: Files) {
  if (m?.id === undefined || m.id === null) return null;
  const reply = (result: unknown) => ({ jsonrpc: "2.0", id: m.id, result });
  switch (m.method) {
    case "initialize": return reply({ protocolVersion: VERSIONS.includes(m.params?.protocolVersion ?? "") ? m.params!.protocolVersion : VERSIONS[1], capabilities: { tools: {} }, serverInfo: { name: "opencities", title: "OpenCities", version: "0.2.0", websiteUrl: SITE }, instructions: "OpenCities has real cities and national parks in 3D, free and open source, with no key. To build a game, app, map or analysis with one, call how_to_build first. To help improve the map itself, use find_work and how_to_contribute. Building facts come from open map data and may be incomplete." });
    case "ping": return reply({});
    case "tools/list": return reply({ tools: TOOLS });
    case "tools/call":
      try {
        const out = await call(files, m.params?.name ?? "", m.params?.arguments ?? {});
        return reply({ content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out, null, 1) }] });
      } catch (e) { return reply({ content: [{ type: "text", text: (e as Error).message }], isError: true }); }
    default: return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } };
  }
}
