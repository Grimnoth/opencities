// Shop fronts on the mall. Run from the repository root:
//   node --experimental-strip-types site/scripts/art/brisbane-mall-fronts.mjs
// As in brisbane-mall.mjs, metres along Queen Street towards Edward Street
// and along Albert Street towards City Hall, from their intersection.
import { building, photo, read } from "./brisbane-southbank-kit.mjs";
import { ngon } from "./gothic.mjs";
import { far, inset, lerp, out, storeys } from "./tower-kit.mjs";

const shop = (id,name) => building(id,name,[-27.4696737,153.0252468],40.97288);
const range = (n) => Array.from({ length:n }, (_,i) => i);
const shade = "#344144", sand = "#ffc481", bone = "#eee3c8";
const glass = (color) => [color,"#7e8987","glass"];

// The upper glass turns the corner behind two banks of metal blades.
{
  const { poly,box,save } = shop("w141300663","QueensPlaza");
  const plan = [[212.8,15.3],[212.7,97.5],[210.5,97.6],[210.3,108.7],[115,109.7],
    [115.8,65.3],[119.8,61.4],[123.9,61.5],[123.6,14.8],[176.7,15.1]];
  poly(plan,0,5.8,...glass("#312d23"));
  poly(plan,5.8,21.5,...glass("#5a7674"));
  // Plain stone posts and a beam in front of the glass.
  function row(a,b,n,turn) {
    const face = (l,r,d,h,k,c) => turn ? box(212.48,212.86+d,l,r,h,k,c) : box(l,r,14.55-d,15.45,h,k,c);
    const width = (b-a)/n;
    for (const i of range(n)) face(a+width*i,a+width*i+(i%3 ? 0.79 : 1.08),0.38,0,4.44,"#ffefcd");
    face(a,b,0.65,4.42,5.84,"#f4dcb4");
  }
  row(123.65,213.12,20,false);
  row(14.46,52.1,9,true);
  for (const i of range(26)) {
    if (i%8>=5) continue;
    const h = 6.35+i*0.59, blade = i%7 === 0 ? "#4a504c" : "#747e7d";
    box(124,214.4,13.66,15.38,h,h+0.107,blade);
    box(212.72,214.4,15.38,48.5,h,h+0.107,blade);
  }
  for (const i of range(12)) box(124+i*8.05,124.15+i*8.05,13.94,15.4,5.76,21.36,shade);
  for (const i of range(5)) box(212.6,214.09,15.28+i*8.1,15.44+i*8.1,5.76,21.36,shade);
  save("The footprint follows OpenStreetMap. Heights, colours and the spacing of the louvres are estimated from street photos. Kept plain, because the design may still be protected.");
}

// Two overlapping map outlines form the opposite corner. Leave room for
// the smaller building in the larger one so their walls do not flicker.
{
  const { poly,box,save } = shop("w128689093","206 Edward Street");
  poly([[184.2,-8],[172.6,-8.5],[173.7,-54.8],[213,-54.5],[212.6,-29.5],
    [182.9,-29.6],[182.8,-16.5],[184.3,-16.4]],0,20.4,sand,"#b7afa0","separate");
  for (const x of [172.89,178.39,183.39]) box(x,x+0.71,-8.87,-7.64,0,20.54,sand);
  for (const h of [4.34,8.4,12.5,16.6,20.4]) box(172.81,184.21,-8.82,-7.61,h,h+0.68,"#ffd89c");
  save("The two overlapping corner outlines follow OpenStreetMap. The height and sandstone colours are estimates from street photos.");
}
{
  const { poly,box,save } = shop("w140809488","Queen and Edward Street corner");
  poly([[213,-7.8],[212.6,-29.5],[182.9,-29.6],[182.8,-16.5],[184.3,-16.4],[184.2,-8]],0,21.6,"#403d39");
  for (const i of range(6)) {
    const x = 184.1+i*5.62;
    box(x,x+1.03,-8.4,-7.06,0,21.8,sand);
    if (i<5) box(x+3.18,x+3.39,-8.24,-7.74,5.33,20.76,"#664832");
  }
  for (const i of range(4)) {
    const u = -29.56+i*5.4;
    box(212.4,213.65,u,u+1.06,0,21.8,sand);
    box(212.58,213.1,u+3.12,u+3.32,5.33,20.66,"#664832");
  }
  for (const h of [4.34,8.4,12.5,16.6,20.7]) {
    box(184.1,213.51,-8.25,-7.26,h,h+1.06,"#ffce8e");
    box(212.47,213.51,-29.56,-8.25,h,h+1.06,"#ffce8e");
    box(184.1,213.56,-8.25,-7.13,h+0.93,h+1.16,"#ffe1ab");
    box(212.47,213.56,-29.56,-8.25,h+0.93,h+1.16,"#ffe1ab");
    box(184.1,213.01,-8.21,-7.73,h-0.76,h-0.63,"#726257");
    box(212.47,213.12,-29.56,-8.25,h-0.76,h-0.63,"#726257");
  }
  save("OpenStreetMap gives the footprint. The height, dark bays and pale stone frame are estimates from street photos.");
}

