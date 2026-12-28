import * as THREE from "three";
import { ball, rod, shapesOf } from "./shapes.ts";
import { transitFont, type TransitSystem } from "./signs/transit.js";

const colors: Record<TransitSystem, string> = {
  nyc: "#111315", tube: "#172e78", metro: "#153970", bart: "#08538b", muni: "#b72832", vta: "#006d83", skyline: "#183749",
  "tokyo-metro": "#009bc0", toei: "#00845d", mtr: "#174674", mrt: "#164d44", "mexico-city": "#d64d00",
  "sao-paulo": "#113b83", bangkok: "#133a88", stockholm: "#124692", prague: "#232628", chicago: "#24292c", washington: "#514139",
};
export type Station = [lat: number, lon: number, system: TransitSystem, name: string, bearing: number, stairs?: 1, shelter?: "abbesses" | "opportune" | "market" | "castro"];

// Hand-lettered from the enamel panel. In particular the R curls under the O,
// the P rises above it and the two T's have different shoulders.
const metropolitain = `
  M42 305 Q46 289 44 255 Q43 223 53 196 Q58 194 65 196 Q71 210 73 231 Q77 209 82 196 Q88 194 94 196 Q104 227 104 263 L106 305 H89 Q95 263 84 246 Q78 244 82 285 Q72 282 68 246 Q52 260 60 305 Z
  M109 219 Q136 217 155 214 L149 242 C133 232 125 242 128 251 Q140 250 143 255 C125 259 124 282 128 295 Q137 299 153 290 L160 305 H114 Q114 255 109 219 Z
  M131 195 Q169 174 209 195 L201 208 Q177 201 179 218 L177 305 H167 L162 219 Q163 201 138 208 Z
  M188 218 C235 207 245 220 223 255 C235 316 263 343 299 322 L293 331 C247 337 228 305 209 263 C222 236 201 229 203 305 H193 Z
  M253 303 C222 243 249 205 279 216 Q311 229 285 302 Q270 307 253 303 Z
  M253 269 C250 233 284 236 284 265 C285 301 253 301 253 269 Z
  M282 204 C302 199 320 163 342 174 C363 184 343 217 326 236 L323 233 C338 209 326 201 319 213 Q314 225 320 305 H303 Q307 253 302 221 Q300 205 282 204 Z
  M350 303 C316 235 354 198 381 221 Q405 247 382 303 Q366 307 350 303 Z
  M350 265 C350 235 381 236 381 266 C381 301 349 300 350 265 Z
  M397 215 H419 Q412 266 416 302 Q418 318 457 311 L451 323 Q411 321 382 327 Q384 323 396 319 Q406 315 403 299 Z
  M427 216 H449 L443 305 H434 Z M435 181 L438 173 L445 174 L442 182 Z
  M428 196 Q464 174 503 196 L496 209 Q472 200 473 220 L472 305 H463 L457 217 Q459 201 435 209 Z
  M489 323 C486 280 461 221 501 219 L527 216 Q531 243 534 305 H520 Q524 289 521 265 Q486 264 498 325 Z
  M521 262 C485 260 491 245 510 246 Q520 247 521 262 Z
  M533 216 H554 L550 305 H541 Z M536 193 L541 186 L548 189 L544 196 Z
  M556 305 L560 216 H570 Q577 247 599 276 C596 239 572 213 565 187 C584 212 616 252 608 305 H592 C600 284 574 244 570 264 Q567 279 570 305 Z`;

export const nycRatio = 3, tubeRatio = 1.98 / 0.32;
export const pylon = (system: TransitSystem) => system === "washington" || system === "sao-paulo";

