import assert from "node:assert/strict";
import test from "node:test";
import { ASIDE, CEILING, ceilingOf, CITY, DIVE, diveOf, FALL, hoverOf, HIGH, JUMPS, launch, pullOf, reachOf, RISE, steerOf } from "../src/engine/explore/jump.ts";

test("every jump reaches its full height, whenever it is pressed", () => {
  for (const wait of [0.2, 1, 1.9, 3]) {
    let y = 0, top = 0;
    for (let n = 1; n <= JUMPS; n++) {
      const v = launch(y, n);
      top = y + (v * v) / (2 * RISE);
      assert.ok(Math.abs(top - reachOf(n)) < 1e-9, `jump ${n} after ${wait} s reached ${top}`);
      const up = Math.min(wait, v / RISE), down = wait - up;
      y += v * up - (RISE * up * up) / 2 - (FALL * down * down) / 2;
    }
  }
});
test("two and three jumps go two and three times as high, and later ones add more and more", () => {
  assert.deepEqual([1, 2, 3].map((n) => reachOf(n)), [HIGH, 2 * HIGH, 3 * HIGH]);
  for (let n = 4; n <= JUMPS; n++) assert.ok(reachOf(n) - reachOf(n - 1) > reachOf(n - 1) - reachOf(n - 2));
  assert.ok(reachOf(JUMPS) > 500);
});
test("hovering stays still in midair until someone leans forward, and hardly falls", () => {
  assert.equal(hoverOf(0).ahead, 0);
  assert.equal(hoverOf(0).sink, 0);
  for (const nose of [0.25, 0.5, 1]) { const { ahead, sink } = hoverOf(nose); assert.ok(ahead > 0 && sink > 0 && sink < 1.5 && ahead / sink > 50); }
  assert.ok(hoverOf(1).ahead > hoverOf(0.5).ahead && hoverOf(-1).ahead < 0 && hoverOf(-1).ahead > -20);
});
test("jumps never run out, even for someone who has fallen a long way, and stop at the ceiling", () => {
  const top = (up, n) => up + launch(up, n) ** 2 / (2 * RISE);
  for (const n of [11, 25, 200]) {
    assert.ok(top(3, n) >= reachOf(JUMPS) - 1e-9);
    assert.ok(top(600, n) > 650);
  }
  let y = 0;
  for (let n = 1; n < 300; n++) y = top(y, n);
  assert.ok(y > CEILING - 1 && y < CEILING + 40, `reached ${y}`);
});

test("diving comes down from the ceiling in about ten seconds, and never slows a faster fall", () => {
  let y = CEILING, rising = -0.5, time = 0;
  while (y > 0) { rising = diveOf(rising, 1 / 60); y += rising / 60; time += 1 / 60; assert.ok(rising >= -DIVE); }
  assert.ok(time > 8 && time < 13, `${time}`);
  assert.ok(diveOf(-150, 1 / 60) < -150);
  // Also on the way up.
  let up = 40; for (let i = 0; i < 30; i++) up = diveOf(up, 1 / 60);
  assert.ok(up < 0, `${up}`);
});

test("places without big mountains keep the usual ceiling", () => {
  assert.equal(ceilingOf(0, 0), CEILING);
  assert.equal(ceilingOf(280, 5), CEILING);
  assert.equal(reachOf(JUMPS, CEILING), 530);
});
test("from the foot of a mountain, ten jumps get about halfway, more clear the top, and diving still takes about ten seconds", () => {
  for (const [highest, from] of [[2700, 1200], [8849, 5364]]) {
    const ceiling = ceilingOf(highest, from), top = (up, n) => up + launch(up, n, ceiling) ** 2 / (2 * RISE);
    assert.equal(ceiling, highest + 300 - from);
    assert.deepEqual([1, 2, 3].map((n) => reachOf(n, ceiling)), [HIGH, 2 * HIGH, 3 * HIGH]);
    let y = 0, n = 0;
    while (n < JUMPS) y = top(y, ++n);
    assert.ok(y > ceiling * 0.5 && y < ceiling * 0.56, `${y}`);
    while (from + y < highest) y = top(y, ++n);
    assert.ok(n < 17, `${n} jumps`);
    while (n < 200) y = top(y, ++n);
    assert.ok(y > ceiling - 1 && y < ceiling + 40, `${y}`);
    let rising = 0, time = 0;
    for (let up = ceiling; up > 0; time += 1 / 60) { rising = diveOf(rising, 1 / 60, ceiling); up += rising / 60; }
    assert.ok(time > 8 && time < 13, `${time}`);
  }
});

