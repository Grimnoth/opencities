// The shapes of trees the map can draw, and how trees.bin keeps them.
// Each tree there is three numbers: east and north in half meters, and its height in tenths of a meter plus 1000 for each step down this list.
// So a file without shapes, as every place had at first, holds only the first one, and takes the same room.

/** `usual` is what the place's style says: round crowns, or `conifers`. Never move one, because the files count on the order. */
export const SHAPES = ["usual", "round", "cone", "palm", "column", "slender", "spreading", "oval", "layered", "open", "red", "umbrella", "parasol", "banyan", "liveoak", "cherry", "kanzan", "evergreen", "olive", "bottlebrush", "weeping", "strawberry", "jacaranda", "ipe"];
const STEP = 1000;
export const USUAL = 0, ROUND = 1, CONE = 2, PALM = 3, COLUMN = 4, SLENDER = 5, SPREADING = 6, OVAL = 7, LAYERED = 8, OPEN = 9, RED = 10;
export const UMBRELLA = 11, PARASOL = 12, BANYAN = 13, LIVEOAK = 14, CHERRY = 15, KANZAN = 16;
export const EVERGREEN = 17, OLIVE = 18, BOTTLEBRUSH = 19, WEEPING = 20, STRAWBERRY = 21, JACARANDA = 22, IPE = 23;

/** The shape whose branches and leaves a tree has. An ipê grows like a jacaranda, and only its flowers differ. */
export const formOf = (shape) => (shape === IPE ? JACARANDA : shape);

/** A tree's third number, from its height in tenths of a meter. */
export const withShape = (tall, shape = USUAL) => Math.min(STEP - 1, tall) + STEP * shape;
/** A tree's height in tenths of a meter, from its third number. */
export const tallOf = (n) => n % STEP;
export const shapeIn = (n) => Math.floor(n / STEP);
