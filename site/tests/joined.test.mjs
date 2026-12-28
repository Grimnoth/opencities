import assert from "node:assert/strict";
import test from "node:test";
import { readJoined } from "../scripts/joined.mjs";

test("the history gives each place the moment it went live, and the oldest commit of a short copy is left out", () => {
  const log = "@2026-12-27T09:51:02-06:00 e32d287a d778b713\n\nplaces/us/provo/place.json\n@2026-12-27T09:51:35-05:00 900973d9\n\nplaces/gb/fareham/place.json\nplaces/kr/seoul/place.json\n@2026-12-27T08:00:00-05:00 \n\nplaces/fr/paris/place.json\n";
  assert.deepEqual(readJoined(log), { "us/provo": "2026-12-27T15:51:02.000Z", "gb/fareham": "2026-12-27T14:51:35.000Z", "kr/seoul": "2026-12-27T14:51:35.000Z" });
});
