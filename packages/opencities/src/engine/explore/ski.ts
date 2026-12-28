import * as THREE from "three";
import type { Gear } from "./gear/index.ts";
import { poseOf } from "./gear/pose.ts";
import { jetsOf } from "./jets.ts";
import type { buildLight } from "../light.ts";

/** Skiing on real ground, and rolling down it as a snowball after a fall. Meters and seconds. The first half is only the movement, and the second what it looks like. */
export type Run = {
  x: number; y: number; z: number;
  /** Where the skis point, as the person's `turn`: forward is `[sin, cos]`. */
  heading: number;
  /** Over the ground, along the heading. */
  speed: number;
  /** Up or down. */
  vy: number;
  air: boolean;
  /** Seconds they have been turning hard while fast. */
  edging: number;
  /** Seconds left in which nothing throws them down. */
  safe: number;
  /** How far they have skied, over the ground. */
  meters: number;
};
/** `steer` is from -1, left, to 1, right. */
export type Keys = { steer: number; tuck: boolean; brake: boolean; hop: boolean };
export type Slope = {
  /** The height of what is under a spot, seen from `y`. */
  floor(x: number, y: number, z: number): number;
  /** Moves a spot out of a tree or a wall, and says whether it had to. `radius` is for something wider than a person. */
  push(p: { x: number; y: number; z: number }, radius?: number): boolean;
};

const G = 9.81, FRICTION = 0.04, /** Air drag, standing and tucked. */ DRAG = 0.0038, TUCKED = 0.0021, BRAKE = 8, EDGE = 0.12;
export const TOP = 42, HOP = 4;
/** How far the ground may drop away in one step before skis or a snowball leave it. Less than this is a bump, which knees and snow take up. */
const STICK = 0.35;
/** How much of the way up a crest or a jump throws them. Going down is not held back. */
const lift = (vy: number, kept: number) => (vy > 0 ? vy * kept : vy);
/** Hitting the snow or a tree harder than this throws them down. */
const HARD = 14, BUMP = 11;
/** How squarely they must meet a tree or a wall to be thrown, as the cosine of the angle from head-on: within about 35 degrees. A clip of the edge only slows them. */
const SQUARE = 0.82;
/** So does turning nearly as far as the skis go, for this long, above this speed: about 95 km/h. */
const SHARP = 0.85, CARELESS = 1.1, FAST = 26;

export const start = (x: number, y: number, z: number, heading: number): Run => ({ x, y, z, heading, speed: 0, vy: 0, air: false, edging: 0, safe: 0, meters: 0 });
/** How fast the skis can be turned, in radians a second. Less the faster they go. */
export const turning = (speed: number) => 2.2 / (1 + speed / 18);
/** How far the ground rises for each meter ahead. */
export const gradeOf = (world: Pick<Slope, "floor">, r: { x: number; y: number; z: number }, heading: number) => {
  const dx = Math.sin(heading) * 1.5, dz = Math.cos(heading) * 1.5;
  return (world.floor(r.x + dx, r.y + 1.5, r.z + dz) - world.floor(r.x - dx, r.y + 1.5, r.z - dz)) / 3;
};