export function lettering(pen: CanvasRenderingContext2D, station: Station, w: number, h: number) {
  const [, , system, name, , , roof] = station;
  // Measure in the panel's physical aspect ratio. Canvas maxWidth can condense glyphs.
  const { family, weight } = transitFont(system, name);
  const line = (text: string, size: number, y: number, width = w) => {
    const inset = 12;
    pen.font = `${weight} ${size}px ${family}`;
    const measured = pen.measureText(text).width;
    if (measured > width - 2 * inset) pen.font = `${weight} ${size * (width - 2 * inset) / measured}px ${family}`;
    pen.fillText(text, pen.textAlign === "left" ? inset : width / 2, y);
  };
  pen.fillStyle = colors[system];
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = "#ffffff";
  pen.textAlign = "center"; pen.textBaseline = "middle";
  if (roof === "market") {
    pen.fillStyle = "#b8bbba"; pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#20272a";
    line(name.toUpperCase(), 36, h / 2);
  } else if (system === "nyc") {
    pen.fillRect(10, 6, w - 20, 2);
    pen.textAlign = "left";
    line(name.replaceAll("Street", "St").replaceAll("Square", "Sq"), 43, 36);
    line("Station", 35, 75);
  } else if (system === "metro" && roof) {
    // Top three quarters of the slot face the street; the name faces the stairs.
    pen.clearRect(0, 0, w, h * 0.75);
    pen.save();
    pen.scale(w / 640, h * 0.75 / 216); pen.translate(0, -140);
    pen.fillStyle = "#153f35";
    pen.fill(new Path2D("M0 245 Q0 138 135 148 Q320 136 505 148 Q640 138 640 245 Q641 356 547 351 Q320 339 93 351 Q0 356 0 245Z"));
    pen.fillStyle = "#dedb99";
    pen.fill(new Path2D("M10 245 Q10 148 135 158 Q320 146 505 158 Q630 148 630 245 Q631 346 547 341 Q320 329 93 341 Q10 346 10 245Z"));
    pen.fillStyle = "#102f2a"; pen.fill(new Path2D(metropolitain), "evenodd");
    pen.restore();
    const panelWidth = h * 0.25 * 1.84 / 0.24;
    pen.scale(w / panelWidth, 1);
    line(name, 20, h * 0.875, panelWidth);
  } else if (system === "skyline") {
    const [title, subtitle] = name.split(" / ");
    pen.fillStyle = "#46c9c3"; pen.fillRect(0, 0, w, 6);
    pen.fillStyle = "#fff"; line(title, 46, 35);
    if (subtitle) line(subtitle, 26, 75);
  } else if (system === "mtr" && /^\p{Script=Han}+ /u.test(name)) {
    const split = name.indexOf(" ");
    line(name.slice(0, split), 43, 27);
    line(name.slice(split + 1), 32, 73);
  } else if (system === "tokyo-metro" || system === "toei" || system === "stockholm") {
    pen.fillRect(0, 10, w, h - 20);
    pen.fillStyle = system === "stockholm" ? colors[system] : "#202326";
    line(name, 50, h / 2);
  } else if (system === "tube") {
    line(`${name.toUpperCase()} STATION`, 51, h / 2);
  } else {
    line(system === "mexico-city" || system === "prague" ? name.toUpperCase() : name, 56, h / 2);
  }
}