// A silver screen above the shops, with plain, equally spaced fins.
{
  const { poly,box,save } = shop("w128689096","Wintergarden");
  const plan = [[85,-8.3],[84.8,-55.4],[92.6,-55.4],[92.5,-99],[133.6,-99.2],
    [133.6,-78.6],[132.8,-78.6],[133,-22.2],[172.5,-22.4],[172.6,-8.5]];
  poly(plan,0,4.8,...glass("#635d4d"));
  poly(plan,4.8,21,"#53534b","#a49d91");
  box(85,172.6,-8.46,-7.2,4.8,20.52,"#a7afb1");
  for (const i of range(43)) {
    const x = 85.5 + 2.03*i;
    box(x,x+0.47,-7.4,-6.72,5,20.51,"#e7e8df");
  }
  for (const h of [4.77,20.52]) box(85,172.6,-8.57,-6.49,h,h+0.22,"#fff8df");
  for (const i of range(19)) box(85+i*4.82,85.34+i*4.82,-8.69,-7.39,0,4.79,"#dcbf87");
  save("OpenStreetMap gives the footprint and six storeys. Heights, colours and the proportions of the plain silver screen are estimates from street photos.");
}

// The pale front sits between the deep shop entrance and the screen.
// The projecting sign has no lettering.
{
  const { poly,box,save } = shop("w1357127285","Regent Theatre");
  poly([[84.8,-55.4],[85,-8.3],[72.4,-8.2],[72.3,-55.4]],0,16.6,"#e8d5b7","#a79b88","separate");
  for (const x of [72.5,75.42,78.38,81.35,84.35]) box(x,x+0.53,-8.4,-7.75,4.6,16.63,bone);
  for (const h of [4.72,9.8,15.1,16.49]) box(72.4,85,-8.4,-7.43,h,h+0.37,bone);
  box(75.32,82.1,-8.42,-7.74,16.53,17.89,bone);
  box(78.22,78.84,-8.4,-5.28,6.94,17.13,"#d7b369");
  box(78.14,78.92,-7.42,-5.42,7.03,17.04,"#c42832");
  box(78.13,78.95,-5.46,-5.25,6.92,17.06,"#e0bf83");
  box(78.22,78.84,-7.11,-5.61,6.64,6.95,"#ca3035");
  box(78.28,78.78,-6.82,-5.9,6.42,6.65,"#e0bf83");
  save("OpenStreetMap gives the footprint and the heritage register describes five storeys. The height, cream front and upright sign are estimated from street photos.",
    ["https://qhr.detsi.qld.gov.au/asset/?slug=qld-600140-regent-buildi-127a4d"]);
}

// A dark opening under a pale round arch. A handful of short sloping
// sections keep the curve smooth enough at street level.
function arch({ box,slope },x,y,base,spring,r,color) {
  box(x-r,x+r,y-0.28,y,base,spring,color);
  const line = (i,d) => {
    const t = (i/8-0.5)*Math.PI;
    return [x+r*Math.sin(t),d,spring+r*Math.cos(t)];
  };
  for (const j of range(8)) slope([line(j,y-0.37),line(j+1,y-0.37),line(j+1,y),line(j,y)],spring-0.09,color);
}

