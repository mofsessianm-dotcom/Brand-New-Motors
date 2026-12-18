// renderLogo: the one function that draws a logo, at any size, for every screen.
// Modes: 'full' (brand colours), 'mono' (one colour), 'chrome' (an embossed badge for cars).
// Pure: returns SVG markup, touches no DOM.
import { roleHex } from '../sim/logo.js';
import { OUTLINE_WIDTHS } from '../data/logo-parts.js';
import { mixHex } from '../data/palette.js';
import { SHAPE_PATHS, EMBLEM_ART, accentArt, TEXT_ARC, patternArt } from './logo-art.js';

const INK = '#0b1220';
let serial = 0;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (v) => Math.round(v * 100) / 100;

function transformOf(l) {
  return `translate(${n(l.x)} ${n(l.y)}) rotate(${n(l.r)} 50 50) translate(50 50) scale(${n(l.s)}) translate(-50 -50)`;
}

// Draws a list of pieces (filled or stroked paths) with one paint.
// `edge` ({ paint, width }) first draws an outline around every piece, behind it.
function pieces(list, paint, widthScale = 1, outlineOnly = false, edge = null) {
  const under = edge ? list.map((p) => {
    const t = p.t ? ` transform="${p.t}"` : '';
    if (p.stroke) return `<path d="${p.d}" fill="none" stroke="${edge.paint}" stroke-width="${n(p.stroke * widthScale + edge.width)}" stroke-linecap="${p.cap || 'round'}" stroke-linejoin="round"${t}/>`;
    return `<path d="${p.d}" fill="${edge.paint}" stroke="${edge.paint}" stroke-width="${n(edge.width)}" stroke-linejoin="round"${p.rule ? ` fill-rule="${p.rule}"` : ''}${t}/>`;
  }).join('') : '';
  return under + list.map((p) => {
    const t = p.t ? ` transform="${p.t}"` : '';
    if (outlineOnly && !p.stroke) return `<path d="${p.d}" fill="none" stroke="${paint}" stroke-width="2.6" stroke-linejoin="round"${t}/>`;
    if (p.stroke) {
      return `<path d="${p.d}" fill="none" stroke="${paint}" stroke-width="${n(p.stroke * (p.inset ? 1 / 0.82 : 1) * widthScale)}" stroke-linecap="${p.cap || 'round'}" stroke-linejoin="round"${p.dash ? ` stroke-dasharray="${p.dash}"` : ''}${t}/>`;
    }
    return `<path d="${p.d}" fill="${paint}"${p.rule ? ` fill-rule="${p.rule}"` : ''}${t}/>`;
  }).join('');
}

// Lettering styles for text layers (f): the wide display face, the bold body face, or a serif.
const FONTS = {
  wide: 'font-family="var(--font-display, system-ui, sans-serif)" font-weight="900" letter-spacing="1.5"',
  bold: 'font-family="var(--font-body, system-ui, sans-serif)" font-weight="800" letter-spacing="1"',
  serif: 'font-family="Georgia, \'Times New Roman\', serif" font-weight="700" letter-spacing="1.2"',
};

function textMarkup(layer, paint, id) {
  const font = FONTS[layer.f] || FONTS.wide;
  const content = esc(layer.text);
  if (layer.path === 'straight') {
    return `<text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="17" ${font} fill="${paint}">${content}</text>`;
  }
  return `<path id="${id}" d="${TEXT_ARC[layer.path] || TEXT_ARC.arc}" fill="none"/>`
    + `<text font-size="13" ${font} fill="${paint}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${content}</textPath></text>`;
}

function letterMarkup(art, paint, edge) {
  const stroke = edge ? ` stroke="${edge.paint}" stroke-width="${n(edge.width)}" stroke-linejoin="round" paint-order="stroke"` : '';
  return `<text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-size="56" font-family="var(--font-display, system-ui, sans-serif)" font-weight="900" fill="${paint}"${stroke}>${esc(art.slice(7))}</text>`;
}

function layerBody(layer, paint, shapeId, id, outlineOnly = false, edge = null) {
  if (layer.kind === 'text') return textMarkup(layer, paint, id);
  if (layer.kind === 'emblem') return layer.art.startsWith('letter_') ? letterMarkup(layer.art, paint, edge) : pieces(EMBLEM_ART[layer.art] || EMBLEM_ART.bolt, paint, 1, false, edge);
  if (layer.kind === 'accent') return pieces(accentArt(layer.art, shapeId), paint, 1, outlineOnly);
  return '';
}

/**
 * @param logo     { layers: [...] } as stored in the save
 * @param options  mode: 'full' | 'mono' | 'chrome'
 *                 colours: the two brand colours as hex, for 'full'
 *                 colour: the single colour, for 'mono'
 *                 size: optional width and height attribute (any CSS length); omit to fill the container
 *                 interactive: adds data-layer to each layer, for the logo maker
 */
