// Builds the east end of Honolulu's shore: Kahala, with its hotel, beach and golf course.
//
//   node examples/kahala/build.mjs Kahala.osm.pbf
//   node --experimental-strip-types site/scripts/art/kahala-hotel.mjs examples/kahala/map
//
// README.md says more.
import { fileURLToPath } from "node:url";
import { buildPart } from "../part.mjs";

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
await buildPart({ folder: at("map"), data: at("data"), extract: process.argv[2], records: true });
