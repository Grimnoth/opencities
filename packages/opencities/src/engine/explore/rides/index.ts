import type * as THREE from "three";
import type { buildLight } from "../../light.ts";
import type { Seat } from "../avatar.ts";
import type { Going } from "./base.ts";

import { type PaintName, PAINTS, type RideName } from "../kit.ts";

export type Ride = {
  group: THREE.Object3D; jets: THREE.Object3D;
  jump(roll: number): void; land(speed: number): void; pose(dt: number, going: Going): void; dispose(): void;
  /** Every ride is open, and shows the people sitting on it: how they sit, and where. */
  sit?: Seat; seat?: THREE.Object3D;
  /** How the people who come along sit, where that isn't how the driver does. */
  along?: Seat;
  /** A seat for everybody who fits, with the driver's first. */
  seats?: THREE.Object3D[];
};

/** Loads one ride. Each comes in its own file, so nobody downloads the ones they didn't choose. `url` is the coupe's model. */
export async function loadRide(name: RideName, paint: PaintName, url: string, renderer: THREE.WebGLRenderer, light: ReturnType<typeof buildLight>["uniforms"], lit = false): Promise<Ride> {
  if (name === "coupe") return (await import("../car.ts")).loadCar(url, renderer, light, PAINTS[paint], lit);
  const { rideOf } = await import("./base.ts");
  const design = name === "bike" ? (await import("./bike.ts")).bike() : name === "carpet" ? (await import("./carpet.ts")).carpet() : name === "duck" ? (await import("./duck.ts")).duck() : (await import("./tub.ts")).tub();
  return rideOf(renderer, light, design);
}
