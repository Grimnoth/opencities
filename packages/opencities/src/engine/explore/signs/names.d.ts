export type Sign = {
    name: string;
    name2?: string;
    green?: boolean;
    block?: string | number;
    arrow?: 'left' | 'right';
    outer?: 'left' | 'right';
    range?: {
        from: string | number;
        to: string | number;
    };
};
export declare function outerRight(sign: Sign): boolean;
declare const cities: {
    'san-francisco': string[];
    'los-angeles': string[];
    'new-orleans': string[];
    korea: string[];
    berlin: string[];
    tokyo: string[];
    'hong-kong': string[];
    waikiki: string[];
    chicago: string[];
};
type LocalStyle = keyof typeof cities;
export type StyleId = LocalStyle | 'generic';
export type Location = {
    city?: string;
    country?: string;
    lat?: number;
    lon?: number;
};
export declare function styleFor({ city, country, lat, lon }: Location): LocalStyle | undefined;
export declare function abbreviate(style: StyleId, input: string): {
    name: string;
    prefix: string;
    suffix: string;
};
export declare const frenchNames: Map<string, {
    name: string;
    source: string;
}>;
export {};
