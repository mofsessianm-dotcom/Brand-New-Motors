// Draws an engine from its design, so the picture changes as the player turns the dials:
// the number of cylinders, in a line or a V, a turbo or supercharger, and a rocker cover in the brand colour.
// Pure: returns SVG markup.
import { cleanEngine, litres } from '../sim/engine.js';

const INK = '#0b1220';
const S = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

export function renderEngine(designIn, { colours = ['#f76b15', '#f4f6fa'], title } = {}) {
  const d = cleanEngine(designIn);
  const label = title ? ` role="img" aria-label="${String(title).replace(/[&<>"]/g, '')}"` : ' aria-hidden="true"';
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"${label} class="engine-art" preserveAspectRatio="xMidYMid meet">`;
  const shadow = '<ellipse cx="120" cy="140" rx="92" ry="6" fill="#000" opacity=".35"/>';
  if (d.kind === 'electric') {
    const m = 26 + d.motor * 22; const b = 60 + d.battery * 90;
    return `${open}${shadow}<rect x="${120 - b / 2}" y="104" width="${b}" height="26" rx="5" fill="#3a4252" ${S}/>`
      + Array.from({ length: Math.round(b / 16) }, (_, i) => `<rect x="${120 - b / 2 + 6 + i * 16}" y="109" width="10" height="16" rx="2" fill="${colours[0]}" stroke="${INK}" stroke-width="1.4"/>`).join('')
      + `<circle cx="120" cy="64" r="${m}" fill="#c9d0db" ${S}/><circle cx="120" cy="64" r="${m * 0.62}" fill="${colours[0]}" ${S}/><circle cx="120" cy="64" r="${m * 0.2}" fill="#3a4252" ${S}/>`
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
  const metal = d.block === 'alu' ? '#c5ccd8' : '#5b6474';
  const metalDark = d.block === 'alu' ? '#9aa3b4' : '#3f4756';
  const cover = colours[0];
  let out = open + shadow;
  // Sump and block
  out += `<path d="M${x0 + 6} 122h${len - 12}l-6 12h${-(len - 24)}z" fill="${metalDark}" ${S}/>`;
  out += `<rect x="${x0}" y="${blockY}" width="${len}" height="${blockH}" rx="4" fill="${metal}" ${S}/>`;
  out += `<path d="M${x0 + 4} ${blockY + 5}h${len - 8}" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`;
  // Flywheel and front pulley
  out += `<rect x="${x0 + len - 2}" y="${blockY + 4}" width="9" height="${blockH - 4}" rx="3" fill="${metalDark}" ${S}/>`;
  out += `<circle cx="${x0 - 4}" cy="${blockY + blockH * 0.62}" r="${9 * scale}" fill="#2a303c" ${S}/><circle cx="${x0 - 4}" cy="${blockY + blockH * 0.62}" r="3" fill="${metal}"/>`;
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
        ? `<rect x="${px - 2.5}" y="${cy - 5}" width="5" height="8" rx="1" fill="#2a303c" stroke="${INK}" stroke-width="1.2"/>`
        : `<circle cx="${px}" cy="${cy + coverH / 2 + 1}" r="${Math.min(4.2, cw * 0.2)}" fill="#1b1e27" stroke="${INK}" stroke-width="1.2"/>`;
      s += `<path d="M${px} ${hy + 3}v${headH - 3}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>`;
    }
    return s;
  };
  if (vee) out += `<g transform="translate(9 -9)">${bank(0, 0, true)}</g>`;
  out += bank(0, 0, false);
  // Exhaust manifold along the side
  out += `<path d="M${x0 + 10} ${blockY + 12}h${len - 30}q10 0 10 10v${blockH * 0.4}" fill="none" stroke="#8a5a3c" stroke-width="5" stroke-linecap="round"/>`;
  // Boost
  if (d.induction === 'turbo') {
    const tx = x0 + len + 20; const ty = blockY + 6;
    out += `<path d="M${x0 + len - 8} ${blockY + 14}h16" stroke="#8a5a3c" stroke-width="5"/><circle cx="${tx}" cy="${ty + 8}" r="15" fill="#c9d0db" ${S}/><circle cx="${tx}" cy="${ty + 8}" r="6" fill="#3a4252" ${S}/>`
      + `<path d="M${tx} ${ty - 7}v-16h-28" fill="none" stroke="#c9d0db" stroke-width="6" stroke-linecap="round"/><path d="M${tx} ${ty - 7}v-16h-28" fill="none" stroke="${INK}" stroke-width="1.5" stroke-dasharray="0"/>`;
  } else if (d.induction === 'super') {
    const top = blockY - headH - coverH - 16;
    out += `<rect x="${120 - len * 0.3}" y="${top}" width="${len * 0.6}" height="15" rx="6" fill="#c9d0db" ${S}/>`
      + Array.from({ length: 4 }, (_, i) => `<path d="M${120 - len * 0.3 + 8 + i * (len * 0.6 - 16) / 3} ${top + 3}v9" stroke="${INK}" stroke-width="1.4"/>`).join('')
      + `<path d="M${x0 - 4} ${blockY + blockH * 0.62 - 9 * scale}L${120 - len * 0.3} ${top + 7}" stroke="#1b1e27" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  return `${out}</svg>`;
}
