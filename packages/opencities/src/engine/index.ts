// OpenCities, https://opencities.dev. MIT License, copyright (c) 2026 William Zhu and OpenCities contributors.
// Keep this notice in copies. City data is under the ODbL and needs a visible credit. See ATTRIBUTION.md.
/** Whether this browser can show the city in a headset right now. */
export const headsetReady = async () => { try { return Boolean(await navigator.xr?.isSessionSupported("immersive-vr")); } catch { return false; } };
export { mountCity, type CityView, type Options, type Picked, type Presence } from "./view.ts";
export { KNOWN, howKnown, type Business, type BuildingEdit, type Checked, type Edits, type Facts, type Block, type Blossoms, type Landmark, type Place, type Section, type Sight, type Source } from "./data.ts";
export type { ShopCard } from "./explore/shops.ts";
export { isGear, isRide, PAINTS, SEATS, shared, wayOf, WAYS } from "./explore/kit.ts";
export type { PaintName, Seen, Way } from "./explore/kit.ts";
export { ME } from "./explore/others.ts";
export type { View } from "./explore/views.ts";
export { neighborsOf, regions, type Region, type Shown } from "./regions.ts";
export { type Time } from "./light.ts";
export { STYLES } from "./styles.ts";
export type { Still } from "./still.ts";