// The former bank has six storeys, a granite base and a single giant
// order on Queen Street (Queensland Heritage Register 600154).
{
  const bank = shop("w141001956","Former Bank of New South Wales");
  const { box,poly,save } = bank, brown = "#b6875b", buff = "#efd0a0", stone = "#d7a775", granite = "#938375";
  box(-209.9,-184.2,-37.8,-11.08,0,1.9,granite);
  box(-209.9,-184.2,-37.8,-11.08,1.9,9.73,stone);
  box(-209.9,-184.2,-37.8,-14.18,9.73,25.85,"#d9c5a6","#a5937c","separate");
  box(-205.35,-188.75,-14.29,-13.61,9.73,24.4,"#584131");
  for (const x of [-209.9,-188.75]) {
    box(x,x+4.6,-14.25,-11.03,9.73,25.85,stone);
    for (const h of [11.26,15.47,19.68]) {
      box(x+1.37,x+3.22,-11.17,-10.95,h,h+2.69,"#4c3e35");
      box(x+1.22,x+3.38,-11.2,-10.74,h-0.14,h+0.04,brown);
    }
  }
  for (const h of [2.06,8.88,9.64,24.11,25.34,26.12]) {
    box(-210.03,-184.05,-14.3,h===2.06?-10.85:-10.65,h,h+0.35,buff);
    if (h>2.1) box(-205.6,-188.52,-11.08,-9.89,h,h+0.42,buff);
  }
  box(-209.89,-184.16,-37.76,-11,24.26,26.16,stone);
  box(-205.3,-188.73,-11.04,-10.08,24.32,26.36,stone);
  for (const x of [-203.55,-199.22,-194.89,-190.56]) {
    for (const [r,a,b,c] of [[1.12,9.83,10.26,brown],[0.94,10.26,10.65,buff],[0.78,10.65,23.43,"#daad7f"],
      [0.94,23.43,23.84,buff],[1.09,23.84,24.26,stone]]) poly(ngon([x,-11.09],r,12),a,b,c);
    for (const j of range(7)) {
      const t = j*Math.PI/6;
      poly(ngon([x+0.74*Math.cos(t),-11.09+0.74*Math.sin(t)],0.105,6),10.64,23.46,"#bc8b60");
    }
    box(x-1.15,x+1.15,-11.92,-10.06,9.07,9.83,stone);
  }
  for (const x of [-207.63,-202.37,-191.73,-186.47]) arch(bank,x,-10.96,2.39,5.45,0.93,"#594538");
  arch(bank,-197.05,-10.96,0,5.64,1.76,"#43362b");
  for (const x of [-207.63,-202.37,-191.73,-186.47]) {
    box(x-0.55,x+0.55,-11.13,-10.98,7.43,8.62,"#564332");
    box(x-1.01,x+1.01,-11.17,-10.74,2.24,2.47,buff);
    box(x-0.062,x+0.062,-11.15,-10.88,2.43,6.28,"#967859");
    box(x-0.93,x+0.93,-11.12,-10.89,5.22,5.36,"#a68a6a");
  }
  for (const i of range(11)) {
    const x = -205.3+1.5*i;
    box(x,x+1.5,-11.85,-10.43,26.38,26.89+1.1*(1-((i-5)/5)**2),stone);
  }
  save("The heritage register describes six storeys and giant stone columns on a granite base. The footprint follows OpenStreetMap and the heights and colours are estimates from street photos.",
    ["https://qhr.detsi.qld.gov.au/asset/?slug=qld-600154-westpac-bank--23aa79"]);
}

{
  const arcade = shop("w129902331","45 Queen Street"), { poly,box,save } = arcade;
  const pink = "#c77f79", plaster = "#f6e6db";
  poly([[-169.3,-10.9],[-169.2,-54.7],[-173.4,-54.6],[-173.3,-44.8],[-184.5,-44.7],[-184.1,-11]],0,10.98,"#d4aea0","#928679","separate");
  box(-184.15,-169.29,-11.34,-10.62,0,4.35,...glass("#463d35"));
  box(-184.14,-169.29,-11.25,-10.68,4.34,11.75,pink);
  for (const h of [4.52,5.38,10.94,11.55]) box(-184.25,-169.18,-11.25,-10.16,h,h+0.34,plaster);
  for (const i of range(5)) {
    const x = -183.89+3.59*i;
    box(x-0.22,x+0.22,-10.85,-10.17,4.76,11.39,plaster);
    box(x-0.32,x+0.32,-10.87,-10.08,9.03,9.38,"#9f5954");
    box(x-0.23,x+0.23,-11.2,-10.42,11.74,12.66,plaster);
    box(x-0.32,x+0.32,-11.29,-10.33,12.61,12.81,pink);
    if (i===4) continue;
    arch(arcade,x+1.795,-10.45,5.67,9.01,1.54,plaster);
    arch(arcade,x+1.795,-10.41,5.75,9.01,1.31,"#503c35");
    for (const d of [0.93,1.8,2.67]) box(x+d-0.075,x+d+0.075,-10.57,-10.33,5.29,6.03,plaster);
  }
  box(-184,-169.43,-11.17,-10.64,12.32,12.58,plaster);
  save("OpenStreetMap gives the footprint. The height, spacing of the arched openings and pink and white paint are estimates from street photos.");
}

