import { code } from "./limits.ts";
import { type Message, TOOLS } from "./mcp.ts";

/** Apps we know, by a part of the name they give. The first match counts, so the narrower names come first. */
const APPS: [RegExp, string][] = [
  [/claude.?code/i, "Claude Code"], [/claude|anthropic/i, "Claude"], [/codex/i, "Codex"], [/chatgpt|openai/i, "ChatGPT"], [/cursor/i, "Cursor"], [/windsurf/i, "Windsurf"],
  [/copilot/i, "GitHub Copilot"], [/visual studio code|vscode/i, "VS Code"], [/antigravity/i, "Antigravity"], [/gemini/i, "Gemini"], [/grok/i, "Grok"], [/inspector/i, "MCP Inspector"],
];

/** The name on our own list for what an app calls itself. */
const known = (name: unknown) => (typeof name === "string" ? APPS.find(([is]) => is.test(name))?.[1] : undefined);

/**
 * What to count for a message to the MCP server, or null for nothing.
 * Both names come from our own fixed lists, never from the message, because someone could put a person's name in it. What an app asks for is never counted either.
 * An app says its name only when it connects, and nothing ties its later calls to that, so these are two separate counts.
 */
export function counted(m: Message): [event: string, about: Record<string, string>] | null {
  if (m.id === undefined || m.id === null) return null;
  if (m.method === "tools/call") return ["connector tool called", { tool: TOOLS.find((t) => t.name === m.params?.name)?.name ?? "unknown" }];
  if (m.method !== "initialize") return null;
  const name = m.params?.clientInfo?.name;
  return ["connector connected", { app: typeof name === "string" && name ? known(name) ?? "other" : "unnamed" }];
}

/** These connect from their company's servers, so their address says nothing about who uses them. */
const HOSTED = ["Claude", "ChatGPT"];
/**
 * A code for the connection a message came from, so that we can count developers and see how many come back. Null when it can't stand for one.
 * It is made with a secret that only our server has, and the address itself is never sent or kept. One home or office is one code, and a new address gets a new one.
 * The app isn't part of it, because a tool call doesn't say reliably which app it is from.
 */
export function developer(secret: string, m: Message, address: string | null, agent: string | null): string | null {
  const at = address?.trim().toLowerCase();
  if (!at || [m.params?.clientInfo?.name, agent].some((name) => HOSTED.includes(known(name) ?? ""))) return null;
  return `developer-${code(secret, `connector ${at}`)}`;
}
