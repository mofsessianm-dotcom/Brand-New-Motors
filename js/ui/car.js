// renderCar: the one function that draws a car, at any size, for every screen.
// The car is a side view built from the design's shape numbers. Pure: returns SVG markup, no DOM.
import { bodyById, shapeValues } from '../data/bodies.js';
import { CAR_PAINTS, DEFAULT_STYLE, stylingAllowed } from '../data/styling.js';
import { mixHex, luminance } from '../data/palette.js';
import { renderLogo } from './logo.js';

const INK = '#0b1220';
const S = 100;            // drawing units per metre
const FRAME_W = 6.1;      // fixed frame, metres, so cars keep their relative size
const FRAME_TOP = 2.3;
const FRAME_BELOW = 0.42;
let serial = 0;

const n = (v) => Math.round(v * 10) / 10;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Geometry: every measurement the drawing and the tests need, in metres ----------
export function carGeometry(design) {
  const body = bodyById(design.body);
  const v = shapeValues(design);
  const L = v.length;
  const H = v.height;
  const c = v.clearance;
  const rw = v.wheel / 2;
  const wb = clamp(v.wheelbase, rw * 2 + 0.5, L - 2 * (rw + 0.17));
  const fo = clamp((L - wb) * body.frontShare, rw + 0.15, L - wb - (rw + 0.15));
  const xf = L - fo;
  const xr = xf - wb;
  const yBelt = c + (H - c) * body.belt;
  const style = body.style;

  const bonnetLen = v.bonnet * L;
  const xCowl = L - bonnetLen;
  const yCowl = yBelt + 0.03;
  const yNose = yCowl - v.slope * (yCowl - c) * 0.36 - 0.02;
  const xNose = L - 0.05 - v.slope * 0.07;

  // Windscreen
  const screenH = H - 0.02 - yCowl;
  const xWT = xCowl - screenH * (0.3 + v.rake * 1.15);
  const yWT = H - 0.02;

  // Rear of the cabin
  const k = L / 4.4;
  let xRS; let yRS; let xRR; let yRR; let xCab = null; let deckY = null;
  if (style === 'pickup') {
    const cabLen = 0.95 + v.tail * 0.85;
    xCab = Math.max(xr + 0.1, xWT - cabLen);
    yRR = H - 0.03 - v.roof * 0.1;
    xRR = xCab + 0.07;
    xRS = xCab; yRS = yBelt + 0.05;
    deckY = yBelt + 0.05;
  } else if (style === 'sedan') {
    yRS = yBelt + 0.03;
    xRS = (0.5 + v.tail * 0.62) * k;
    yRR = H - 0.03 - v.roof * (H - yBelt) * 0.3;
    xRR = xRS + (yRR - yRS) * (1.0 + v.roof * 0.9);
    deckY = yRS;
  } else if (style === 'convertible') {
    yRS = yBelt + 0.02;
    xRS = (0.75 + v.tail * 0.45) * k;       // where the rear deck meets the cockpit
    yRR = yRS; xRR = xRS;
    deckY = yRS;
  } else {
    yRS = yBelt + 0.03;
    xRS = (0.1 + v.tail * 0.2) * k;
    yRR = H - 0.03 - v.roof * (H - yBelt) * 0.42;
    xRR = xRS + (yRR - yRS) * (0.1 + v.tail * 1.5);
  }
  if (style !== 'convertible' && style !== 'pickup') xRR = Math.min(xRR, xWT - 0.6);
  const roofPeakX = lerp(xWT, xRR, 0.3);

  return { body, v, L, H, c, rw, wb, xf, xr, yBelt, style, xCowl, yCowl, xNose, yNose, xWT, yWT, xRS, yRS, xRR, yRR, xCab, deckY, roofPeakX, k };
}

// Problems that would make a drawing look broken. An empty list means the shape is sound.
export function geometryProblems(g) {
  const p = [];
  const all = [g.L, g.H, g.c, g.rw, g.wb, g.xf, g.xr, g.yBelt, g.xCowl, g.yCowl, g.xNose, g.yNose, g.xWT, g.yWT, g.xRS, g.yRS, g.xRR, g.yRR];
  if (!all.every(Number.isFinite)) return ['not a number'];
  if (g.xr - g.rw < 0.12) p.push('rear wheel past the tail');
  if (g.xf + g.rw > g.L - 0.12) p.push('front wheel past the nose');
  if (g.xf - g.xr < g.rw * 2 + 0.4) p.push('wheels too close');
  if (!(g.yBelt > g.c + 0.3 && g.yBelt < g.H - 0.12)) p.push('belt line');
  if (!(g.yNose > g.c + 0.3)) p.push('nose too thin');
  if (!(g.xWT < g.xCowl - 0.05)) p.push('windscreen leans forward');
  if (g.style !== 'convertible' && !(g.xRR < g.xWT - 0.3)) p.push('no roof');
  if (!(g.xRS > 0.02 && g.xRS < g.xCowl - 0.8)) p.push('rear of cabin');
  if (g.style === 'hatch' || g.style === 'van' || g.style === 'sedan') { if (g.xRR < g.xRS - 0.01) p.push('rear screen leans back'); }
  if (g.rw * 2 + 0.03 > g.yBelt + 0.12) p.push('wheel taller than the body side');
  return p;
}

// ---------- Drawing helpers ----------
const X = (x) => n(x * S);
const Y = (y) => n(-y * S);

