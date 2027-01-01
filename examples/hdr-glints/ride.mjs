import * as T from "three";
import { buildCity } from "../../packages/opencities/src/engine/build.ts";
import { HOURS } from "../../packages/opencities/src/engine/light.ts";
import { solidsOf } from "../../packages/opencities/src/engine/pick.ts";
import { worldOf } from "../../packages/opencities/src/engine/explore/collide.ts";
import { streetsOf } from "../../packages/opencities/src/engine/explore/streets.ts";
import { marksOf } from "../../packages/opencities/src/engine/road-marks.ts";
import { solid } from "../../packages/opencities/src/engine/solid.ts";
import { carGlints, streetGlints } from "./glints.mjs";
import { nextCar } from "./cars.mjs";

const $ = (id) => document.getElementById(id),
  clamp = T.MathUtils.clamp;
const canvas = $("scene"),
  plate = $("plate"),
  range = matchMedia("(dynamic-range: high)");
T.ColorManagement.enabled = false;
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: true,
  premultipliedAlpha: true,
  antialias: true,
  stencil: true,
  powerPreference: "high-performance",
});
renderer.outputColorSpace = T.LinearSRGBColorSpace;
renderer.setClearColor(0, 1);
renderer.debug.onShaderError = (gl, p, v, f) => {
  throw Error([gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)].join("\n"));
};
const camera = new T.PerspectiveCamera(54, 1, 0.12, 60000),
  target = new T.Vector3(),
  foot = new T.Vector3();
const res = await fetch("/city");
if (!res.ok) throw Error(`Chicago map: ${res.status}`);
const { base, tiles, look, center, zero } = await res.json();
const city = await buildCity(
  base,
  look,
  { base: "/places/us/chicago", photos: null, style: "chicago", country: "us", latitude: center[0], zero },
  async () => {},
);
const solids = [];
for (const [spot, rows] of tiles) {
  for (const step of city.square(spot, rows, false, false)) step();
  solids.push(
    ...solidsOf(
      { buildings: rows.b.map((r) => r.slice(1)), parts: [...rows.p, ...rows.t], models: rows.m?.map(([, m]) => m) },
      city.ground,
      true,
    ),
  );
}
const world = worldOf(solids, city.ground, base.decks ?? []);
const streets = streetsOf(
  city.scene,
  base.roads,
  base.green,
  city.ground,
  city.skin,
  false,
  [],
  undefined,
  false,
  undefined,
  marksOf("us/chicago"),
  new Set(base.oneWay?.roads.map((i) => base.roads[i])),
);
const glints = { value: new T.Vector3() };
streetGlints(city.scene, glints);
city.close(true);
city.update(0);
city.far.value = 2200;
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = Math.min(devicePixelRatio, 1.6, 1680 / w, 1080 / h);
  renderer.setSize(Math.round(w * d), Math.round(h * d), false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  city.scale.value = canvas.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
}
resize();
new ResizeObserver(resize).observe($("stage"));
let driver = -1,
  heading = 0,
  orbit = 0,
  up = 0,
  zoom = 0,
  walking = false,
  paused = false,
  throttle = 0,
  original = 0;
let mode = "cap",
  check = false,
  source = null,
  busy = false,
  warning = "",
  lost = false;
const seen = new Set(),
  keys = new Set(),
  guide = $("guide").textContent;
