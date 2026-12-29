import { type Point } from './drawing.js';
import { type Sign } from './names.js';
export declare function generic({ name, name2, green }: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function london(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function berlin(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function paris(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function korea(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function seoul(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function tokyo(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function hongKong(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
