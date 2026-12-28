import { cross, mix, plus, sub, unit } from "./tools.mjs";

const { PI, atan2, cos, sin } = Math;
const uniform = {
  shirt: "paint #f7eee1",
  pants: "paint #e0d9ce",
  trim: "paint #25366a",
  cap: "paint #2d407f",
};
const away = {
  shirt: "paint #bf5940",
  pants: "paint #e9e2d5",
  trim: "paint #533039",
  cap: "paint #a73d32",
};
const skin = ["paint #a36c48", "paint #daa77b", "paint #79503e", "paint #bc875f"];
const shoes = "paint #2e2d38";
const leather = "paint #825131";
const wood = "paint #dfb176";
const ball = "paint #fff6e6";

const blend = (a, b, t) => a.map((v, index) => mix(v, b[index], t));

/** Local positive X is the player's right. The player faces negative Z. */
function placed(shape, [east, up, south], turn) {
  const c = cos(turn), s = sin(turn);
  const at = ([x, y, z]) => [east + x * c - z * s, up + y, south + x * s + z * c];
  return {
    skin(material, rings, caps) { shape.skin(material, rings.map((ring) => ring.map(at)), caps); },
  };
}

function ring(center, width, depth, count = 8) {
  return Array.from({ length: count }, (_, step) => {
    const turn = (step * 2 * PI) / count;
    return plus(center, [width * cos(turn), 0, -depth * sin(turn)]);
  });
}

function oval(shape, material, center, [width, height, depth]) {
  const rings = [[-0.9, 0.42], [-0.43, 0.9], [0.43, 0.9], [0.9, 0.42]];
  shape.skin(material, rings.map(([up, scale]) => ring(plus(center, [0, up * height, 0]), width * scale, depth * scale, 6)), { base: true });
}

/** A tapered limb segment or a section of the bat. */
function tube(shape, material, low, high, bottom, top, capped = false) {
  const axis = unit(sub(high, low));
  const side = unit(cross(axis, Math.abs(axis[1]) > 0.94 ? [0, 0, 1] : [0, 1, 0]));
  const around = cross(axis, side);
  const end = (point, radius) => Array.from({ length: 6 }, (_, step) => {
    const turn = (step * 2 * PI) / 6;
    return plus(plus(point, side, radius * cos(turn)), around, radius * sin(turn));
  });
  shape.skin(material, [end(low, bottom), end(high, top)], { base: capped, cap: capped });
}

function helmet(shape, tone, color, head, rigid) {
  oval(shape, tone, head, [0.116, 0.138, 0.112]);
  const band = plus(head, [0, 0.032, 0]);
  shape.skin(color, [ring(band, 0.129, 0.126), ring(plus(band, [0, 0.093, 0.006]), 0.109, 0.103), ring(plus(band, [0, 0.125, 0.008]), 0.066, 0.063)]);
  const brim = plus(band, [0, -0.009, -0.107]);
  shape.skin(color, [ring(brim, 0.108, 0.111, 6), ring(plus(brim, [0, 0.02, 0]), 0.106, 0.11, 6)], { base: true });
  if (rigid) oval(shape, color, plus(head, [-0.102, -0.017, -0.004]), [0.034, 0.086, 0.063]);
}

function leg(shape, kit, hip, knee, ankle) {
  tube(shape, kit.pants, hip, blend(knee, ankle, 0.12), 0.135, 0.094);
  tube(shape, kit.trim, blend(knee, ankle, 0.1), ankle, 0.091, 0.046);
  oval(shape, shoes, plus(ankle, [0, -0.041, -0.064]), [0.08, 0.067, 0.149]);
}

function arm(shape, kit, tone, shoulder, elbow, hand) {
  const sleeve = blend(shoulder, elbow, 0.72);
  tube(shape, kit.shirt, shoulder, sleeve, 0.115, 0.08);
  tube(shape, kit.trim, sleeve, blend(shoulder, elbow, 0.8), 0.081, 0.08);
  tube(shape, tone, blend(shoulder, elbow, 0.77), elbow, 0.075, 0.071);
  tube(shape, tone, elbow, hand, 0.071, 0.047);
  oval(shape, tone, hand, [0.066, 0.072, 0.064]);
}

function bat(shape, first, second) {
  const axis = unit(sub(second, first));
  const butt = plus(first, axis, -0.061);
  const neck = plus(butt, axis, 0.38);
  const barrel = plus(butt, axis, 0.74);
  const end = plus(butt, axis, 0.87);
  tube(shape, shoes, butt, neck, 0.023, 0.022, true);
  tube(shape, wood, neck, barrel, 0.023, 0.037);
  tube(shape, wood, barrel, end, 0.037, 0.036, true);
}

