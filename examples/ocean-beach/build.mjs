// Builds the west end of San Francisco: Ocean Beach, Golden Gate Park's west half, the Outer Richmond, the Outer Sunset and Lands End.
//
//   node examples/ocean-beach/build.mjs SanFrancisco.osm.pbf
//
// The photos, treetops and street trees come from data/, which fetch.mjs downloads. README.md says more.
import { fileURLToPath } from "node:url";
import { buildPart } from "../part.mjs";

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
await buildPart({ folder: at("map"), data: at("data"), extract: process.argv[2] });
