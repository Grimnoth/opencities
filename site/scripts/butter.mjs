// Trusted entry point inside the private namespace. No imports or child programs from /input.
import { deepStrictEqual, ok } from "node:assert/strict";
import { proof, SIZE } from "./frame-proof.mjs";
import { metrics, places } from "./butter-result.mjs";
import { within } from "./frame-sandbox.mjs";

Object.assign(process.env, { A: "/input/base", B: "/input/head", ANGLE: "vulkan", CHROMIUM: "/usr/bin/chromium", RUNS: "7" });
const { measure } = await import("./frames.mjs");
const results = {};
const first = await measure(places);
const repeat = await measure(places, async (browser, sites) => {
  const open = async () => {
    const context = await browser.newContext({ viewport: SIZE, serviceWorkers: "block", acceptDownloads: false });
    return { page: await context.newPage(), close: () => context.close() };
  };
  for (const place of places) {
    results[place] = { proof: await within(proof(browser, sites, place, { open }), 300000, "Picture controls") };
  }
});
for (const place of places) {
  const groups = [first, repeat].flatMap((run) => run.results.filter((v) => v.place === place).map((v) => v.visits));
  const row = results[place];
  row.timings = {};
  row.counts = true;
  for (const metric of metrics) {
    const [route, stat] = metric.split(".");
    row.timings[metric] = groups.map((visits) => visits.map((v) => stat ? v.parts[route][stat] : v.opens));
    if (!stat || stat !== "middle") continue;
    const sequences = groups.flat().map((v) => {
      const { counts } = v.parts[route];
      deepStrictEqual(v.buffer, groups[0][0].buffer);
      ok(v.buffer.length === 2 && v.buffer.every((n) => Number.isInteger(n) && n > 0));
      ok(counts.length === 120 && counts.every((pair) => pair.length === 2 && pair.every((n) => Number.isFinite(n) && n > 0)));
      return JSON.stringify(counts);
    });
    row.counts &&= new Set(sequences).size === 1;
  }
}
console.log(JSON.stringify(results));
