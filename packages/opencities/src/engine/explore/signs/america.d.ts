import { type Point } from './drawing.js';
import { type Sign } from './names.js';
export declare function sanFrancisco(sign: Sign): {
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
    items: (({
        kind: "rect";
        radius: number;
    } & import("./drawing.js").Box & {
        color: string;
        stroke: number;
    }) | ({
        kind: "path";
        d: string;
        x: number;
        y: number;
        scale: number;
        clip?: import("./drawing.js").Box;
    } & {
        color: string;
        stroke: number;
    }) | (import("./fonts.js").TextRun & {
        x: number;
        y: number;
        color: string;
    }))[];
};
export declare function losAngeles(sign: Sign): {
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
    items: (({
        kind: "rect";
        radius: number;
    } & import("./drawing.js").Box & {
        color: string;
        stroke: number;
    }) | ({
        kind: "path";
        d: string;
        x: number;
        y: number;
        scale: number;
        clip?: import("./drawing.js").Box;
    } & {
        color: string;
        stroke: number;
    }) | (import("./fonts.js").TextRun & {
        x: number;
        y: number;
        color: string;
    }))[];
};
export declare function chicago(sign: Sign): {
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
    items: (({
        kind: "rect";
        radius: number;
    } & import("./drawing.js").Box & {
        color: string;
        stroke: number;
    }) | ({
        kind: "path";
        d: string;
        x: number;
        y: number;
        scale: number;
        clip?: import("./drawing.js").Box;
    } & {
        color: string;
        stroke: number;
    }) | (import("./fonts.js").TextRun & {
        x: number;
        y: number;
        color: string;
    }))[];
};
export declare function newOrleans(sign: Sign): {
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
    items: (({
        kind: "rect";
        radius: number;
    } & import("./drawing.js").Box & {
        color: string;
        stroke: number;
    }) | ({
        kind: "path";
        d: string;
        x: number;
        y: number;
        scale: number;
        clip?: import("./drawing.js").Box;
    } & {
        color: string;
        stroke: number;
    }) | (import("./fonts.js").TextRun & {
        x: number;
        y: number;
        color: string;
    }))[];
};
export declare function waikiki(sign: Sign): {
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
    items: (({
        kind: "rect";
        radius: number;
    } & import("./drawing.js").Box & {
        color: string;
        stroke: number;
    }) | ({
        kind: "path";
        d: string;
        x: number;
        y: number;
        scale: number;
        clip?: import("./drawing.js").Box;
    } & {
        color: string;
        stroke: number;
    }) | (import("./fonts.js").TextRun & {
        x: number;
        y: number;
        color: string;
    }))[];
};
