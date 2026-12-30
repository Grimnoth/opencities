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
/** Where the ground is open over a railway's cutting. It has the mark of paving, so asphalt leaves it out, and the 1 of a shadow, so no other shadow falls there. */
export const OPENED = BIT + 1;
/** For sidewalks, which lie on paving but not over an opening. */
export const UNOPENED = { stencilWrite: true, stencilRef: 1, stencilFuncMask: 1, stencilWriteMask: 0, stencilFunc: THREE.NotEqualStencilFunc } as const;
