import assert from "node:assert/strict";
import test from "node:test";
import { pieceOf as built } from "../../packages/opencities/src/builder/about.mjs";
import { pieceOf, web } from "../src/lib/about.ts";

test("the site looks for a building in the piece the builder put it in", () => {
  for (const id of ["w5", "w123456", "r7833034", "w1415647781"]) assert.equal(pieceOf(id), built(id));
});

test("a website without https:// is still a link, and other text never is", () => {
  assert.equal(web("www.example.org/visit"), "https://www.example.org/visit");
  assert.equal(web("http://example.org;https://example.com/b"), "http://example.org");
  for (const same of ["https://example.org", "http://example.org:8080/a?b=c", "Http://www.example.org", "https://пример.рф/"]) assert.equal(web(same), same);
  for (const wrong of [undefined, "", "Baptist Church", "portico", "@name", "https://16", "htttp://example.org", "javascript:alert(1)", "www.example,.com/a"]) assert.equal(web(wrong), undefined);
});
