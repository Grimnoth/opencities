// Tree positions and sizes estimated from street photos.
// Loaded by brisbane-planting.mjs. Local axes follow the street fronts.
import { LAYERED, LIVEOAK, PALM, ROUND, SPREADING } from "../../../packages/opencities/src/engine/tree-shapes.mjs";
import { plan } from "./brisbane-southbank-kit.mjs";

const mall = plan([-27.4696737,153.0252468],40.97288);
const cliff = plan([-27.4645774,153.0299286],42.058);
const adelaide = plan([-27.4661793,153.0280888],40.97288);
const queen = plan([-27.4656313,153.0303972],40.97288);
const macrossan = plan([-27.4627478,153.032007],40.97288);
const row = (line,shape,trees) => ({ shape, at:trees.map(([s,d,h]) => [...line.spot([s,d]),h]) });
export const felled = [
  { why:"The figs stand at the lip of the cutting.",ring:[[3,0],[35,0],[35,17],[3,17]].map(cliff.spot) },
];
export const planted = [
  // The shade trees use the beds in brisbane-mall.mjs.
  row(mall,SPREADING,[[82.5,-1.7,15.5],[117,0,13.3],[146,5.4,14.3],[182,7,12.8]]),
  row(mall,SPREADING,[[64.5,11.59,13.3]]),
  row(mall,ROUND,[[93,0,11.8],[99,6,13.8],[132,6.5,12.9],[164,1.1,10.9]]),
  row(mall,SPREADING,[[-100,6,12.2],[-74,5,11.7],[-55,5.1,12.5],[-28,6,11.3]]),
  // Keep the centre of Albert Street clear all the way to the crossing.
  row(mall,ROUND,[[-3,-71,9.8],[6,-59,10.2],[-3,-41,9.9],[6.1,39,9.6]]),
  row(mall,SPREADING,[[7.16,62.83,10.7],[7.54,72.5,8.8],[7.8,86,9.1],[-1.75,85,10.2]]),
  // Up Adelaide Street from Creek Street, between awnings and kerb.
  row(adelaide,SPREADING,[[-7.9,17.1,9.3],[4.3,17.6,8.7],[15.5,17.9,10.9],
    [27.4,17.8,10.5],[40.3,17.6,11.3],[52.6,17.3,9.5],[65.1,17.6,11.4],[77.9,17.8,9.1]]),
  row(adelaide,ROUND,[[94.9,18.3,9.1],[106,17.9,8.4],[119,18.1,8.6],[148,18.4,9.9]]),
  // Beyond the existing row opposite Customs House.
  row(queen,SPREADING,[[46.4,11.7,8.9],[57.6,11.4,9.7],[70.5,11.3,9.3],[82,12.8,9.2]]),
  // Macrossan Street slopes down to the bend in Howard Street.
  row(macrossan,SPREADING,[[4.69,-15.1,13.5],[11.4,-32.6,8.1],[-18.2,-54.7,8.3],[-32.4,-58.8,7.7]]),
  row(macrossan,ROUND,[[16.7,-11.4,11.8],[24,-30.9,8.4],[-48.9,-63.4,8.5],
    [34.5,-60.3,10.4],[27.9,-80.5,12.9]]),
  row(macrossan,SPREADING,[[15.2,-39.7,10.3]]),
  // Allow for the rock between the ground grid and the top of the cutting.
  row(cliff,LIVEOAK,[[30.4,6.1,21.8],[79.7,7,19.6]]),
  row(cliff,LAYERED,[[2.2,7.9,16.9],[13.6,5.4,19.8]]),
  row(cliff,SPREADING,[[7.4,6.9,17.1],[19.5,5.2,18.4],[39.5,4.6,18.6],[68,5.4,17.3]]),
  row(cliff,ROUND,[[23.4,4.1,14.8],[50.3,0.95,8.9],[54.7,0.81,10.3],[58.19,1.2,6.6],[93,6,16]]),
  row(cliff,PALM,[[44.1,0.97,9.3],[47.6,0.74,12.4],[60.79,0.93,7.7],[63.4,0.75,12.7]]),
];
