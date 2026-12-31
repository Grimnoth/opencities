import * as THREE from "three";

/**
 * The asphalt of a street is drawn nearer to the eye than it is, so the ground never shows through it. Seen flat from far away that is many meters, and how many depends on the graphics chip.
 * So paving that lies on a street marks where it can be seen, and the asphalt leaves those spots out. The mark is a bit of its own, beside the numbers that shadows and water use.
 */
const BIT = 128, mark = { stencilWrite: true, stencilRef: BIT, stencilFuncMask: BIT };
/** For paving, which is drawn first. */
export const PAVED = { ...mark, stencilWriteMask: BIT, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For asphalt, which reads the mark and leaves it as it is. */
export const UNPAVED = { ...mark, stencilWriteMask: 0, stencilFunc: THREE.NotEqualStencilFunc } as const;
