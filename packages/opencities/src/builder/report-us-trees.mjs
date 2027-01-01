import { reportUsTrees, US_TREE_CITIES } from "./us-trees.mjs";

const cities = process.argv.slice(2);
try {
  const report = await reportUsTrees(cities.length ? [...new Set(cities)] : US_TREE_CITIES, console.error);
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