/** One step. It changes `r`, and says whether they just fell. What happens after a fall is `rollStep`'s. */
export function skiStep(r: Run, keys: Keys, world: Slope, dt: number): boolean {
  let fell = false;
  const fall = () => { fell = true; r.edging = 0; };
  // The moment only passes on the snow, so whoever breaks out in midair is still spared when they land.
  const spared = r.safe > 0;
  if (!r.air) r.safe = Math.max(0, r.safe - dt);
  const steer = Math.max(-1, Math.min(1, keys.steer));
  // A bump that lifts the skis for a moment doesn't start the count again.
  r.edging = !spared && Math.abs(steer) > SHARP && r.speed > FAST ? r.edging + dt : 0;
  if (r.edging > CARELESS && !r.air) fall();
  const rate = turning(r.speed) * (keys.brake ? 1.3 : 1) * (r.air ? 0.4 : 1);
  r.heading -= steer * rate * dt;
  if (!r.air) {
    const grade = gradeOf(world, r, r.heading), flat = 1 / Math.hypot(1, grade);
    let pull = -G * grade * flat;
    pull -= (keys.tuck ? TUCKED : DRAG) * r.speed * r.speed;
    // Snow and edges only ever hold them back.
    let drag = FRICTION * G * flat + Math.abs(steer) * rate * r.speed * EDGE;
    if (keys.brake) drag += BRAKE;
    // From nearly standing, they push off like a skater.
    if (keys.tuck && r.speed < 6) pull += 3;
    r.speed = Math.max(0, r.speed + pull * dt);
    r.speed = Math.min(TOP, Math.max(0, r.speed - drag * dt));
    // Standing across a slope, the skis swing around to point down it.
    if (!keys.brake && !steer && r.speed < 4) {
      const across = gradeOf(world, r, r.heading - Math.PI / 2);
      if (Math.abs(across) > 0.08 || grade > 0.08) r.heading += (across > 0 ? 1 : -1) * Math.min(1.5, Math.hypot(across, grade) * 3) * (1 - r.speed / 4) * dt;
    }
    if (keys.hop) { r.air = true; r.vy = lift(gradeOf(world, r, r.heading) * r.speed, 0.4) + HOP; }
  }
  // Small steps, so nobody goes through a tree when fast or when the computer is slow.
  const far = r.speed * dt, n = Math.max(1, Math.ceil(far / 0.25));
  for (let i = 0; i < n; i++) {
    const x = r.x + (Math.sin(r.heading) * far) / n, z = r.z + (Math.cos(r.heading) * far) / n, p = { x, y: r.y, z };
    const hit = world.push(p);
    r.meters += Math.hypot(p.x - r.x, p.z - r.z);
    r.x = p.x; r.z = p.z;
    if (hit) {
      // Only what stands in the way counts. Brushing past slows them a little.
      const ahead = ((x - p.x) * Math.sin(r.heading) + (z - p.z) * Math.cos(r.heading)) / (far / n || 1);
      // A crash sends them back off what they hit.
      if (!spared && ahead > SQUARE && r.speed > BUMP) { fall(); r.speed *= -0.45; }
      else r.speed *= 1 - 0.5 * Math.max(0, Math.min(1, ahead));
      break;
    }
  }
  const dt2 = dt || 1e-6;
  if (r.air) {
    r.vy -= G * dt;
    r.y += r.vy * dt;
    const floor = world.floor(r.x, r.y + 1.5, r.z);
    if (r.y <= floor) {
      // How hard the skis meet the snow is only their speed straight into it, so landing along a slope is soft.
      const grade = gradeOf(world, r, r.heading), across = gradeOf(world, r, r.heading - Math.PI / 2);
      if (!spared && (grade * r.speed - r.vy) / Math.hypot(1, grade, across) > HARD) fall();
      r.y = floor; r.vy = 0; r.air = false;
    }
  } else {
    const floor = world.floor(r.x, r.y + 0.5, r.z), flying = r.vy - G * dt2;
    // Over a crest or a cliff, the ground drops away faster than they can fall.
    if (floor < r.y + flying * dt - STICK) { r.air = true; r.vy = lift(flying, 0.4); r.y += r.vy * dt; }
    else { r.vy = (floor - r.y) / dt2; r.y = floor; }
  }
  return fell;
}

/** A snowball with someone inside. `y` is where it touches the snow. */
export type Ball = {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  air: boolean;
  /** Seconds since the fall. */
  age: number;
  /** How far they have come on skis and in the ball, and how far the ball alone has rolled. */
  meters: number; rolled: number;
  radius: number;
};
/** It starts about the size of the person, and grows to twice that. */
const SMALL = 0.9, BIG = 1.8, GROWTH = 0.006;
/** Slower than this it breaks: 5 km/h. */
export const BREAKS = 5 / 3.6;
/** How soon it can break by itself, and how soon they can break out. */
export const SOONEST = 1, ESCAPE = 3;
export const pace = (b: Pick<Ball, "vx" | "vz">) => Math.hypot(b.vx, b.vz);
/** How big it is after rolling so far. */
export const radiusOf = (rolled: number) => Math.min(BIG, SMALL + rolled * GROWTH);
/** How long someone takes to climb up out of a broken snowball, in seconds. */
export const CLIMB_OUT = 0.8;
/** Nothing throws them down for this long after a snowball breaks. */
export const SPARED = 1.5;

