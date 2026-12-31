// Checks several places at once, because one after another all of them took 14 minutes on GitHub on December 31, 2026.
import { availableParallelism, totalmem } from "node:os";
import { Worker } from "node:worker_threads";

/** How many threads fit: one for each core, and 3 GB of memory for each. */
const room = () => Math.max(1, Math.min(availableParallelism(), Math.floor(totalmem() / 3e9)));

/** Gives `then` the answer of `checkOne` for each folder, in the order of `folders`. A few are checked right here, because starting threads takes a moment too. A thread that stops, or a check that throws, ends it with that error. */
export async function inOrder(folders, more, checkOne, then, many = room()) {
  if (many < 2 || folders.length < 6) { for (const f of folders) then(await checkOne(f, more)); return; }
  const done = new Map(); let next = 0, told = 0;
  const threads = Array.from({ length: Math.min(many, folders.length) }, () => new Worker(new URL("./check-thread.mjs", import.meta.url), { workerData: { more } }));
  try {
    await Promise.all(threads.map((t) => new Promise((good, bad) => {
      const give = () => { if (next < folders.length) t.postMessage({ i: next, folder: folders[next++] }); else good(); };
      t.on("error", bad); t.on("exit", (code) => bad(new Error(`A thread that checks places stopped with ${code}`)));
      t.on("message", ({ i, answer, error }) => {
        if (error) return bad(new Error(`${folders[i]}: ${error}`));
        done.set(i, answer);
        for (; done.has(told); done.delete(told++)) then(done.get(told));
        give();
      });
      give();
    })));
  } finally { await Promise.all(threads.map((t) => t.terminate())); }
}