test("one jump in a city is lower and shorter than in nature, and ten still get just as high", () => {
  const top = (up, n, high) => up + launch(up, n, CEILING, high) ** 2 / (2 * RISE);
  assert.ok(CITY < HIGH && CITY >= 12);
  assert.ok(Math.abs(top(0, 1, CITY) - CITY) < 1e-9);
  assert.ok(Math.abs(top(0, 1) - HIGH) < 1e-9);
  assert.ok(launch(0, 1, CEILING, CITY) / RISE < 0.8 && launch(0, 1) / RISE < 1, "seconds to the top");
  assert.equal(reachOf(JUMPS, CEILING, CITY), reachOf(JUMPS));
  let y = 0;
  for (let n = 1; n < 300; n++) y = top(y, n, CITY);
  assert.ok(y > CEILING - 1 && y < CEILING + 40, `reached ${y}`);
});

/** Flies for a while. Looking along `yaw` 0, ahead is toward -z and right toward +x. */
const flight = (from, press, seconds, more = {}) => {
  let now = from, x = 0, z = 0;
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) { now = steerOf(now, { yaw: 0, ahead: 0, side: 0, run: 16, top: 85, rising: false, ride: false, ...more, ...press }, 1 / 60); x += Math.sin(now.turn) * now.pace / 60; z += Math.cos(now.turn) * now.pace / 60; }
  return { ...now, x, z, vx: Math.sin(now.turn) * now.pace, vz: Math.cos(now.turn) * now.pace };
};
test("a direction pressed in the air counts within 0.2 seconds, on the way up too", () => {
  for (const rising of [true, false]) for (const [press, axis, sign] of [[{ side: -1 }, "vx", -1], [{ side: 1 }, "vx", 1], [{ ahead: 1 }, "vz", -1], [{ ahead: -1 }, "vz", 1]]) {
    const still = flight({ turn: Math.PI, pace: 0 }, press, 0.2, { rising });
    assert.ok(still[axis] * sign > 12, `${JSON.stringify(press)} from a standstill: ${still[axis]}`);
    // Also for someone who was going the other way.
    const back = Object.fromEntries(Object.entries(press).map(([k, v]) => [k, -v])), going = flight({ turn: Math.PI, pace: 0 }, back, 1, { rising }), turned = flight(going, press, 0.2, { rising });
    assert.ok(turned[axis] * sign > 10, `${JSON.stringify(press)} from the other way: ${turned[axis]}`);
  }
});
test("a jump keeps the speed of a flight, and on the first way up nobody goes faster than they run", () => {
  assert.ok(flight({ turn: Math.PI, pace: 85 }, { ahead: 1 }, 1, { rising: true }).pace > 84);
  assert.ok(flight({ turn: Math.PI, pace: 0 }, { ahead: 1 }, 1, { rising: true }).pace <= 16);
  assert.ok(flight({ turn: Math.PI, pace: 16 }, { ahead: 1 }, 2).pace > 80);
});
test("a person flies as fast any way, never faster diagonally, and a ride stays slower sideways and back", () => {
  for (const press of [{ ahead: 1 }, { ahead: -1 }, { side: 1 }, { side: -1 }, { ahead: 1, side: 1 }, { ahead: -1, side: -1 }]) {
    const { pace, vx, vz } = flight({ turn: Math.PI, pace: 0 }, press, 3);
    assert.ok(pace > 84 && pace <= 85, `${JSON.stringify(press)}: ${pace}`);
    assert.ok(vx * (press.side ?? 0) >= 0 && -vz * (press.ahead ?? 0) >= 0);
  }
  // Turning to another way keeps the speed.
  assert.ok(flight({ turn: Math.PI, pace: 85 }, { side: 1 }, 0.3).pace > 84);
  assert.ok(flight({ turn: Math.PI, pace: 0 }, { side: 1 }, 3, { ride: true }).pace <= ASIDE);
});
test("a jump is pulled harder on the way up than on the way down", () => {
  assert.equal(pullOf(5), RISE);
  assert.equal(pullOf(-5), FALL);
  assert.ok(RISE > FALL);
});
test("with nothing pressed someone glides to a stop, and a ride backs up without turning around", () => {
  const left = flight({ turn: 1, pace: 85 }, {}, 3);
  assert.ok(left.pace < 1 && left.turn === 1);
  const ride = flight({ turn: Math.PI, pace: 20 }, { ahead: -1 }, 1, { ride: true });
  assert.ok(ride.pace < -14 && Math.abs(Math.cos(ride.turn) + 1) < 1e-9, `${ride.pace}`);
});
test("flying speeds up past a run that is still getting faster", () => {
  let now = { turn: Math.PI, pace: 16 };
  for (let t = 0; t < 1.6; t += 1 / 60) now = steerOf(now, { yaw: 0, ahead: 1, side: 0, run: 16 + 6 * t, top: 85, rising: false, ride: false }, 1 / 60);
  assert.ok(now.pace > 75, `${now.pace}`);
});
