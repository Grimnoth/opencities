import type * as THREE from "three";

type Program = THREE.WebGLProgram & { isReady(): boolean };
const asked = new WeakSet<Program>();

/**
 * Lets the graphics chip get ready to draw something, while the page keeps answering. That takes it a while on someone's first visit, and it would freeze the page if it only began with the picture.
 * The first question about each finished program is slow too, up to 60 ms on a phone, and three.js would ask about all of them within one picture. So they are asked here, one at a time.
 */
export async function prepare(renderer: THREE.WebGLRenderer, what: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene | null, gone: () => boolean) {
  await renderer.compileAsync(what, camera, scene).catch(() => {});
  for (const program of [...(renderer.info.programs ?? [])] as unknown as Program[]) {
    if (gone()) return;
    if (asked.has(program) || !(renderer.info.programs as unknown as Program[]).includes(program) || !program.isReady()) continue;
    asked.add(program);
    const since = performance.now();
    program.getUniforms();
    if (performance.now() - since > 4) await new Promise((r) => setTimeout(r, 0));
  }
}

/**
 * Waits until the graphics chip has finished everything it was asked for so far, while the page keeps answering.
 * A picture sent while it still draws the first view would freeze the page until that is done, up to 0.2 s on a phone. After `most` milliseconds it goes on anyway.
 */
export async function caughtUp(gl: WebGL2RenderingContext, most = 1500) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), since = performance.now();
  if (!fence) return;
  gl.flush();
  do await new Promise((r) => setTimeout(r, 8));
  while (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - since < most);
  gl.deleteSync(fence);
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
