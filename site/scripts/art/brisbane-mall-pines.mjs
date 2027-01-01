// Whorls of flat boughs with short hanging sprays and a narrow leader.
import { round } from "./tools.mjs";
import { roll } from "./ribbon.mjs";

const { cos,sin,PI } = Math;
const bark = "paint #695e49", leaves = ["planting #183828","planting #23452c","planting #315232",
  "planting #3c5c35","planting #4f6639"];

export function pine(model,far,[x,y,z],height,seed,clear=0.19) {
  const pt = (a,l,h,w=0) => [x+l*cos(a)-w*sin(a),y+h,z-l*sin(a)-w*cos(a)];
  const ring = (r,t,n=7) => round(r,y+height*t,n,x,z);
  if (far) {
    model.bar(bark,[x,y,z],pt(0,0,height*0.87),0.39);
    for (let i=0; i<4; i++) {
      const t = clear+(0.91-clear)*i/4;
      model.skin(leaves[1+i%2],[ring(1.92-i*0.16,t),ring(0.21,i===3?1:t+0.17)]);
    }
    return;
  }
  model.skin(bark,[ring(0.28,0,9),ring(0.201,0.48,9),ring(0.043,0.99,9)]);
  // Scatter the tips of the needles around a ridge. The upper face
  // catches the sun while the underside stays a deeper green.
  function spray(a,r,h,w,rise,side,k) {
    const q = (l,b,v) => pt(a,r+w*(l+side*b),h+w*v,w*(side*l-b));
    const high = q(0.13,0,rise), low = q(-0.16,0,-0.29);
    const rim = [], crown = [];
    for (let i=0; i<12; i++) {
      const t = (i+0.38*roll(k,i))*PI/6, d = i%2 ? 0.58+roll(k,i)*0.33 : 0.91+roll(k,i)*0.48;
      rim.push(q(d*cos(t),-0.76*d*sin(t),i%2 ? 0.12 : -0.38-roll(i,k)*0.82));
      if (i%2===0) crown.push(q(0.6*cos(t),-0.52*sin(t),rise*(0.39+0.66*roll(k,i+17))));
    }
    for (let i=0; i<12; i++) {
      const p = rim[i], next = rim[(i+1)%12], j = Math.floor(i/2);
      const c = crown[j], b = crown[(j+1)%6], green = leaves[1+Math.floor(4*roll(k,i+15))];
      if (i%2===0) {
        model.tri(green,high,c,b);
        model.tri(leaves[2],c,next,b);
      }
      model.tri(green,i%2?b:c,p,next);
      model.tri(leaves[i%2],low,next,p);
    }
  }
  const layers = clear>0.4 ? 6 : clear>0.3 ? 8 : 10;
  for (let i=0; i<layers; i++) {
    const t = i/layers, arms = 3+(i%3===1?1:0), turn = seed+2.17*i;
    const h = height*(clear+(0.945-clear)*t)+0.34*sin(i*3.73+seed);
    for (let j=0; j<arms; j++) {
      const k = seed+7*i+j, a = turn+j*2*PI/arms+0.37*roll(k,2);
      const r = (1.54+roll(k,7)*0.82)*(1-0.64*t**3)*(clear>0.4?1.23:1);
      const root = h+0.64*roll(k,4), elbow = root+0.09+0.31*roll(k,5);
      const top = elbow+0.26+0.48*roll(k,8), w = (0.68+0.16*roll(k,9))*(1-0.38*t**3);
      model.bar(bark,pt(a,0,root),pt(a,r*0.65,elbow),0.119);
      model.bar(bark,pt(a,r*0.62,elbow-0.02),pt(a,r,top),0.074);
      for (const e of [-1,1]) spray(a,r*0.71,elbow+0.14,w*0.93,0.61,e*0.83,k+15*e);
      spray(a,r,top,w*1.09,0.57+roll(k,10)*0.56,0,k);
    }
  }
  for (let i=0; i<6; i++) {
    const a = seed+2.4*i;
    spray(a,0.49-i*0.056,height-1.92+0.265*i,0.65-i*0.052,1.63,0,seed+62+i);
  }
  spray(seed,0,height-0.23,0.42,2.45,0,seed+83);
}