/** Back on skis where the snowball broke, going on as fast as it was. */
export const backOn = (b: Ball, heading: number): Run => ({ ...start(b.x, b.y, b.z, heading), speed: Math.min(TOP, pace(b)), air: b.air, vy: b.air ? Math.min(0, b.vy) : 0, safe: SPARED, meters: b.meters });

export const startBall = (r: Run): Ball => ({ x: r.x, y: r.y, z: r.z, vx: Math.sin(r.heading) * r.speed, vy: r.air ? r.vy : 0, vz: Math.cos(r.heading) * r.speed, air: r.air, age: 0, meters: r.meters, rolled: 0, radius: SMALL });

/** How far the ground rises for each meter to the east and to the south. */
const tilt = (world: Slope, b: Ball): [number, number] => [gradeOf(world, b, Math.PI / 2), gradeOf(world, b, 0)];

/** One step of the snowball. It changes `b`, and says whether it just broke. `out` is someone asking to get out. */
export function rollStep(b: Ball, world: Slope, out: boolean, dt: number): boolean {
  b.age += dt;
  if (!b.air) {
    // A solid ball rolls down a slope at five sevenths of what would slide down it.
    const [gx, gz] = tilt(world, b), pull = (-5 / 7) * G / (1 + gx * gx + gz * gz);
    b.vx += gx * pull * dt; b.vz += gz * pull * dt;
    const s = pace(b), left = Math.min(44, Math.max(0, s - (0.06 * G + 0.002 * s * s) * dt)), keep = s ? left / s : 0;
    b.vx *= keep; b.vz *= keep;
  }
  const n = Math.max(1, Math.ceil((pace(b) * dt) / 0.25));
  for (let i = 0; i < n; i++) {
    const x = b.x + (b.vx * dt) / n, z = b.z + (b.vz * dt) / n, p = { x, y: b.y, z };
    const hit = world.push(p, b.radius), went = Math.hypot(p.x - b.x, p.z - b.z);
    b.meters += went; b.rolled += went;
    b.x = p.x; b.z = p.z;
    if (!hit) continue;
    // It bounces off, away from what it met.
    const nx = p.x - x, nz = p.z - z, long = Math.hypot(nx, nz), into = long ? (b.vx * nx + b.vz * nz) / long : 0;
    if (into < 0) { b.vx = (b.vx - (nx / long) * into * 1.4) * 0.7; b.vz = (b.vz - (nz / long) * into * 1.4) * 0.7; }
    break;
  }
  b.radius = radiusOf(b.rolled);
  const [gx, gz] = tilt(world, b), along = gx * b.vx + gz * b.vz;
  if (b.air) {
    b.vy -= G * dt;
    b.y += b.vy * dt;
    const floor = world.floor(b.x, b.y + 1.5, b.z);
    if (b.y <= floor) {
      const hard = along - b.vy;
      b.y = floor;
      // A hard landing bounces.
      if (hard > 6) { b.vy = along + hard * 0.2; b.vx *= 0.9; b.vz *= 0.9; } else { b.vy = 0; b.air = false; }
    }
  } else {
    const floor = world.floor(b.x, b.y + 0.5, b.z), flying = b.vy - G * dt;
    if (floor < b.y + flying * dt - STICK) { b.air = true; b.vy = lift(flying, 0.6); b.y += b.vy * dt; }
    else { b.vy = (floor - b.y) / (dt || 1e-6); b.y = floor; }
  }
  if (out && b.age > ESCAPE) return true;
  return !b.air && b.age > SOONEST && pace(b) < BREAKS;
}