// A closed path through points [x, y, radius] with rounded corners. Metres in, drawing units out.
function rounded(points) {
  const m = points.length;
  let d = '';
  for (let i = 0; i < m; i += 1) {
    const [x, y, r = 0] = points[i];
    const [px, py] = points[(i - 1 + m) % m];
    const [qx, qy] = points[(i + 1) % m];
    const d1 = Math.hypot(x - px, y - py) || 1;
    const d2 = Math.hypot(qx - x, qy - y) || 1;
    const rr = Math.max(0, Math.min(r, d1 * 0.48, d2 * 0.48));
    const ax = x + ((px - x) / d1) * rr; const ay = y + ((py - y) / d1) * rr;
    const bx = x + ((qx - x) / d2) * rr; const by = y + ((qy - y) / d2) * rr;
    d += `${i ? 'L' : 'M'}${X(ax)} ${Y(ay)}Q${X(x)} ${Y(y)} ${X(bx)} ${Y(by)}`;
  }
  return `${d}Z`;
}

const circle = (cx, cy, r, attrs) => `<circle cx="${X(cx)}" cy="${Y(cy)}" r="${n(r * S)}" ${attrs}/>`;
const rect = (x, y, w, h, rx, attrs) => `<rect x="${X(x)}" y="${Y(y + h)}" width="${n(w * S)}" height="${n(h * S)}" rx="${n(rx * S)}" ${attrs}/>`;
const line = (pts, attrs) => `<path d="M${pts.map((p) => `${X(p[0])} ${Y(p[1])}`).join('L')}" fill="none" ${attrs}/>`;
const stroke = (w, colour = INK) => `stroke="${colour}" stroke-width="${n(w * S)}" stroke-linejoin="round" stroke-linecap="round"`;

// The body outline, clockwise from the rear bumper.
function outline(g) {
  const { L, c, H, xCowl, yCowl, xNose, yNose, xWT, yWT, xRS, yRS, xRR, yRR, style, roofPeakX, yBelt } = g;
  const rear = [[0.09, c, 0.05], [0.02, c + 0.2, 0.09]];
  const front = [[xCowl, yCowl, 0.1], [xNose, yNose, 0.11 + g.v.slope * 0.06], [L, lerp(c, yNose, 0.45), 0.12], [L - 0.07, c, 0.06]];
  let top;
  if (style === 'pickup') {
    top = [[0.03, g.deckY, 0.05], [xRS, g.deckY, 0.02], [xRR, yRR, 0.1], [roofPeakX, H, 0.5], [xWT, yWT, 0.16]];
  } else if (style === 'sedan') {
    top = [[0.03, g.deckY - 0.03, 0.1], [xRS, yRS, 0.1], [xRR, yRR, 0.3], [roofPeakX, H, 0.6], [xWT, yWT, 0.2]];
  } else if (style === 'convertible') {
    const xDoor = xCowl - 0.28;
    top = [[0.03, g.deckY - 0.04, 0.1], [xRS, yRS + 0.04, 0.25], [xRS + 0.18, yBelt - 0.05, 0.12], [xDoor, yBelt - 0.05, 0.12]];
  } else {
    const roofR = 0.12 + g.v.tail * 0.3;
    top = [[0.03 + g.v.tail * 0.03, yRS - 0.06, 0.08], [xRS, yRS, 0.08], [xRR, yRR, roofR], [roofPeakX, H, 0.6], [xWT, yWT, 0.2]];
  }
  return rounded([...rear, ...top, ...front]);
}

// Windows, as lists of points. Each window is drawn as glass with a thin frame.
function windows(g) {
  const { xCowl, yCowl, xWT, yWT, xRS, yRS, xRR, yRR, yBelt, H, style, body, roofPeakX } = g;
  const sill = yBelt + 0.05;
  const top = 0.085;
  // Front edge: a line parallel to the windscreen, set in by the pillar.
  const fx = (y) => lerp(xCowl, xWT, (y - yCowl) / (yWT - yCowl)) - 0.09;
  const front = [[fx(sill), sill, 0.03], [fx(yWT - top), yWT - top, 0.07]];
  if (style === 'convertible') return [];
  if (style === 'pickup') {
    const back = xRR + 0.08;
    const mid = [roofPeakX, H - top, 0.2];
    const glass = [[...front[0]], [...front[1]], mid, [back, yRR - top, 0.06], [back - 0.02, sill, 0.03]];
    return splitWindows(glass, g, g.v.tail > 0.5 ? 2 : 1);
  }
  const rx = (y) => lerp(xRS, xRR, (y - yRS) / Math.max(0.05, yRR - yRS)) + 0.1 + (style === 'sedan' ? 0.02 : 0);
  let glass;
  if (style === 'van') {
    const back = Math.min(fx(yWT - top) - 0.3, fx(sill) - 0.95);
    glass = [[...front[0]], [...front[1]], [back, H - top - 0.01, 0.05], [back, sill, 0.05]];
    return [glass];
  }
  if (body.midEngine) {
    // Cab-forward: a short canopy, with the engine cover behind it.
    return [[[...front[0]], [...front[1]], [roofPeakX, H - top, 0.25], [roofPeakX - 0.5, H - top - 0.04, 0.08], [roofPeakX - 0.95, sill, 0.04]]];
  }
  const rearTopY = Math.max(sill + 0.12, yRR - top);
  glass = [[...front[0]], [...front[1]], [roofPeakX, H - top, 0.3], [Math.max(rx(rearTopY), xRR + 0.05), rearTopY, 0.09], [rx(sill), sill, 0.04]];
  return splitWindows(glass, g, body.doors === 4 ? 2 : 1);
}

