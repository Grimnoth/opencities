import { type Drawing, type Point } from './drawing.js';
import { type Sign } from './names.js';
export declare function arrow(d: Drawing, x: number, y: number, right: boolean, color: string, scale?: number): void;
export declare function sanFrancisco(sign: Sign, chinatown?: boolean): {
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
export declare function newYork(sign: Sign): {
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
/** `strip` leaves room above the blade, at least `least` wide. */
export declare function newYorkBlade(sign: Sign, background: string, strip?: number, least?: number): ReturnType<typeof newYork>;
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
        centered?: boolean;
    }))[];
};
export declare function historicLA(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function northAndover(sign: Sign): {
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
export declare function melrose(sign: Sign): {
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
export declare function massachusettsRed(sign: Sign): {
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
export declare function massachusettsMaroon(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
export declare function honolulu(sign: Sign): {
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
        centered?: boolean;
    }))[];
};
