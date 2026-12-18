// Draws an engine from its design, so the picture changes as the player turns the dials:
// the number of cylinders, in a line or a V, a turbo or supercharger, and a rocker cover in the brand colour.
// Pure: returns SVG markup.
import { cleanEngine, litres } from '../sim/engine.js';
import { mixHex } from '../data/palette.js';

// Shaded machined metal with soft edges, lit from above, to match the cars.
const INK = '#050607';
const S = `stroke="${INK}" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"`;
let serial = 0;
const grad = (id, top, bottom) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mixHex(top, '#ffffff', 0.25)}"/><stop offset=".45" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

export function renderEngine(designIn, { colours = ['#f76b15', '#f4f6fa'], title } = {}) {
  const d = cleanEngine(designIn);
  const label = title ? ` role="img" aria-label="${String(title).replace(/[&<>"]/g, '')}"` : ' aria-hidden="true"';
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"${label} class="engine-art" preserveAspectRatio="xMidYMid meet">`;
  serial += 1;
  const u = `en${serial}`;
  const shadow = `<defs><radialGradient id="${u}sh"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
    + `${grad(`${u}al`, '#d2d6dc', '#6d7179')}${grad(`${u}ir`, '#6a6d73', '#26282c')}${grad(`${u}cv`, colours[0], mixHex(colours[0], '#000000', 0.45))}${grad(`${u}ch`, '#e4e6ea', '#7d8188')}</defs>`
    + `<ellipse cx="120" cy="140" rx="104" ry="9" fill="url(#${u}sh)"/>`;
  if (d.kind === 'electric') {
    const m = 26 + d.motor * 22; const b = 60 + d.battery * 90;
    return `${open}${shadow}<rect x="${120 - b / 2}" y="104" width="${b}" height="26" rx="5" fill="url(#${u}ir)" ${S}/>`
      + Array.from({ length: Math.round(b / 16) }, (_, i) => `<rect x="${120 - b / 2 + 6 + i * 16}" y="109" width="10" height="16" rx="2" fill="url(#${u}cv)" ${S}/>`).join('')
      + `<circle cx="120" cy="64" r="${m}" fill="url(#${u}ch)" ${S}/><circle cx="120" cy="64" r="${m * 0.62}" fill="url(#${u}cv)" ${S}/><circle cx="120" cy="64" r="${m * 0.2}" fill="#2a2c30" ${S}/>`
      + `<path d="M${120 + m} 64h${18 + d.charge * 20}" stroke="${colours[1]}" stroke-width="5" stroke-linecap="round"/></svg>`;
  }
  const vee = d.layout === 'vee';
  const perBank = vee ? d.cylinders / 2 : d.cylinders;
  const scale = 0.85 + (litres(d) / d.cylinders) * 0.55;      // bigger cylinders, bigger engine
  const cw = Math.min(26, 150 / perBank) * Math.min(1.15, scale);
  const len = cw * perBank + 14;
  const x0 = 120 - len / 2;
  const blockH = 44 * scale;
  const blockY = 122 - blockH;
  const metal = d.block === 'alu' ? `url(#${u}al)` : `url(#${u}ir)`;
  const metalDark = d.block === 'alu' ? '#80848c' : '#2f3135';
  const cover = `url(#${u}cv)`;
  let out = open + shadow;
  // Sump and block
  out += `<path d="M${x0 + 6} 122h${len - 12}l-6 12h${-(len - 24)}z" fill="${metalDark}" ${S}/>`;
  out += `<rect x="${x0}" y="${blockY}" width="${len}" height="${blockH}" rx="4" fill="${metal}" ${S}/>`;
  out += `<path d="M${x0 + 4} ${blockY + 5}h${len - 8}" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`;
  // Flywheel and front pulley
  out += `<rect x="${x0 + len - 2}" y="${blockY + 4}" width="9" height="${blockH - 4}" rx="3" fill="${metalDark}" ${S}/>`;
  out += `<circle cx="${x0 - 4}" cy="${blockY + blockH * 0.62}" r="${9 * scale}" fill="#1c1d20" ${S}/><circle cx="${x0 - 4}" cy="${blockY + blockH * 0.62}" r="3" fill="#a4a8af"/>`;
  // Cylinder head and rocker cover. A V engine shows its second bank behind, leaning away.
  const headH = 12 * scale; const coverH = 15 * scale;
  const bank = (dx, dy, dim) => {
    const hy = blockY - headH + dy; const cy = hy - coverH;
    let s = `<rect x="${x0 + 3 + dx}" y="${hy}" width="${len - 6}" height="${headH + 2}" rx="2" fill="${dim ? metalDark : metal}" ${S}/>`;
    s += `<rect x="${x0 + 6 + dx}" y="${cy}" width="${len - 12}" height="${coverH + 2}" rx="6" fill="${cover}" ${S}${dim ? ' opacity=".8"' : ''}/>`;
    s += `<path d="M${x0 + 12 + dx} ${cy + 4}h${len - 24}" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>`;
    for (let i = 0; i < perBank; i += 1) {
      const px = x0 + 7 + dx + cw * (i + 0.5);
      // Petrol engines show plug leads; diesels show injector lines.
      s += d.fuel === 'diesel'
        ? `<rect x="${px - 2.5}" y="${cy - 5}" width="5" height="8" rx="1" fill="#1c1d20" ${S}/>`
        : `<circle cx="${px}" cy="${cy + coverH / 2 + 1}" r="${Math.min(4.2, cw * 0.2)}" fill="#111214" ${S}/>`;
      s += `<path d="M${px} ${hy + 3}v${headH - 3}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>`;
    }
    return s;
  };
  if (vee) out += `<g transform="translate(9 -9)">${bank(0, 0, true)}</g>`;
  out += bank(0, 0, false);
  // Exhaust manifold along the side
  out += `<path d="M${x0 + 10} ${blockY + 12}h${len - 30}q10 0 10 10v${blockH * 0.4}" fill="none" stroke="#7a4f36" stroke-width="5" stroke-linecap="round"/>`;
  // Boost
  if (d.induction === 'turbo') {
    const tx = x0 + len + 20; const ty = blockY + 6;
    out += `<path d="M${x0 + len - 8} ${blockY + 14}h16" stroke="#8a5a3c" stroke-width="5"/><circle cx="${tx}" cy="${ty + 8}" r="15" fill="url(#${u}ch)" ${S}/><circle cx="${tx}" cy="${ty + 8}" r="6" fill="#2a2c30" ${S}/>`
      + `<path d="M${tx} ${ty - 7}v-16h-28" fill="none" stroke="#a9adb4" stroke-width="6" stroke-linecap="round"/><path d="M${tx - 1.5} ${ty - 7}v-14.5h-26.5" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>`;
  } else if (d.induction === 'super') {
    const top = blockY - headH - coverH - 16;
    out += `<rect x="${120 - len * 0.3}" y="${top}" width="${len * 0.6}" height="15" rx="6" fill="url(#${u}ch)" ${S}/>`
      + Array.from({ length: 4 }, (_, i) => `<path d="M${120 - len * 0.3 + 8 + i * (len * 0.6 - 16) / 3} ${top + 3}v9" stroke="#000" stroke-opacity=".4" stroke-width="1.2"/>`).join('')
      + `<path d="M${x0 - 4} ${blockY + blockH * 0.62 - 9 * scale}L${120 - len * 0.3} ${top + 7}" stroke="#111214" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  return `${out}</svg>`;
}
