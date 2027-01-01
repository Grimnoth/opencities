import type { Time } from "opencities/engine";
import type { Key } from "./language";

const RAIN = { sunrise: "scene.rain.sunrise", noon: "scene.rain.day", afternoon: "scene.rain.day", sunset: "scene.rain.sunset", night: "scene.rain.night" } as const satisfies Record<Time, Key>;
const SNOW = { sunrise: "scene.snow.sunrise", noon: "scene.snow.day", afternoon: "scene.snow.day", sunset: "scene.snow.sunset", night: "scene.snow.night" } as const satisfies Record<Time, Key>;
const FAIR = { sunrise: "time.sunrise", noon: "scene.day", afternoon: "scene.day", sunset: "time.sunset", night: "time.night" } as const satisfies Record<Time, Key>;
/** What the city looks like now, in a word or two, for the button that changes it. Each pair has a line of its own, because most languages can't put "rainy" in front of any word. */
export const saysOf = (falls: "rain" | "snow" | null, hour: Time): Key => (falls === "rain" ? RAIN : falls === "snow" ? SNOW : FAIR)[hour];
