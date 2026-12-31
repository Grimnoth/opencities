import type { Context } from './drawing.js';
export type Font = {
    family: string;
    weight: number;
    file: string;
};
export type FontOptions = {
    base: string | URL;
    fontSet?: FontFaceSet;
};
type Face = 'Archivo Narrow Regular' | 'Arimo' | 'Arimo Bold' | 'Archivo Narrow' | 'Barlow' | 'Barlow Condensed' | 'Cabin' | 'Gothic A1' | 'Libre Baskerville' | 'DINish' | 'Encode Sans Condensed' | 'Overpass' | 'Tinos' | 'Japanese' | 'Chinese' | 'Cinzel' | 'Stardos Stencil' | 'Bengali' | 'Roboto Slab';
export declare function setFont(ctx: Context, run: TextRun): void;
export type TextRun = {
    kind: 'text';
    value: string;
    size: number;
    scale: number;
    spacing: number;
    family: string;
    weight: number;
    fonts: Font[];
    width: number;
    device: boolean;
    direction: 'rtl' | 'ltr';
    ascent: number;
    descent: number;
    overhang: number;
};
export declare function coverage(value: string, face: Face, generic?: boolean, tracking?: number): {
    fonts: {
        family: string;
        weight: number;
        file: string;
    }[];
    missing: boolean;
    advance: number;
    first: {
        family: string;
        weight: number;
        file: string;
    };
};
export declare function label(value: string, face: Face, cap: number, tracking?: number, generic?: boolean): TextRun;
export declare function load(fonts: Font[], { base, fontSet }: FontOptions): Promise<void>;
export declare function requireFonts(fonts: Font[], set?: FontFaceSet | undefined): void;
export {};
