import assert from "node:assert/strict";
import test from "node:test";

const NAMES = ["NEXT_PUBLIC_FIX_IT", "FIRESTORE_PROJECT", "FIRESTORE_HOST", "GOOGLE_AUDIENCE", "GOOGLE_ACCOUNT"], on = { NEXT_PUBLIC_FIX_IT: "1" }, project = { FIRESTORE_PROJECT: "secret-project" }, google = { GOOGLE_AUDIENCE: "secret-audience", GOOGLE_ACCOUNT: "secret-account" }, emulator = { FIRESTORE_HOST: "http://secret-host" };
let nth = 0;
/** What the site is built with, for the page and the server alike, when these are its settings. */
async function built(settings) {
  for (const name of NAMES) delete process.env[name];
  Object.assign(process.env, settings);
  try { return (await import(`../next.config.ts?${nth++}`)).default.env; } finally { for (const name of NAMES) delete process.env[name]; }
}

test("the Fix-it button is there only when a card can be stored", async () => {
  for (const [settings, there] of [
    [{ ...on, ...project, ...google }, true], [{ ...on, ...project, ...emulator }, true],
    [on, false], [{ ...project, ...google }, false], [{ NEXT_PUBLIC_FIX_IT: "0", ...project, ...google }, false],
    [{ ...on, ...google }, false], [{ ...on, ...emulator }, false], [{ ...on, ...project }, false],
    [{ ...on, ...project, GOOGLE_AUDIENCE: "a" }, false], [{ ...on, ...project, GOOGLE_ACCOUNT: "a" }, false],
  ]) assert.equal((await built(settings)).NEXT_PUBLIC_FIX_IT, there ? "1" : "", JSON.stringify(settings));
});
test("no setting of the database is built into the page", async () => {
  const env = await built({ ...on, ...project, ...google, ...emulator });
  assert.deepEqual(Object.keys(env).filter((name) => NAMES.includes(name)), ["NEXT_PUBLIC_FIX_IT"]);
  assert.ok(!JSON.stringify(env).includes("secret"));
});
