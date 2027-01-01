import type * as THREE from "three";

type Program = THREE.WebGLProgram & { isReady(): boolean };
const asked = new WeakSet<Program>();

/**
 * Lets the graphics chip get ready to draw something, while the page keeps answering. That takes it a while on someone's first visit, and it would freeze the page if it only began with the picture.
 * The first question about each finished program is slow too, up to 60 ms on a phone, and three.js would ask about all of them within one picture. So they are asked here, one at a time.
 * The answer also waits for everything the chip still has to draw, up to 0.2 s on a phone. So each question waits until it is done.
 */
export async function prepare(renderer: THREE.WebGLRenderer, what: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene | null, gone: () => boolean) {
  await renderer.compileAsync(what, camera, scene).catch(() => {});
  let idle = false;
  for (const program of [...(renderer.info.programs ?? [])] as unknown as Program[]) {
    if (gone()) return;
    if (asked.has(program) || !(renderer.info.programs as unknown as Program[]).includes(program) || !program.isReady()) continue;
    if (!idle) {
      await caughtUp(renderer.getContext() as WebGL2RenderingContext);
      if (gone()) return;
      idle = true;
      // It may be gone or answered by now.
      if (asked.has(program) || !(renderer.info.programs as unknown as Program[]).includes(program)) continue;
    }
    asked.add(program);
    const since = performance.now();
    program.getUniforms();
    // Whoever waits next lets the page draw first, and then the chip has work again.
    if (performance.now() - since > 4) idle = false;
  }
}

/** How many wait for each graphics chip now, and how many pictures it was given. */
const queue = new WeakMap<WebGL2RenderingContext, number>(), pictures = new WeakMap<WebGL2RenderingContext, number>();
/** Whether something waits for the graphics chip. A picture drawn now would keep the chip busy, and make it wait longer. */
export const awaited = (gl: WebGL2RenderingContext) => (queue.get(gl) ?? 0) > 0;
/** The map says so before it draws a picture. Whoever waits then waits for that one too. */
export const drawing = (gl: WebGL2RenderingContext) => { pictures.set(gl, (pictures.get(gl) ?? 0) + 1); };

/** Whether the chip hasn't reached this fence yet. A fence from before the chip was lost and came back answers null, and nothing is left to wait for then. */
const busy = (gl: WebGL2RenderingContext, fence: WebGLSync) => !gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED;

/** The end of the last photo that each graphics chip was given. */
const photos = new WeakMap<WebGL2RenderingContext, WebGLSync>();
/** Whoever hands over a large photo says so. The chip takes up to 0.3 s for it on a phone, and a picture drawn meanwhile would freeze the page. */
export const handed = (gl: WebGL2RenderingContext) => {
  const before = photos.get(gl), end = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (before) gl.deleteSync(before);
  if (end) photos.set(gl, end); else photos.delete(gl);
  gl.flush();
};
/** Whether the graphics chip still works on a photo. It never waits for the answer. */
export const taking = (gl: WebGL2RenderingContext) => {
  const end = photos.get(gl);
  if (!end) return false;
  if (busy(gl, end)) return true;
  gl.deleteSync(end);
  photos.delete(gl);
  return false;
};

/**
 * Waits until the graphics chip has finished everything it was asked for so far, while the page keeps answering.
 * A picture sent while it still draws the first view would freeze the page until that is done, up to 0.2 s on a phone. After `most` milliseconds it goes on anyway.
 * It waits a second time for a picture that was drawn meanwhile, and no more, because a slow chip gets a new one during every wait.
 * The map draws fewer pictures meanwhile, unless `still` is false.
 */
export async function caughtUp(gl: WebGL2RenderingContext, most = 1500, still = true) {
  const since = performance.now(), late = () => performance.now() - since >= most;
  if (still) queue.set(gl, (queue.get(gl) ?? 0) + 1);
  let before: number | undefined, waits = 0;
  do {
    before = pictures.get(gl);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) break;
    gl.flush();
    do await new Promise((r) => setTimeout(r, 8));
    while (busy(gl, fence) && !late());
    gl.deleteSync(fence);
  } while (++waits < 2 && pictures.get(gl) !== before && !gl.isContextLost() && !late());
  if (still) queue.set(gl, queue.get(gl)! - 1);
}

/**
 * Waits for the next picture, and then until the graphics chip is done with it. `wake` asks the map for one.
 * The map skips a picture while the chip is busy, so one frame of the page isn't always a picture.
 * It stops waiting after `most` milliseconds, or once `idle` says that the map draws none now.
 */
export async function shown(gl: WebGL2RenderingContext, wake: () => void, idle: () => boolean, most = 500, frame = streetFrame) {
  const before = pictures.get(gl), since = performance.now();
  wake();
  do await frame();
  while (pictures.get(gl) === before && !idle() && performance.now() - since < most);
  if (!idle()) await caughtUp(gl, 1500, false);
}

/** A scheduler yield can run the next task before the browser draws. Leave the
 * frame callback itself short, and don't wait indefinitely in a hidden tab. */
export function streetFrame(frame = requestAnimationFrame, cancel = cancelAnimationFrame) {
  return new Promise<void>((resolve) => {
    const id = frame(() => {
      clearTimeout(timeout);
      setTimeout(resolve, 0);
    });
    const timeout = setTimeout(() => { cancel(id); resolve(); }, 50);
  });
}