// The two corners across from each other at the western entrance.
{
  const { poly,box,save } = shop("w129394738","129 Queen Street");
  const cream = "#ffe8ae", terracotta = "#f19145", mint = "#8edbb1", trim = "#66be96";
  const plan = [[-17.58,-30.9],[-8.81,-31.1],[-8.71,-10.05],[-17.53,-10.1]];
  poly(plan,0,4.1,...glass("#634933"));
  poly(plan,4.1,14.55,"#ffbf71","#bd8156");
  function front(a,b,n,turn) {
    const face = (l,r,d,h,k,c) => turn ? box(-8.95,-8.75+d,l,r,h,k,c) : box(l,r,-10.32,-10.06+d,h,k,c);
    const width = (b-a)/n;
    for (const i of range(n)) {
      const x = a+(i+0.5)*width;
      face(x-0.77,x+0.77,0.13,4.61,8.62,mint);
      face(x-0.54,x+0.54,0.18,5.11,8.41,"#345340");
      face(x-0.79,x+0.79,0.16,9.96,12.76,trim);
      face(x-0.69,x+0.69,0.16,12.71,13.08,trim);
      face(x-0.47,x+0.47,0.16,13.04,13.29,trim);
      face(x-0.59,x+0.59,0.2,10.27,12.66,"#284538");
      face(x-0.48,x+0.48,0.2,12.62,12.91,"#284538");
      for (const h of [5.14,10.25]) {
        face(x-0.07,x+0.07,0.23,h,h+2.42,mint);
        face(x-0.81,x+0.81,0.42,h-0.31,h,mint);
      }
    }
    for (let i=0; i<=n; i+=turn?2:1) {
      const x = a+i*width;
      face(x-0.25,x+0.25,0.55,4.23,14.45,cream);
      for (const h of [5.28,8.13,10.03,13.27]) face(x-0.36,x+0.36,0.65,h,h+0.29,trim);
    }
    for (const [h,r,d,c] of [[4.58,0.24,0.48,terracotta],[8.49,0.35,0.52,cream],[8.84,0.58,0.68,terracotta],
      [9.4,0.33,0.84,cream],[9.73,0.18,0.94,mint],[13.5,0.21,0.72,mint],[13.71,0.55,0.84,terracotta],
      [14.13,0.34,1,cream],[14.47,0.13,1.06,"#f4a24c"]]) face(a-0.26,b+d,d,h,h+r,c);
  }
  front(-17.27,-9.04,3,false);
  front(-30.69,-10.41,8,true);
  const canopy = [[-17.52,-10.61],[-9.23,-10.61],[-9.23,-31],[-6.07,-31],[-6.07,-8.72],[-7.38,-7.31],[-17.52,-7.31]];
  poly(canopy,3.52,4.49,"#f42024","#bd4430");
  poly(canopy,3.39,3.52,"#ffdbc5","#dc5241");
  save("The corner follows OpenStreetMap. Height, orange ledges, green window frames and the red awning are estimates from street photos.");
}

{
  const { poly,box,save } = shop("w141273487","130 Queen Street");
  const corner = [[-8.3,16.7],[-11.1,14],[-29.8,13.9],[-29.5,56.2],[-11.2,56],[-8.2,52.7]];
  poly(corner,0,13.55,...glass("#2c3639"));
  const fascia = [[-7.85,16.5],[-10.98,13.51],[-29.82,13.4],[-29.54,56.18],[-10.99,56.31],[-7.72,52.79]];
  for (const h of [3.35,7.32,12.73]) poly(fascia,h,h+0.89,"#25292c","#494846");
  for (const x of [-29.43,-24.83,-20.23,-15.63,-11.03]) box(x-0.24,x+0.17,13.53,14.41,0,13.39,"#363834");
  for (const u of [16.8,21.29,25.78,30.27,34.76,39.25,43.74,48.23,52.72]) box(-8.83,-7.91,u-0.21,u+0.22,0,13.4,"#2a3031");
  poly([[-6.15,16.5],[-10.72,11.72],[-29.75,11.63],[-29.75,14.12],[-11.1,14.32],[-8.52,16.85],
    [-8.45,52.66],[-11.07,56],[-8.82,56],[-6.12,53.1]],3.94,4.31,"#283033");
  save("The plan and clipped corner follow OpenStreetMap. The three-storey height, dark glass, posts and bands are estimates from street photos.");
}

