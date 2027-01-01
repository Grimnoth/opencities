// Run after the city is built, from the repository root:
//   node --experimental-strip-types site/scripts/art/brisbane-adelaide-awnings.mjs
// Distances along Adelaide Street from Creek Street and along Queen Street
// opposite Customs House. The frontages and footpaths come from OpenStreetMap.
import { plan, put, structure, terrain } from "./brisbane-southbank-kit.mjs";
import { pine } from "./brisbane-mall-pines.mjs";

const at = [-27.4661793,153.0280888], { flat } = plan(at,40.97288), ground = terrain(at);
const cream = "paint #eee9dc", iron = "metal #303736", silver = "metal #989e99", green = "glass #78aaa7";

function draw(far) {
  const model = structure();
  // Level bays follow the pavement up the hill. The backs run just
  // inside the wall, and the edges finish short of the kerb.
  function roof(a,b,back,front,rise,fascia,ceiling,posts=false) {
    const count = Math.ceil((b-a)/6.9);
    for (let i=0; i<count; i++) {
      const x = a+i*(b-a)/count, end = a+(i+1)*(b-a)/count;
      const p = (t,r) => flat([x+(end-x)*t,back+(front-back)*r]);
      const base = rise+Math.max(...[p(0,0),p(0,1),p(1,1),p(1,0)].map(q=>ground(...q)));
      const v = (t,r,h=0) => {
        const [e,n] = p(t,r);
        return [e,base+h,-n];
      };
      const ring = h => {
        const line = [v(0,0,h),v(1,0,h),v(1,1,h),v(0,1,h)];
        return front>back ? line : line.reverse();
      };
      const depth = ceiling===iron ? 0.48 : 0.29;
      if (far) {
        model.quad(fascia,...ring(depth));
        continue;
      }
      const top = ring(depth), bottom = ring(0);
      model.quad(silver,...top);
      for (let j=0; j<4; j++) {
        const k = (j+1)%4;
        model.quad(fascia,bottom[j],bottom[k],top[k],top[j]);
      }
      model.quad(ceiling,...bottom.reverse());
      const rail = (m,r,h,w,d=w) => model.bar(m,v(0,r,h),v(1,r,h),w,d);
      rail(fascia,0.99,0,0.12,0.15);
      model.bar(fascia,v(0,0),v(0,1),0.12,0.14);
      if (posts) {
        if (i%2===0) {
          const foot = p(0.43,0.94);
          model.bar(iron,v(0.43,0.94,ground(...foot)-base-0.1),v(0.43,0.94),0.153);
          model.bar(silver,v(0.43,0.94,-0.49),v(0.43,0.66),0.08);
        }
        // A shallow, plain grid on the underside.
        for (let j=1; j<=5; j++) rail("paint #c9c4b9",j/6,-0.03,0.038);
        for (let j=1; j<8; j++) model.bar("paint #d6d1c7",v(j/8,1/6,-0.03),v(j/8,5/6,-0.03),0.045);
      } else if (ceiling===iron) {
        for (let j=1; j<17; j++) rail("metal #222b2d",j/17,-0.07,0.094,0.12);
      } else {
        model.bar(silver,v(0,0,1.68),v(0,0.92,depth),0.052);
      }
      model.bar("lamp #ffe5b9",v(0.26,0.83,-0.05),v(0.76,0.83,-0.05),0.087,0.05);
    }
  }
  roof(-10.7,29.55,-3.58,-0.23,3.81,iron,cream,true);
  roof(29.55,55.4,-3.36,-0.22,3.78,silver,cream);
  roof(60.65,77,-1.67,0.98,3.63,iron,cream);
  roof(-11.74,4.83,22.51,18.72,3.58,silver,green);
  roof(4.83,28.84,22.87,18.79,3.61,iron,cream);
  roof(28.84,49,23.18,18.75,3.92,silver,green);
  roof(130.76,148.77,-4.55,-2.43,4.37,iron,iron);
  roof(149.36,188.72,-7.58,-2.49,4.54,iron,iron);
  // A turquoise glass canopy along the shops across from Customs House.
  roof(210.44,240.1,-85.84,-89.78,3.82,"metal #599391",green);
  roof(240.1,272.27,-84.91,-89.55,3.82,"metal #599391",green);
  // The two old pines beside the path to Customs House.
  for (const [x,y,height] of [[253.34,-127.89,23.5],[251.16,-130.85,21.3]]) {
    const [e,n] = flat([x,y]);
    pine(model,far,[e,ground(e,n)-0.05,-n],height,x,0.51);
  }
  return model;
}

await put("brisbane-adelaide-awnings",draw,{
  at,id:"adelaide-street-awnings",building:"w1340177098",name:"Adelaide and Queen Street awnings",
  land:true,hollow:true,open:true,terrainFit:true,
  notes:"The walking lines and building outlines follow OpenStreetMap. The shop awnings and the size and spacing of the pines opposite are estimates from street photos.",
});