/** Reused by entrances of the same kind. The stair mouth is at zero; down is toward -Z. */
export function surround([, , system, name, , , roof]: Station) {
  const frame = shapesOf(), glass = shapesOf(), group = new THREE.Group();
  const paris = system === "metro", london = system === "tube", ny = system === "nyc";
  const iron = paris ? 0x195344 : ny ? 0x174c42 : london || system === "chicago" ? 0x222831 : system === "washington" ? 0x514139 : 0x858e92;
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color = iron) =>
    frame.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  const bar = (a: number[], b: number[], r: number, color = iron) =>
    frame.add(rod(new THREE.Vector3(...a), new THREE.Vector3(...b), r), color);
  const base = paris || london ? 0xc7bcaa : 0x444747;
  if (roof === "market") {
    box(0, 3.19, -1.46, 3.12, 0.12, 4.85, 0x94999b);
    box(0, 3.09, -1.46, 3.04, 0.085, 4.78, 0xe7e1d7);
    box(-1.06, 1.17, 0, 0.57, 2.44, 0.62, 0xacb0af);
    for (const s of [-1, 1]) {
      for (const z of [0, -3]) bar([s, -0.1, z], [s, 3.1, z], 0.075);
      box(s, 0.08, -1.5, 0.12, 0.24, 3);
      box(s, 2.27, -1.5, 0.07, 0.055, 3);
      glass.add(new THREE.BoxGeometry(0.025, 2.08, 2.98).translate(s, 1.21, -1.5), 0xa4c8c2);
      bar([s * 0.9, 0.82, 0], [s * 0.9, -0.6, -2.9], 0.06, 0x32383a);
    }
    glass.add(new THREE.BoxGeometry(2, 2.23, 0.03).translate(0, 1.12, -3), 0xa4c8c2);
    group.add(frame.mesh(10), glass.mesh(11, { transparent: true, opacity: 0.32, depthWrite: false }));
    return group;
  }
  for (const s of [-1, 1]) {
    box(s, 0.06, -1.5, 0.18, 0.32, 3.16, base);
    box(s, 1.12, -1.5, 0.1, 0.09, 3.1);
    box(s, 0.28, -1.5, 0.08, 0.1, 3.1);
    for (const z of [0, -1.5, -3]) {
      box(s, 0.64, z, 0.13, 1.23, 0.13);
      box(s, 1.19, z, 0.17, 0.06, 0.17);
    }
    if (paris) {
      for (let i = 0; i < 4; i++) {
        const z = -0.375 - i * 0.75;
        frame.add(new THREE.TorusGeometry(0.31, 0.027, 4, 14).scale(1, 1.25, 1).rotateY(Math.PI / 2).translate(s, 0.69, z), iron);
        frame.add(ball(0.045, 0.25, 0.12, s, 0.69, z, 6), iron);
      }
    } else for (let i = 1; i < 18; i++) box(s, 0.7, -i / 6, 0.034, 0.83, 0.034);
    bar([s * 0.88, 0.86, 0], [s * 0.88, -0.57, -2.9], 0.035, 0xc3c6c3);
    for (const d of [0, 1.5, 2.9]) bar([s, 0.86 - d / 2, -d], [s * 0.88, 0.86 - d / 2, -d], 0.025);
    if (ny || london) {
      const top = london ? 2.94 : 2.16;
      box(s, 1.35, 0, 0.105, 2 * (top - 1.35), 0.105);
      for (const y of [1.28, top - 0.16, top]) box(s, y, 0, 0.18, 0.08, 0.18);
      if (london) {
        box(s, 0.47, 0, 0.27, 1.1, 0.27, base);
        box(s, top + 0.15, 0, 0.16, 0.29, 0.16, 0xfff2d2);
        box(s, top + 0.32, 0, 0.23, 0.07, 0.23);
      } else {
        const green = name === "Wall Street";
        frame.add(ball(0.175, 0.18, 0.175, s, top + 0.18, 0, 10), green ? 0x22c487 : 0xe1eee3);
        if (!green) frame.add(new THREE.SphereGeometry(0.179, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(s, top + 0.18, 0), 0x137351);
      }
    } else if (pylon(system)) {
      if (s === -1) box(s, 1.56, 0, 0.53, 3.12, 0.5, system === "washington" ? iron : 0x113b83);
    } else {
      box(s, 1.45, 0, 0.09, 2.9, 0.09);
      if (roof) box(s, 1.4, -3, 0.1, 2.8, 0.1);
    }
  }
  box(0, 1.12, -3, 2, 0.1, 0.1);
  box(0, 0.09, -3, 2, 0.28, 0.16, base);
  for (let i = -5; i <= 5; i++) box(i / 6, 0.65, -3, 0.035, 0.95, 0.035);
  if (ny) {
    box(0, 0.015, 0.055, 1.83, 0.03, 0.11, 0xffbd32);
    for (const s of [-1, 1]) box(s, 0.7, -1.5, 0.15, 0.71, 2.12);
    box(0, 0.7, -3, 1.9, 0.78, 0.14);
  } else if (london) box(0, 2.55, 0, 2.1, 0.46, 0.12);
  if (roof && paris) {
    const arch = (i: number, back: boolean) => {
      const t = i * Math.PI / 12, fan = roof === "opportune";
      return new THREE.Vector3((fan ? 1.55 : 1.29) * Math.cos(t), 2.85 + 0.61 * Math.sin(t), back ? -3.25 : 0.28 + (fan ? 1.1 : 0.64) * Math.sin(t));
    };
    for (let i = 0; i <= 12; i++) {
      const a = arch(i, false), b = arch(i, true);
      frame.add(rod(a, b, 0.026), iron);
      if (!i) continue;
      const c = arch(i - 1, false), d = arch(i - 1, true);
      frame.add(rod(a, c, 0.055), iron); frame.add(rod(b, d, 0.045), iron);
      const panel = new THREE.BufferGeometry().setFromPoints([a, b, c, c, b, d]);
      panel.computeVertexNormals(); glass.add(panel, 0xd5e6d9);
    }
    for (const s of [-1, 1]) for (const z of [0, -3]) {
      bar([s, 2.3, z], [s * 1.29, 2.87, z], 0.06);
      bar([s, 2.42, z], [s * 0.61, 3.23, z], 0.04);
    }
  } else if (roof) {
    box(0, 2.88, -1.42, 2.64, 0.16, 4.1, 0xd2d0c6);
    for (const s of [-1, 1]) glass.add(new THREE.BoxGeometry(0.035, 2.52, 2.9).translate(s, 1.53, -1.5), 0xbcd7d6);
  }
  group.add(frame.mesh(10));
  if (roof) group.add(glass.mesh(11, { transparent: true, opacity: 0.49, side: THREE.DoubleSide, depthWrite: false }));
  return group;
}
