// Checks the places of each pull request alone, on the newest main, before its train leaves.
// A rule that came to main after a pull request's own checks would otherwise stop a whole train. On December 31, 2026 two such cities cost seven others 35 minutes.
// Only the code of main runs here, and it gets no login. The files of the pull request are read as data, as `git show` reads them.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "./pull-request.mjs";
import { git, joinsAs } from "./train.mjs";

// A city's own build script doesn't say what passes, and it never runs here.
const OWN = /^packages\/opencities\/src\/builder\/cities\/[a-z]{2}-[^/]+$/;
const PLACE = /^(places\/[^/]+\/[^/]+)\//, NEEDS = ["/package.json", "/package-lock.json", "/packages/opencities/package.json", "/site/package.json", "/packages/opencities/src/"];
const ASK = `const [,, at, ...folders] = process.argv, { checkOne } = await import(at + "/packages/opencities/src/check.mjs"), bad = [];
for (const f of folders) for (const [kind, m] of (await checkOne(f, { base: null, files: [], touched: false })).said) if (kind === "error") bad.push(m);
console.log("\\n" + JSON.stringify(bad));`;

/** The places that these files are in, or none when the pull request also changes what checks them, because then the rules of main aren't the ones that it is for. More than 12 take too long here, and the train checks them anyway. */
export function placesOf(paths) {
  const places = [...new Set(paths.map((p) => PLACE.exec(p)?.[1]).filter(Boolean))];
  return places.length > 12 || paths.some((p) => /^(packages|package|site\/package)/.test(p) && !OWN.test(p)) ? [] : places;
}

/** Why each of these pull requests fails the check of places on `base` by itself. One that couldn't be checked isn't in it, because the train still checks everything.
 *  @param {string} cwd @param {string} base @param {{ number: number }[]} cars @param {(line: string) => void} [say]
 *  @param {(at: string) => Promise<any>} [install] @returns {Promise<Map<number, string>>} */
export async function failsAlone(cwd, base, cars, say = console.log, install = (at) => run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: at, bare: true, timeout: 120_000 }), minutes = 4) {
  // The job that joins the train has ten minutes for everything. What is left when these are over goes unchecked, because the train still checks it.
  const bad = new Map(), jobs = [], end = Date.now() + minutes * 60_000;
  for (const { number } of cars) {
    const { tree, changed } = await joinsAs(cwd, base, number), places = placesOf((changed ?? []).map((c) => c.path));
    if (places.length) jobs.push({ number, tree, places });
  }
  if (!jobs.length) return bad;
  const at = await mkdtemp(join(tmpdir(), "alone-"));
  try {
    await git(cwd, "worktree", "add", "-q", "--no-checkout", "--detach", at, base);
    await git(at, "sparse-checkout", "set", "--no-cone", ...NEEDS, "/places/*/*/place.json", ...jobs.flatMap((j) => j.places.map((p) => `/${p}/`)));
    await git(at, "checkout", "-q", "--detach", base);
    const ready = await install(at);
    if (!ready.ok) { say("The places couldn't be checked before the train leaves, so only the train itself checks them."); return bad; }
    for (const { number, tree, places } of jobs) {
      const time = end - Date.now();
      if (time <= 0) { say(`#${number} wasn't checked by itself, because the time was over, so the train does it.`); continue; }
      // Only its places come from the pull request. Everything that runs stays as it is on main.
      const kept = [];
      for (const p of places) {
        await rm(join(at, p), { recursive: true, force: true });
        if (!(await run("git", ["cat-file", "-e", `${tree}:${p}/place.json`], { cwd: at })).ok) continue;
        await git(at, "restore", "--ignore-skip-worktree-bits", `--source=${tree}`, "--worktree", "--", p);
        kept.push(p);
      }
      const r = await run("node", ["--input-type=module", "-e", ASK, "alone", at, ...kept], { cwd: at, bare: true, timeout: Math.min(time, 120_000) });
      let said = null; try { said = JSON.parse(r.said.split("\n").at(-1)); } catch { /* It broke off, which says nothing about the pull request. */ }
      if (r.ok && Array.isArray(said) && said.length) bad.set(number, `its places fail the check on the newest main: ${said[0]}${said.length > 1 ? `, and ${said.length - 1} more` : ""}`);
      else if (!r.ok || !Array.isArray(said)) say(`#${number} couldn't be checked by itself, so the train does it.`);
    }
    return bad;
  } catch (e) { say(`The places couldn't be checked before the train leaves: ${e.message.split("\n").at(-1)}`); return bad; }
  finally { await git(cwd, "worktree", "remove", "--force", at).catch(() => {}); await rm(at, { recursive: true, force: true }); }
}