// Plain bands of colour give the lane a different finish from the mall.
function lane({ box },a,b,y,side) {
  const white = side>0, high = white?3.41:8.5;
  const strip = (x0,x1,d,w,...style) => box(x0,x1,y+side*d-w/2,y+side*d+w/2,...style);
  strip(a,b,0.067,0.13,0,high,white?"#395f85":"#618784");
  strip(a,b,0.147,0.05,0,1.96,white?"#bb5154":"#ac4956");
  if (white) {
    strip(a,b,0.063,0.129,high,8.56,"#fff7e5");
    for (const i of range(27)) strip(a,b,0.126,0.041,high+0.18*i,high+0.18*i+0.014,"#cac7be");
    for (let x=a+3.19; x<b-1; x+=3.81) {
      strip(x,x+0.94,0.15,0.064,5.84,8.28,"#454d50");
      strip(x-0.13,x+1.07,0.17,0.149,5.71,5.85,"#eee7db");
    }
  }
  for (let x=a+2.41; x<b-0.42; x+=5.29) {
    strip(x,x+0.15,0.24,0.153,0,white?8.58:7.91,white?"#c9c9bb":"#4b6662");
    for (const h of [1.48,3.07,5.62]) strip(x-0.022,x+0.16,0.236,0.181,h,h+0.074,"#65665e");
  }
  if (white) {
    strip(a,b,0.24,0.075,2.98,3.07,"#3c4651");
    strip(a+5.31,a+5.87,0.173,0.406,2.41,8.52,"#8d9897");
    for (const h of [2.61,4.51,6.41]) strip(a+5.28,a+5.91,0.186,0.44,h,h+0.09,"#565d5b");
  }
  // Exposed duct, outlet grille and safety rails. Leave the artwork out.
  if (white && a<15) {
    strip(a+10.26,a+12.06,0.14,0.22,4.54,5.24,"#828a84");
    for (const i of range(6)) strip(a+10.34,a+11.98,0.266,0.057,4.61+i*0.102,4.66+i*0.102,"#474b46");
    strip(a+13.06,a+13.5,0.26,0.44,3.76,9.34,"#b8b9af");
    for (const h of [3.91,5.45,7.04,8.7]) strip(a+13.03,a+13.53,0.29,0.46,h,h+0.093,"#797b73");
  }
  for (const h of [1.14,1.28]) strip(a,b,0.33,0.088,h,h+0.074,white?"#af7860":"#ffba21");
  if (!white) {
    strip(a,b,0.28,0.073,0.83,1.17,"#d99b24");
    for (let x=a+0.12; x<b-0.34; x+=3.38) strip(x,x+0.177,0.39,0.155,1.11,1.38,"#9b703c");
  }
  for (let x=a+0.09; x<b-0.16; x+=2.77) strip(x,x+0.15,0.31,0.17,0,1.29,"#b76e32");
}
{
  const left = shop("w130636823","231 Albert Street");
  left.poly([[11.7,68.2],[51.7,68.4],[51.3,59.5],[39.8,59.1],[12,59.3]],0,9.82,"#b32228","#7f5f51","separate");
  left.box(11.34,12.4,59.21,68.19,3.78,5.04,"#f5eddb");
  left.box(11.45,12.38,59.21,68.19,9.47,9.92,"#c21f22");
  left.box(11.52,12.44,59.39,67.97,0,3.79,...glass("#4e392c"));
  for (const u of [59.31,63.54,67.77]) left.box(11.44,12.46,u,u+0.36,0,3.87,"#982a26");
  lane(left,12.08,39.71,59.04,-1);
  left.save("The plan follows OpenStreetMap. The low red front, heights and colours of the lane are estimates from street photos.");
}
{
  const right = shop("w130636820","136 Queen Street");
  right.poly([[27.2,56.2],[11.5,56.1],[11.2,16],[12.5,14.2],[27.2,14.2]],0,10.21,"#e2d8bc","#ada89a","separate");
  right.box(11.1,11.49,16.1,55.9,4.09,4.53,shade);
  right.box(12.39,27.12,13.98,14.53,4.09,4.53,shade);
  lane(right,11.54,27.15,56.17,1);
  right.save("The plan follows OpenStreetMap. The heights, cream finish and paint beside the lane are estimates from street photos.");
}
{
  const far = shop("w130636825","146 Queen Street");
  far.poly([[39.5,56],[27.2,56.2],[27.2,14.2],[39.8,14.3]],0,8.64,"#cfccc1","#adacad","separate");
  lane(far,27.21,39.46,56.16,1);
  far.save("The plan follows OpenStreetMap. The height, handrails and plain stretches of paint in the lane are estimates from street photos.");
}
{
  const end = shop("w130636824","150 Queen Street");
  end.poly([[45.6,14.4],[39.8,14.3],[39.5,56],[39.8,59.1],[46,59.5]],0,8.27,"#b3ab9b","#7f7e76","separate");
  end.box(39.37,39.91,56.22,59.1,2.78,8.34,"#b4416a");
  end.box(39.34,39.91,56.43,58.87,0,2.79,"#302a2b");
  end.save("The plan follows OpenStreetMap. The height, dark entrance and colour above the end of the lane are estimates from street photos.");
}
{
  const deck = shop("w548060389","Mall pavilion");
  deck.box(13.83,48.81,0.24,8.23,0,3.75,...glass("#615240"));
  deck.box(13.45,49,-0.45,8.48,3.75,4.08,"#736351");
  deck.box(18.37,48.72,0.43,8.18,4.08,8.6,...glass("#625f4d"));
  deck.box(17.95,48.95,-0.19,8.28,8.59,8.98,"#684836");
  // Open rail and planting troughs at the front of the upper deck.
  deck.box(13.4,14.17,0.15,8.36,4.06,4.51,"#655c4f");
  deck.box(13.55,13.66,0.15,8.36,5.09,5.21,"#f1ddbe");
  for (const i of range(25)) {
    const u = 0.16+0.34*i;
    deck.box(13.57,13.86,u,u+0.091,4.44,5.14,"#beb9a8");
  }
  for (const u of [0.23,3.34,8.01]) deck.box(14,14.21,u,u+0.2,4.12,8.04,"#685d52");
  deck.box(13.73,18.52,0.16,8.32,7.97,8.21,"#c9a974");
  deck.box(13.91,14.53,3.76,8.18,7.75,8.36,"#584936");
  deck.save("OpenStreetMap gives the site. The two levels, terrace and railing are estimated from street photos.");
}

