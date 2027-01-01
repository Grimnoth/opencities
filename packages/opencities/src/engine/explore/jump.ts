/** How fast people walk and run, in meters per second, outside and inside. */
export const WALK = 16, RUN = 45;
/** How high one jump goes, in meters: over the trees and onto low roofs. In a city a lower one is over sooner, and in nature there is more to see over. */
export const HIGH = 25, CITY = 15;
/** How many jumps in a row keep adding more. After that each one adds as much as the last, for as long as someone keeps going. */
export const JUMPS = 10;
/** As high as jumps go, in meters above the first one, so the city below never gets lost in the haze. Mountains raise it. */
export const CEILING = 1000;
/** How far above the highest ground someone can always get. */
const OVER = 300;
/** The ceiling for jumps that start at a height, so the highest mountain on the map is never out of reach. */
export const ceilingOf = (highest: number, from: number) => Math.max(CEILING, highest + OVER - from);
/** How quickly people come down, in meters per second, every second. */
export const FALL = 13.5;
/** How quickly a jump loses its speed on the way up. Four times as much as coming down takes half the time to the same height, so nobody waits for the top. */
export const RISE = 54;
/** What pulls on someone in the air right now, going up or coming down. */
export const pullOf = (rising: number) => (rising > 0 ? RISE : FALL);

/** Hovering, in meters per second. `nose` goes from -1, slowly backward, through 0, still in midair, to 1, fast forward. It is almost level, so people cross a whole city. Turning it off falls, and diving is the quick way down. */
export const hoverOf = (nose: number) => nose > 0 ? { ahead: 85 * nose, sink: 0.6 * nose } : { ahead: 15 * nose, sink: 0 };

/** How fast a ride flies sideways, in meters per second, and how quickly they turn to a new direction: most of the way in 0.2 seconds. */
export const ASIDE = 40, QUICK = 14;
/** Which way someone in the air goes, and how fast. `turn` is where the body points and `pace` the speed that way. `ahead` and `side` go from -1 to 1 as seen from behind, where `yaw` looks. A pressed direction counts right away, also on the way up. With nothing pressed they glide to a stop. `run` is the speed that they have at once, `top` what flying any way builds up to, and `rising` holds that back until the top of a jump. A ride goes backward without turning around. */
export function steerOf({ turn, pace }: { turn: number; pace: number }, { yaw, ahead, side, run, top, rising, ride }: { yaw: number; ahead: number; side: number; run: number; top: number; rising: boolean; ride: boolean }, dt: number) {
  if (Math.hypot(ahead, side) <= 0.15) return { turn, pace: pace - pace * Math.min(1, dt * 2.5) };
  const back = ride && ahead < -0.15, on = ahead > 0 ? ahead * top : ahead * (back ? 15 : ASIDE), across = side * ASIDE, sign = back ? -1 : 1;
  const way = Math.atan2(sign * (-Math.sin(yaw) * on + Math.cos(yaw) * across), sign * (-Math.cos(yaw) * on - Math.sin(yaw) * across)), off = Math.atan2(Math.sin(way - turn), Math.cos(way - turn));
  // A person flies as fast any way that is pressed, and a ride is made for going forward.
  let to = ride ? sign * Math.hypot(on, across) : top * Math.min(1, Math.hypot(ahead, side));
  if (rising && !back) to = Math.min(to, Math.max(run, pace));
  // Up to a run at once, and faster than that little by little. Whoever turns or goes back loses the old speed quickly.
  const start = Math.min(to, run), brakes = pace > to && (ahead <= 0 || Math.abs(off) > 0.5);
  const slowly = (to - pace) * Math.min(1, dt * (brakes ? 8 : 2.5));
  // `run` grows while someone holds on, so the slow part always counts too.
  pace += pace < start ? Math.max(slowly, (start - pace) * Math.min(1, dt * QUICK)) : slowly;
  return { turn: turn + off * Math.min(1, dt * QUICK), pace };
}

/** How high n jumps in a row go. The first three add the same height, and each later one adds more than the one before: 10 meters more under the usual ceiling. Under a higher one they grow faster, so the tenth always gets about halfway. */
export const reachOf = (n: number, ceiling = CEILING, high = HIGH) => { const more = Math.max(0, n - 3), most = JUMPS - 3; return n * high + more * (more + 1) * (0.53 * ceiling - JUMPS * high) / (most * (most + 1)); };

/** The speed that takes the nth jump to its full height, whenever it is pressed. `up` is how far above the first jump's start someone already is. */
export const launch = (up: number, n: number, ceiling = CEILING, high = HIGH) => {
  const last = reachOf(JUMPS, ceiling, high), to = n <= JUMPS ? reachOf(n, ceiling, high) : Math.max(last, up + last - reachOf(JUMPS - 1, ceiling, high));
  return Math.sqrt(2 * RISE * Math.max(0.1, Math.min(ceiling - up, Math.max(high / 5, to - up))));
};

/** How fast diving comes down under the usual ceiling, in meters per second. A higher ceiling makes it faster, so coming down from any of them takes about ten seconds. */
export const DIVE = 100;
/** The speed up or down after diving for a moment. Someone who already falls faster just keeps falling. */
export const diveOf = (rising: number, dt: number, ceiling = CEILING) => { const most = (DIVE * ceiling) / CEILING; return rising > -most ? rising + (-most - rising) * Math.min(1, dt * 3) : rising - FALL * dt; };

/** The height after a moment in the air. Going up, someone who meets a hillside or a roof goes up it, not into it. Coming down is left to the landing. */
export const liftOf = (y: number, rising: number, floor: number, dt: number) => (rising > 0 ? Math.max(floor, y + rising * dt) : y + rising * dt);
