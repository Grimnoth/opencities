/*! Jetpack City, revision 6c0b6cc, MIT, (c) 2026 dannomayernotabot: https://github.com/dannomayernotabot/jetpack-city */
import * as THREE from "three";
import { rollOf } from "../facades.ts";
import type { Shape } from "./furniture.ts";
import { join } from "./posts.ts";

type Parts = Parameters<typeof join>[0];
const paint = "#ffffff", iron = "#292e30", wood = "#936d47";
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const lathe = (p: [number, number][], n: number) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n);

/** The white parts take the paint of each hydrant or pot. The outlet and the front of a seat face -z. */
function* hydrant(plain: boolean) {
  const parts: Parts = [[lathe(plain ? [[0.14, 0], [0.1, 0.06], [0.1, 0.52], [0.13, 0.55], [0.1, 0.66], [0, 0.775]] :
    [[0.15, 0], [0.15, 0.04], [0.105, 0.055], [0.1, 0.5], [0.135, 0.515], [0.135, 0.55], [0.118, 0.56], [0.11, 0.63], [0.075, 0.7], [0.03, 0.725], [0.03, 0.77], [0, 0.775]], plain ? 8 : 16), paint]];
  for (const side of [-1, 0, 1]) {
    yield;
    const outlet = (r: number, h: number, z: number) => new THREE.CylinderGeometry(r, r, h, plain ? 5 : 10, 1, true).rotateX(-Math.PI / 2).translate(0, side ? 0.41 : 0.37, -z).rotateY(side * Math.PI / 2);
    const r = side ? 0.055 : 0.074;
    parts.push([outlet(r, 0.1, 0.11), paint], [new THREE.CylinderGeometry(r + 0.01, r, 0.05, plain ? 5 : 8).rotateX(-Math.PI / 2).translate(0, side ? 0.41 : 0.37, -0.175).rotateY(side * Math.PI / 2), "#b9bcbb"]);
  }
  if (!plain) for (let i = 0; i < 8; i++) {
    if (i % 4 === 0) yield;
    parts.push([new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6).translate(0.128, 0.04, 0).rotateY(i * Math.PI / 4), "#8a8d8c"]);
  }
  return parts;
}

function* bin(plain: boolean) {
  const parts: Parts = [[lathe([[0.2, 0], [0.235, 0.09], [0.255, 0.84], [0.275, 0.85], [0.275, 0.9], [0.2, 0.93], [0.17, 0.9], [0.17, 0.7], [0, 0.7]], plain ? 8 : 22), iron]];
  if (!plain) for (let i = 0; i < 22; i++) {
    if (i % 6 === 0) yield;
    parts.push([box(0.03, 0.74, 0.018, 0, 0.47, -0.25).rotateY(i * Math.PI / 11), "#393e40"]);
  }
  return parts;
}

function* bench(plain: boolean, back: boolean) {
  const parts: Parts = [];
  if (plain) {
    parts.push([box(1.75, 0.05, 0.44, 0, 0.44, -0.03), wood]);
    if (back) parts.push([box(1.75, 0.33, 0.045, 0, 0.68, 0.25), wood]);
  } else {
    for (let i = 0; i < 4; i++) parts.push([box(1.75, 0.035, 0.095, 0, 0.45 - Math.abs(i - 1.2) * 0.004, -0.2 + i * 0.112), i % 2 ? wood : "#825e39"]);
    if (back) for (let i = 0; i < 3; i++) parts.push([box(1.75, 0.095, 0.032, 0, 0.56 + i * 0.115, 0.225 + i * 0.03), i % 2 ? wood : "#855f37"]);
  }
  for (const x of plain ? [-0.72, 0.72] : [-0.72, 0, 0.72]) {
    if (plain) { parts.push([box(0.05, 0.5, 0.36, x, 0.18, 0), iron]); continue; }
    const tube = (line: number[][]) => {
      const curve = new THREE.CatmullRomCurve3(line.map(([y, z]) => new THREE.Vector3(x, y, z)));
      curve.arcLengthDivisions = 24;
      return new THREE.TubeGeometry(curve, 8, 0.02, 5);
    };
    yield;
    parts.push([tube([[-0.08, -0.22], [0.2, -0.17], [0.42, -0.2]]), iron]);
    yield;
    parts.push([tube([[-0.08, 0.23], [0.22, 0.17], [0.44, 0.18], ...(back ? [[0.84, 0.3]] : [])]), iron], [box(0.035, 0.03, 0.42, x, 0.42, -0.01), iron]);
    if (back && x) { yield; parts.push([tube([[0.43, -0.2], [0.63, -0.18], [0.66, -0.05], [0.63, 0.23]]), iron]); }
  }
  return parts;
}

