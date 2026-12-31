// One thread of side-by-side.mjs. It checks the places that it is given, one after another.
import { parentPort, workerData } from "node:worker_threads";
import { checkOne } from "./check.mjs";

parentPort.on("message", async ({ i, folder }) => {
  try { parentPort.postMessage({ i, answer: await checkOne(folder, workerData.more) }); } catch (e) { parentPort.postMessage({ i, error: e.stack ?? String(e) }); }
});
