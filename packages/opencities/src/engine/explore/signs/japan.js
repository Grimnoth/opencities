import { center, drawing, plate, polygon, rect } from './drawing.js';
import { label } from './fonts.js';
function names({ name, name2 }) {
    const first = name.trim(), second = name2?.trim() ?? '';
    return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(first)
        ? [first, second] : [second, first];
}
// 道路の通称名 (119-B): the two-ended blade identifies the crossing street.
function crossingStreet(sign) {
    const [local, roman] = names(sign);
    const main = label(local, 'Japanese', 32, .12);
    const sub = label(roman, 'Overpass', local ? 15 : 26);
    const w = Math.max(300, main.width + 98, sub.width + 98);
    const d = drawing(w, 90, .3);
    const blue = '#0066b3';
    const blade = (tip, shoulder, inset) => [
        [tip, 45], [shoulder, inset], [w - shoulder, inset],
        [w - tip, 45], [w - shoulder, 90 - inset], [shoulder, 90 - inset],
    ];
    polygon(d, blade(0, 26, 0), '#fff', true);
    polygon(d, blade(2.3, 27, 2), blue);
    polygon(d, blade(29, 41, 7), '#fff');
    center(d, main, roman ? 49 : 59, blue);
    center(d, sub, local ? 76 : 58, blue);
    return d;
}
function tenjin(sign) {
    const [local, roman] = names(sign);
    const main = label(local, 'Japanese', 29, .04);
    const sub = label(roman, 'Overpass', local ? 18 : 26);
    const marker = label(String(sign.block ?? '').trim(), 'Overpass', 17);
    const w = Math.max(320, main.width + 38, sub.width + 38, marker.width + 38);
    const d = plate(w, 100, .22, '#535960', 0);
    rect(d, 0, 72, w, 28, 0, '#78ac50');
    center(d, main, roman ? 36 : 49);
    center(d, sub, local ? 64 : 49);
    center(d, marker, 94);
    return d;
}
export const japan = {
    japan: crossingStreet,
    'fukuoka-tenjin': tenjin,
    yokohama: crossingStreet,
    osaka: crossingStreet,
    nagoya: crossingStreet,
    sapporo: crossingStreet,
    fukuoka: crossingStreet,
};
