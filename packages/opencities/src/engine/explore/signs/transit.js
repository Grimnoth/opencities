import { coverage, load } from './fonts.js';
const tube = { family: 'SMS Daikonic Transit Sans', weight: 600, file: 'DaikonicTransitSans-VF.woff2' };
const song = { family: 'SMS MetroSong TC', weight: 600, file: 'MetroSongTC-Medium.woff2' };
const helvetica = 'Helvetica, "Helvetica Neue", Arial, sans-serif';
export function transitFont(system, text) {
    switch (system) {
        case 'nyc':
        case 'bart':
        case 'chicago':
        case 'sao-paulo':
            return { family: helvetica, weight: 700, fonts: [] };
        case 'washington':
            return { family: `"Helvetica Now", ${helvetica}`, weight: 500, fonts: [] };
        case 'tube':
            return { family: `"${tube.family}", sans-serif`, weight: tube.weight, fonts: [tube] };
        case 'tokyo-metro':
        case 'toei':
            return { family: '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif', weight: 700, fonts: [] };
        case 'mtr': {
            const fonts = /\p{Script=Han}/u.test(text) ? [song] : [];
            const chinese = fonts.length ? `"${song.family}", "Noto Serif TC", ` : '';
            return { family: `"Source Sans 3", ${chinese}sans-serif`, weight: song.weight, fonts };
        }
        case 'mrt':
        case 'bangkok':
        case 'metro':
        case 'muni':
        case 'vta':
        case 'skyline':
        case 'mexico-city':
        case 'stockholm':
        case 'prague': {
            const face = system === 'metro' || system === 'mrt' ? 'Barlow Condensed'
                : system === 'stockholm' || system === 'prague' ? 'Overpass' : 'Barlow';
            const { fonts } = coverage(text.normalize('NFC'), face);
            const local = system === 'mrt' ? '"Noto Sans CJK SC", "Noto Sans Tamil", '
                : system === 'bangkok' ? '"Noto Sans Thai", ' : '';
            return { family: fonts.map(f => `"${f.family}", `).join('') + local + 'sans-serif', weight: 600, fonts };
        }
        default: throw new RangeError(`Unknown transit system: ${system}`);
    }
}
export async function loadTransitFonts(system, text, options) {
    const face = transitFont(system, text);
    await load(face.fonts, options);
    return face;
}
