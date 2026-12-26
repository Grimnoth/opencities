import * as THREE from "three";
import { ball, rod, shapesOf } from "../shapes.ts";
import type { Design } from "./base.ts";

const rubber = 0x171a20, alloy = 0xc3ced3, dark = 0x31343a;
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Point each segment of a two-bone limb at its target. The bend vector
 * chooses which way the elbow or knee folds as the crank goes round. */
function reach(a: THREE.Object3D, b: THREE.Object3D, c: THREE.Object3D, target: THREE.Vector3, bend: THREE.Vector3) {
  const start = a.getWorldPosition(new THREE.Vector3()), joint = b.getWorldPosition(new THREE.Vector3());
  const end = c.getWorldPosition(new THREE.Vector3()), upper = start.distanceTo(joint), lower = joint.distanceTo(end);
  const axis = target.clone().sub(start), distance = THREE.MathUtils.clamp(axis.length(), Math.abs(upper - lower) + 1e-5, upper + lower);
  axis.normalize();
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const hinge = bend.addScaledVector(axis, -bend.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0, upper * upper - along * along))).addScaledVector(axis, along);
  const turn = (bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => {
    const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
    const rotation = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
    bone.quaternion.premultiply(parent).premultiply(rotation).premultiply(parent.invert());
  };
  turn(a, joint.sub(start), hinge.clone());
  const elbow = b.getWorldPosition(joint);
  turn(b, c.getWorldPosition(end).sub(elbow), target.sub(elbow));
}

/** The Copenhagen Twin city bike and low-deck, front-loading cargo bike.
 * Measurements in metres, with the smaller cargo wheel out in front. */
