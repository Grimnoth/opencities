import { MapPage } from "@/components/map";
import { pageMeta } from "@/lib/meta";
import { TITLES } from "@/lib/title";

export const metadata = pageMeta("/contribute", TITLES.contribute, "Add your city, or improve a building, with one prompt for your own AI coding agent.");
export default function Page() { return <MapPage away />; }
