/** Keeps the page that frames.mjs opens away from the network. */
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
