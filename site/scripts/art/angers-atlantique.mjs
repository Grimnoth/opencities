// The southern OSM bridge ends over both banks before the IGN surface
// reaches the terrain. Do not bend the steel spans down to the ground
// underneath. See Angers LESSONS.md for the two surveys and the units.
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
const { hypot, max, min, round } = Math;

// East and north in map half-metres, followed by NGF metres. These are
// independent cross-road medians from the 50 cm IGN LiDAR HD MNS.
const surveys = [
  [[-2273,-1490,26.51],[-2291,-1489,26.51],[-2309,-1488,26.49]],
  [[-2309,-1488,26.49],[-2336,-1487,26.46],[-2418,-1478,26.29],[-2460,-1470,26.15],[-2691,-1427,25.55]],
  [[-2691,-1427,25.55],[-2713,-1423,25.49]],
  [[-2677,-1457,25.73],[-2654,-1461,25.83],[-2632,-1465,25.90],[-2474,-1493,26.25],[-2430,-1500,26.34],[-2372,-1507,26.47]],
];

// The roads here have no crossing at a lower level. Fit just the
// approaches on dry ground, using Angers' existing 2 m terrain grid.
// Stations on each road are east, south and NGF height, all in metres.
const ramps = [
  [7, [-1161,743.75,26.49], [-1154.5,744,26.49], [-1136.5,745,26.51], [-1115.5,745.5,26.59]],
  [7, [-1186,753.5,26.47], [-1173.5,754.5,26.51], [-1161,755.5,26.65], [-1136,757.5,26.88]],
  [3.5, [-1186,753.5,26.47], [-1179.5,758.5,26.59], [-1157,761,26.88], [-1132.25,762.75,27.12]],
  [7, [-1345.5,713.5,25.55], [-1356.5,711.5,25.49], [-1372.75,708.12,25.38]],
  [7, [-1338.5,728.5,25.73], [-1350,726.5,25.69], [-1363.2,724.1,25.64], [-1383,720.5,25.58], [-1402.55,716.32,25.50], [-1422.09,712.14,25.42]],
];

function roadLevel(x, z) {
  let high = -Infinity;
  for (const [width, ...points] of ramps) for (let i=1; i<points.length; i++) {
    const [a,b,h] = points[i-1], [c,d,k] = points[i], len = hypot(c-a,d-b);
    const along = ((x-a)*(c-a)+(z-b)*(d-b))/len;
    const across = Math.abs((x-a)*(d-b)-(z-b)*(c-a))/len;
    // Keep the abutments short and taper the shoulders into the unmodified bank.
    const fall = max(0,-along-2)*1.6 + max(0,across-width-.75)*.95
      + max(0,along-len)*(i===points.length-1 ? .045 : 1.6);
    const level = h+(k-h)*min(1,max(0,along/len));
    high = max(high,level-fall);
  }
  return high;
}

// Limit the fine ground under the asphalt as well. A coarse hill can
// stand a few decimetres above the scanned deck near either abutment.
function ceiling(x, z, roads) {
  let cap = Infinity;
  for (const d of roads) for (let i=1; i+3<d.length; i+=3) {
    const dx = (d[i+3]-d[i])/2, dz = (d[i+1]-d[i+4])/2, len = hypot(dx,dz);
    const u = x-d[i]/2, v = z+d[i+1]/2;
    const run = (u*dx+v*dz)/len, side = Math.abs(u*dz-v*dx)/len;
    const off = max(0,side-d[0]/2-1.25,-run-2,run-len-2);
    if (off>6) continue;
    const height = d[i+2]/2 + (d[i+5]-d[i+2])/2*min(1,max(0,run/len));
    cap = min(cap, Math.floor(10*(height+off*.055+max(0,side-d[0]/2-1.25)*.15)+1e-6));
  }
  return cap;
}

const decode = a => { let n=0; return a.map(d => n+=d); };
const encode = a => a.map((n,i) => n-(i ? a[i-1] : 0));

export function fitAtlantique(map) {
  const { hills } = map, { half, across, low, fine } = hills;
  if (half!==4568 || across!==572 || low!==-5 || fine?.across!==8)
    throw Error("The Angers ground grid changed. Check the Atlantique landings.");
  const roads = [];
  for (const survey of surveys) {
    const road = map.decks.find(d => d.length===3*survey.length+1 &&
      survey.every(([x,y],i) => d[3*i+1]===x && d[3*i+2]===y));
    if (!road) throw Error("The Atlantique has moved. Resurvey both roads.");
    roads.push(road);
    survey.forEach(([,,h],i) => road[3*i+3]=round((h-low)*20)/10);
  }
  const up = decode(hills.steps), steps = decode(fine.steps), areas = new Map(), n=fine.across;
  decode(fine.squares).forEach((q,i) => areas.set(q,steps.slice(i*n*n,(i+1)*n*n)));
  const ground = groundOf(hills);
  for (const [x0,z0,x1,z1] of [[-1208,712,-1080,792],[-1448,680,-1304,760]]) {
    for (let x=x0; x<x1; x+=16) for (let z=z0; z<z1; z+=16) {
      const q = (z+half)/16*across+(x+half)/16;
      const patch = areas.get(q) ?? Array.from({length:n*n},(_,i) =>
        round(10*ground(x+(i%n)*2,z+Math.floor(i/n)*2)));
      for (let i=0; i<n*n; i++) {
        const a=x+(i%n)*2, b=z+Math.floor(i/n)*2;
        const level=round(10*(roadLevel(a,b)-low));
        patch[i] = min(ceiling(a,b,roads),max(patch[i],level));
      }
      areas.set(q,patch);
      up[q] = patch[0];
    }
  }
  const keys = [...areas.keys()].sort((a,b) => a-b);
  map.hills = { ...hills, steps:encode(up), fine:{ across:n, squares:encode(keys), steps:encode(keys.flatMap(k => areas.get(k))) } };
}
