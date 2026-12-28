// The files that the MCP server's how_to_build answers from. It imports nothing, because next.config.ts reads it too.
const NPM = "packages/opencities/npm";
/** The ways to use a city, each with the files that show how. The guide always comes first. */
export const WAYS = {
  three: { what: "their own three.js scene or game: loadCity from opencities/three", files: [`${NPM}/types.ts`, `${NPM}/three-types.ts`, "examples/three/index.html"] },
  react: { what: "a React app, with react-three-fiber: loadCity from opencities/three", files: [`${NPM}/types.ts`, `${NPM}/three-types.ts`, "examples/react/City.jsx", "examples/react/App.jsx"] },
  data: { what: "plain data for any engine, tool or analysis: loadCityData from opencities", files: [`${NPM}/types.ts`] },
  map: { what: "the finished map on a page: mountCity from opencities", files: [`${NPM}/types.ts`] },
};
/** Every file that how_to_build reads. next.config.ts has to send them along with the server. */
export const GUIDES = [`${NPM}/README.md`, ...new Set(Object.values(WAYS).flatMap((w) => w.files))];