// One piece of glass is returned whole; pillars are painted over it afterwards.
function splitWindows(glass) { return [glass]; }

// Where the doors and pillars sit. The first pillar is the back edge of the front door.
function pillarXs(g) {
  const { xCowl, xRS, style, body, xRR, xr, rw } = g;
  const front = xCowl - 0.12;
  if (style === 'van' || style === 'convertible') return [];
  if (body.midEngine) return [g.roofPeakX - 0.15];
  if (style === 'pickup') {
    const back = xRR + 0.08;
    return g.v.tail > 0.5 ? [lerp(front, back, 0.5)] : [];
  }
  const glassBack = Math.max(xRS + 0.2, lerp(xRS, xRR, 0.5) + 0.1);
  if (body.doors === 4) {
    const b = lerp(front, glassBack, 0.5);
    const cPillar = Math.max(xr + rw * 0.2, b - (front - b) * 0.9);
    return cPillar - glassBack > 0.22 ? [b, cPillar] : [b];
  }
  return [Math.max(lerp(front, glassBack, 0.45), front - 1.15)];
}

// ---------- Paint ----------
function paintHex(id, brand) {
  if (id === 'brand1') return brand[0];
  if (id === 'brand2') return brand[1];
  const p = CAR_PAINTS.find((c) => c.id === id);
  return p && p.hex ? p.hex : brand[0];
}

// ---------- Wheels: ten designs ----------
function wheel(cx, cy, r, designId, uid) {
  const rimR = r * (designId === 'offroad' ? 0.6 : designId === 'steel' ? 0.64 : 0.7);
  const tx = `transform="translate(${X(cx)} ${Y(cy)})"`;
  const R = rimR * S;
  const alloy = '#d5dae3';
  const dark = '#3b4252';
  const spokes = (count, shape, fill = alloy) => Array.from({ length: count }, (_, i) => `<path d="${shape}" fill="${fill}" stroke="${INK}" stroke-width="${n(R * 0.06)}" stroke-linejoin="round" transform="rotate(${n((360 / count) * i)})"/>`).join('');
  const bar = (w0, w1, r0 = 0.12, r1 = 0.96) => `M${n(-R * w0)} ${n(-R * r0)}L${n(-R * w1)} ${n(-R * r1)}L${n(R * w1)} ${n(-R * r1)}L${n(R * w0)} ${n(-R * r0)}Z`;
  let face = '';
  const well = `<circle r="${n(R)}" fill="#20242f" stroke="${INK}" stroke-width="${n(R * 0.09)}"/>`;
  const ring = (rr, colour, w) => `<circle r="${n(R * rr)}" fill="none" stroke="${colour}" stroke-width="${n(R * w)}"/>`;
  const hub = (rr = 0.2, fill = alloy) => `<circle r="${n(R * rr)}" fill="${fill}" stroke="${INK}" stroke-width="${n(R * 0.06)}"/>`;
  switch (designId) {
    case 'steel':
      face = `<circle r="${n(R * 0.94)}" fill="#8d95a6" stroke="${INK}" stroke-width="${n(R * 0.07)}"/>`
        + Array.from({ length: 8 }, (_, i) => `<circle r="${n(R * 0.1)}" cx="0" cy="${n(-R * 0.62)}" fill="#20242f" transform="rotate(${45 * i})"/>`).join('') + hub(0.26, '#6c7486');
      break;
    case 'cap':
      face = `<circle r="${n(R * 0.94)}" fill="${alloy}" stroke="${INK}" stroke-width="${n(R * 0.07)}"/>${ring(0.66, '#aab2c1', 0.08)}${ring(0.36, '#aab2c1', 0.06)}${hub(0.14, '#aab2c1')}`;
      break;
    case 'twin':
      face = well + spokes(6, `${bar(0.2, 0.09)}`).replace(/<path d="([^"]+)"/g, (m0, dd) => `<path d="${dd.replace(/M/, `M`)}"`) + spokes(6, bar(0.035, 0.035, 0.2, 0.9), '#20242f') + ring(0.94, alloy, 0.1) + hub(0.2);
      break;
    case 'mesh':
      face = well + spokes(12, bar(0.05, 0.035)) + ring(0.94, alloy, 0.11) + ring(0.5, alloy, 0.06) + hub(0.16);
      break;
    case 'turbine':
      face = well + spokes(9, `M${n(-R * 0.1)} ${n(-R * 0.15)}Q${n(R * 0.25)} ${n(-R * 0.55)} ${n(-R * 0.02)} ${n(-R * 0.95)}L${n(R * 0.2)} ${n(-R * 0.93)}Q${n(R * 0.42)} ${n(-R * 0.5)} ${n(R * 0.12)} ${n(-R * 0.15)}Z`) + ring(0.94, alloy, 0.1) + hub(0.2);
      break;
    case 'star':
      face = well + spokes(5, `M${n(-R * 0.3)} ${n(-R * 0.1)}L0 ${n(-R * 0.97)}L${n(R * 0.3)} ${n(-R * 0.1)}Z`) + ring(0.94, alloy, 0.1) + hub(0.24);
      break;
    case 'dish':
      face = `<circle r="${n(R * 0.94)}" fill="${alloy}" stroke="${INK}" stroke-width="${n(R * 0.07)}"/><circle r="${n(R * 0.6)}" fill="#9aa3b4" stroke="${INK}" stroke-width="${n(R * 0.05)}"/>`
        + Array.from({ length: 10 }, (_, i) => `<circle r="${n(R * 0.05)}" cy="${n(-R * 0.77)}" fill="${dark}" transform="rotate(${36 * i})"/>`).join('') + spokes(5, bar(0.12, 0.09, 0.1, 0.58), '#c2c8d3') + hub(0.16);
      break;
    case 'aero':
      face = `<circle r="${n(R * 0.94)}" fill="#c9cfda" stroke="${INK}" stroke-width="${n(R * 0.07)}"/>`
        + spokes(3, `M${n(-R * 0.14)} ${n(-R * 0.4)}L${n(-R * 0.2)} ${n(-R * 0.8)}L${n(R * 0.2)} ${n(-R * 0.8)}L${n(R * 0.14)} ${n(-R * 0.4)}Z`, '#20242f') + ring(0.3, '#9aa3b4', 0.07) + hub(0.12, '#9aa3b4');
      break;
    case 'offroad':
      face = well + spokes(6, bar(0.24, 0.2), dark) + ring(0.92, '#8d95a6', 0.16)
        + Array.from({ length: 12 }, (_, i) => `<circle r="${n(R * 0.05)}" cy="${n(-R * 0.92)}" fill="${INK}" transform="rotate(${30 * i})"/>`).join('') + hub(0.26, '#8d95a6');
      break;
    case 'five':
    default:
      face = well + spokes(5, bar(0.24, 0.14)) + ring(0.94, alloy, 0.1) + hub(0.22);
  }
  void uid;
  const tyre = `<circle r="${n(r * S)}" fill="#1b1e27" stroke="${INK}" stroke-width="${n(0.03 * S)}"/><circle r="${n(r * S * 0.86)}" fill="none" stroke="#2f3442" stroke-width="${n(0.02 * S)}"/>`;
  const shine = `<path d="M${n(-r * S * 0.62)} ${n(-r * S * 0.62)}A${n(r * S * 0.88)} ${n(r * S * 0.88)} 0 0 1 ${n(r * S * 0.2)} ${n(-r * S * 0.86)}" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="${n(0.03 * S)}" stroke-linecap="round"/>`;
  return `<g ${tx}>${tyre}${face}${shine}</g>`;
}

