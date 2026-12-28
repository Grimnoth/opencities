export declare function gothic(text: string, cap: number, k: number, stroke: number, gap: number, room?: number): {
    rise: number;
    kind: "text";
    value: string;
    size: number;
    scale: number;
    spacing: number;
    family: string;
    weight: number;
    fonts: import("./fonts.js").Font[];
    width: number;
    device: boolean;
    direction: "rtl" | "ltr";
    ascent: number;
    descent: number;
    overhang: number;
    cap?: undefined;
    stroke?: undefined;
    glyphs?: undefined;
} | {
    kind: "strokes";
    width: number;
    cap: number;
    stroke: number;
    glyphs: {
        d: string;
        top: number;
        bottom: number;
        accent: string;
        ch: string;
        mark: string;
        w: number;
        x: number;
    }[];
};
