/** Keeps the page that frames.mjs opens away from the computer and the network, and proves that Chrome's sandbox is on. */
import { createServer } from "node:net";

/** Fails after a while instead of waiting forever. */
export function within(work, ms, what) {
  let timer;
  return Promise.race([work, new Promise((_, fail) => { timer = setTimeout(() => fail(Error(`${what} took longer than ${ms / 1000} s.`)), ms); })]).finally(() => clearTimeout(timer));
}

/** A proxy that hangs up on everyone. */
export const deadProxy = () => new Promise((done, fail) => {
  const server = createServer((socket) => { socket.on("error", () => {}); socket.destroy(); });
  server.once("error", fail).listen(0, "127.0.0.1", () => done(server));
});

/**
 * Sends everything except our own servers to the dead proxy. Chrome's network process does this, so it also holds for WebSockets,
 * workers and other ports of this computer, whatever the page does. Playwright's routes would miss some of those and slow the page down.
 * "<-loopback>" comes first, because Chrome lets the last rule that fits win.
 */
export const fence = (proxyPort, ports) => [
  `--proxy-server=http://127.0.0.1:${proxyPort}`,
  `--proxy-bypass-list=${["<-loopback>", ...ports.map((port) => `127.0.0.1:${port}`)].join(";")}`,
  "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
  "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
  "--webrtc-ip-handling-policy=disable_non_proxied_udp",
  "--disable-quic",
];

/** Does the text of chrome://sandbox say that both layers are on: namespaces and seccomp? */
export function sandboxed(text) {
  const says = (name, value) => new RegExp(`^\\s*${name}\\s+${value}\\s*$`, "m").test(text);
  return says("Layer 1 Sandbox", "Namespace") && says("PID namespaces", "Yes") && says("Network namespaces", "Yes") && says("Seccomp-BPF sandbox", "Yes")
    && /You are adequately sandboxed/.test(text) && !/NOT adequately sandboxed/i.test(text);
}

/** Is this WebGL renderer the M2's own graphics chip, through Vulkan? */
export const isM2Vulkan = (chip) => /^ANGLE \(.*\bVulkan\b/.test(chip) && /\bApple M2\b/.test(chip) && !/swiftshader|llvmpipe|lavapipe/i.test(chip);

const CHIP = `(() => { const gl = document.createElement("canvas").getContext("webgl2"); const names = gl?.getExtension("WEBGL_debug_renderer_info"); return gl ? String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ""; })()`;

/** Throws unless the sandbox and the M2's graphics chip are both in use. Call it before the browser opens any other page. */
export async function proveSandbox(browser, ms = 30_000) {
  return within((async () => {
    const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: false });
    const page = await context.newPage(), wire = await context.newCDPSession(page);
    // Straight to Chrome, because its own pages may refuse Playwright's eval.
    const read = async (expression) => String((await wire.send("Runtime.evaluate", { expression, returnByValue: true })).result.value ?? "");
    await page.goto("chrome://sandbox", { timeout: ms });
    let text = "";
    // The page fills itself in just after it loads.
    for (let i = 0; i < 40 && !/adequately sandboxed/i.test(text); i++) {
      if (i) await new Promise((r) => setTimeout(r, 250));
      text = await read("document.body?.innerText");
    }
    if (!sandboxed(text)) throw Error(`Chrome's sandbox isn't fully on:\n${text.slice(0, 2000) || "chrome://sandbox is empty"}`);
    await page.goto("about:blank", { timeout: ms });
    const chip = await read(CHIP);
    if (!isM2Vulkan(chip)) throw Error(`Not the M2 through Vulkan: ${chip || "no WebGL"}`);
    await context.close();
    return { sandbox: text, chip };
  })(), ms, "Checking the sandbox");
}
