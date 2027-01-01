import assert from "node:assert/strict";
import test from "node:test";
import { nextCar } from "./cars.mjs";

test("paused traffic cycles through every eligible car before repeating", () => {
  const cars = [
    { i: 0, score: 10, route: 1 },
    { i: 1, score: 8, route: 1 },
    { i: 2, score: 7, route: 2 },
    { i: 3, score: 6, route: 1 },
  ];
  const seen = new Set();
  let driver = -1;
  const choose = () => {
    driver = nextCar(cars.filter(({ i }) => i !== driver), cars[driver]?.route, seen);
    return driver;
  };
  assert.deepEqual(Array.from({ length: 5 }, choose), [0, 2, 1, 3, 2]);
});
