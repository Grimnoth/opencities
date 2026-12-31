// Runs in the test account, before the first test: Chrome has to start in its sandbox and draw with the real graphics chip, and the other accounts' files have to stay closed.
import { readdirSync } from "node:fs";
import { chromium } from "playwright-core";

let bad = false;
const say = (what, ok) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); bad ||= !ok; };
for (const name of readdirSync("/Users").filter((n) => n !== "Shared" && !n.startsWith("."))) {
  let open = true;
  try { readdirSync(`/Users/${name}`); } catch { open = false; }
  say(`/Users/${name} is closed to the test account`, !open);
}
const browser = await chromium.launch({ chromiumSandbox: true, timeout: 60_000, args: ["--use-angle=metal", "--enable-gpu"] });
const page = await browser.newPage(), chip = await page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"), x = gl?.getExtension("WEBGL_debug_renderer_info"); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "nothing"; });
await browser.close();
say(`Chrome draws with ${chip}`, /Apple M/.test(chip) && !/swiftshader/i.test(chip));
process.exit(bad ? 1 : 0);
