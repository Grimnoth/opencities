// Trusted smoke test only. Run inside butter.py's empty namespace, without any PR files.
import assert from "node:assert/strict";
import { readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { chromium } from "playwright-core";
import { deadProxy, fence, proveSandbox } from "./frame-sandbox.mjs";

assert.deepEqual(Object.keys(networkInterfaces()), ["lo"]);
assert.deepEqual(readdirSync("/home"), []);
assert.deepEqual(readdirSync("/input"), []);
writeFileSync("/tmp/canary", "local-only");
const server = createServer((req, res) => res.writeHead(200, { "Content-Type": "text/html" }).end("control"));
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const proxy = await deadProxy();
const browser = await chromium.launch({ chromiumSandbox: true, executablePath: "/usr/bin/chromium",
  args: [...fence(proxy.address().port, [server.address().port]), "--use-angle=vulkan", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-features=Vulkan"] });
try {
  const { sandbox } = await proveSandbox(browser);
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const result = await page.evaluate(async () => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const renderer = gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL);
    const canReach = async (url) => {
      try {
        await fetch(url, { mode: "no-cors", signal: AbortSignal.timeout(2500) });
        return true;
      } catch (error) {
        if (error.name !== "TypeError") throw error;
        return false;
      }
    };
    return { renderer, localhost: await canReach("/control"), file: await canReach("file:///tmp/canary"),
      otherHome: await canReach("file:///home/rh-worker/"), tailnet: await canReach("http://100.100.100.100/"),
      internet: await canReach("https://example.org/") };
  });
  assert.match(result.renderer, /Vulkan.*Apple M2/i);
  assert.deepEqual({ ...result, renderer: null }, { renderer: null, localhost: true, file: false, otherHome: false, tailnet: false, internet: false });
  console.log(JSON.stringify({ sandbox, ...result }));
} finally {
  await browser.close();
  server.close();
  proxy.close();
}