const paint = (hex: number) => new THREE.MeshLambertMaterial({ color: new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace) });
/** From the ankle down to the snow. */
const SKI = 0.03;
/** The drawn snow can stand a little over the ground that is skied on, so the long skis ride this much higher. */
const FLOAT = 0.05;

export type Skis = Gear & {
  /** How far they are tucked, from 0 to 1. */
  tuck: number;
  /** How far the skis lean sideways, in radians. */
  roll: number;
};

/** Skis, poles and the way of standing on them, for a body that still rests as it was loaded. Snow sprays from the tails when someone runs. */
export function skisOf(body: THREE.Object3D): Skis {
  const heel = (name: string) => { const o = body.getObjectByName(name); return o ? body.worldToLocal(o.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(); };
  const rest = heel("LeftFoot").y;
  /** Knees bent and hands forward. `deep` folds them further, for a tuck. */
  const stand = (deep: boolean) => poseOf(body, (aim, side) => side((name, s) => {
    aim(`${name}UpLeg`, `${name}Leg`, s * 0.12, deep ? -0.45 : -0.82, deep ? 0.9 : 0.57);
    aim(`${name}Leg`, `${name}Foot`, s * 0.01, deep ? -0.6 : -0.8, deep ? -0.8 : -0.6);
    aim(`${name}Arm`, `${name}ForeArm`, s * (deep ? 0.3 : 0.55), -0.75, deep ? 0.6 : 0.3);
    aim(`${name}ForeArm`, `${name}Hand`, -s * (deep ? 0.15 : 0), deep ? 0.15 : -0.2, 1);
  }));
  const easy = stand(false), tight = stand(true);
  const red = paint(0xd9493a), dark = paint(0x2b3038), shapes: THREE.BufferGeometry[] = [];
  const kit = new THREE.Group();
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { shapes.push(g); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 12; o.frustumCulled = false; kit.add(o); return o; };
  const feet = (["LeftFoot", "RightFoot"] as const).map((n) => {
    const x = easy.at(n).x, long = new THREE.Group();
    long.add(put(new THREE.BoxGeometry(0.11, 0.025, 1.65), red, 0, 0, 0.12), put(new THREE.BoxGeometry(0.11, 0.022, 0.2), red, 0, 0.05, 1.02).rotateX(-0.55));
    long.position.x = x;
    kit.add(long);
    return long;
  });
  const poles = (["LeftHand", "RightHand"] as const).map((n) => {
    const pole = new THREE.Group();
    pole.add(put(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 6), dark, 0, -0.45, 0), put(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 10), dark, 0, -0.9, 0));
    // Back and a little out from the hands.
    pole.rotation.set(0.75, 0, n === "LeftHand" ? 0.16 : -0.16);
    kit.add(pole);
    return pole;
  });
  body.add(kit);
  let shown = 0, roll = 0;
  /** Where the feet and hands are, part way into a tuck. */
  const fit = () => {
    const between = (name: string) => easy.at(name).lerp(tight.at(name), shown);
    // Each ski moves up or down with the slope under its own foot.
    feet.forEach((f, i) => (f.position.y = between(i ? "RightFoot" : "LeftFoot").y - rest - SKI / 2 + Math.tan(roll) * f.position.x));
    poles.forEach((p, i) => p.position.copy(between(i ? "RightHand" : "LeftHand")));
  };
  fit();
  const skis: Skis = {
    tuck: 0,
    roll: 0,
    // Crouching lifts the feet, so the whole body comes down as far.
    get glide() { return rest - THREE.MathUtils.lerp(easy.at("LeftFoot").y, tight.at("LeftFoot").y, shown) + SKI + FLOAT; },
    lean: 0.06,
    trail: { color: [0.97, 0.985, 1], big: 0.32, fast: 4, many: 2 },
    before() { tight.before(); easy.before(); },
    after(open, worn, _power, dt) {
      shown += (skis.tuck - shown) * Math.min(1, dt * 6);
      easy.after(open);
      tight.after(open * shown);
      kit.visible = worn > 0.02;
      roll = skis.roll;
      feet.forEach((f) => (f.rotation.z = roll));
      fit();
    },
    nozzles(each) {
      kit.updateWorldMatrix(true, false);
      for (const f of feet) {
        const at = kit.localToWorld(new THREE.Vector3(f.position.x, f.position.y + 0.08, -0.65)), back = kit.localToWorld(new THREE.Vector3(f.position.x * 3, f.position.y + 0.7, -1.6));
        each(at, back.sub(at).normalize());
      }
    },
    dispose() { kit.removeFromParent(); shapes.forEach((g) => g.dispose()); red.dispose(); dark.dispose(); },
  };
  return skis;
}

