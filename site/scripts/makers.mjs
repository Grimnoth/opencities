// Makes several places at once, because one after another took a build about 15 minutes with 400 places on December 31, 2026.
import { availableParallelism, totalmem } from "node:os";
import { Worker } from "node:worker_threads";

/** How much memory each place may need while it is made. The largest cities take the most. */
const EACH = 2.5e9;
/** How many places fit at once on this computer, by its processors and its memory. A container can have less than the computer it runs on. */
export const roomFor = ({ cores = availableParallelism(), memory = Math.min(totalmem(), process.constrainedMemory() || Infinity) } = {}) => Math.max(1, Math.min(cores, Math.floor(memory / EACH)));

/** Threads that make places with `code`, the text of `place.mjs` in one piece. `make` takes what `makePlace` takes, apart from functions, and waits for a free thread. A thread that stops fails only the place it was making, and `close` ends all of them. */
export function makersOf(code, many = roomFor(), file = new URL("./maker.mjs", import.meta.url)) {
  const free = [], waiting = [], jobs = new Map();
  const next = () => { while (waiting.length && (free.length || jobs.size < many)) { const one = free.pop() ?? started(), job = waiting.shift(); jobs.set(one, job); one.postMessage(job.given); } };
  const started = () => {
    const one = new Worker(file, { workerData: Buffer.from(code).toString("base64") });
    const end = (how, value, gone) => { const job = jobs.get(one); if (gone) jobs.delete(one); else { jobs.set(one, null); free.push(one); } job?.[how](value); next(); };
    one.on("message", ({ made, error }) => (error ? end("fail", error) : end("done", made)));
    one.on("error", (error) => end("fail", error, true));
    one.on("exit", (how) => { if (jobs.get(one)) end("fail", new Error(`The thread that made ${jobs.get(one).given.id} stopped with ${how}`), true); });
    return one;
  };
  return { many, make: (given) => new Promise((done, fail) => { waiting.push({ given, done, fail }); next(); }), close: () => Promise.all([...jobs.keys()].map((one) => one.terminate())) };
}
