import * as THREE from "three";

// Adapted from Jetpack City's animals, walkers, wear and poses. Share the
// primitives across the whole crowd, including the moving parts of each dog.
const MOST = 16, DARK = 0x202327, STEEL = 0x55595c, LEAD = 0x842e29, COAT = 0xb98a55;

export function companions() {
  const group = new THREE.Group(), material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const color = new THREE.Color(), local = new THREE.Matrix4(), size = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3(), rotation = new THREE.Quaternion();
  const batches: THREE.InstancedMesh[] = [];
  function batch(geometry: THREE.BufferGeometry, perPerson: number) {
    const mesh = new THREE.InstancedMesh(geometry, material, MOST * perPerson);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.visible = false;
    batches.push(mesh);
    group.add(mesh);
    return mesh;
  }
  const box = batch(new THREE.BoxGeometry(), 2);
  const round = batch(new THREE.SphereGeometry(1, 8, 5), 12);
  const tube = batch(new THREE.CylinderGeometry(1, 1, 1, 8), 12);
  const hood = batch(new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), 1);
  let count = 0;

  function put(mesh: THREE.InstancedMesh, origin: THREE.Matrix4, hex: number) {
    mesh.setMatrixAt(mesh.count, local.premultiply(origin));
    mesh.setColorAt(mesh.count++, color.setHex(hex, THREE.LinearSRGBColorSpace));
  }
  function part(mesh: THREE.InstancedMesh, origin: THREE.Matrix4, hex: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
    local.makeRotationX(tilt).scale(size.set(w, h, d)).setPosition(x, y, z);
    put(mesh, origin, hex);
  }
  function rod(origin: THREE.Matrix4, hex: number, r: number, x: number, y: number, z: number, a: number, b: number, c: number) {
    direction.set(a - x, b - y, c - z);
    size.set(r, direction.length(), r);
    rotation.setFromUnitVectors(up, direction.normalize());
    local.makeRotationFromQuaternion(rotation).scale(size).setPosition((x + a) / 2, (y + b) / 2, (z + c) / 2);
    put(tube, origin, hex);
  }

  function dog(o: THREE.Matrix4, x: number, y: number, z: number, phase: number) {
    const t = phase * 4 * Math.PI, bob = 0.008 * Math.sin(2 * t + 1);
    part(round, o, COAT, 0.45, 0.47 + bob, -0.95, 0.115, 0.135, 0.33);
    rod(o, COAT, 0.076, 0.45, 0.49 + bob, -1.22, 0.45, 0.7 + bob, -1.37);
    rod(o, LEAD, 0.081, 0.45, 0.59 + bob, -1.29, 0.45, 0.62 + bob, -1.31);
    part(round, o, COAT, 0.45, 0.715 + bob, -1.385, 0.072, 0.07, 0.088);
    part(round, o, 0xd9c9ac, 0.45, 0.69 + bob, -1.475, 0.04, 0.035, 0.065);
    part(round, o, DARK, 0.45, 0.708 + bob, -1.532, 0.018, 0.014, 0.014);
    rod(o, COAT, 0.025, 0.45, 0.51 + bob, -0.66, 0.45 + 0.08 * Math.sin(4 * t), 0.73, -0.5);
    for (let side = -1; side <= 1; side += 2) {
      part(round, o, 0x6b4a30, 0.45 + side * 0.068, 0.7 + bob, -1.36, 0.02, 0.058, 0.038);
      part(round, o, DARK, 0.45 + side * 0.034, 0.735 + bob, -1.457, 0.01, 0.01, 0.009);
      for (let i = 0; i < 2; i++) {
        const a = 0.45 + side * 0.075, hip = i ? -0.73 : -1.15, step = t + i * 1.6;
        const foot = hip + side * 0.16 * Math.sin(step), lift = 0.022 + 0.08 * Math.max(0, side * Math.cos(step));
        rod(o, COAT, 0.033, a, 0.47 + bob, hip, a, lift, foot);
        part(round, o, 0xd9c9ac, a, lift, foot - 0.018, 0.034, 0.022, 0.05);
      }
    }
    const a = (x + 0.45) / 2, b = (y + 0.63 + bob) / 2 - 0.13, c = (z - 1.25) / 2;
    rod(o, LEAD, 0.007, x, y, z, a, b, c);
    rod(o, LEAD, 0.007, a, b, c, 0.45, 0.63 + bob, -1.25);
  }

  function stroller(o: THREE.Matrix4, y: number, z: number) {
    for (let s = -1; s <= 1; s += 2) {
      rod(o, DARK, 0.14, s * 0.25, 0.14, -0.62, s * 0.29, 0.14, -0.62);
      rod(o, DARK, 0.1, s * 0.18, 0.1, -1.22, s * 0.22, 0.1, -1.22);
      rod(o, STEEL, 0.014, s * 0.24, y, z, s * 0.2, 0.1, -1.22);
      rod(o, STEEL, 0.014, s * 0.26, 0.14, -0.62, s * 0.22, 0.6, -0.74);
    }
    rod(o, DARK, 0.017, -0.24, y, z, 0.24, y, z);
    part(round, o, DARK, 0, 0.24, -0.86, 0.21, 0.07, 0.25);
    part(round, o, 0x324963, 0, 0.52, -0.94, 0.225, 0.11, 0.35);
    part(round, o, 0xcfc6b6, 0, 0.63, -1.06, 0.17, 0.07, 0.2);
    part(hood, o, 0x324963, 0, 0.58, -0.76, 0.215, 0.36, 0.22, 0.4);
  }

  // The right wrist (R_Hand) drives every grip. The pram bar spans both hands.
  function add(pose: string, o: THREE.Matrix4, hand: THREE.Vector3, phase: number) {
    if (count >= MOST) return;
    const { x, y, z } = hand;
    switch (pose) {
      case "leash":
        dog(o, x - 0.035, y - 0.04, z - 0.075, phase);
        break;
      case "push":
        stroller(o, y - 0.035, z - 0.075);
        break;
      case "sip": case "drink": case "lawnCup": {
        const lift = pose === "sip" ? 0 : THREE.MathUtils.smoothstep((pose === "drink" ? 1.6 : 1.7) - Math.abs(phase - 0.5) * 9, 0, 1);
        const tilt = 0.7 * lift, a = x - 0.075, b = y + 0.018 + 0.04 * lift, c = z - 0.075 + 0.05 * lift;
        part(tube, o, 0xeee7d9, a, b, c, 0.034, 0.1, 0.034, tilt);
        part(tube, o, 0xae7846, a, b, c, 0.036, 0.048, 0.036, tilt);
        part(tube, o, DARK, a, b + 0.055 * Math.cos(tilt), c + 0.055 * Math.sin(tilt), 0.039, 0.012, 0.039, tilt);
        break;
      }
      case "text": case "read": case "lawnPhone": case "snap": {
        const snap = pose === "snap", tilt = snap ? -0.1 : -0.95;
        const a = x - 0.04, b = y + (snap ? 0.095 : 0.075), c = z - (snap ? 0.01 : 0.065);
        part(box, o, DARK, a, b, c, 0.072, 0.148, 0.01, tilt);
        part(box, o, 0x91b7c6, a, b - 0.006 * Math.sin(tilt), c + 0.006 * Math.cos(tilt), 0.066, 0.14, 0.002, tilt);
        break;
      }
      case "shelter": case "brolly": {
        const a = x - 0.07, c = z - 0.05;
        part(tube, o, 0x714735, a, y - 0.04, c, 0.014, 0.14, 0.014);
        part(tube, o, STEEL, a, y + 0.45, c, 0.006, 0.88, 0.006);
        part(hood, o, 0x344c68, a, y + 0.71, c, 0.52, 0.15, 0.52);
        break;
      }
      default: return;
    }
    count++;
  }

  return {
    group, add,
    begin() {
      count = 0;
      for (const mesh of batches) mesh.count = 0;
    },
    end() {
      for (const mesh of batches) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
      group.clear();
    },
  };
}
