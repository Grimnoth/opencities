import type { Group, Mesh, Vector3 } from "three";
import type { Area, Building, Credit, LatLon } from "./types.ts";

export type Layer = "ground" | "land" | "parks" | "sand" | "water" | "islands" | "piers" | "roads" | "bridges" | "buildings" | "trees";
export type CityOptions = Area & {
  /** Draw windows on the walls. True when left out. */
  windows?: boolean;
  /** Plant the trees. True when left out. */
  trees?: boolean;
};
export type City3D = {
  id: string;
  name: string;
  /** Add this to your scene. One unit is a meter: x is east, y is up and z is south. */
  group: Group;
  /** Ordinary meshes with standard materials, to hide, recolor or replace. Only the ones this area has. */
  layers: Partial<Record<Layer, Mesh>>;
  buildings: Building[];
  /** The latitude and longitude of the group's zero point. */
  at: LatLon;
  /** Meters from the zero point to each side of the square. */
  radius: number;
  /** Meters above sea level of height 0. */
  elevation: number;
  /** The ground's height at a spot in the group, to stand things on. Always 0 in a flat city. */
  ground(x: number, z: number): number;
  /** Where a latitude and longitude is in the group, on the ground or this many meters above it. */
  toScene(at: LatLon, above?: number): Vector3;
  /** The latitude and longitude of a spot in the group. */
  toLatLon(spot: Vector3): LatLon;
  /** The building at a point in your scene, such as the `point` of a raycast. Null when there is none. */
  buildingAt(point: Vector3): Building | null;
  /** Show this wherever people can see the city. The data's license requires it. */
  credit: Credit;
  /** Takes the city out of its scene and frees its memory. */
  dispose(): void;
};
/** Loads a city, or a part of it, as a three.js object for your own scene. */
export type LoadCity = (place: string, options?: CityOptions) => Promise<City3D>;