function player(field, position, heading, kit, tone, pose, role) {
  const shape = placed(field, position, heading);
  const { waist, chest, elbows, hands, knees, ankles } = pose;
  const hips = plus(waist, [0, -0.13, 0]);
  const collar = plus(chest, [0, 0.078, -0.005]);
  const head = plus(collar, [0, 0.184, -0.015]);
  const sides = [-1, 1];

  shape.skin(kit.pants, [ring(hips, 0.221, 0.123), ring(waist, 0.231, 0.139)], { base: true });
  shape.skin(kit.shirt, [ring(waist, 0.228, 0.136), ring(chest, 0.268, 0.147), ring(collar, 0.15, 0.116)]);
  shape.skin(kit.trim, [ring(waist, 0.232, 0.139), ring(plus(waist, [0, 0.038, 0]), 0.232, 0.139)], { cap: false });
  tube(shape, tone, collar, head, 0.09, 0.087);

  for (const [index, side] of sides.entries()) {
    const hip = plus(hips, [side * 0.11, 0, 0]);
    const shoulder = plus(chest, [side * 0.219, -0.023, 0]);
    leg(shape, kit, hip, knees[index], ankles[index]);
    arm(shape, kit, tone, shoulder, elbows[index], hands[index]);
  }
  helmet(placed(shape, head, pose.look ?? 0), tone, kit.cap, [0, 0, 0], role !== "fielder");

  if (role === "batter") {
    bat(shape, hands[0], hands[1]);
    return;
  }

  const mitt = plus(hands[0], [-0.023, 0.02, -0.034]);
  oval(shape, leather, mitt, role === "catcher" ? [0.168, 0.145, 0.1] : [0.125, 0.107, 0.077]);
  if (role === "pitcher") oval(shape, ball, plus(hands[1], [0.01, 0.048, 0.024]), [0.039, 0.039, 0.039]);

  if (role === "catcher") {
    oval(shape, kit.trim, plus(chest, [0, -0.124, -0.121]), [0.221, 0.247, 0.075]);
    for (const knee of knees) oval(shape, kit.trim, plus(knee, [0, -0.065, -0.059]), [0.104, 0.19, 0.095]);
    const mask = plus(head, [0, -0.022, -0.091]);
    oval(shape, kit.trim, mask, [0.125, 0.127, 0.061]);
    for (const up of [-0.045, 0.02, 0.075]) {
      const bar = plus(mask, [0, up, -0.051]);
      tube(shape, kit.pants, plus(bar, [-0.077, 0, 0]), plus(bar, [0.077, 0, 0]), 0.012, 0.012);
    }
  }
}

/** Pose coordinates are in meters from the feet. Glove hand first. */
const pitcher = {
  waist: [0.029, 1.053, 0.048], chest: [0.058, 1.447, 0.03],
  elbows: [[-0.348, 1.261, -0.252], [0.407, 1.497, 0.328]],
  hands: [[-0.23, 1.385, -0.519], [0.445, 1.785, 0.259]],
  knees: [[-0.228, 0.841, -0.37], [0.171, 0.494, -0.032]],
  ankles: [[-0.291, 0.542, -0.336], [0.126, 0.101, 0.091]],
  look: -0.11,
};

const catcher = {
  waist: [0, 0.528, 0.115], chest: [-0.014, 0.97, -0.076],
  elbows: [[-0.275, 0.68, -0.242], [0.283, 0.702, 0.095]],
  hands: [[-0.231, 0.643, -0.53], [0.151, 0.516, 0.136]],
  knees: [[-0.336, 0.432, -0.308], [0.309, 0.392, -0.22]],
  ankles: [[-0.319, 0.108, 0.06], [0.317, 0.11, 0.161]],
};

const batter = {
  waist: [0.018, 0.972, 0.046], chest: [0.025, 1.416, 0.004],
  elbows: [[-0.278, 1.262, -0.255], [0.488, 1.423, 0.141]],
  hands: [[0.231, 1.478, -0.279], [0.316, 1.577, -0.26]],
  knees: [[-0.269, 0.506, -0.105], [0.268, 0.52, -0.039]],
  ankles: [[-0.382, 0.108, -0.068], [0.398, 0.108, 0.061]],
  look: -1.24,
};

