import { type TextRun } from './fonts.js';
import type { gothic } from './gothic.js';
export type Point = [number, number];
export type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export type Measurement = {
    width: number;
    height: number;
    plate: Box;
    outline: Point[][];
};
export type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Size = {
    width: number;
    height: number;
} | {
    scale: number;
} | number;
type Run = ReturnType<typeof gothic> | TextRun;
type Paint = {
    color: string;
    stroke: number;
};
type Item = ({
    kind: 'rect';
    radius: number;
} & Box & Paint) | ({
    kind: 'path';
    d: string;
    x: number;
    y: number;
    scale: number;
    clip?: Box;
} & Paint) | (TextRun & {
    x: number;
    y: number;
    color: string;
    centered?: boolean;
});
export declare function drawing(width: number, plateHeight: number, metres: number, top?: number, foot?: number): {
    width: number;
    height: number;
    unit: number;
    plate: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    outline: Point[][];
    items: Item[];
};
export type Drawing = ReturnType<typeof drawing>;
export declare function plate(width: number, height: number, metres: number, color: string, radius?: number): {
    width: number;
    height: number;
    unit: number;
    plate: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    outline: Point[][];
    items: Item[];
};
export declare function frame(d: Drawing, inset: number, color: string, stroke: number, radius?: number): void;
export declare function center(d: Drawing, run: TextRun & {
    rise?: number;
}, baseline: number, color?: string, x?: number): void;
export declare function rect(d: Drawing, x: number, y: number, width: number, height: number, radius: number, color: string, stroke?: number): void;
export declare function panel(d: Drawing, color: string, radius?: number, box?: Box): void;
export declare function path(d: Drawing, data: string, color: string, stroke?: number, x?: number, y?: number, scale?: number, clip?: Box): void;
export declare function polygon(d: Drawing, points: Point[], color: string, metal?: boolean): void;
export declare function put(d: Drawing, run: Run, x: number, baseline: number, color?: string, align?: 'left' | 'right' | 'center'): void;
export declare function needed(d: Drawing): import("./fonts.js").Font[];
export declare function dimensions(d: Drawing): Measurement;
export declare function paint(ctx: Context, d: Drawing, size: Size): void;
export declare function svg(d: Drawing): string;
export {};
