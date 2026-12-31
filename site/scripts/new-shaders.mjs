/** A computer remembers every shader it has prepared, also for a new browser. This puts a number into each one that nobody used before, without changing what it draws. It notes what kind each shader is when the page makes it: asking the graphics chip later would stop the page until the chip is free, and that wait isn't the site's. */
export function newShaders(n) {
  const GL = WebGL2RenderingContext.prototype, old = GL.shaderSource, make = GL.createShader, kinds = new WeakMap();
  GL.createShader = function (kind) { const shader = make.call(this, kind); if (shader) kinds.set(shader, kind); return shader; };
  window.newShaders = 0;
  GL.shaderSource = function (shader, code) {
    const line = kinds.get(shader) === this.FRAGMENT_SHADER ? `if (gl_FragCoord.x < -${n}.0) return;` : `if (gl_VertexID < -${n}) return;`;
    const next = code.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (start) => `${start} ${line}`);
    if (next !== code) window.newShaders++;
    return old.call(this, shader, next);
  };
}