// One wheel on its own, for the wheel picker.
export function renderWheel(designId) {
  const r = 0.33;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X(-r - 0.03)} ${Y(r * 2 + 0.03)} ${n((r * 2 + 0.06) * S)} ${n((r * 2 + 0.06) * S)}" aria-hidden="true" class="car">${wheel(0, r, r, designId)}</svg>`;
}

// ---------- Lights, grille and extras ----------
function headlight(g, id) {
  const x = g.xNose + 0.03; const y = g.yNose - 0.035;
  const lens = 'fill="#fff6c9"';
  const o = stroke(0.022);
  switch (id) {
    case 'square': return rect(x - 0.3, y - 0.13, 0.28, 0.12, 0.02, `${lens} ${o}`);
    case 'slim': return rect(x - 0.42, y - 0.07, 0.4, 0.05, 0.025, `fill="#e9fbff" ${o}`);
    case 'swept': return `<path d="M${X(x - 0.02)} ${Y(y - 0.13)}Q${X(x - 0.2)} ${Y(y - 0.15)} ${X(x - 0.46)} ${Y(y - 0.03)}Q${X(x - 0.2)} ${Y(y)} ${X(x - 0.02)} ${Y(y - 0.03)}Z" ${lens} ${o}/>`;
    case 'twin': return circle(x - 0.1, y - 0.09, 0.055, `${lens} ${o}`) + circle(x - 0.24, y - 0.09, 0.055, `${lens} ${o}`);
    case 'wedge': return `<path d="M${X(x - 0.02)} ${Y(y - 0.15)}L${X(x - 0.4)} ${Y(y - 0.04)}L${X(x - 0.03)} ${Y(y - 0.03)}Z" fill="#e9fbff" ${o}/>`;
    case 'round':
    default: return circle(x - 0.13, y - 0.1, 0.075, `${lens} ${o}`) + circle(x - 0.13, y - 0.1, 0.035, 'fill="#ffffff" fill-opacity=".8"');
  }
}

function taillight(g, id) {
  const pick = g.style === 'pickup';
  const y = (pick || g.style === 'sedan' || g.style === 'convertible' ? g.deckY : g.yRS) - 0.07;
  const x = 0.045 + (g.style === 'hatch' ? g.v.tail * 0.03 : 0);
  const red = 'fill="#e23b3b"';
  const o = stroke(0.022);
  switch (id) {
    case 'tall': return rect(x, y - 0.22, 0.07, 0.22, 0.02, `${red} ${o}`);
    case 'strip': return rect(x, y - 0.06, 0.34, 0.05, 0.025, `${red} ${o}`);
    case 'round': return circle(x + 0.07, y - 0.07, 0.05, `${red} ${o}`) + circle(x + 0.2, y - 0.07, 0.05, `${red} ${o}`);
    case 'hook': return `<path d="M${X(x)} ${Y(y)}H${X(x + 0.3)}V${Y(y - 0.05)}H${X(x + 0.08)}V${Y(y - 0.2)}H${X(x)}Z" ${red} ${o}/>`;
    case 'wedge': return `<path d="M${X(x)} ${Y(y)}L${X(x + 0.36)} ${Y(y - 0.02)}L${X(x)} ${Y(y - 0.15)}Z" ${red} ${o}/>`;
    case 'block':
    default: return rect(x, y - 0.12, 0.18, 0.11, 0.02, `${red} ${o}`);
  }
}

