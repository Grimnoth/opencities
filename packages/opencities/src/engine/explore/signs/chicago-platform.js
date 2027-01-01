import { transitFont } from './transit.js';
// CTA's screen hex values (not the separate decimal RGB column).
const routeColors = new Map([
    ['red', '#c60c30'], ['blue', '#00a1de'], ['brown', '#62361b'], ['green', '#009b3a'],
    ['orange', '#f9461c'], ['purple', '#522398'], ['pink', '#e27ea6'], ['yellow', '#f9e300'],
]);
/** Horizontal platform nameplate. Supply the lines at this platform in top-to-bottom order. */
export function drawChicagoPlatform(ctx, name, lines, width, height) {
    if (!name.trim())
        throw new RangeError('A station name is required');
    if (!Number.isFinite(width + height) || width <= 0 || height <= 0)
        throw new RangeError('Expected positive drawing dimensions');
    const colors = new Set(lines.map(line => {
        const color = routeColors.get(line.trim().toLowerCase());
        if (!color)
            throw new RangeError(`Unknown Chicago line: ${line}`);
        return color;
    }));
    const tab = colors.size ? Math.min(height * 1.25, width * .16) : 0;
    ctx.save();
    try {
        ctx.fillStyle = '#565a5c';
        ctx.fillRect(0, 0, width, height);
        if (colors.size) {
            const gap = height / 24;
            const step = (height + gap) / colors.size;
            for (const x of [0, width - tab]) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(x, 0, tab, height);
                let y = 0;
                for (const color of colors) {
                    ctx.fillStyle = color;
                    ctx.fillRect(x, y, tab, step - gap);
                    y += step;
                }
            }
        }
        const { family, weight } = transitFont('chicago', name);
        const size = height * .72;
        const room = width - 2 * (tab + Math.min(height * .2, width * .04));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'ltr';
        ctx.letterSpacing = '0px';
        ctx.wordSpacing = '0px';
        ctx.font = `${weight} ${size}px ${family}`;
        const measured = ctx.measureText(name).width;
        if (measured > room)
            ctx.font = `${weight} ${size * room / measured}px ${family}`;
        ctx.fillStyle = '#fff';
        ctx.fillText(name, width / 2, height / 2);
    }
    finally {
        ctx.restore();
    }
}
