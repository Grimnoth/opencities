// Adds the Mac mini's daily round to timings.json on the branch `measurements`, which /dev/metrics reads. It writes nothing else.
//   RESULT='{"timings":[…]}' node site/scripts/round-result.mjs    on GitHub, from main. See .github/workflows/speed-result.yml
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { add, checked } from "./round.mjs";

const BRANCH = "measurements", FILE = "timings.json";

/** The round's clean lines. Throws unless the mini measured it today or yesterday. */
export function fresh(result, now = Date.now()) {
  const lines = checked(result?.timings), age = now - Date.parse(lines[0].date);
  if (lines[0].machine !== "mac-mini") throw new Error("Not from the Mac mini");
  if (age < 0 || age > 2 * 86_400_000) throw new Error("Not a round of today or yesterday");
  return lines;
}

/** `api(path, method, body)` answers with GitHub's JSON, or null when there is no such thing. */
export async function save(lines, api) {
  const { commit, date } = lines[0], message = `Add the round of ${date}`;
  if (!["ahead", "identical"].includes((await api(`compare/${commit}...main`))?.status)) throw new Error("That commit isn't on main");
  if (await api(`git/ref/heads/${BRANCH}`)) {
    const file = await api(`contents/${FILE}?ref=${BRANCH}`), text = file && Buffer.from((await api(`git/blobs/${file.sha}`)).content, "base64").toString();
    // GitHub refuses this when the file has changed since, so nobody's lines get lost.
    return api(`contents/${FILE}`, "PUT", { message, branch: BRANCH, content: Buffer.from(add(text, lines)).toString("base64"), ...(file && { sha: file.sha }) });
  }
  // The first round. The branch starts empty, without the project's files and history.
  const tree = await api("git/trees", "POST", { tree: [{ path: FILE, mode: "100644", type: "blob", content: add(null, lines) }] });
  const first = await api("git/commits", "POST", { message, tree: tree.sha, parents: [] });
  return api("git/refs", "POST", { ref: `refs/heads/${BRANCH}`, sha: first.sha });
}

async function api(path, method = "GET", body) {
  const r = await fetch(`https://api.github.com/repos/william-wei-zhu/opencities/${path}`, { method, signal: AbortSignal.timeout(20_000), headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: "application/vnd.github+json" }, body: body && JSON.stringify(body) });
  if (r.status === 404 && method === "GET") return null;
  if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`);
  return r.json();
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  await save(fresh(JSON.parse(process.env.RESULT)), api);
  console.log("Saved");
}
