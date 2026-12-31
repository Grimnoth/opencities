import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("showing the train menu again reads the running viewer's rate without changing it", async (t) => {
  const dir = mkdtempSync(join(import.meta.dirname, ".train-speed-")), outfile = join(dir, "tool.cjs");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  await build({ entryPoints: [join(import.meta.dirname, "../src/components/tool.tsx")], bundle: true, platform: "node", external: ["react", "next"], outfile });
  const { TrainSpeed } = (await import(outfile)).default;
  for (const [speed, label] of [[0, "Paused"], [0.5, "0.5×"], [2, "2×"]]) {
    const trainSpeed = (rate) => { assert.equal(rate, undefined); return speed; };
    const html = renderToStaticMarkup(createElement(TrainSpeed, { trainSpeed, below: false }));
    assert.ok(html.includes(`aria-label="Train speed: ${label}"`), html);
  }
});
