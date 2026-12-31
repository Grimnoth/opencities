// Makes places on a thread of its own, for `makers.mjs`. The code of `place.mjs` comes in one piece from `prepare.mjs`.
import { parentPort, workerData } from "node:worker_threads";
import sharp from "sharp";

const { makePlace } = await import(`data:text/javascript;base64,${workerData}`);
parentPort.on("message", async (given) => {
  try { parentPort.postMessage({ made: await makePlace({ ...given, sharp }) }); } catch (error) { parentPort.postMessage({ error }); }
});
