import { arrow, sanFrancisco } from './america.js';
import { center, drawing, frame, panel, plate, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
import { gothic } from './gothic.js';
import { abbreviate } from './names.js';
const ink = '#18191d', white = '#faf9f3';
function chinese(sign, cap, tracking = .14) {
    const run = label(sign.name2?.trim() ?? '', 'Chinese', cap, tracking);
    run.family = '"Kaiti TC", "STKaiti", "DFKai-SB", "Noto Serif CJK TC", serif';
    return run;
}
function sanFranciscoChinatown(sign) {
    const d = sanFrancisco(sign, true);
    const han = chinese(sign, 32, .4);
    const y = d.height;
    const w = Math.min(d.width, Math.max(d.width * .66, han.width + 34));
    const x = (d.width - w) / 2;
    if (han.width > w - 24) {
        const scale = (w - 24) / han.width;
        han.size *= scale;
        han.width *= scale;
        han.spacing *= scale;
    }
    if (!han.width)
        return d;
    d.height += 72;
    panel(d, white, 4, { x, y, width: w, height: 72 });
    rect(d, x + 4, y + 3, w - 8, 65, 6, ink, 3);
    center(d, han, y + 49, ink);
    return d;
}
function newYorkChinatown(sign) {
    const { name, suffix } = abbreviate('new-york', sign.name);
    const main = gothic(name, 36, 1.13, .153, .17);
    const end = gothic(suffix, 18, 1, .15, .12);
    const han = chinese(sign, 17, .45);
    const span = main.width + (suffix ? end.width + 14 : 0);
    const w = Math.max(246, span + 48, han.width + 32);
    const d = plate(w, 80, .23, white, 2);
    rect(d, 0, 4, w, 72, 0, '#006948');
    put(d, main, (w - span) / 2, han.width ? 45 : 58);
    put(d, end, (w + span) / 2, han.width ? 27 : 40, white, 'right');
    center(d, han, 68);
    return d;
}
function losAngelesChinatown(sign) {
    const { name, suffix } = abbreviate('los-angeles', sign.name);
    const main = gothic(name, 44, .88, .11, .11);
    const end = gothic(suffix, 44, .88, .11, .11);
    const block = gothic([sign.block, sign.suffixDirection].filter(v => v != null).join(' '), 28, .87, .12, .13);
    const han = chinese(sign, 27);
    const w = Math.max(232, main.width + end.width + 62, block.width + han.width + 51);
    const d = plate(w, 102, .32, '#1e4169', 5);
    frame(d, 3, white, 2, 4);
    const y = han.width || block.width ? 55 : 72;
    put(d, main, 15, y);
    put(d, end, w - 14, y, white, 'right');
    put(d, block, 14, 91);
    put(d, han, w - 11, 91, white, 'right');
    return d;
}
function honoluluChinatown(sign) {
    const { name, suffix } = abbreviate('honolulu', sign.name);
    const main = label(name, 'Roboto Slab', 25, .015);
    const end = label(suffix, 'Roboto Slab', 14);
    const block = label(String(sign.block ?? ''), 'Roboto Slab', 13);
    const han = chinese(sign, 17, .06);
    const w = Math.max(237, main.width + end.width + 44, han.width + block.width + 62);
    const d = plate(w, 80, .25, '#07503b', 0);
    frame(d, 2, '#c7c6b7', 4);
    frame(d, 6, '#8b1826', 4);
    put(d, han, 16, 31, '#ffd571');
    put(d, block, w - 30, 29, white, 'right');
    if (sign.arrow)
        arrow(d, w - 27, 23, sign.arrow === 'right', white, .46);
    put(d, main, 15, han.width || block.width ? 64 : 52);
    put(d, end, w - 15, han.width || block.width ? 53 : 41, white, 'right');
    return d;
}
function vancouverChinatown(sign) {
    const main = gothic(sign.name.toUpperCase(), 32, .86, .13, .13);
    const han = chinese(sign, 19);
    const block = gothic(String(sign.block ?? ''), 16, 1, .14, .13);
    const w = Math.max(240, main.width + 42, han.width + 50, block.width + 50);
    const d = drawing(w, 98, .33);
    const edge = [];
    for (const [x, y, s, t] of [[0, 0, 1, 1], [w, 0, -1, 1], [w, 98, -1, -1], [0, 98, 1, -1]]) {
        for (let i = 0; i <= 8; i++) {
            const a = (s === t ? 8 - i : i) * Math.PI / 16;
            edge.push([x + s * 15 * Math.cos(a), y + t * 15 * Math.sin(a)]);
        }
    }
    polygon(d, edge, ink, true);
    polygon(d, edge.map(([x, y]) => [3 + x * (w - 6) / w, 3 + y * 92 / 98]), white);
    polygon(d, edge.map(([x, y]) => [5 + x * (w - 10) / w, 5 + y * 88 / 98]), ink);
    center(d, han, 27);
    put(d, main, w / 2, 66, white, 'center');
    put(d, block, w / 2, 88, white, 'center');
    return d;
}
function londonChinatown(sign) {
    const [first, last = ''] = sign.name.trim().toUpperCase().split(/ (?=\S+$)/);
    const main = label(first, 'Archivo Narrow', 25, .035);
    const end = label(last, 'Archivo Narrow', 25, .035);
    const district = label(String(sign.district ?? 'W1'), 'Archivo Narrow', 25);
    const han = chinese(sign, 23, .37);
    const w = Math.max(250, main.width + 42, end.width + district.width + 53, han.width + 35);
    const d = plate(w, 136, .36, white, 6);
    put(d, main, 19, 36, ink);
    put(d, end, 19, 69, ink);
    put(d, district, 29 + end.width, 69, '#a62539');
    put(d, han, 19, 101, ink);
    rect(d, 0, 108, w, 1, 0, ink);
    put(d, label('CITY OF WESTMINSTER', 'Barlow Condensed', 12, .06), 19, 126, '#923041');
    put(d, label('西敏市', 'Chinese', 11), w - 34, 126, ink, 'right');
    return d;
}
function banglatown(sign) {
    const main = label(sign.name.toUpperCase(), 'Overpass', 31);
    const area = label(String(sign.district ?? 'E.1.'), 'Overpass', 31);
    const second = label(sign.name2 ?? '', 'Bengali', 23);
    const w = Math.max(main.width + area.width + 50, second.width + 30);
    const d = drawing(w, 54, .2, 0, second.width ? 55 : 0);
    panel(d, white, 8);
    rect(d, 5, 5, w - 10, 44, 6, ink, 2);
    put(d, main, 16, 42, ink);
    put(d, area, w - 16, 42, '#872c40', 'right');
    if (second.width) {
        const x = (w - second.width - 30) / 2;
        panel(d, white, 1, { x, y: 60, width: second.width + 30, height: 49 });
        rect(d, x + 4, 64, second.width + 22, 41, 0, ink, 2);
        center(d, second, 95, ink);
    }
    return d;
}
function torontoKoreatown(sign) {
    const main = gothic(sign.name.toUpperCase(), 32, .78, .12, .14);
    const korean = label(sign.name2 ?? '', 'Gothic A1', 15, .17);
    const w = Math.max(255, main.width + 48, korean.width + 42), x = w / 2;
    const d = drawing(w, 98, .25, 14, 18);
    // Offset the same curves along their normals so the rim follows both tabs.
    function rim(inset) {
        const top = [], bottom = [];
        for (let i = 0; i <= 16; i++) {
            const a = i * Math.PI / 32;
            const dx = (11 - inset) * Math.cos(a), dy = (11 - inset) * Math.sin(a);
            top.push([11 - dx, 25 - dy]);
            bottom.push([11 - dx, 101 + dy]);
        }
        for (let i = 0; i <= 48; i++) {
            const a = Math.PI * i / 48;
            const angle = Math.atan(7 * Math.PI / 37 * Math.sin(a));
            top.push([x - 37 + 37 * i / 48 + inset * Math.sin(angle), 7 + 7 * Math.cos(a) + inset * Math.cos(angle)]);
            const turn = Math.atan(9 * Math.PI / 23 * Math.sin(a));
            bottom.push([x - 55 + 23 * i / 48 + inset * Math.sin(turn), 121 - 9 * Math.cos(a) - inset * Math.cos(turn)]);
        }
        const mirror = (half) => half.slice().reverse().map(([u, v]) => [w - u, v]);
        return { top: [...top, ...mirror(top).slice(1)], bottom: [...bottom, ...mirror(bottom)] };
    }
    for (const inset of [0, 5]) {
        const { top, bottom } = rim(inset);
        polygon(d, [...top, ...bottom.reverse()], inset ? white : ink, !inset);
    }
    const { top, bottom } = rim(7);
    const blue = '#27366a';
    polygon(d, [...top, [w - 7, 43], [7, 43]], '#c44428');
    center(d, label('KOREAN BUSINESS AREA', 'Archivo Narrow', 12, .05), 37);
    put(d, main, x, 80, blue, 'center');
    polygon(d, [...bottom, [w - 7, 85], [7, 85]], blue);
    center(d, korean, 104);
    return d;
}
export const neighbourhoods = {
    'san-francisco-chinatown': sanFranciscoChinatown,
    'new-york-chinatown': newYorkChinatown,
    'los-angeles-chinatown': losAngelesChinatown,
    'honolulu-chinatown': honoluluChinatown,
    'vancouver-chinatown': vancouverChinatown,
    'london-chinatown': londonChinatown,
    'london-banglatown': banglatown,
    'toronto-koreatown': torontoKoreatown,
};
