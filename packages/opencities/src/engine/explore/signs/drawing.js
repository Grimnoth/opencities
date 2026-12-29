import { requireFonts, setFont } from './fonts.js';
export function drawing(width, plateHeight, metres, top = 0, foot = 0) {
    return {
        width, height: top + plateHeight + foot, unit: metres / plateHeight,
        plate: { x: 0, y: top, width, height: plateHeight },
        outline: [], items: [],
    };
}
export function plate(width, height, metres, color, radius = 3) {
    const d = drawing(width, height, metres);
    panel(d, color, radius);
    return d;
}
export function frame(d, inset, color, stroke, radius = 0) {
    rect(d, inset, inset, d.width - 2 * inset, d.height - 2 * inset, radius, color, stroke);
}
export function center(d, run, baseline, color = '#fff', x = d.width / 2) {
    if (!run.width)
        return;
    // Center local faces by their rendered advances, which vary by device.
    d.items.push({ ...run, x: x + run.spacing * run.scale / 2, y: baseline - (run.rise ?? 0), color, centered: true });
}
export function rect(d, x, y, width, height, radius, color, stroke = 0) {
    d.items.push({ kind: 'rect', x, y, width, height, radius, color, stroke });
}
export function panel(d, color, radius = 0, box = d.plate) {
    const { x, y, width, height } = box;
    rect(d, x, y, width, height, radius, color);
    const points = [];
    const corners = [[x + width - radius, y + radius], [x + width - radius, y + height - radius],
        [x + radius, y + height - radius], [x + radius, y + radius]];
    corners.forEach(([cx, cy], i) => {
        for (let j = 0; j <= (radius ? 4 : 0); j++) {
            const a = (i - 1 + j / 4) * Math.PI / 2;
            points.push([cx + radius * Math.cos(a), cy + radius * Math.sin(a)]);
        }
    });
    d.outline.push(points);
}
export function path(d, data, color, stroke = 0, x = 0, y = 0, scale = 1, clip) {
    d.items.push({ kind: 'path', d: data, color, stroke, x, y, scale, clip });
}
const num = (n) => +n.toFixed(5);
export function polygon(d, points, color, metal = false) {
    if (metal)
        d.outline.push(points);
    path(d, 'M' + points.map(([x, y]) => `${num(x)},${num(y)}`).join(' ') + 'Z', color);
}
export function put(d, run, x, baseline, color = '#fff', align = 'left') {
    if (!run.width)
        return;
    x -= align === 'right' ? run.width : align === 'center' ? run.width / 2 : 0;
    if (run.kind === 'text') {
        d.items.push({ ...run, x: x + run.overhang * run.scale, y: baseline - ('rise' in run ? run.rise : 0), color });
        return;
    }
    const { cap, stroke } = run;
    for (const g of run.glyphs) {
        if (!g.d)
            continue;
        const left = x + g.x * cap;
        path(d, g.d, color, stroke, left, baseline - cap, cap, { x: 0, y: g.top, width: g.w, height: g.bottom - g.top });
        if (g.accent)
            path(d, g.accent, color, stroke * .65, left, baseline - cap, cap);
    }
}
export function needed(d) {
    return [...new Set(d.items.flatMap(item => item.kind === 'text' ? item.fonts : []))];
}
export function dimensions(d) {
    const m = (v) => v * d.unit;
    const { x, y, width, height } = d.plate;
    return {
        width: m(d.width), height: m(d.height),
        plate: { x: m(x), y: m(y), width: m(width), height: m(height) },
        outline: d.outline.map(points => points.map(([x, y]) => [m(x), m(y)])),
    };
}
export function paint(ctx, d, size) {
    const target = typeof size === 'number' ? { scale: size } : size;
    const w = 'scale' in target ? target.scale * d.unit * d.width : target.width;
    const h = 'scale' in target ? target.scale * d.unit * d.height : target.height;
    if (!Number.isFinite(w + h) || w <= 0 || h <= 0)
        throw new RangeError('Expected positive drawing dimensions');
    const fonts = needed(d);
    if (fonts.length)
        requireFonts(fonts, 'ownerDocument' in ctx.canvas ? ctx.canvas.ownerDocument.fonts : undefined);
    const zoom = Math.min(w / d.width, h / d.height);
    ctx.save();
    try {
        ctx.translate((w - d.width * zoom) / 2, (h - d.height * zoom) / 2);
        ctx.scale(zoom, zoom);
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.miterLimit = 16;
        ctx.setLineDash([]);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        for (const item of d.items) {
            ctx.save();
            try {
                ctx.fillStyle = ctx.strokeStyle = item.color;
                if (item.kind === 'text') {
                    ctx.translate(item.x, item.y);
                    ctx.scale(item.scale, item.scale);
                    setFont(ctx, item);
                    if (item.centered)
                        ctx.textAlign = 'center';
                    ctx.fillText(item.value, 0, 0);
                    continue;
                }
                const shape = new Path2D(item.kind === 'path' ? item.d : '');
                if (item.kind === 'rect') {
                    shape.roundRect(item.x, item.y, item.width, item.height, item.radius);
                }
                else {
                    ctx.translate(item.x, item.y);
                    ctx.scale(item.scale, item.scale);
                    if (item.clip) {
                        const { x, y, width, height } = item.clip;
                        const clip = new Path2D();
                        clip.rect(x, y, width, height);
                        ctx.clip(clip);
                    }
                }
                if (item.stroke) {
                    ctx.lineWidth = item.stroke;
                    ctx.stroke(shape);
                }
                else
                    ctx.fill(shape);
            }
            finally {
                ctx.restore();
            }
        }
    }
    finally {
        ctx.restore();
    }
}
function escape(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}
const bounds = (b) => `x="${num(b.x)}" y="${num(b.y)}" width="${num(b.width)}" height="${num(b.height)}"`;
function svgItem(i) {
    if (i.kind === 'text') {
        const direction = i.direction === 'rtl' ? ' direction="rtl"' : i.device ? ' direction="ltr"' : '';
        const anchor = i.centered ? ' text-anchor="middle"' : i.direction === 'rtl' ? ' text-anchor="end"' : '';
        return `<text transform="translate(${num(i.x)} ${num(i.y)}) scale(${i.scale})" fill="${i.color}" font-family="${escape(i.family)}" font-size="${num(i.size)}" font-weight="${i.weight}" letter-spacing="${num(i.spacing)}" font-kerning="${i.device ? 'normal' : 'none'}"${direction}${anchor} text-rendering="geometricPrecision" xml:space="preserve">${escape(i.value)}</text>`;
    }
    const paint = i.stroke ? `fill="none" stroke="${i.color}" stroke-width="${i.stroke}"` : `fill="${i.color}"`;
    if (i.kind === 'rect')
        return `<rect ${bounds(i)} rx="${i.radius}" ${paint}/>`;
    let shape = `<path d="${i.d}" ${paint}/>`;
    if (i.clip) {
        const { x, y, width, height } = i.clip;
        shape = `<svg ${bounds(i.clip)} viewBox="${[x, y, width, height].map(num).join(' ')}" overflow="hidden">${shape}</svg>`;
    }
    return `<g transform="translate(${num(i.x)} ${num(i.y)}) scale(${i.scale})">${shape}</g>`;
}
export function svg(d) {
    const w = num(d.width), h = num(d.height);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-miterlimit="16">${d.items.map(svgItem).join('')}</svg>`;
}
