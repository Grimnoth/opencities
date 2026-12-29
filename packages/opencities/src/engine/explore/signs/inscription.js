import { center, path } from './drawing.js';
import { label } from './fonts.js';
// Barcelona plaque capitals. Widths and pen paths use a 20-unit cap height.
const letters = {
    A: [18, 'M1 20L9 1L17 20M4 13H14'],
    B: [15, 'M2 19V1H8C15 1 15 10 8 10H2M8 10C16 10 16 19 8 19H2Z'],
    C: [17, 'M16 4C11 -2 1 1 1 10S11 22 16 16'],
    D: [18, 'M2 1H7C20 1 20 19 7 19H2Z'],
    E: [14, 'M14 1H2V19H14M2 10H12'],
    F: [14, 'M14 1H2V20M2 10H12'],
    G: [19, 'M17 4C11 -2 1 1 1 10S11 21 17 17V11H11'],
    H: [18, 'M2 0V20M16 0V20M2 10H16'],
    I: [4, 'M2 0V20'],
    J: [11, 'M9 0V14Q9 22 1 18'],
    K: [16, 'M2 0V20M15 1L2 12M7 8L16 20'],
    L: [14, 'M2 0V19H14'],
    M: [22, 'M1 20L3 1L11 18L19 1L21 20'],
    N: [18, 'M2 20V1L16 19V0'],
    O: [20, 'M10 1A9 9 0 1 0 10 19A9 9 0 1 0 10 1Z'],
    P: [15, 'M2 20V1H8C16 1 16 11 8 11H2'],
    Q: [20, 'M10 1A9 9 0 1 0 10 19A9 9 0 1 0 10 1ZM12 14L20 22'],
    R: [16, 'M2 20V1H8C16 1 16 11 8 11H2M8 11L16 20'],
    S: [14, 'M13 4C10 -1 2 0 2 5C2 11 13 9 13 15C13 20 5 21 1 17'],
    T: [17, 'M0 1H17M8.5 1V20'],
    U: [18, 'M2 0V12C2 22 16 22 16 12V0'],
    V: [18, 'M1 0L9 19L17 0'],
    W: [26, 'M1 0L7 19L13 2L19 19L25 0'],
    X: [17, 'M1 0L16 20M16 0L1 20'],
    Y: [18, 'M1 0L9 11L17 0M9 11V20'],
    Z: [16, 'M1 1H15L1 19H16'],
    ' ': [7, ''], "'": [4, 'M3 0L1 6'], '-': [9, 'M0 11H9'], '·': [3, 'M1 9V12'],
};
const accents = {
    '\u0327': 'M1 19L-1 22Q4 25 -3 26',
    '\u0300': 'M-4 -6L2 -2', '\u0301': 'M4 -6L-2 -2',
    '\u0308': 'M-3 -6V-3M3 -6V-3', '\u0303': 'M-5 -3Q-3 -6 0 -4T5 -5',
};
// The Athens enamel alphabet uses wide spacing and squared bowls.
const enamel = { ...letters };
for (const [i, ch] of Array.from('ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ').entries())
    enamel[ch] = letters['ABEZHIKMNOPTYX'[i]];
Object.assign(enamel, {
    Γ: [16, 'M2 20V2H16'], Δ: [20, 'M2 18L10 2L18 18Z'],
    Θ: [20, letters.O[1] + 'M5 10H15'], Λ: [19, 'M1 20L9.5 2L18 20'],
    Ξ: [17, 'M0 2H17M2 10H15M0 18H17'], Π: [18, 'M2 20V2H16V20'],
    Σ: [18, 'M17 2H3L11 10L3 18H17'], Φ: [20, 'M10 0V20M10 4A8 6 0 1 0 10 16A8 6 0 1 0 10 4Z'],
    Ψ: [20, 'M2 1V5Q2 12 10 12T18 5V1M10 0V20'], Ω: [20, 'M0 18H7C-4 12 1 2 10 2S24 12 13 18H20'],
    Ρ: [18, 'M2 20V2H11C18 2 18 12 11 12H5'],
    Μ: [20, 'M2 20V2L10 15L18 2V20'],
    Ε: [18, 'M18 2H2V18H18M2 10H15'],
    Υ: [18, 'M1 1L9 13L17 1M9 13V20'],
});
for (const [i, ch] of Array.from('PMEY').entries())
    enamel[ch] = enamel['ΡΜΕΥ'[i]];
export function inscription(d, text, baseline, height, room, color = '#2d3040', athens = false) {
    if (!text)
        return;
    const alphabet = athens ? enamel : letters;
    const glyphs = Array.from(text.replaceAll('’', "'"), ch => ch.normalize('NFD'));
    if (glyphs.some(([ch, mark]) => !alphabet[ch] || (mark && !accents[mark]))) {
        const run = label(text, 'Overpass', height, .08);
        center(d, label(text, 'Overpass', height * Math.min(1, room / run.width), .08), baseline, color);
        return;
    }
    const gap = athens ? 8 : 4;
    const width = glyphs.reduce((sum, [ch]) => sum + alphabet[ch][0] + gap, -gap);
    const scale = Math.min(height / 20, room / width);
    let x = (d.width - width * scale) / 2;
    const y = baseline - 20 * scale;
    for (const [ch, mark] of glyphs) {
        const [w, body] = alphabet[ch];
        if (body)
            path(d, body, color, athens ? 3.5 : 2.15, x, y, scale);
        if (mark)
            path(d, accents[mark], color, 1.7, x + scale * w / 2, y, scale);
        x += (w + gap) * scale;
    }
}
