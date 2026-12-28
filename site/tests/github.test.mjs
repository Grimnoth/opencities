import assert from "node:assert/strict";
import { test } from "node:test";
import { github, graph } from "../src/lib/github.ts";

async function asked(token, answer) {
  const real = globalThis.fetch, before = process.env.GITHUB_TOKEN, warn = console.warn, sent = [];
  globalThis.fetch = async (url, init) => { sent.push({ url, auth: init.headers.Authorization, revalidate: init.next?.revalidate }); return answer(init.headers.Authorization); };
  if (token) process.env.GITHUB_TOKEN = token; else delete process.env.GITHUB_TOKEN;
  console.warn = () => {};
  try { return { got: await github("pulls?page=1", { next: { revalidate: 60 } }).catch((e) => e.message), sent }; }
  finally { globalThis.fetch = real; console.warn = warn; if (before === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = before; }
}

test("GitHub is asked with the token, and without one it still works", async () => {
  const own = await asked("abc", () => Response.json([1])), none = await asked("", () => Response.json([2]));
  assert.deepEqual([own.got, own.sent[0].auth, own.sent[0].revalidate], [[1], "Bearer abc", 60]);
  assert.match(own.sent[0].url, /^https:\/\/api\.github\.com\/repos\/[^/]+\/opencities\/pulls\?page=1$/);
  assert.deepEqual([none.got, none.sent[0].auth], [[2], undefined]);
});

test("an expired token is left out, and other errors are passed on", async () => {
  const old = await asked("old", (auth) => (auth ? new Response(null, { status: 401 }) : Response.json([3])));
  assert.deepEqual([old.got, old.sent.length], [[3], 2]);
  const full = await asked("abc", () => new Response(null, { status: 403 }));
  assert.deepEqual([full.got, full.sent.length], ["GitHub answered 403", 1]);
});

test("a large question gets a second try, but a refusal doesn't", async () => {
  const real = globalThis.fetch, before = process.env.GITHUB_TOKEN;
  try {
    process.env.GITHUB_TOKEN = "abc";
    for (const [answers, expected] of [[[502, 200], "yes"], [[502, 502], "GitHub answered 502"], [[403], "GitHub answered 403"]]) {
      const left = [...answers];
      globalThis.fetch = async () => { const status = left.shift(); return status === 200 ? Response.json({ data: "yes" }) : new Response(null, { status }); };
      assert.equal(await graph("{}").catch((e) => e.message), expected);
      assert.equal(left.length, 0);
    }
    globalThis.fetch = async () => Response.json({ errors: [{ message: "too much" }] });
    await assert.rejects(graph("{}"), /too much/);
    delete process.env.GITHUB_TOKEN;
    await assert.rejects(graph("{}"), /GITHUB_TOKEN/);
  } finally { globalThis.fetch = real; if (before === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = before; }
});