/** What the snowball looks like, with the snow that flies from it. `ball` goes in the scene, and so does `puffs`. */
export function snowOf(renderer: THREE.WebGLRenderer, light: ReturnType<typeof buildLight>["uniforms"]) {
  const shape = new THREE.IcosahedronGeometry(1, 5), at = shape.attributes.position, shades = new Float32Array(at.count * 3), v = new THREE.Vector3();
  const noise = (p: THREE.Vector3, a: number) => Math.sin(p.x * a + p.y * 2.3) * Math.sin(p.y * a - p.z * 1.7) * Math.sin(p.z * a + p.x * 3.1);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    // Lumps, and patches of grayer snow that show it turning.
    const lump = 1 + noise(v, 4) * 0.12, shade = 0.9 + Math.max(-0.14, Math.min(0.1, noise(v, 6.5) * 0.4));
    at.setXYZ(i, v.x * lump, v.y * lump, v.z * lump);
    shades.set([shade * 0.98, shade * 0.99, Math.min(1, shade * 1.03)], i * 3);
  }
  shape.setAttribute("color", new THREE.BufferAttribute(shades, 3));
  shape.computeVertexNormals();
  const skin = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x2c3138 }), ball = new THREE.Mesh(shape, skin), jets = jetsOf(renderer, light);
  ball.visible = false;
  ball.frustumCulled = false;
  ball.renderOrder = 12;
  const axis = new THREE.Vector3(), turn = new THREE.Quaternion(), from = new THREE.Vector3(), way = new THREE.Vector3(), feet = new THREE.Vector3();
  const throwSnow = (b: Pick<Ball, "x" | "y" | "z" | "radius">, many: number, big: number, speed: number) => {
    for (let i = 0; i < many; i++) {
      way.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize();
      jets.puff(from.set(b.x, b.y + b.radius * (speed > 3 ? 0.8 : 0.1), b.z).addScaledVector(way, b.radius * 0.6), way, big, speed);
    }
  };
  return {
    ball,
    puffs: jets.points,
    /** Puts the ball where it is, turned as far as it has rolled. */
    roll(b: Pick<Ball, "x" | "y" | "z" | "vx" | "vz" | "air" | "radius">, dt: number) {
      const s = pace(b);
      ball.visible = true;
      ball.scale.setScalar(b.radius);
      ball.position.set(b.x, b.y + b.radius * 0.92, b.z);
      if (s > 0.01) ball.quaternion.premultiply(turn.setFromAxisAngle(axis.set(b.vz / s, 0, -b.vx / s), (s * dt) / b.radius));
      if (!b.air && s > 3) throwSnow(b, 1, b.radius * 0.6, 2);
    },
    burst(b: Pick<Ball, "x" | "y" | "z" | "radius">) { ball.visible = false; throwSnow(b, 70, 0.7, 9); },
    /** Moves the loose snow. `at` is on the ground. */
    step(dt: number, at: THREE.Vector3) { jets.step(dt, feet.copy(at), 0.1); },
    hide() { ball.visible = false; },
    dispose() { ball.removeFromParent(); shape.dispose(); skin.dispose(); jets.dispose(); },
  };
}
