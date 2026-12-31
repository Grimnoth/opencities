// What the npm package promises. build.mjs turns this file into its index.d.ts, and checks it against the engine.
/** A spot on Earth, in degrees. */
export type LatLon = [lat: number, lon: number];
/** One of the places on OpenCities. */
export type PlaceSummary = {
  /** What `mountCity` takes, such as "us/chicago". */
  id: string;
  name: string;
  /** Its state or province. */
  region?: string;
  kind?: string;
  center: LatLon;
  /** How many buildings its map has. */
  buildings: number | null;
};
/** What the open map says about a building. */
export type BuildingFacts = { name?: string; height?: number; year?: string; architect?: string; use?: string; website?: string; wikidata?: string };
/** What someone clicked: a building, a business, or a peak or waterfall in a park. */
export type Picked =
  | { type: "building"; /** Its OpenStreetMap id, such as "w123". */ id: string; facts: BuildingFacts; at: LatLon }
  | { type: "business"; business: { id: string; name: string; category: string; at: LatLon; website: string } }
  | { type: "sight"; id: string; sight: { kind: string; name: string; at: LatLon } };
export type Camera = {
  at: LatLon;
  /** Degrees clockwise from north. */
  facing: number;
  /** Angle above the ground, in radians. */
  rise: number;
  /** Meters from the spot it looks at. */
  distance: number;
  /** Elevation to look at, in meters. The view follows the ground without it. */
  height?: number;
};
/** The controls that `onReady` gives you. */
export type City = {
  /** Multiplies the distance of the camera, so 0.8 comes closer. */
  zoom(by: number): void;
  /** Turns the view by an eighth of a circle. */
  turn(): void;
  /** Steps between low, middle and high views. */
  tilt(): void;
  /** Goes back to the opening view. */
  reset(): void;
  /** Flies to a spot, from this many meters away. 800 when left out. */
  goTo(at: LatLon, distance?: number): void;
  /** Moves the camera at once, without a flight. */
  setCamera(camera: Camera): void;
  /** Highlights a building by its OpenStreetMap id and flies to it. Null lets go of it. */
  select(building: string | null): void;
  time(time: "sunrise" | "noon" | "afternoon" | "sunset" | "night" | Date): void;
  weather(weather: "rain" | "snow" | null, clouds?: number | null): void;
};
export type Options = {
  /** Such as "us/chicago". `listPlaces` has them all. */
  place: string;
  /** Where the place folders are, if you serve your own copy. */
  base?: string;
  /** Where the view opens. Each place has a view of its own. */
  camera?: Camera;
  /** What screen readers call the map. */
  label?: string;
  onReady?: (city: City) => void;
  /** Someone clicked something, or let go of it, which gives null. */
  onPick?: (picked: Picked | null) => void;
  onError?: (error: Error) => void;
};
/** Puts a 3D city inside an element that has a height. Returns a function that removes it. Keep the credit in its corner readable: the data's license requires it. */
export type MountCity = (target: string | HTMLElement, options: Options) => () => void;
/** Every place on OpenCities. */
export type ListPlaces = (options?: { base?: string }) => Promise<PlaceSummary[]>;
/** Which part of a place to load. Leave everything out for the whole map. */
export type Area = {
  /** The middle, which becomes the zero point of everything you get. The place's own center when left out. */
  at?: LatLon;
  /** Meters to the north, east, south and west of the middle. The result is a square. */
  radius?: number;
  /** Where the place folders are, if you serve your own copy. */
  base?: string;
};
/** Meters east and north of the zero point. */
export type Point = [east: number, north: number];
/** One upright block of a building. Heights are in meters above the ground at the building. */
export type Block = { bottom: number; /** The highest point, with the roof. */ top: number; outline: Point[]; roof: "flat" | "pointed" | "dome" | "gable" | "slope" | "mansard"; /** How much of the height is roof. */ roofHeight: number; /** Where someone recorded it, such as "#a4694f". */ color?: string; roofColor?: string };
export type Building = {
  /** Its OpenStreetMap id, such as "w123" for way 123. Null for a few that have none. */
  id: string | null;
  name?: string;
  use?: string;
  /** Meters above the ground. Measured where a place has a laser scan, and otherwise from the map or estimated. */
  height: number;
  /** The middle of it. */
  at: LatLon;
  /** The same spot in meters from the zero point. */
  center: Point;
  /** Empty for a landmark that has a `mesh`. */
  blocks: Block[];
  /** A landmark's true shape: triangles, with corners as east, north and up in meters. Up counts from the map's zero. */
  mesh?: { positions: number[]; indices: number[] };
};
export type Tree = { center: Point; height: number };
/** The credit that the data's license requires wherever people can see the city. */
export type Credit = { text: string; /** The same with links, ready for a web page. */ html: string };
/** A place as plain data, for any engine or tool. */
export type CityData = {
  id: string;
  name: string;
  /** The zero point. */
  at: LatLon;
  /** Meters from the zero point to each side of the square. */
  radius: number;
  buildings: Building[];
  /** Streets on the ground. `width` is in meters. */
  roads: { width: number; line: Point[] }[];
  /** Bridges and raised roads. Heights are in meters above the map's zero. */
  bridges: { width: number; line: [east: number, north: number, up: number][] }[];
  parks: Point[][];
  water: Point[][];
  /** Land inside rivers and lakes. */
  islands: Point[][];
  /** Set only by the sea. Everything outside it is water. */
  land: Point[][] | null;
  trees: Tree[];
  /** Meters above sea level of the map's zero, where height 0 is. */
  elevation: number;
  /** The ground's height at a spot, in meters above the map's zero. Always 0 in a flat city. */
  ground(east: number, north: number): number;
  toMeters(at: LatLon): Point;
  toLatLon(point: Point): LatLon;
  credit: Credit;
};
/** Loads a place's buildings, streets, parks, water, bridges and trees as plain data. Show `credit` wherever people can see the city. */
export type LoadCityData = (place: string, area?: Area) => Promise<CityData>;