const first = {
  waist: [-0.084, 0.837, 0.09], chest: [-0.139, 1.245, -0.113],
  elbows: [[-0.392, 1.07, -0.332], [0.253, 1.046, -0.057]],
  hands: [[-0.45, 0.914, -0.572], [0.298, 0.811, -0.071]],
  knees: [[-0.377, 0.436, -0.174], [0.209, 0.483, 0.105]],
  ankles: [[-0.514, 0.107, -0.147], [0.287, 0.108, 0.296]],
};

const second = {
  waist: [0.008, 0.891, 0.042], chest: [0.061, 1.318, -0.069],
  elbows: [[-0.309, 1.121, -0.227], [0.394, 1.164, -0.148]],
  hands: [[-0.334, 0.941, -0.43], [0.474, 0.951, -0.24]],
  knees: [[-0.255, 0.449, -0.111], [0.246, 0.475, -0.211]],
  ankles: [[-0.337, 0.107, -0.015], [0.349, 0.108, -0.119]],
};

const shortstop = {
  waist: [0.074, 0.756, 0.154], chest: [0.061, 1.134, -0.087],
  elbows: [[-0.254, 0.932, -0.285], [0.333, 0.961, -0.288]],
  hands: [[-0.107, 0.764, -0.48], [0.17, 0.816, -0.507]],
  knees: [[-0.313, 0.415, -0.146], [0.378, 0.432, -0.158]],
  ankles: [[-0.417, 0.107, -0.06], [0.484, 0.107, 0.002]],
};

const third = {
  waist: [-0.041, 0.816, 0.108], chest: [0.02, 1.212, -0.116],
  elbows: [[-0.263, 1.016, -0.305], [0.307, 1.025, -0.132]],
  hands: [[-0.285, 0.832, -0.501], [0.25, 0.786, -0.275]],
  knees: [[-0.338, 0.45, -0.181], [0.304, 0.481, -0.19]],
  ankles: [[-0.414, 0.11, -0.093], [0.359, 0.107, 0.064]],
};

const left = {
  waist: [-0.011, 0.963, 0.008], chest: [0.018, 1.416, -0.079],
  elbows: [[-0.315, 1.146, -0.188], [0.317, 1.118, -0.012]],
  hands: [[-0.302, 1.004, -0.422], [0.303, 0.851, 0.011]],
  knees: [[-0.201, 0.501, -0.108], [0.278, 0.487, -0.083]],
  ankles: [[-0.231, 0.11, -0.117], [0.312, 0.108, 0.107]],
};

const center = {
  waist: [0.067, 0.986, 0.001], chest: [0.03, 1.44, -0.052],
  elbows: [[-0.25, 1.178, -0.211], [0.322, 1.148, -0.084]],
  hands: [[-0.124, 1.15, -0.463], [0.402, 0.898, -0.12]],
  knees: [[-0.149, 0.527, -0.19], [0.245, 0.483, 0.025]],
  ankles: [[-0.207, 0.109, -0.238], [0.286, 0.109, 0.107]],
};

const right = {
  waist: [-0.039, 0.945, 0.011], chest: [-0.066, 1.394, -0.073],
  elbows: [[-0.361, 1.123, -0.109], [0.276, 1.134, -0.251]],
  hands: [[-0.35, 0.878, -0.23], [0.256, 1.071, -0.52]],
  knees: [[-0.261, 0.52, -0.151], [0.237, 0.489, -0.109]],
  ankles: [[-0.298, 0.108, -0.208], [0.269, 0.109, 0.011]],
};

const fielders = [
  { at: [19.3, 0.045, -22.8], pose: first, tone: 1 },
  { at: [11.5, 0.045, -43], pose: second, tone: 2 },
  { at: [-12.4, 0.045, -40.6], pose: shortstop, tone: 3 },
  { at: [-19.5, 0.045, -23.8], pose: third, tone: 0 },
  { at: [-42, 0, -78.4], pose: left, tone: 2 },
  { at: [0.8, 0, -94], pose: center, tone: 3 },
  { at: [44.4, 0, -81.6], pose: right, tone: 1 },
];

export function addBaseballPlayers(shape) {
  player(shape, [-0.94, 0.045, -0.132], 1.26, away, skin[1], batter, "batter");
  player(shape, [0, 0.045, 1.09], 0, uniform, skin[2], catcher, "catcher");
  player(shape, [0, 0.24, -18.75], PI, uniform, skin[0], pitcher, "pitcher");
  for (const { at, pose, tone } of fielders) {
    const towardHome = atan2(-at[0], at[2]);
    player(shape, at, towardHome, uniform, skin[tone], pose, "fielder");
  }
}
