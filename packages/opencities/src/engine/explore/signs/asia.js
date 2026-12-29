import { center, drawing, frame, plate, path, polygon, put, rect } from './drawing.js';
import { label } from './fonts.js';
const white = '#fff';
function names(sign) {
    const first = sign.name.trim(), second = sign.name2?.trim() ?? '';
    return second && /[\p{Script=Han}\p{Script=Thai}\p{Script=Arabic}\p{Script=Devanagari}]/u.test(second)
        ? [second, first] : [first, second];
}
function local(text, cap, tracking = 0) {
    if (/\p{Script=Han}/u.test(text))
        return label(text, 'Chinese', cap, tracking);
    return label(text, 'Overpass', cap);
}
function singapore({ name }) {
    const street = label(name, 'Overpass', 31);
    const d = plate(Math.max(155, street.width + 54), 72, .25, '#007448', 8);
    frame(d, 4, white, 2.5, 5);
    center(d, street, 50);
    return d;
}
function bangkok(sign) {
    const [name, english] = names(sign);
    const main = local(name, english ? 26 : 34);
    const sub = label(english, 'Archivo Narrow', 17, .045);
    const w = Math.max(270, main.width + 100, sub.width + 100);
    const gold = '#ffda7c';
    const d = plate(w, 96, .34, '#143680', 10);
    frame(d, 4, gold, 2, 7);
    frame(d, 8, white, 1, 5);
    for (const x of [28, w - 28]) {
        path(d, 'M0 -31 C-1 -17 -17 -5 -7 8 Q-3 12 0 19 Q3 12 7 8 C17 -5 1 -17 0 -31Z', gold, 0, x, 48);
        path(d, 'M0 -15 Q-9 1 0 9 Q9 1 0 -15Z', '#143680', 0, x, 48);
        path(d, 'M-10 11 Q0 16 0 31 Q0 16 10 11 Q0 26 -10 11Z', gold, 0, x, 48);
    }
    center(d, main, english ? 44 : 62);
    if (english) {
        rect(d, 47, 54, w - 94, 1, 0, gold);
        center(d, sub, 79);
    }
    return d;
}
function taipei(sign) {
    const [name, english] = names(sign);
    const main = local(name, english ? 32 : 39, .09);
    const sub = label(english, 'Overpass', 18);
    const w = Math.max(220, main.width + 54, sub.width + 54);
    const d = plate(w, 112, .4, '#00755c', 7);
    frame(d, 4, white, 2.5, 4);
    center(d, main, english ? 47 : 64);
    center(d, sub, 80);
    path(d, `M16 94 L31 88 V92 H${w - 31} V88 L${w - 16} 94 L${w - 31} 100 V96 H31 V100Z`, white);
    return d;
}
function bilingual(sign, script) {
    const a = sign.name.trim(), b = sign.name2?.trim() ?? '';
    return script.test(a) ? [a, b] : [b, a];
}
function shanghai(sign) {
    const [chinese, english] = bilingual(sign, /\p{Script=Han}/u);
    // A lone name takes the blue field, whichever language it is in.
    const main = local(chinese || english, 38, .16);
    const sub = label(chinese ? english : '', 'Overpass', 22);
    const directions = /^[NS]$/i.test(sign.suffixDirection ?? '') ? ['南S', '北N'] : ['西W', '东E'];
    const numbers = [sign.range?.from, sign.range?.to].map(n => label(String(n ?? ''), 'Overpass', 15));
    const edge = Math.max(46, ...numbers.map(n => n.width + 14));
    const w = Math.max(320, Math.max(main.width, sub.width) + 2 * edge + 16);
    const ink = '#151515';
    const d = plate(w, 106, .4, white, 0);
    rect(d, 0, 0, w, 70, 0, '#074daf');
    center(d, main, 51);
    center(d, sub, 99, ink);
    for (const i of [0, 1]) {
        const right = (i === 1) !== (sign.outer === 'right');
        const x = right ? w - edge / 2 : edge / 2;
        center(d, local(directions[i][0], 22), sign.range ? 31 : 44, white, x);
        center(d, numbers[i], 59, white, x);
        center(d, label(directions[i][1], 'Overpass', 20), 98, ink, x);
    }
    return d;
}
function beijing(sign) {
    const [name, pinyin] = names(sign);
    const main = local(name, pinyin ? 34 : 39, .16);
    const sub = label(pinyin.toUpperCase(), 'Archivo Narrow', 16, .08);
    const w = Math.max(300, main.width + 130, sub.width + 130);
    const d = plate(w, 96, .4, '#087653', 3);
    frame(d, 3, white, 2, 1);
    for (const right of [false, true]) {
        const x = right ? w - 27 : 27;
        const direction = right ? '北N' : '南S';
        center(d, local(direction[0], 17), 39, white, x);
        center(d, label(direction[1], 'Overpass', 17), 71, white, x);
        const dx = right ? 1 : -1;
        polygon(d, [[x + dx * 13, 48], [x - dx * 11, 44], [x - dx * 11, 52]], white);
        rect(d, x + dx * 22 - 1, 12, 2, 72, 0, white);
    }
    center(d, main, pinyin ? 49 : 65);
    center(d, sub, 81);
    return d;
}
function macau(sign) {
    const [first, second] = names(sign);
    const [chinese, portuguese] = /\p{Script=Han}/u.test(first) ? [first, second] : [second, first];
    const blue = '#142f74', glaze = '#fafbff';
    const d = plate(384, 224, .42, '#f5f3e9', 2);
    for (const inset of [2, 13, 23, 30]) {
        frame(d, inset, '#c5c4bb', 2);
        frame(d, inset + 2, '#fffef7', 2);
    }
    // Two independent framed inscriptions on eight 80-unit square tiles.
    for (const y of [32, 112]) {
        rect(d, 32, y, 320, 80, 1, blue);
        path(d, `M43 ${y + 7} Q192 ${y + 12} 341 ${y + 7} V${y + 73} Q192 ${y + 68} 43 ${y + 73}Z`, glaze);
        for (const x of [38, 330]) {
            rect(d, x, y + 11, 16, 58, 5, glaze);
            for (const corner of [y + 6, y + 64]) {
                rect(d, x + 1, corner, 10, 10, 5, glaze);
                rect(d, x + 7, corner, 9, 10, 4, glaze);
            }
        }
    }
    if (chinese) {
        // Eight characters occupy two cells per tile, clear of the grout.
        const count = Array.from(chinese).length;
        const cell = Math.min(39, 312 / count);
        const han = label(chinese, 'Chinese', cell * .56, .85 / .56 - 1);
        han.family = '"Kaiti TC", "STKaiti", "DFKai-SB", "Noto Serif CJK TC", serif';
        center(d, han, 82, blue);
    }
    const title = portuguese.toUpperCase();
    const split = title.match(/^(AVENIDA|RUA|LARGO|ESTRADA|TRAVESSA|PRAÇA|CALÇADA|ALAMEDA)\s+(.+)$/);
    const lines = split ? [split[1], split[2]] : [title];
    for (const [i, line] of lines.entries()) {
        if (!line)
            continue;
        const run = label(line, 'Archivo Narrow', 18, .025);
        const fitted = run.width > 296 ? label(line, 'Archivo Narrow', 18 * 296 / run.width, .025) : run;
        center(d, fitted, lines.length === 1 ? 161 : 143 + 29 * i, blue);
    }
    const grout = 'M112 32V192 M192 32V192 M272 32V192 M32 112H352';
    path(d, grout, '#aaaeb8', 2);
    path(d, grout, '#ffffff', 1.1, .75, .75);
    return d;
}
function bmc(d, x) {
    const gold = '#e5b231', red = '#cf1736', blue = '#152883';
    rect(d, x - 11, 105, 22, 22, 11, '#fff6ca');
    rect(d, x - 11, 105, 22, 22, 11, gold, 1);
    path(d, 'M-5 -5H5V1Q5 5 0 7Q-5 5 -5 1Z', blue, 0, x, 116);
    path(d, 'M-5 -5H0V0H-5Z M0 0H5Q5 5 0 7Z', red, 0, x, 116);
    path(d, 'M-5 -8L-2 -6L0 -10L2 -6L5 -8V-5H-5Z M-7 -4Q-12 3 -3 7L-7 2Z M7 -4Q12 3 3 7L7 2Z', gold, 0, x, 116);
    center(d, local('बृ. मुं. म. पा.', 4), 133, white, x);
    center(d, label('B.M.C.', 'Overpass', 5), 139, white, x);
}
function mumbai(sign) {
    const [marathi, english] = bilingual(sign, /\p{Script=Devanagari}/u);
    const main = local(marathi, 23);
    const sub = label(english, 'Overpass', 25);
    const area = local(sign.name3?.trim() ?? '', 12);
    const district = label(String(sign.district ?? '').trim(), 'Overpass', 12);
    const w = Math.max(300, main.width + 114, sub.width + 100, area.width + 145, district.width + 145);
    const d = drawing(w, 148, .45);
    const right = sign.arrow === 'right';
    const x = (v) => right ? w - v : v;
    // Mirror the blade and its furniture, not the lettering.
    const blade = (points, color, metal = false) => polygon(d, points.map(([a, b]) => [x(a), b]), color, metal);
    blade([[0, 74], [59, 0], [w, 0], [w, 148], [59, 148]], '#b1b6bd', true);
    blade([[4, 74], [60.5, 3], [w - 3, 3], [w - 3, 145], [60.5, 145]], '#094bb9');
    blade([[18, 74], [74, 3], [95, 3], [39, 74], [95, 145], [74, 145]], white);
    const align = right ? 'left' : 'right';
    const both = marathi && english;
    const split = area.width || district.width;
    const middle = split ? 59 : 86;
    put(d, main, x(w - 16), both ? (split ? 40 : 63) : middle, white, align);
    put(d, sub, x(w - 16), both ? (split ? 78 : 105) : middle, white, align);
    if (split) {
        rect(d, right ? 3 : 54, 94, w - 57, 2, 0, white);
        rect(d, x(w - 41) - 1, 95, 2, 50, 0, white);
        put(d, area, x(w - 56), district.width ? 114 : 125, white, align);
        put(d, district, x(w - 56), area.width ? 133 : 125, white, align);
        bmc(d, x(w - 22));
    }
    return d;
}
function dhaka(sign) {
    const [bangla, english] = bilingual(sign, /\p{Script=Bengali}/u);
    const main = label(bangla, 'Bengali', 27);
    const sub = label(english.toUpperCase(), 'Overpass', english && bangla ? 18 : 25);
    const w = Math.max(230, main.width + 48, sub.width + 48);
    const d = plate(w, 100, .36, '#006457', 5);
    frame(d, 4, white, 2, 3);
    center(d, main, english ? 45 : 64);
    center(d, sub, bangla ? 83 : 63);
    return d;
}
function dubai(sign) {
    const [arabic, english] = bilingual(sign, /\p{Script=Arabic}/u);
    const main = local(arabic, 30);
    const sub = label(english, 'Overpass', 29);
    const w = Math.max(280, main.width + 58, sub.width + 48);
    const black = '#17171c';
    const d = plate(w, 116, .4, white, 10);
    frame(d, 5, black, 5, 7);
    put(d, main, w - 24, english ? 49 : 71, black, 'right');
    put(d, sub, 19, arabic ? 97 : 72, black);
    return d;
}
function zaabeel(sign) {
    const [arabic, english] = bilingual(sign, /\p{Script=Arabic}/u);
    const red = '#9e232c', black = '#17171c';
    const main = local(arabic, 26);
    const sub = label(english, 'Overpass', 22);
    const w = Math.max(340, main.width + 120, sub.width + 120);
    const d = plate(w, 155, .4, black, 12);
    rect(d, 6, 6, w - 12, 143, 7, white);
    rect(d, 6, 6, w - 12, 42, 7, red);
    rect(d, 6, 38, w - 12, 11, 0, red);
    // Zaa'beel 1: the horse badge and district strip belong to the same plate.
    const area = label("Zaa'beel", 'Overpass', 16);
    const localArea = local('زعبيل', 17);
    put(d, area, w / 2 - 20, 35, white, 'right');
    center(d, label('1', 'Overpass', 16), 35);
    put(d, localArea, w / 2 + 16, 34);
    rect(d, 11, 54, 77, 90, 9, red);
    path(d, `M33 144L40 130Q55 125 54 111Q51 120 36 122L31 135
    Q21 137 19 128L25 104L24 93L29 85Q25 79 28 68L36 79
    L39 74L42 79L51 64L53 76Q69 80 76 91L70 89L82 104L76 103
    Q86 115 89 131V145Z`, white);
    path(d, 'M38 93Q45 87 49 93L43 96ZM24 126Q30 121 28 131Z', red);
    const both = arabic && english;
    const x = (w + 86) / 2;
    center(d, main, both ? 88 : 111, black, x);
    put(d, sub, 108, both ? 128 : 110, black);
    return d;
}
function jerusalem(sign) {
    const lines = [sign.name, sign.name2, sign.name3].map(value => value?.trim() ?? '').filter(Boolean);
    const cap = lines.length === 3 ? 18 : lines.length === 2 ? 23 : 30;
    const runs = lines.map(text => local(text, cap));
    const w = Math.max(225, ...runs.map(run => run.width + 65));
    const blue = '#173d69';
    const d = plate(w, 126, .45, '#d6c4a5', 2);
    for (let y = 0; y < 126; y += 21) {
        rect(d, 0, y, w, 1, 0, '#ad997d');
        for (let x = y % 42 ? 18 : 42; x < w - 1; x += 48)
            rect(d, x, y, 1, 21, 0, '#ad997d');
    }
    rect(d, 10, 9, w - 20, 108, 2, '#fcf6e6');
    frame(d, 12, blue, 2, 1);
    const step = 96 / runs.length;
    runs.forEach((run, i) => center(d, run, 15 + step * (i + .5) + cap * .42, blue));
    return d;
}
export const asia = {
    singapore, bangkok, taipei, shanghai, beijing, macau,
    mumbai, dhaka, dubai, 'dubai-zaabeel': zaabeel, jerusalem,
};
