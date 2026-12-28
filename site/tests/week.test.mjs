import assert from "node:assert/strict";
import test from "node:test";
import { newPlaces, topPeople } from "../src/lib/week.ts";

const now = Date.parse("2026-12-28T15:00:00Z");
test("the weekly email shows the places of the last seven days, the newest first", () => {
  assert.deepEqual(newPlaces([{ id: "a", added: "2026-12-22" }, { id: "b", added: "2026-12-01" }, { id: "c", added: "2026-12-26", joined: "2026-12-27T10:00:00Z" }, { id: "d" }, { id: "e", added: "2026-12-30" }], now).map((p) => p.id), ["c", "a"]);
});
test("it thanks the people with the most merged pull requests, not programs or the owner", () => {
  const pull = (login, merged_at = "2026-12-27T10:00:00Z", type = "User") => ({ merged_at, user: { login, type } });
  assert.deepEqual(topPeople([pull("ana"), pull("ben"), pull("ben"), pull("me"), pull("bot", undefined, "Bot"), pull("old", "2026-12-01T10:00:00Z"), pull("open", null), { merged_at: "2026-12-27T10:00:00Z", user: null }], now, "me"), [{ user: "ben", count: 2 }, { user: "ana", count: 1 }]);
});