const inside = (x, z) => x > -1130 && x < 265 && z > -780 && z < 1060;
function light() {
  const night = $("weather").value === "night";
  const a = heading + ($("sun").valueAsNumber * Math.PI) / 180;
  const disc = [Math.sin(a), 0.205, Math.cos(a)];
  city.setTime(night ? HOURS.night : { ...HOURS.afternoon, sun: disc, disc });
  city.setWeather(night ? "rain" : null);
  $("sun").disabled = night;
  city.settle(1);
}
function reset() {
  if (walking) walk();
  orbit = 0.105;
  up = 2.42;
  zoom = 6.2;
  $("front").textContent = "Front view";
  $("sun").value = 0;
  heading = Math.atan2(city.cars[driver].sin, city.cars[driver].cos);
  light();
}
function choose() {
  if (driver >= 0) city.trafficState[driver].speed = original;
  const candidates = [];
  city.cars.forEach((c, i) => {
    const t = city.trafficState[i],
      left = t.speed > 0 ? t.total - t.at : t.at;
    if (i === driver || t.heights || c.tall > 2.1 || !inside(c.x, c.z) || c.y < -0.5 || left < 90) return;
    const runway = inside(c.x + c.sin * 270, c.z + c.cos * 270) ? 270 : 0;
    const score = runway + Math.min(left, 520) - 0.25 * Math.abs(c.x + 385) - 0.09 * Math.abs(c.z - 300) + (t.lane ? 0 : 60);
    candidates.push({ i, score, route: t.route });
  });
  driver = nextCar(candidates, city.trafficState[driver]?.route, seen);
  original = city.trafficState[driver].speed;
  throttle = 9;
  reset();
}
function walk() {
  walking = !walking;
  if (walking) {
    city.trafficState[driver].speed = original;
    foot.copy(camera.position);
    foot.y = city.ground(foot.x, foot.z);
    if (!inside(foot.x, foot.z) || !world.fits(foot.x, foot.y, foot.z, 0.24, 1.75)) {
      const car = city.cars[driver];
      foot.set(car.x, car.y, car.z);
    }
    const d = camera.getWorldDirection(new T.Vector3());
    orbit = Math.atan2(d.x, d.z);
    up = Math.asin(d.y);
  } else {
    orbit = 0.105;
    up = 2.42;
    zoom = 6.2;
    $("front").textContent = "Front view";
  }
  $("front").disabled = walking;
  $("camera").textContent = walking ? "Follow car" : "On foot";
  $("guide").textContent = walking
    ? "WASD to walk · Shift to run · Drag to look around · Space pauses traffic · C follows another car"
    : guide;
}
choose();
function pose(dt) {
  const pos = camera.position;
  if (walking) {
    const f = Number(keys.has("w")) - Number(keys.has("s")),
      r = Number(keys.has("d")) - Number(keys.has("a"));
    const step = (dt * (keys.has("shift") ? 10 : 3.8)) / Math.max(1, Math.hypot(f, r));
    const x = foot.x + step * (f * Math.sin(orbit) - r * Math.cos(orbit)),
      z = foot.z + step * (f * Math.cos(orbit) + r * Math.sin(orbit));
    if (inside(x, z) && world.fits(x, foot.y, z, 0.24, 1.75)) foot.set(x, world.floor(x, foot.y, z), z);
    pos.set(foot.x, streets.floor(foot.x, foot.y, foot.z) + 1.65, foot.z);
    target.set(pos.x + Math.sin(orbit) * Math.cos(up), pos.y + Math.sin(up), pos.z + Math.cos(orbit) * Math.cos(up));
  } else {
    const c = city.cars[driver];
    orbit += dt * 1.35 * (Number(keys.has("d")) - Number(keys.has("a")));
    const a = Math.atan2(c.sin, c.cos) + orbit;
    pos.set(c.x - zoom * Math.sin(a), c.y + up, c.z - zoom * Math.cos(a));
    target.set(c.x + 0.7 * c.sin, c.y + 1.09, c.z + 0.7 * c.cos);
  }
  camera.lookAt(target);
  camera.updateMatrixWorld();
  city.follow(pos, target, 8);
  streets.follow(pos.x, pos.z, solids, 3);
  if (streets.shiny()) streets.lights([], city.cars, pos.x, pos.z);
}
pose(0);
await city.surfaces.load("", () => {});
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
let fleet = false,
  painted = false;