export function renderLogo(logo, { mode = 'full', colours = ['#f76b15', '#f4f6fa'], colour = '#ffffff', size, interactive = false, title } = {}) {
  serial += 1;
  const uid = `lg${serial}`;
  const shapeLayer = logo.layers.find((l) => l.kind === 'shape');
  const shapeId = shapeLayer ? shapeLayer.art : 'circle';
  const shapeIndex = logo.layers.indexOf(shapeLayer);
  const finish = logo.finish || 'flat';
  let defs = '';
  if (mode === 'chrome') {
    defs = `<defs>
      <linearGradient id="${uid}a" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
        <stop offset="0" stop-color="#fbfcfe"/><stop offset=".42" stop-color="#b4bdcb"/><stop offset=".5" stop-color="#68738a"/><stop offset=".6" stop-color="#9aa5b8"/><stop offset="1" stop-color="#e6ebf3"/>
      </linearGradient>
      <linearGradient id="${uid}b" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="90">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#d3d9e4"/><stop offset="1" stop-color="#7f8a9e"/>
      </linearGradient></defs>`;
  }

  const body = logo.layers.map((layer, i) => {
    const attrs = `transform="${transformOf(layer)}"${interactive ? ` data-layer="${i}"` : ''}`;
    const id = `${uid}t${i}`;
    if (layer.kind === 'shape') {
      const d = SHAPE_PATHS[layer.art] || SHAPE_PATHS.circle;
      const w = (v) => n(v / layer.s);
      if (mode === 'mono') return `<g ${attrs}><path d="${d}" fill="none" stroke="${colour}" stroke-width="${w(5)}" stroke-linejoin="round"/></g>`;
      if (mode === 'chrome') {
        return `<g ${attrs}><path d="${d}" fill="#1b2130" stroke="#1b2130" stroke-width="${w(6)}" stroke-linejoin="round"/>`
          + `<path d="${d}" fill="url(#${uid}a)"/><path d="${d}" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="${w(1.4)}" stroke-linejoin="round" transform="translate(50 50) scale(.93) translate(-50 -50)"/></g>`;
      }
      // Full colour: an outline (none to thick), the fill (lit like metal for the metal finish),
      // and a pattern in a second colour clipped to the shape.
      const fillHex = roleHex(layer.c, colours);
      const ow = OUTLINE_WIDTHS[layer.o ?? 2];
      const oc = layer.oc ? roleHex(layer.oc, colours) : (finish === 'enamel' ? '#d9dde3' : INK);
      let fillPaint = fillHex;
      if (finish === 'metal') {
        defs += `<linearGradient id="${uid}m${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mixHex(fillHex, '#ffffff', 0.4)}"/><stop offset=".5" stop-color="${fillHex}"/><stop offset=".52" stop-color="${mixHex(fillHex, '#000000', 0.18)}"/><stop offset="1" stop-color="${mixHex(fillHex, '#ffffff', 0.12)}"/></linearGradient>`;
        fillPaint = `url(#${uid}m${i})`;
      }
      const pat = layer.p && layer.p !== 'none' ? patternArt(layer.p) : '';
      if (pat) defs += `<clipPath id="${uid}c${i}"><path d="${d}"/></clipPath>`;
      return `<g ${attrs}>${ow ? `<path d="${d}" fill="${oc}" stroke="${oc}" stroke-width="${w(ow)}" stroke-linejoin="round"/>` : ''}`
        + `<path d="${d}" fill="${fillPaint}"/>`
        + (pat ? `<g clip-path="url(#${uid}c${i})"><path d="${pat}" fill="${roleHex(layer.pc || 'b2', colours)}" fill-rule="evenodd"/></g>` : '')
        + '</g>';
    }
    // In one colour, anything behind the badge shape is drawn as an outline so the shape stays readable.
    if (mode === 'mono') return `<g ${attrs}>${layerBody(layer, colour, shapeId, id, i < shapeIndex)}</g>`;
    if (mode === 'chrome') {
      return `<g ${attrs}><g transform="translate(.9 1.2)" opacity=".6">${layerBody(layer, '#20283a', shapeId, `${id}s`)}</g>`
        + `<g transform="translate(-.6 -.7)" opacity=".85">${layerBody(layer, '#ffffff', shapeId, `${id}h`)}</g>`
        + `${layerBody(layer, `url(#${uid}b)`, shapeId, id)}</g>`;
    }
    const edge = layer.kind === 'emblem' && layer.o ? { paint: roleHex(layer.oc || 'dark', colours), width: OUTLINE_WIDTHS[layer.o] } : null;
    return `<g ${attrs}>${layerBody(layer, roleHex(layer.c, colours), shapeId, id, false, edge)}</g>`;
  }).join('');

  // The badge's finish, over everything, inside the shape: a domed gloss, a metal bevel, or enamel with a silver rim.
  let gloss = '';
  if (mode === 'full' && finish !== 'flat' && shapeLayer) {
    const d = SHAPE_PATHS[shapeLayer.art] || SHAPE_PATHS.circle;
    defs += `<clipPath id="${uid}f"><path d="${d}"/></clipPath>`
      + `<linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${finish === 'metal' ? 0.28 : 0.42}"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>`;
    const inner = 'transform="translate(50 50) scale(.93) translate(-50 -50)"';
    gloss = `<g transform="${transformOf(shapeLayer)}" pointer-events="none"><g clip-path="url(#${uid}f)"><rect x="-5" y="-5" width="110" height="110" fill="url(#${uid}g)"/>`
      + (finish !== 'metal' ? '<path d="M8 40C26 16 74 16 92 40C74 30 26 30 8 40Z" fill="#fff" fill-opacity=".22"/>' : '')
      + '</g>'
      + (finish === 'metal' ? `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${n(1.3 / shapeLayer.s)}" stroke-linejoin="round" ${inner}/>` : '')
      + (finish === 'enamel' ? `<path d="${d}" fill="none" stroke="#d9dde3" stroke-width="${n(2.2 / shapeLayer.s)}" stroke-linejoin="round" ${inner}/>` : '')
      + '</g>';
  }

  const dims = size ? ` width="${size}" height="${size}"` : '';
  const label = title ? ` role="img" aria-label="${esc(title)}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 104 104"${dims}${label} class="logo logo-${mode}"><defs>${defs.replace(/^<defs>|<\/defs>$/g, '')}</defs>${body}${gloss}</svg>`;
}