/** Sprays rise from the soil at different angles. Solid clumps keep their color from both sides. */
function* shrub(parts: Parts, plain: boolean) {
  const greens = ["#526a36", "#667e42", "#435f36", "#78904b", "#58763e"];
  for (let i = 0; i < (plain ? 7 : 26); i++) {
    if (i % 4 === 0) yield;
    const angle = i * 2.39996, lean = i ? 0.34 + rollOf(i, 91) * 1.08 : 0, w = plain ? 0.2 : 0.115;
    const g = new THREE.SphereGeometry(1, plain ? 4 : 5, plain ? 2 : 3).scale(w, 0.21 + rollOf(i, 95) * 0.09, w * 0.77);
    parts.push([g.translate(0, 0.28, 0).rotateZ(lean).rotateY(angle).translate(0, 0.49, 0), greens[i % greens.length]]);
  }
}

function* planter(plain: boolean) {
  const parts: Parts = [[lathe([[0.26, 0], [0.3, 0.02], [0.35, 0.4], [0.4, 0.42], [0.4, 0.5], [0.35, 0.5], [0.34, 0.43]], plain ? 8 : 20), paint],
    [new THREE.CircleGeometry(0.35, plain ? 8 : 20).rotateX(-Math.PI / 2).translate(0, 0.45, 0), "#3a2b1f"]];
  yield* shrub(parts, plain);
  return parts;
}


/** A Wallace fountain, grand modèle: four caryatids hold a scaled dome over a central water thread.
    Green cast iron in Paris and Barcelona alike. Only mapped fountains stand; none are estimated. */
function* wallace(plain: boolean) {
  const green = "#2e6b4f", dark = "#24573f", seg = plain ? 6 : 8, parts: Parts = [];
  const cyl = (rt: number, rb: number, h: number, n: number, x: number, y: number, z: number) =>
    new THREE.CylinderGeometry(rt, rb, h, n).translate(x, y, z);
  parts.push([cyl(0.52, 0.56, 0.12, 8, 0, 0.06, 0), "#b9b2a4"]);
  parts.push([lathe([[0.44, 0.12], [0.40, 0.20], [0.38, 0.52], [0.44, 0.58], [0.44, 0.66], [0.36, 0.70]], 8), green]);
  parts.push([cyl(0.34, 0.34, 0.03, seg, 0, 0.70, 0), dark]);
  parts.push([cyl(0.13, 0.17, 1.15, seg, 0, 1.28, 0), green]);
  for (let i = 0; i < 4; i++) {
    yield;
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 0.30, z = Math.sin(a) * 0.30;
    const fig: Parts = [
      [lathe([[0.125, 0.70], [0.09, 1.05], [0.07, 1.42], [0.105, 1.58], [0.07, 1.72]], plain ? 5 : 8), green],
      [new THREE.SphereGeometry(0.095, plain ? 5 : 8, plain ? 3 : 6).translate(0, 1.83, 0), green],
    ];
    if (!plain) for (const side of [-1, 1])
      fig.push([cyl(0.026, 0.032, 0.42, 5, 0, 0.21, 0).rotateZ(side * 0.55).translate(side * 0.10, 1.66, 0), green]);
    for (const [g, c] of fig) parts.push([g.rotateY(-a + Math.PI / 2).translate(x, 0, z), c]);
  }
  parts.push([cyl(0.46, 0.42, 0.10, seg, 0, 2.02, 0), green]);
  parts.push([lathe([[0.46, 2.07], [0.44, 2.16], [0.36, 2.32], [0.24, 2.46], [0.11, 2.56], [0.03, 2.62]], seg), green]);
  if (!plain) for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    parts.push([new THREE.ConeGeometry(0.045, 0.22, 5).rotateX(2.2)
      .translate(Math.cos(a) * 0.30, 2.30, Math.sin(a) * 0.30), dark]);
  }
  parts.push([cyl(0.012, 0.035, 0.12, 6, 0, 2.65, 0), dark]);
  parts.push([cyl(0.012, 0.012, 1.30, 5, 0, 1.36, 0), "#bcd9e8"]);
  return parts;
}

export function* furnitureShape(kind: Shape, plain: boolean) {
  const parts = yield* (kind === "bench" || kind === "seat" ? bench(plain, kind === "bench") : { hydrant, bin, planter, wallace }[kind](plain));
  yield;
  return join(parts);
}
