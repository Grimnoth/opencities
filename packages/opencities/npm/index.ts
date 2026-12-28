import type { ListPlaces, MountCity } from "./types.ts";

export { loadCityData } from "./data.ts";

export const listPlaces: ListPlaces = async ({ base = "https://opencities.dev/places" } = {}) => {
  const r = await fetch(`${base}/index.json`);
  if (!r.ok) throw new Error(`The list of places could not be loaded (${r.status}).`);
  const all = await r.json() as Awaited<ReturnType<ListPlaces>>;
  return all.map(({ id, name, region, kind, center, buildings }) => ({ id, name, region, kind, center, buildings }));
};

// The viewer comes only when a city is shown, so importing this package is light and works on a server.
export const mountCity: MountCity = (target, options) => {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (!el) throw new Error(`No element matches ${target}`);
  let closed = false, remove = () => {};
  import("./viewer.ts").then((viewer) => { if (!closed) remove = viewer.mountCity(el, options); })
    .catch((error: Error) => { if (!closed) options.onError?.(error); });
  return () => { closed = true; remove(); };
};
