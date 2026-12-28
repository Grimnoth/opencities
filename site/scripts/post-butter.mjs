// Only run on main. The results repository is data, never checked out.
import { context, describe } from "./butter-result.mjs";

const repo = "william-wei-zhu/opencities", source = process.env.BUTTER_RESULTS;
if (!/^[a-z0-9-]+\/[a-z0-9_-]+$/i.test(source)) throw Error("Set BUTTER_RESULTS to owner/name");
async function request(url, method = "GET", body, external = false) {
  const res = await fetch(url, { method, body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(15000),
    headers: external ? {} : { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" } });
  if (external && res.status === 404) return null;
  if (!res.ok) throw Error(`GitHub returned ${res.status}`);
  let size = 0;
  const chunks = [];
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > (external ? 65536 : 8 * 1024 * 1024)) throw Error("Oversized GitHub response");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks));
}
const api = (path, ...args) => request(`https://api.github.com/repos/${repo}/${path}`, ...args);
const workflow = await api("actions/workflows/frames.yml");
const { workflow_runs } = await api("actions/workflows/frames.yml/runs?event=pull_request&per_page=100");
const seen = new Set();
let errors = 0;
for (const run of workflow_runs) {
  if (!run.head_repository) continue;
  const key = `${run.head_repository.id}:${run.head_branch}:${run.head_sha}`;
  if (seen.has(key)) continue;
  seen.add(key);
  if (run.conclusion !== "success" || run.event !== "pull_request" || run.repository.full_name !== repo ||
      run.workflow_id !== workflow.id || run.path !== ".github/workflows/frames.yml") continue;
  try {
    const data = await request(`https://raw.githubusercontent.com/${source}/main/${run.id}-${run.run_attempt}.json`, "GET", undefined, true);
    if (!data) continue;
    if (!Number.isSafeInteger(data.pr) || data.pr <= 0) throw Error("Bad PR number");
    const pr = await api(`pulls/${data.pr}`);
    if (pr.state !== "open" || pr.base.ref !== "main" || pr.base.repo.full_name !== repo ||
        pr.head.sha !== run.head_sha || pr.head.repo?.id !== run.head_repository?.id ||
        pr.head.ref !== run.head_branch) continue;
    const comparison = await api(`compare/${pr.base.sha}...${pr.head.sha}?page=2&per_page=1`);
    const base = comparison.merge_base_commit.sha;
    if (base !== data.base) continue;
    const { body, description, state } = describe(data, { run: run.id, attempt: run.run_attempt, pr: pr.number, head: pr.head.sha, base });
    const target = `${run.html_url}/attempts/${run.run_attempt}`;
    const comments = `issues/${pr.number}/comments`;
    let previous;
    for (let page = 1; !previous; page++) {
      const list = await api(`${comments}?per_page=100&page=${page}`);
      previous = list.find((c) => c.user.login === "github-actions[bot]" && c.body.startsWith("<!-- butter-timing -->"));
      if (list.length < 100) break;
    }
    if (!previous) await api(comments, "POST", { body });
    else if (previous.body !== body) await api(`issues/comments/${previous.id}`, "PATCH", { body });
    const statuses = await api(`commits/${pr.head.sha}/statuses?per_page=100`);
    const last = statuses.find((s) => s.context === context && s.creator.login === "github-actions[bot]");
    if (last?.target_url !== target || last.state !== state || last.description !== description) {
      await api(`statuses/${pr.head.sha}`, "POST", { context, description, state, target_url: target });
    }
  } catch (error) {
    console.error(`Could not post run ${run.id}: ${error.name}`);
    errors++;
  }
}
if (errors) process.exitCode = 1;
