import { chicago, losAngeles, newOrleans, sanFrancisco, waikiki } from './america.js';
import { berlin, generic, hongKong, korea, tokyo } from './world.js';
import { dimensions, needed, paint, svg } from './drawing.js';
import { load } from './fonts.js';
export { abbreviate, styleFor } from './names.js';
const styles = {
    'san-francisco': sanFrancisco, 'los-angeles': losAngeles,
    'new-orleans': newOrleans, korea, berlin, tokyo, 'hong-kong': hongKong,
    waikiki, chicago, generic,
};
function layout(style, sign) {
    if (!sign.name.trim())
        throw new RangeError('A street name is required');
    return styles[style](sign);
}
export function measure(style, sign) {
    return dimensions(layout(style, sign));
}
export function fontsFor(style, sign) {
    return needed(layout(style, sign));
}
export function loadFonts(style, sign, options) {
    return load(fontsFor(style, sign), options);
}
export function draw(ctx, style, sign, size) {
    paint(ctx, layout(style, sign), size);
}
export function toSVG(style, sign) {
    return svg(layout(style, sign));
}