function grille(g, id) {
  const top = lerp(g.c, g.yNose, 0.42);
  const bottom = g.c + 0.09;
  const h = Math.max(0.05, top - bottom);
  const x0 = g.L - 0.34; const w = 0.31;
  const dark = 'fill="#161a24"';
  const o = stroke(0.018);
  const slat = (yy) => line([[x0 + 0.02, yy], [x0 + w - 0.02, yy]], `stroke="#5d6679" stroke-width="${n(0.012 * S)}"`);
  switch (id) {
    case 'bars': return rect(x0, bottom, w, h, 0.03, `${dark} ${o}`) + [0.25, 0.5, 0.75].map((t) => line([[x0 + w * t, bottom + 0.015], [x0 + w * t, top - 0.015]], `stroke="#5d6679" stroke-width="${n(0.014 * S)}"`)).join('');
    case 'mesh': return rect(x0, bottom, w, h, 0.03, `${dark} ${o}`) + [0.3, 0.6].map((t) => slat(bottom + h * t)).join('') + [0.2, 0.4, 0.6, 0.8].map((t) => line([[x0 + w * t, bottom + 0.015], [x0 + w * t, top - 0.015]], `stroke="#5d6679" stroke-width="${n(0.01 * S)}"`)).join('');
    case 'wide': return rect(x0 - 0.1, bottom, w + 0.1, h * 0.55, 0.03, `${dark} ${o}`) + slat(bottom + h * 0.28);
    case 'split': return rect(x0, bottom, w, h * 0.4, 0.025, `${dark} ${o}`) + rect(x0 + 0.04, bottom + h * 0.56, w - 0.04, h * 0.4, 0.025, `${dark} ${o}`);
    case 'hex': return `<path d="M${X(x0)} ${Y(bottom + h / 2)}L${X(x0 + 0.06)} ${Y(top)}H${X(x0 + w)}V${Y(bottom)}H${X(x0 + 0.06)}Z" ${dark} ${o}/>` + slat(bottom + h * 0.5);
    case 'chrome': return rect(x0, bottom, w, h, 0.03, `${dark} stroke="#dfe4ec" stroke-width="${n(0.03 * S)}"`) + slat(bottom + h * 0.35) + slat(bottom + h * 0.68);
    case 'smooth': return line([[x0 + 0.02, bottom + h * 0.3], [x0 + w - 0.02, bottom + h * 0.3]], stroke(0.03, '#161a24'));
    case 'slats':
    default: return rect(x0, bottom, w, h, 0.03, `${dark} ${o}`) + [0.25, 0.5, 0.75].map((t) => slat(bottom + h * t)).join('');
  }
}

function spoiler(g, id, paint) {
  const o = stroke(0.03);
  const deck = g.style === 'sedan' || g.style === 'convertible' || g.style === 'pickup';
  const bx = deck ? 0.06 : g.xRS + 0.02;
  const by = deck ? g.deckY - 0.02 : g.yRS + 0.01;
  switch (id) {
    case 'lip': return `<path d="M${X(bx)} ${Y(by)}L${X(bx - 0.04)} ${Y(by + 0.06)}L${X(bx + 0.26)} ${Y(by + 0.01)}Z" fill="${paint}" ${o}/>`;
    case 'duck': return `<path d="M${X(bx + 0.02)} ${Y(by - 0.01)}Q${X(bx - 0.02)} ${Y(by + 0.06)} ${X(bx - 0.09)} ${Y(by + 0.13)}L${X(bx + 0.34)} ${Y(by + 0.01)}Z" fill="${paint}" ${o}/>`;
    case 'wing': return line([[bx + 0.1, by - 0.02], [bx + 0.06, by + 0.2]], stroke(0.05)) + line([[bx + 0.28, by - 0.02], [bx + 0.24, by + 0.2]], stroke(0.05))
      + `<path d="M${X(bx - 0.08)} ${Y(by + 0.26)}L${X(bx + 0.4)} ${Y(by + 0.2)}L${X(bx + 0.4)} ${Y(by + 0.16)}L${X(bx - 0.06)} ${Y(by + 0.19)}Z" fill="${paint}" ${o}/>`;
    case 'roof': {
      if (!(g.style === 'hatch' || g.style === 'van')) return '';
      return `<path d="M${X(g.xRR + 0.12)} ${Y(g.yRR + 0.005)}L${X(g.xRR - 0.16)} ${Y(g.yRR + 0.01)}L${X(g.xRR - 0.02)} ${Y(g.yRR - 0.05)}Z" fill="${paint}" ${o}/>`;
    }
    default: return '';
  }
}

function rack(g, id) {
  if (id === 'none' || g.style === 'convertible') return '';
  const x0 = g.xRR + 0.12; const x1 = g.xWT - 0.2;
  if (x1 - x0 < 0.3) return '';
  const yAt = (x) => lerp(g.yRR, g.H, clamp((x - g.xRR) / Math.max(0.1, g.roofPeakX - g.xRR), 0, 1)) + 0.005;
  const feet = [x0 + 0.08, x1 - 0.08].map((x) => line([[x, yAt(x)], [x, yAt(x) + 0.07]], stroke(0.035))).join('');
  const top = Math.max(yAt(x0), yAt(x1)) + 0.075;
  let out = feet + line([[x0, top], [x1, top]], stroke(0.04, '#2b3040'));
  if (id === 'basket') out += line([[x0, top + 0.1], [x1, top + 0.1]], stroke(0.03, '#2b3040')) + [0, 0.33, 0.66, 1].map((t) => line([[lerp(x0, x1, t), top], [lerp(x0, x1, t), top + 0.1]], stroke(0.025, '#2b3040'))).join('');
  return out;
}

