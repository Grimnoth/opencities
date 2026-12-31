import { frontReach } from "./fronts.ts";
import type { Shop } from "./shops.ts";

type Wall = { x: number; z: number; dx: number; dz: number };
export type WallSign = { x: number; z: number; wide: number; shop?: Shop };

const SHOPS = new Set(["retail", "shop", "store", "supermarket", "kiosk", "marketplace", "mall", "department_store", "restaurant", "cafe", "fast_food", "food_court", "pub", "bar", "ice_cream", "pharmacy", "bakehouse"]);

/** Whether a building may get a drawn row of shops: only when the map says it holds one, and never on a landmark. A mix such as `apartments;retail` counts. */
export function takesShops(id: string, use: string | undefined, landmarks: ReadonlySet<string>) {
  return !landmarks.has(id) && Boolean(use?.split(";").some((part) => SHOPS.has(part.trim())));
}

/** Leave the full bay clear for a mapped sign, including one that straddles the seam. */
export function signedBay(wall: Wall, from: number, to: number, signs: readonly WallSign[]) {
  for (const sign of signs) {
    const x = sign.x - wall.x, z = sign.z - wall.z;
    if (Math.abs(x * wall.dz - z * wall.dx) > 0.5) continue;
    const along = x * wall.dx + z * wall.dz;
    const half = (sign.shop ? frontReach(sign.shop, sign.wide) : sign.wide / 2) + 0.25;
    if (along + half >= from && along - half <= to) return true;
  }
  return false;
}

/** Recheck the bays visited by the last build before replacing the whole mesh. */
export function frontageBays() {
  const visits: { wall: Wall; from: number; to: number; taken: boolean }[] = [];
  let signs: readonly WallSign[] = [];
  return {
    reset(next: readonly WallSign[]) { visits.length = 0; signs = next; },
    occupied(wall: Wall, from: number, to: number) {
      const taken = signedBay(wall, from, to, signs);
      visits.push({ wall, from, to, taken });
      return taken;
    },
    changed(next: readonly WallSign[]) {
      return visits.some(({ wall, from, to, taken }) => taken !== signedBay(wall, from, to, next));
    },
  };
}