// The long dark glass shopfront across Albert Street. Keep the upper
// block on its own footprint behind the lower one.
{
  const { poly,box,save } = shop("w131397090","79 Adelaide Street");
  poly([[-54.7,104.1],[-54.5,62.7],[-42.6,63.3],[-9.6,63.5],[-10.3,103.8]],0,20.5,...glass("#475356"));
  poly([[-23.2,103.8],[-42.1,103.9],[-42.1,90.6],[-54.7,90.6],[-54.7,79],[-42.6,79],
    [-42.6,63.3],[-23.3,63.3]],20.5,48,"#908e82","#84827c","bands");
  for (const h of [3.62,9.13,14.88,19.96]) {
    box(-10.52,-9.17,63.29,103.8,h,h+0.69,"#333934");
    box(-54.44,-10.52,63.06,63.67,h,h+0.69,"#333934");
  }
  for (let u=63.37; u<103.6; u+=4.98) box(-10.48,-9.21,u,u+0.51,3.65,20.47,"#252f31");
  save("OpenStreetMap gives the upper and lower building outlines. The heights are estimates from the map and the dark shop front is estimated from street photos.",
    ["https://www.openstreetmap.org/way/141292671"]);
}

// Howard Street runs at an angle to Queen Street. Measure the openings
// along each building's rear wall, with the kerb on the positive side.
const macrossan = [-27.4627478,153.032007];
function frontage(poly,a,b) {
  const dx = b[0]-a[0], dy = b[1]-a[1], length = Math.hypot(dx,dy);
  const p = (s,d) => [a[0]+(s*dx+d*dy)/length,a[1]+(s*dy-d*dx)/length];
  return (l,r,d,h,k,c) => poly([p(l,-0.15),p(r,-0.15),p(r,d),p(l,d)],h,k,c);
}

function shutter(front,l,r,h) {
  front(l-0.17,r+0.17,0.17,0,h+0.08,"#473e36");
  front(l,r,0.21,0,h,"#a4a6a4");
  for (let z=0.075; z<h; z+=0.22) front(l,r,0.25,z,z+0.048,"#60615d");
  front(l-0.26,r+0.26,0.49,h,h+0.43,"#f5e4c3");
}

