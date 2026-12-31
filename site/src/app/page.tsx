import { MapPage } from "@/components/map";
import { inEvery } from "@/lib/meta";

export const metadata = { alternates: inEvery("/") };

export default function Page() { return <MapPage />; }
