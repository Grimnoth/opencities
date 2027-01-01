import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { GUIDES } from "../src/lib/guides.ts";
import { answer, TOOLS } from "../src/lib/mcp.ts";
import { counted, developer } from "../src/lib/mcp-count.ts";

const repo = new URL("../../", import.meta.url);
const PLACES = [
  { id: "us/chicago", name: "Chicago", region: "Illinois", country: "United States", kind: "city", center: [41.88, -87.63], names: { ja: { name: "シカゴ", region: "イリノイ州" } }, insides: ["w1"] },
  { id: "fr/paris", name: "Paris", region: "Île-de-France", country: "France", kind: "city", center: [48.86, 2.34] },
];
const made = { "index.json": PLACES, "us/chicago/facts.json": { w1: { name: "Willis Tower", height: 442 }, w2: { name: "Low Tower", height: 9 }, w3: { height: 80 } }, "us/chicago/edits.json": { buildings: { w2: {} } } };
const files = { place: async (path) => JSON.stringify(made[path]), repo: async (path) => readFileSync(new URL(path, repo), "utf8") };
const ask = (method, params) => answer({ jsonrpc: "2.0", id: 1, method, params }, files);
const call = async (name, args = {}) => { const { result } = await ask("tools/call", { name, arguments: args }); return { text: result.content[0].text, failed: !!result.isError }; };

test("it says hello, and sends people who build to how_to_build", async () => {
  const { result } = await ask("initialize", { protocolVersion: "2025-11-25" });
  assert.equal(result.protocolVersion, "2025-11-25");
  assert.match(result.instructions, /call how_to_build first/);
  assert.equal(await answer({ jsonrpc: "2.0", method: "notifications/initialized" }, files), null);
  assert.equal((await ask("nothing")).error.code, -32601);
});
test("every tool has a title and says that it only reads, as the directories ask", async () => {
  const { tools } = (await ask("tools/list")).result;
  assert.deepEqual(tools.map((t) => t.name), ["how_to_build", "list_places", "find_buildings", "find_work", "how_to_contribute"]);
  for (const t of tools) assert.ok(t.title && t.annotations.title === t.title && t.annotations.readOnlyHint && t.annotations.destructiveHint === false, t.name);
});
test("how_to_build gives the guide, the exact calls, working code and the credit, for each way", async () => {
  for (const f of GUIDES) assert.ok(existsSync(new URL(f, repo)), f);
  for (const [using, has] of [[undefined, ["export type City3D", "importmap"]], ["react", ["export type City3D", "react-three-fiber", "useEffect"]], ["data", ["export type CityData"]], ["map", ["export type MountCity"]]]) {
    const { text, failed } = await call("how_to_build", using ? { using } : {});
    assert.equal(failed, false);
    for (const part of ["npm install opencities", "Show the credit", "list_places", ...has]) assert.ok(text.includes(part), `${using}: ${part}`);
    assert.ok(text.length < 25_000, `${using}: ${text.length} characters`);
  }
  assert.match((await call("how_to_build", { place: "chicago" })).text, /`us\/chicago`, Chicago, Illinois\. Its middle is `at: \[41\.88, -87\.63\]`/);
  for (const args of [{ using: "toString" }, { using: 3 }, { place: "xx/none" }]) assert.equal((await call("how_to_build", args)).failed, true);
});
test("list_places is one short line for each place, and finds them in other languages", async () => {
  assert.equal((await call("list_places")).text.split("\n").length, 2);
  for (const query of ["chicago", "シカゴ", "illinois"]) assert.equal((await call("list_places", { query })).text, "us/chicago | Chicago, Illinois | 41.88, -87.63 | https://opencities.dev/chicago");
  assert.match((await call("list_places", { query: "atlantis" })).text, /No place matches/);
});
test("the tools for contributors still work", async () => {
  assert.deepEqual(JSON.parse((await call("find_buildings", { place: "us/chicago", query: "tower" })).text).map((b) => [b.id, b.improved]), [["w1", false], ["w2", true]]);
  assert.deepEqual(JSON.parse((await call("find_work", { place: "chicago" })).text).map((b) => b.id), ["w1"]);
  assert.match((await call("how_to_contribute", { subject: "add Portland, Maine" })).text, /I want to add Portland, Maine\./);
  assert.equal((await call("find_buildings", { place: "us/chicago", query: " " })).failed, true);
  assert.equal((await call("nothing")).failed, true);
  assert.equal(TOOLS.length, 5);
});
test("only connecting and tool calls are counted, with names from our own lists and nothing that was asked", () => {
  const hello = (clientInfo) => counted({ id: 1, method: "initialize", params: { clientInfo } });
  assert.deepEqual(counted({ id: 1, method: "tools/call", params: { name: "find_buildings", arguments: { place: "us/chicago", query: "Ana's home" } } }), ["connector tool called", { tool: "find_buildings" }]);
  for (const name of ["ana@example.org", "toString", undefined, 3]) assert.deepEqual(counted({ id: 1, method: "tools/call", params: { name } }), ["connector tool called", { tool: "unknown" }]);
  for (const [name, app] of [["claude-code", "Claude Code"], ["claude-ai", "Claude"], ["codex-mcp-client", "Codex"], ["cursor-vscode", "Cursor"], ["Visual Studio Code", "VS Code"], ["Claude of ana@example.org", "Claude"], ["Ana's agent", "other"], ["", "unnamed"], [3, "unnamed"]]) assert.deepEqual(hello({ name, version: "1", title: "Ana" }), ["connector connected", { app }]);
  assert.deepEqual(hello(undefined), ["connector connected", { app: "unnamed" }]);
  for (const m of [{ id: 1, method: "tools/list" }, { id: 1, method: "ping" }, { method: "notifications/initialized" }, { method: "tools/call", params: { name: "find_work" } }, { id: 1 }, { id: 1, method: "initialize", params: null }]) assert.equal(counted(m)?.[1].app ?? null, m.method === "initialize" ? "unnamed" : null);
});
test("a developer is a code made from the connection, the same for connecting and for calls, and never the address", () => {
  const hello = (name) => ({ id: 1, method: "initialize", params: { clientInfo: { name } } }), call = { id: 2, method: "tools/call", params: { name: "find_work" } }, ip = "203.0.113.7";
  const who = developer("s", hello("claude-code"), ip, "claude-code/2.1");
  assert.match(who, /^developer-[0-9a-f]{32}$/); assert.ok(!who.includes(ip));
  for (const [m, agent] of [[call, "claude-code/2.2"], [call, null], [hello("codex-mcp-client"), null]]) assert.equal(developer("s", m, ip, agent), who);
  assert.notEqual(developer("s", call, "203.0.113.8", null), who);
  assert.notEqual(developer("another", call, ip, null), who);
  // Claude and ChatGPT connect from their own servers, so an address there is nobody's.
  for (const [m, agent] of [[hello("claude-ai"), null], [hello("Anthropic/ClaudeAI"), null], [call, "Claude-User"], [call, "openai-mcp/1.0.0"]]) assert.equal(developer("s", m, ip, agent), null);
  for (const none of [null, "", " "]) assert.equal(developer("s", call, none, null), null);
});