// Stripes and decals are drawn inside the body, so they are clipped to it by the caller.
function stripe(g, id, colour) {
  const { L, c, yBelt } = g;
  const mid = lerp(c, yBelt, 0.5);
  switch (id) {
    case 'sill': return rect(0, c + 0.1, L, 0.07, 0, `fill="${colour}"`);
    case 'pin': return rect(0, yBelt - 0.1, L, 0.028, 0, `fill="${colour}"`);
    case 'hockey': return `<path d="M${X(0)} ${Y(c + 0.2)}H${X(g.xf - g.rw - 0.2)}L${X(g.xf - g.rw + 0.1)} ${Y(yBelt)}H${X(g.xf - g.rw - 0.02)}L${X(g.xf - g.rw - 0.26)} ${Y(c + 0.28)}H${X(0)}Z" fill="${colour}"/>`;
    case 'band': return rect(0, mid - 0.06, L, 0.12, 0, `fill="${colour}"`) + rect(0, mid + 0.09, L, 0.025, 0, `fill="${colour}"`);
    default: return '';
  }
}

function decal(g, id, colour) {
  const { c, yBelt, xr, xf } = g;
  const cx = lerp(xr, xf, 0.55); const cy = lerp(c, yBelt, 0.55);
  const size = Math.min(0.2, (yBelt - c) * 0.3);
  switch (id) {
    case 'roundel': return circle(cx, cy, size, `fill="#f4f6fa" ${stroke(0.02)}`) + circle(cx, cy, size * 0.45, `fill="${INK}"`);
    case 'flames': {
      const x0 = xf - g.rw - 0.12; const y0 = c + 0.16;
      return `<path d="M${X(x0)} ${Y(y0)}Q${X(x0 - 0.25)} ${Y(y0 + 0.2)} ${X(x0 - 0.7)} ${Y(y0 + 0.12)}Q${X(x0 - 0.4)} ${Y(y0 + 0.1)} ${X(x0 - 0.3)} ${Y(y0 + 0.02)}Q${X(x0 - 0.6)} ${Y(y0 + 0.02)} ${X(x0 - 0.85)} ${Y(y0 - 0.06)}Q${X(x0 - 0.4)} ${Y(y0 - 0.1)} ${X(x0)} ${Y(y0 - 0.08)}Z" fill="${colour}" ${stroke(0.015)}/>`;
    }
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? size * 0.45 : size * 1.05; return `${X(cx + Math.cos(a) * rr)} ${Y(cy - Math.sin(a) * rr)}`; });
      return `<path d="M${pts.join('L')}Z" fill="${colour}" ${stroke(0.015)}/>`;
    }
    case 'check': {
      let out = '';
      const s = 0.07; const x0 = xr + g.rw + 0.15; const y0 = c + 0.12;
      for (let i = 0; i < 6; i += 1) for (let j = 0; j < 2; j += 1) if ((i + j) % 2 === 0) out += rect(x0 + i * s, y0 + j * s, s, s, 0, `fill="${colour}"`);
      return out;
    }
    default: return '';
  }
}

/**
 * Draws a car.
 * @param design   the design as stored in the save: { body, shape, style, ... }
 * @param options  colours: the two brand colours as hex (for brand paints)
 *                 logo: the brand logo, drawn on the nose with renderLogo
 *                 fit: true crops the picture to the car; false keeps a fixed frame so cars keep their relative size
 *                 ground: false leaves out the shadow and reflection
 *                 title: a text alternative for screen readers
 */