// The brick rear of Collin House sits between the two narrower blocks.
{
  const { poly,save } = building("w219610202","Collin House",macrossan,40.97288);
  const a = [-21.9,-50.6], b = [-2.7,-45.4], front = frontage(poly,a,b);
  const red = "#9c513c", dark = "#71382c", cream = "#ffe9c6", window = "#434344";
  poly([a,b,[-12.2,-10.8],[-31.4,-16.1],[-30.6,-19]],0,13.56,red,"#887866","separate");
  front(0,19.84,0.095,0,13.72,red);
  front(0,19.84,0.31,0,0.51,dark);
  for (const h of [2.93,6.23,9.53,12.83]) front(0,19.84,0.45,h,h+0.69,cream);
  for (const i of range(4)) {
    const x = 0.47+i*4.91;
    for (const h of [3.96,7.26,10.56]) {
      front(x,x+3.94,0.21,h,h+2.25,cream);
      front(x+0.14,x+3.8,0.23,h+0.12,h+2.17,window);
      front(x+0.08,x+3.86,0.28,h+1.58,h+1.69,"#d7c8b0");
      for (const t of [1.31,2.62]) front(x+t,x+t+0.109,0.29,h,h+2.16,"#cfc5ae");
      front(x-0.07,x+4.01,0.37,h-0.1,h+0.032,dark);
    }
    front(x-0.45,x,0.39,0,12.84,red);
  }
  front(19.25,19.81,0.41,0,13.41,dark);
  shutter(front,10.62,14.22,2.95);
  shutter(front,15.66,18.96,3.84);
  for (const x of [0.78,5.67]) {
    front(x,x+3.55,0.25,0,2.9,"#3b3835");
    for (const j of range(8)) front(x,x+3.55,0.28,0.35*j,0.35*j+0.12,"#a29d92");
  }
  save("The plan and name follow OpenStreetMap. The height, red brick, cream bands, broad windows and garage doors on Howard Street are estimates from street photos.");
}

// The short low shop building on the downhill side of Macrossan Street.
{
  const { poly: section,save } = building("w219610204","471 Adelaide Street",macrossan,40.97288);
  // The doorway is uphill of the common footing. Keep the shop threshold
  // at the pavement and let the wall below the windows grow down the slope.
  const poly = (plan,low,high,...style) => section(plan,low && low+2.14,high+2.14,...style);
  const wall = [[-12.2,-10.8],[-5.4,-8.8],[-2.3,-9.9],[9.2,-39.3],[7.1,-43.1],[-2.7,-45.4]];
  poly(wall,0,4.25,"#e4dfcf","#797977");
  poly(wall,4.25,8.1,...glass("#393f40"));
  const bay = (a,b,d,e,...style) => {
    const at = (t,side) => [-2.3+11.5*t+side,-9.9-29.4*t+0.39*side];
    poly([at(a,d),at(b,d),at(b,e),at(a,e)],...style);
  };
  for (const j of range(8)) {
    if (j===2 || j===4 || j===5 || j===7) bay(j/8+0.01,(j+1)/8-0.01,-0.31,0.15,0.31,3.25,...glass("#38474a"));
    bay(j/8,j/8+0.015,-0.22,0.44,0,8.17,j%3?"#454b48":"#797f54");
  }
  bay(0,1,-0.28,0.56,4.06,4.44,"#303839");
  // A narrow entrance on Macrossan Street beside the first shop window.
  const charcoal = "#31393a", olive = "#96996b";
  bay(0.164,0.84,-0.27,2.15,3.21,3.43,charcoal);
  bay(0.168,0.837,0.21,2.04,3.16,3.22,"#aaa993");
  for (const t of [0.196,0.37,0.544,0.718]) bay(t,t+0.005,0.14,2.1,3.09,3.18,charcoal);
  bay(0.157,0.213,-0.26,0.17,0.08,3.16,"#242b2a");
  bay(0.163,0.207,0.14,0.2,0.16,2.73,"#334345");
  for (const t of [0.153,0.211]) bay(t,t+0.009,0.09,0.34,0,3.62,olive);
  bay(0.157,0.213,0.16,0.27,2.72,2.84,charcoal);
  bay(0.197,0.202,0.17,0.35,0.89,1.62,"#bcb8a2");
  for (const j of [2,4,5,7]) {
    bay(j/8+0.009,(j+1)/8-0.009,0.12,0.24,0.29,0.51,"#dad7c9");
    bay((j+0.5)/8,(j+0.5)/8+0.005,0.11,0.27,0.46,3.16,charcoal);
  }
  // The upper windows turn back along Adelaide Street above the pale corner.
  for (const [a,b] of [[wall[0],wall[1]],[wall[1],wall[2]]]) {
    const front = frontage(poly,b,a);
    for (const u of range(Math.ceil(far(a,b)/1.95))) front(1.72*u,1.72*u+0.14,0.16,4.3,8.08,charcoal);
    front(0,far(a,b),0.32,4.04,4.41,charcoal);
  }
  for (const j of range(8)) bay(j/8+0.06,j/8+0.066,0.01,0.16,4.37,8.04,"#3b403f");
  const rear = frontage(section,wall[5],wall[4]);
  rear(0.03,3.98,0.13,0,8.16,"#99503a");
  for (const h of [2.62,5.76,7.78]) rear(0.04,4,0.47,h,h+0.45,"#ffebc4");
  for (const h of [3.51,6.16]) {
    rear(0.32,3.55,0.22,h,h+1.97,"#ecdeca");
    rear(0.4,3.46,0.24,h+0.1,h+1.85,"#474446");
    for (const t of [1.36,2.49]) rear(t,t+0.12,0.32,h+0.09,h+1.9,"#dac7af");
  }
  shutter(rear,0.46,3.41,2.65);
  for (const s of [4.02,6.48,8.95]) rear(s,s+0.41,0.41,0,8.23,"#343838");
  rear(4.39,6.49,0.18,0,3.48,"#3d4545");
  rear(4.19,9.81,0.36,3.42,4.23,"#e6dfcc");
  save("The address and entrance on Macrossan Street follow the mapped address point on OpenStreetMap. The plan follows OpenStreetMap and the height, doorway, canopy and colours are estimated from street photos.",
    ["https://www.ssw.com.au/offices/brisbane","https://www.openstreetmap.org/node/13605531424"]);
}