function render(dt) {
  if (lost) return;
  const t = city.trafficState[driver];
  if (!walking && !paused) {
    throttle = clamp(throttle + dt * (6 * Number(keys.has("w")) - 11 * Number(keys.has("s"))), 0.001, 22);
    t.speed = Math.sign(original) * throttle;
  }
  city.update(paused ? 0 : dt);
  const car = city.cars[driver];
  if (!walking && (!inside(car.x, car.z) || car.y < -0.5 || (t.speed > 0 ? t.total - t.at : t.at) < 5)) choose();
  city.settle(1);
  city.skin.uniforms.uRain.value = $("weather").value === "dry" ? 0 : 1;
  const gain = mode === "base" ? 0 : 1;
  glints.value.set(gain * $("cars").checked, gain * $("roads").checked, gain * $("glass").checked);
  pose(dt);
  city.showTraffic(camera, "/drive/traffic");
  if (!painted) painted = carGlints(city.scene, glints);
  city.pictures.update(renderer, dt, center[0], true, () => {});
  city.breathe(city.pictures.uniforms);
  city.before(renderer);
  renderer.render(city.scene, camera);
  if (mode === "base") solid(renderer);
  if (check) {
    const w = Math.round(Math.min(canvas.width, canvas.height) * 0.14);
    renderer.setScissorTest(true);
    for (const [x, a] of [
      [0.38, 1],
      [0.62, mode === "base" ? 1 : 0],
    ]) {
      renderer.setScissor(Math.round(canvas.width * x - w / 2), Math.round((canvas.height - w) / 2), w, w);
      renderer.setClearColor(a ? 0xffffff : 0, a);
      renderer.clear(true, false, false);
    }
    renderer.setClearColor(0, 1);
    renderer.setScissorTest(false);
  }
  if (!fleet)
    city.scene.traverseVisible((o) => {
      if (o.geometry?.attributes.drive && o.count > 0) fleet = true;
    });
  $("hud").textContent = !fleet
    ? "Preparing traffic…"
    : `${walking ? "On foot" : `${Math.round(city.trafficState[driver].now * 3.6)} km/h`}  ·  ${paused ? "Paused" : $("weather").selectedOptions[0].text}`;
}
for (let i = 0; i < 180; i++) {
  render(0.016);
  if (fleet && city.light.uAir.value) break;
  await frame();
}
if (!fleet || !painted) throw Error("Detailed traffic failed to load. Reload the demo.");
function sync() {
  for (const id of ["base", "cap", "hdr", "check"]) $(id).disabled = busy || lost;
  $("hdr").disabled ||= !range.matches;
  for (const id of ["base", "cap", "hdr"]) $(id).setAttribute("aria-pressed", mode === id);
  $("check").setAttribute("aria-pressed", check);
  $("controls").disabled = lost;
  $("pause").textContent = paused ? "Resume" : "Pause";
  const label = mode === "hdr" ? source.name : mode === "base" ? "SDR · Added glints off" : "SDR · Highlights capped at white";
  $("status").textContent = lost
    ? "Graphics context lost. Reload the page."
    : busy
      ? "Starting HDR…"
      : `${label} · ${warning || (check ? "Left: SDR white. Right: selected output. Only HDR should look brighter." : mode === "hdr" ? "Use Display check to verify the right square is brighter." : range.matches ? "Try HDR, then compare the same frame on pause." : "Display reports standard range.")}`;
}
function release() {
  source?.stop();
  source = null;
  plate.replaceChildren();
}
function fallback(reason) {
  release();
  mode = "cap";
  warning = reason;
  busy = false;
  sync();
}
async function hdrVideo() {
  const node = document.createElement("video");
  if (!node.canPlayType('video/mp4; codecs="hvc1.2.4.L120.B0"')) throw Error("No HEVC support");
  node.muted = true;
  node.loop = true;
  node.playsInline = true;
  node.disablePictureInPicture = true;
  const response = await fetch("/plate.mp4");
  if (!response.ok) throw Error(`HDR10 source: ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  node.src = url;
  plate.replaceChildren(node);
  const stop = () => {
    node.onerror = null;
    node.pause();
    node.removeAttribute("src");
    node.load();
    node.remove();
    URL.revokeObjectURL(url);
  };
  let timer;
  try {
    await Promise.race([
      node.play(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("HDR10 playback timed out")), 5000);
      }),
    ]);
    node.onerror = () => fallback("Video playback failed");
    return { name: "HDR10 · 800-nit source", stop };
  } catch (e) {
    stop();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
async function hdrGPU() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: "low-power" });
  if (!adapter) throw Error("No WebGPU adapter");
  const device = await adapter.requestDevice(),
    node = document.createElement("canvas");
  node.width = node.height = 16;
  const ctx = node.getContext("webgpu"),
    stop = () => {
      ctx?.unconfigure();
      device.destroy();
      node.remove();
    };
  try {
    ctx.configure({ device, format: "rgba16float", colorSpace: "srgb", toneMapping: { mode: "extended" }, alphaMode: "opaque" });
    if (ctx.getConfiguration?.()?.toneMapping?.mode !== "extended") throw Error("Extended canvas unavailable");
    plate.replaceChildren(node);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: ctx.getCurrentTexture().createView(),
          loadOp: "clear",
          storeOp: "store",
          clearValue: { r: 1.86, g: 1.86, b: 1.86, a: 1 },
        },
      ],
    });
    pass.end();
    device.queue.submit([encoder.finish()]);
    await device.queue.onSubmittedWorkDone();
    device.lost.then(() => {
      if (source?.stop === stop) fallback("WebGPU device lost");
    });
    return { name: "WebGPU · Extended source", stop };
  } catch (e) {
    stop();
    throw e;
  }
}
async function change(next) {
  if (busy || lost) return;
  warning = "";
  if (next !== "hdr") {
    mode = next;
    release();
    sync();
    return;
  }
  if (source || !range.matches) return;
  busy = true;
  sync();
  try {
    try {
      source = await hdrVideo();
    } catch (video) {
      try {
        source = await hdrGPU();
      } catch (gpu) {
        throw Error(`${video.message}; ${gpu.message}`);
      }
    }
    if (lost || !range.matches) throw Error("HDR display no longer available");
    mode = "hdr";
  } catch (e) {
    fallback(e.message);
  } finally {
    busy = false;
    sync();
  }
}
range.addEventListener("change", () => {
  if (!busy) fallback("Display capability changed");
});
canvas.addEventListener("webglcontextlost", () => {
  lost = true;
  release();
  mode = "cap";
  sync();
});
for (const id of ["base", "cap", "hdr"]) $(id).onclick = () => change(id);
$("check").onclick = () => {
  check = !check;
  sync();
};
$("weather").onchange = light;
$("sun").oninput = light;
$("next").onclick = choose;
$("camera").onclick = walk;
$("reset").onclick = reset;
$("front").onclick = () => {
  const front = Math.cos(orbit) > 0;
  orbit = front ? Math.PI + 0.22 : 0.105;
  up = front ? 1.53 : 2.42;
  zoom = front ? 7.8 : 6.2;
  $("front").textContent = front ? "Chase view" : "Front view";
};
$("pause").onclick = () => {
  paused = !paused;
  sync();
};
let drag;
canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY];
  canvas.setPointerCapture(e.pointerId);
  document.activeElement?.blur();
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  const dx = e.clientX - drag[0],
    dy = e.clientY - drag[1];
  orbit += dx * 0.007;
  up = walking ? clamp(up + dy * 0.005, -1.4, 1.4) : clamp(up + dy * 0.018, 0.55, 8);
  drag = [e.clientX, e.clientY];
};
canvas.onlostpointercapture = () => {
  drag = null;
};
canvas.onwheel = (e) => {
  if (!walking) {
    e.preventDefault();
    zoom = clamp(zoom + e.deltaY * 0.008, 3.6, 13);
  }
};
window.addEventListener("keydown", (e) => {
  if (
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.target.matches("input,select") ||
    (e.key === " " && e.target.matches("button:focus-visible"))
  )
    return;
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === " ") {
    e.preventDefault();
    if (!e.repeat) $("pause").click();
  }
  if (k === "c" && !e.repeat) choose();
  if (k === "r" && !e.repeat) reset();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
sync();
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.065, (now - last) / 1000);
  last = now;
  if (lost) return;
  render(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
