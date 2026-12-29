import { MapPage } from "@/components/map";
import { pageMeta } from "@/lib/meta";
import { TITLES } from "@/lib/title";

export const metadata = pageMeta("/explore", TITLES.explore, "See every city on the globe, and add yours if it is missing.");
export default function Page() { return <MapPage away />; }