// Macrossan Residences. The tower and balcony slabs follow the other
// river apartments in brisbane-towers.mjs. The podium faces down the hill.
{
  const { poly,save } = building("w224320345","Macrossan Residences",[-27.469,153.029]);
  const base = [[351.5,712],[327,728],[314,707],[338,692.5]];
  const scale = (ring,t) => {
    const centre = [0,1].map(k => ring.reduce((sum,p) => sum+p[k],0)/ring.length);
    return ring.map(p => lerp(centre,p,t));
  };
  function pier(a,b,t,width,depth) {
    const k = width/(2*far(a,b)), l = lerp(a,b,t-k), r = lerp(a,b,t+k);
    return [...out(l,r,depth),...out(l,r,-0.4).reverse()];
  }
  poly(base,0,4.7,...glass("#374143"));
  poly(base,4.7,14,"#bdc9c7","#91908b","bands");
  for (const i of [1,2]) {
    const a = base[i], b = base[i+1];
    for (const j of range(9)) {
      poly(pier(a,b,(j+0.5)/9,0.67,1.04),0,15.24,j%2?"#818883":"#697579");
    }
    for (const h of [4.66,9.1,13.64]) poly(pier(a,b,0.5,far(a,b),0.4),h,h+0.31,"#d3d5cc");
  }
  const tower = scale(base,0.92), slab = inset(tower,-0.92), concrete = "#a39f95";
  poly(tower,14,119,"#7d8587","#a7a59c","separate");
  for (const h of storeys(14,119,3.3).slice(1,-1)) poly(slab,h-0.69,h,concrete);
  tower.forEach((a,i) => {
    const b = tower[(i+1)%4];
    for (const t of [0.12,0.88]) poly(pier(a,b,t,1.13,1.21),14,119.25,concrete);
    poly(pier(a,b,0.48,far(a,b)*0.15,1.12),14,119,"#7d8587","#7d8587","bands");
  });
  poly(scale(tower,0.83),119,123,concrete,"#bac5c8","bands");
  poly(scale(tower,0.52),123,125,"#878b88");
  save("The height is published and the plan follows OpenStreetMap. The upper floors, balconies, grey fins and colours are estimated from photos.",
    [photo("Soleil_and_Brisbane_CBD_seen_from_Fortitude_Valley,_Queensland,_2020,_03.jpg")],
    { value:125,source:"https://www.skyscrapercenter.com/building/macrossan-tower/4661" });
}

// Plain neighbours at the edge of a street view. Without a file of their own,
// their colours can change when the city is built with other settings.
{
  const scene = read("scene"), east = 111320 * Math.cos(-27.469 * Math.PI / 180) * 2;
  for (const [id,name,wall,windows] of [
    ["w186424546","420 Queen Street","#8d9294","bands"],
    ["w186423524","444 Queen Street","#d0d1cb","bands"],
    ["w26253703","444 Queen Street","#c6c8c3","bands"],
    ["w185027630","QLD Law Group","#dcddd6","bands"],
    ["w26385436","Christie Corporate Centre","#c4bba9","separate"],
    ["w146578690","Queensland Rail Rail Centre 1","#ab9a86","bands"],
  ]) {
    const [,height,...flat] = scene.buildings.find((b) => b[0] === id);
    const { sections,save } = building(id,name,[-27.469,153.029]);
    const outline = range(flat.length/2).map((i) => [-27.469+flat[i*2+1]/222640,153.029+flat[i*2]/east].map((v) => +v.toFixed(7)));
    sections.push({ outline, top:height/2, wall, roofColor:"#a5a6a2", windows });
    save("The outline and height follow the map. The colour and the kind of windows are estimated from street photos.");
  }
}