export function renderCar(design, { colours = ['#f76b15', '#f4f6fa'], logo = null, fit = false, ground = true, title } = {}) {
  serial += 1;
  const uid = `car${serial}`;
  const g = carGeometry(design);
  const st = { ...DEFAULT_STYLE, ...(design.style || {}) };
  const { L, c, H, rw, xf, xr, yBelt, body, style } = g;
  const paint = paintHex(st.paint, colours);
  const second = paintHex(st.paint2, colours);
  const lightPaint = luminance(paint) > 0.45;
  const trim = lightPaint ? '#1b1e27' : '#f4f6fa';
  const bodyPath = outline(g);

  // Paint fill
  let fill = paint;
  let defs = `<clipPath id="${uid}b"><path d="${bodyPath}"/></clipPath>`;
  if (st.paintType === 'metallic') {
    defs += `<linearGradient id="${uid}m" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(H)}" x2="0" y2="${Y(c)}">
      <stop offset="0" stop-color="${mixHex(paint, '#ffffff', 0.45)}"/><stop offset=".3" stop-color="${mixHex(paint, '#ffffff', 0.12)}"/>
      <stop offset=".55" stop-color="${paint}"/><stop offset=".62" stop-color="${mixHex(paint, '#ffffff', 0.28)}"/>
      <stop offset=".75" stop-color="${mixHex(paint, '#000000', 0.12)}"/><stop offset="1" stop-color="${mixHex(paint, '#000000', 0.38)}"/></linearGradient>`;
    fill = `url(#${uid}m)`;
  }
  defs += `<linearGradient id="${uid}g" gradientUnits="userSpaceOnUse" x1="0" y1="${Y(H)}" x2="0" y2="${Y(yBelt)}"><stop offset="0" stop-color="#bfe6f7"/><stop offset="1" stop-color="#5f9ec0"/></linearGradient>`;
  if (ground) {
    defs += `<linearGradient id="${uid}f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(FRAME_BELOW * S)}"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`
      + `<mask id="${uid}k"><rect x="${X(-0.3)}" y="0" width="${n((L + 0.6) * S)}" height="${n(FRAME_BELOW * S)}" fill="url(#${uid}f)"/></mask>`;
  }

  const inside = [];  // everything clipped to the body shape
  // Two-tone: the roof and pillars, or the lower body on an open car.
  if (st.paintType === 'twotone') {
    inside.push(style === 'convertible' || style === 'pickup'
      ? rect(-0.1, c - 0.1, L + 0.2, (yBelt - c) * 0.42 + 0.1, 0, `fill="${second}"`)
      : rect(-0.1, yBelt + 0.035, L + 0.2, H, 0, `fill="${second}"`));
  }
  inside.push(stripe(g, st.stripe, st.paintType === 'twotone' ? second : trim));
  inside.push(decal(g, st.decal, trim));
  // Soft highlight along the shoulder, and a shaded sill.
  inside.push(rect(-0.1, yBelt - 0.045, L + 0.2, 0.03, 0.015, 'fill="#ffffff" fill-opacity=".22"'));
  inside.push(rect(-0.1, c - 0.05, L + 0.2, 0.15, 0, 'fill="#000000" fill-opacity=".2"'));
  if (body.cladding || style === 'pickup') inside.push(rect(-0.1, c - 0.05, L + 0.2, 0.2, 0, 'fill="#252a36"'));
  inside.push(grille(g, st.grille));
  // Wheel arches: dark wells inside the body.
  // The arch never reaches the nose, the tail or the top of the wing.
  const archR = Math.min(rw + 0.035 + g.v.arch * 0.07, L - xf - 0.13, xr - 0.1, g.yNose - rw - 0.05);
  for (const ax of [xr, xf]) {
    if (body.cladding || style === 'pickup') inside.push(circle(ax, rw, archR + 0.06, 'fill="#252a36"'));
    inside.push(circle(ax, rw, archR, `fill="#11141c" ${stroke(0.03)}`));
  }

  // Glass and pillars
  const upper = st.paintType === 'twotone' && style !== 'convertible' && style !== 'pickup' ? second : paint;
  let glass = '';
  for (const w of windows(g)) glass += `<path d="${rounded(w)}" fill="url(#${uid}g)" ${stroke(0.028)}/>`;
  if (glass) {
    const wins = windows(g);
    const top = Math.max(...wins[0].map((p) => p[1]));
    const sillY = yBelt + 0.05;
    // A diagonal glint across the glass.
    const gx = lerp(g.xRR, g.xWT, 0.62);
    glass += `<g clip-path="url(#${uid}w)"><path d="M${X(gx)} ${Y(sillY)}L${X(gx + 0.22)} ${Y(top)}L${X(gx + 0.36)} ${Y(top)}L${X(gx + 0.14)} ${Y(sillY)}Z" fill="#ffffff" fill-opacity=".28"/></g>`;
    defs += `<clipPath id="${uid}w">${wins.map((w) => `<path d="${rounded(w)}"/>`).join('')}</clipPath>`;
    for (const px of pillarXs(g)) {
      glass += line([[px, sillY - 0.01], [px - 0.025, top + 0.01]], stroke(0.085)) + line([[px, sillY - 0.01], [px - 0.025, top + 0.01]], stroke(0.04, upper));
    }
  }

  // Open car: windscreen, seats and a roll hoop.
  let open = '';
  if (style === 'convertible') {
    const wsx = g.xCowl - 0.04;
    open += `<path d="M${X(wsx)} ${Y(g.yCowl - 0.02)}L${X(g.xWT)} ${Y(g.yWT)}L${X(g.xWT - 0.08)} ${Y(g.yWT)}L${X(wsx - 0.42)} ${Y(yBelt - 0.06)}Z" fill="url(#${uid}g)" ${stroke(0.035)}/>`
      + line([[wsx - 0.42, yBelt - 0.06], [wsx - 0.62, yBelt - 0.06]], stroke(0.03));
    const seatX = lerp(g.xRS, g.xCowl, 0.45);
    const seatTop = Math.min(g.yWT - 0.08, yBelt + 0.24);
    open = rect(seatX - 0.14, yBelt - 0.12, 0.2, seatTop - yBelt + 0.12, 0.07, `fill="#2a2f3b" ${stroke(0.03)}`)
      + `<path d="M${X(seatX - 0.3)} ${Y(yBelt - 0.08)}Q${X(seatX - 0.34)} ${Y(seatTop - 0.02)} ${X(seatX - 0.2)} ${Y(seatTop - 0.02)}" fill="none" ${stroke(0.04, '#8d95a6')}/>` + open;
  }

  // Doors, handle, mirror
  let detail = '';
  const doorTop = yBelt + 0.02;
  const doorBottom = c + 0.1;
  const thin = `stroke="${INK}" stroke-opacity=".55" stroke-width="${n(0.016 * S)}" stroke-linecap="round"`;
  const frontDoor = clamp(g.xCowl - 0.12, xr + 1, xf - archR - 0.04);
  const pill = pillarXs(g);
  const doorBack = style === 'convertible' ? g.xRS + 0.22 : pill.length ? pill[0] : frontDoor - 1.0;
  if (style !== 'van' || true) {
    detail += line([[frontDoor, doorTop], [frontDoor - 0.02, doorBottom]], thin) + line([[doorBack, doorTop], [doorBack, doorBottom]], thin);
    detail += rect(doorBack + 0.07, yBelt - 0.11, 0.15, 0.035, 0.017, `fill="${INK}" fill-opacity=".6"`);
    if ((body.doors === 4 && style !== 'pickup') || (style === 'pickup' && g.v.tail > 0.5)) {
      const rearDoor = pill.length > 1 ? pill[1] : Math.max(xr + archR * 0.4, doorBack - (frontDoor - doorBack) * 0.82);
      detail += line([[rearDoor, doorTop], [rearDoor + 0.02, doorBottom + 0.12]], thin) + rect(rearDoor + 0.07, yBelt - 0.11, 0.15, 0.035, 0.017, `fill="${INK}" fill-opacity=".6"`);
    }
    if (style === 'van') detail += line([[doorBack - 0.1, yBelt - 0.02], [xr - 0.2, yBelt - 0.02]], thin) + line([[xr + 0.05, doorTop + 0.5], [xr + 0.05, doorBottom + 0.3]], thin);
    if (style === 'pickup') detail += line([[g.xRS - 0.02, g.deckY - 0.02], [g.xRS - 0.02, doorBottom]], thin) + line([[0.2, g.deckY - 0.09], [g.xRS - 0.1, g.deckY - 0.09]], thin);
    if (body.midEngine) detail += [0.35, 0.5, 0.65].map((t) => line([[lerp(g.xRS + 0.25, g.roofPeakX - 0.95, t), lerp(g.yRS, yBelt + 0.05, 0.2) + 0.02], [lerp(g.xRS + 0.25, g.roofPeakX - 0.95, t) + 0.12, lerp(g.yRS + 0.1, g.yRR, t) - 0.06]], thin)).join('');
    if (body.midEngine) detail += `<path d="M${X(doorBack - 0.12)} ${Y(yBelt - 0.16)}L${X(doorBack - 0.5)} ${Y(yBelt - 0.2)}L${X(doorBack - 0.42)} ${Y(c + 0.3)}L${X(doorBack - 0.14)} ${Y(c + 0.36)}Z" fill="#11141c" ${stroke(0.02)}/>`;
  }
  detail += line([[L - 0.02, c + 0.2], [L - 0.42, c + 0.2]], thin) + line([[0.03, c + 0.2], [0.4, c + 0.2]], thin);
  const mirror = rect(g.xCowl - 0.2, yBelt + 0.03, 0.14, 0.085, 0.035, `fill="${upper}" ${stroke(0.025)}`);

  // Badge on the nose, drawn with renderLogo as an embossed chrome badge.
  let badge = '';
  if (logo) {
    const size = clamp((g.yNose - c) * 0.3, 0.09, 0.15);
    const bx = g.L - 0.3 - size / 2; const by = lerp(c, g.yNose, 0.7);
    badge = renderLogo(logo, { mode: 'chrome' }).replace('<svg ', `<svg x="${X(bx - size / 2)}" y="${Y(by + size / 2)}" width="${n(size * S)}" height="${n(size * S)}" `);
  }

  const wheels = wheel(xr, rw, rw, st.wheels, uid) + wheel(xf, rw, rw, st.wheels, uid);
  const exhaust = body.midEngine ? '' : rect(0.03, c + 0.02, 0.12, 0.045, 0.02, `fill="#8d95a6" ${stroke(0.018)}`);
  const bodyGroup = `${exhaust}<path d="${bodyPath}" fill="${INK}" ${stroke(0.075)}/><path d="${bodyPath}" fill="${fill}"/>`
    + `<g clip-path="url(#${uid}b)">${inside.join('')}${headlight(g, st.headlights)}${taillight(g, st.taillights)}</g>`
    + `<path d="${bodyPath}" fill="none" ${stroke(0.03)}/>`
    + open + glass + detail + mirror + badge
    + (stylingAllowed('spoiler', st.spoiler, body) ? spoiler(g, st.spoiler, upper) : '')
    + (stylingAllowed('rack', st.rack, body) ? rack(g, st.rack) : '');

  let groundArt = '';
  if (ground) {
    groundArt = `<ellipse cx="${X(L / 2)}" cy="${n(0.02 * S)}" rx="${n((L / 2 + 0.12) * S)}" ry="${n(0.075 * S)}" fill="#000000" fill-opacity=".42"/>`
      + `<g mask="url(#${uid}k)"><g transform="scale(1 -1)" opacity=".55"><path d="${bodyPath}" fill="${paint}"/>${wheels}</g></g>`;
  }

  const pad = 0.14;
  const view = fit
    ? `${X(-pad)} ${Y(Math.max(H, 1.2) + 0.32)} ${n((L + pad * 2) * S)} ${n((Math.max(H, 1.2) + 0.32 + (ground ? 0.3 : 0.06)) * S)}`
    : `${X(-(FRAME_W - L) / 2)} ${Y(FRAME_TOP)} ${n(FRAME_W * S)} ${n((FRAME_TOP + (ground ? FRAME_BELOW : 0.08)) * S)}`;
  const label = title ? ` role="img" aria-label="${String(title).replace(/[&<>"]/g, '')}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}"${label} class="car" preserveAspectRatio="xMidYMax meet"><defs>${defs}</defs>${groundArt}${bodyGroup}${wheels}</svg>`;
}
