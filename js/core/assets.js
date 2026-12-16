// Finds supplied art and audio through the manifest written by tools/build-manifest.mjs.
// Nothing is ever requested just to see whether it exists.
import { ASSET_MANIFEST as M } from '../data/asset-manifest.js';

const svgText = new Map(); // 'group/name' -> SVG source

export const BRAND_MARKER_1 = /#ff00ff/gi;
export const BRAND_MARKER_2 = /#00ffff/gi;

export function artFile(group, name) {
  const ext = M.art[group] && M.art[group][name];
  return ext ? { path: `assets/art/${group}/${name}.${ext}`, ext } : null;
}

export function audioFile(dir, name, canOgg) {
  const exts = M.audio[dir] && M.audio[dir][name];
  if (!exts) return null;
  const ext = canOgg && exts.includes('ogg') ? 'ogg' : exts.includes('mp3') ? 'mp3' : exts.includes('ogg') && canOgg ? 'ogg' : null;
  return ext ? `assets/audio/${dir}/${name}.${ext}` : null;
}

export function fontFile(name) {
  return M.fonts.includes(name) ? `assets/fonts/${name}.woff2` : null;
}

export const getSvg = (group, name) => svgText.get(`${group}/${name}`) || null;

// Loads the text of every supplied SVG so it can be drawn inline and recoloured.
export async function preloadArt(onStep) {
  const jobs = [];
  for (const group of Object.keys(M.art)) {
    for (const [name, ext] of Object.entries(M.art[group])) {
      if (ext !== 'svg') continue;
      jobs.push(fetch(`assets/art/${group}/${name}.svg`)
        .then((r) => (r.ok ? r.text() : null))
        .then((text) => { if (text) svgText.set(`${group}/${name}`, cleanSvg(text)); })
        .catch(() => {})
        .finally(onStep));
    }
  }
  await Promise.all(jobs);
}

// Removes anything that could run code from a supplied SVG.
function cleanSvg(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') return '';
  svg.querySelectorAll('script, foreignObject').forEach((n) => n.remove());
  svg.querySelectorAll('*').forEach((n) => {
    for (const a of [...n.attributes]) if (/^on/i.test(a.name)) n.removeAttribute(a.name);
  });
  return new XMLSerializer().serializeToString(svg);
}

export function recolour(svg, hex1, hex2) {
  return svg.replace(BRAND_MARKER_1, hex1).replace(BRAND_MARKER_2, hex2);
}
