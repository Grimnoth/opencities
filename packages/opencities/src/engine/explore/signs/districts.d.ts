import type { StyleId } from "./names.js";

export declare function projectedDistricts(id: string, spot: (at: [number, number]) => readonly [number, number]):
  (point: { x: number; z: number }, name: string) => { style: StyleId; name2?: string } | undefined;

export declare function districtSign(id: string, lat: number, lon: number, name: string):
  { style: StyleId; name2?: string } | undefined;