export function bike(cargo: boolean): Design {
  const body = new THREE.Group(), paint = cargo ? 0xffd000 : 0x0078e8;
  const rear = cargo ? -0.92 : -0.58, front = cargo ? 0.925 : 0.58;
  const backRadius = cargo ? 0.332 : 0.38, frontRadius = cargo ? 0.248 : 0.38;
  const saddle = vec(0, cargo ? 0.818 : 0.855, cargo ? -0.712 : -0.28);
  const hub = cargo ? vec(0, 0.279, -0.542) : vec(0, 0.34, -0.145);
  const arm = cargo ? 0.146 : 0.16;
  const stem = cargo ? -0.115 : 0.34, grip = cargo ? 0.28 : 0.23;
  const frame = shapesOf(), fork = new THREE.Group(), bars = new THREE.Group(), crank = new THREE.Group();
  fork.position.set(0, frontRadius, front);
  bars.position.set(0, 1.02, stem);
  crank.position.copy(hub);
  body.add(fork, bars, crank);
  const tube = (a: THREE.Vector3, b: THREE.Vector3, radius = 0.023, color = paint) => frame.add(rod(a, b, radius, 8), color);
  const wheel = (r: number) => {
    const rim = shapesOf();
    rim.add(new THREE.TorusGeometry(r - 0.032, 0.032, 8, 32).rotateY(Math.PI / 2), rubber);
    rim.add(new THREE.TorusGeometry(r - 0.062, 0.013, 6, 32).rotateY(Math.PI / 2), alloy);
    for (let i = 0; i < 16; i++) {
      const t = (i * Math.PI) / 8;
      rim.add(rod(vec((i % 2 ? 1 : -1) * 0.035, 0, 0), vec(0, (r - 0.06) * Math.cos(t), (r - 0.06) * Math.sin(t)), 0.003, 4), alloy);
    }
    rim.add(new THREE.CylinderGeometry(0.037, 0.037, 0.13, 10).rotateZ(Math.PI / 2), dark);
    rim.add(new THREE.BoxGeometry(0.014, 0.07, 0.032).translate(0, r * 0.62, 0), 0xffb52c);
    return rim.mesh(10);
  };
  const back = wheel(backRadius), nose = wheel(frontRadius);
  back.name = "rear-wheel"; nose.name = "front-wheel"; crank.name = "crank";
  back.position.set(0, backRadius, rear);
  body.add(back);
  fork.add(nose);
  const crown = vec(0, 0.8, stem), post = saddle.clone().lerp(hub, 0.22);
  tube(hub, post, 0.028);
  tube(post, saddle, 0.019, alloy);
  frame.add(ball(0.102, 0.042, 0.147, 0, saddle.y, saddle.z, 12), rubber);
  frame.add(ball(0.044, 0.03, 0.032, 0, saddle.y - 0.075, saddle.z - 0.07, 8), 0xf13921);
  tube(crown, bars.position, 0.021, alloy);
  if (cargo) {
    frame.add(new THREE.BoxGeometry(0.4, 0.046, 0.67).translate(0, 0.25, 0.295), dark);
    for (let i = 0; i < 9; i++) frame.add(new THREE.BoxGeometry(0.35, 0.006, 0.012).translate(0, 0.275, i * 0.074), 0x50545c);
    tube(hub, vec(0, 0.22, stem), 0.042);
    tube(vec(0, 0.22, stem), crown, 0.048);
    tube(post, vec(0, 0.34, stem), 0.035);
    tube(vec(0, 0.22, stem), vec(0, 0.22, 0.63), 0.045);
    tube(vec(0, 0.22, 0.63), vec(0, 0.59, 0.81), 0.039);
    tube(vec(0.215, 0.2, stem), vec(0.16, 0.25, 0.88), 0.012, rubber);
  } else {
    tube(post, crown);
    tube(hub, vec(0, 0.65, stem + 0.05), 0.03);
    tube(crown, vec(0, 0.65, stem + 0.05), 0.032);
  }
  const arms = shapesOf(), handle = shapesOf(), steering = shapesOf();
  const pedals: THREE.Mesh[] = [], hands: THREE.Vector3[] = [];
  for (const sign of [1, -1]) {
    const tail = vec(sign * 0.068, backRadius, rear);
    tube(tail, post, 0.014);
    tube(tail, hub, 0.016);
    if (cargo) {
      tube(vec(0, 0.54, stem), vec(sign * 0.21, 0.24, -0.04), 0.026);
      tube(vec(sign * 0.21, 0.24, -0.04), vec(sign * 0.21, 0.24, 0.63), 0.029);
      tube(vec(sign * 0.21, 0.24, 0.63), vec(0, 0.59, 0.81), 0.026);
    }
    const top = cargo ? vec(0, 0.342, -0.115) : vec(0, 0.27, -0.19);
    steering.add(rod(vec(sign * 0.064, 0, 0), top, 0.019, 8), cargo ? paint : alloy);
    const hand = vec(sign * grip, 0.033, -0.035);
    hands.push(hand);
    handle.add(rod(vec(0, 0, 0), vec(sign * grip, 0.033, 0.075), 0.016), alloy);
    handle.add(rod(vec(sign * grip, 0.033, 0.075), vec(sign * grip, 0.033, -0.055), 0.024), rubber);
    arms.add(rod(vec(sign * 0.094, 0, 0), vec(sign * 0.094, -sign * arm, 0), 0.017), alloy);
    const pad = shapesOf();
    pad.add(new THREE.BoxGeometry(0.11, 0.026, 0.086), rubber);
    const pedal = pad.mesh(10);
    pedal.position.set(sign * 0.137, -sign * arm, 0);
    crank.add(pedal);
    pedals.push(pedal);
  }
  steering.add(ball(0.045, 0.045, 0.055, 0, cargo ? 0.31 : 0.33, -0.06, 8), 0xfff3c1);
  frame.add(new THREE.CylinderGeometry(0.094, 0.094, 0.024, 20).rotateZ(Math.PI / 2).translate(-0.078, hub.y, hub.z), dark);
  for (const d of [-1, 1]) tube(vec(-0.078, backRadius + d * 0.04, rear), vec(-0.078, hub.y + d * 0.09, hub.z), 0.008, dark);
  crank.add(arms.mesh(10));
  bars.add(handle.mesh(10));
  fork.add(steering.mesh(10));
  body.add(frame.mesh(10));

  // Contact targets live on the moving bars and pedals. The avatar restores
  // its animation pose before every step, including the first one on foot.
  return {
    body, float: 0, bob: 0, lean: 0, shadow: [0.85, cargo ? 2.55 : 2.18],
    seat: [0, saddle.y - 0.64, saddle.z],
    sit(person, group) {
      const rotation = group.getWorldQuaternion(new THREE.Quaternion());
      // Bend from the waist while keeping the eyes on the road.
      const spine = person.getObjectByName("Spine02"), head = person.getObjectByName("Head");
      if (spine) spine.rotateX(0.55);
      if (head) head.rotateX(-0.45);
      for (const [i, side] of ["Left", "Right"].entries()) {
        const bone = (name: string) => person.getObjectByName(side + name);
        const hip = bone("UpLeg"), knee = bone("Leg"), ankle = bone("Foot");
        const shoulder = bone("Arm"), elbow = bone("ForeArm"), wrist = bone("Hand");
        if (!hip || !knee || !ankle || !shoulder || !elbow || !wrist) continue;
        const level = ankle.getWorldQuaternion(new THREE.Quaternion());
        const foot = pedals[i].localToWorld(vec(0, 0.143, -0.058));
        const hand = bars.localToWorld(hands[i].clone());
        const direction = (y: number, z: number) => vec(i ? -0.1 : 0.1, y, z).applyQuaternion(rotation);
        reach(hip, knee, ankle, foot, direction(0, 1));
        ankle.quaternion.copy(knee.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(level));
        reach(shoulder, elbow, wrist, hand, direction(-1, -0.3));
      }
    },
    sway: (_, g) => -g.wheel * Math.min(1, Math.abs(g.speed) / 9),
    move(dt, _, g) {
      fork.rotation.y = bars.rotation.y = g.wheel;
      if (g.air) return;
      const distance = dt * g.speed;
      back.rotation.x += distance / backRadius;
      nose.rotation.x += distance / frontRadius;
      if (distance > 0 && g.pedaling !== false) crank.rotation.x += distance / (backRadius * 3.2);
      for (const pedal of pedals) pedal.rotation.x = -crank.rotation.x;
    },
  };
}
