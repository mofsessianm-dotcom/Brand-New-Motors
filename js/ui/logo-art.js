// Geometry for every logo part, drawn in a 100 x 100 box centred on (50, 50).
// Logos are always drawn in code, because the player designs them. Pure: no DOM.
const f = (n) => (Math.round(n * 10) / 10).toString();
const polar = (cx, cy, r, deg) => [cx + r * Math.cos(((deg - 90) * Math.PI) / 180), cy + r * Math.sin(((deg - 90) * Math.PI) / 180)];
const poly = (pts) => `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
const regular = (n, r, rot = 0, cx = 50, cy = 50) => poly(Array.from({ length: n }, (_, i) => polar(cx, cy, r, rot + (i * 360) / n)));
const star = (n, r1, r2, rot = 0, cx = 50, cy = 50) => poly(Array.from({ length: n * 2 }, (_, i) => polar(cx, cy, i % 2 ? r2 : r1, rot + (i * 180) / n)));
const circle = (r, cx = 50, cy = 50) => `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const MIRROR = 'matrix(-1 0 0 1 100 0)';

function gear(teeth, outer, root, hole) {
  const pts = [];
  const step = 360 / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    pts.push(polar(50, 50, root, a - step * 0.3), polar(50, 50, outer, a - step * 0.18), polar(50, 50, outer, a + step * 0.18), polar(50, 50, root, a + step * 0.3));
  }
  return poly(pts) + circle(hole);
}

function rays(n, inner, outer, halfWidth) {
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = (i * 360) / n;
    d += poly([polar(50, 50, inner, a - halfWidth), polar(50, 50, outer, a), polar(50, 50, inner, a + halfWidth)]);
  }
  return d;
}

function spokes(n, inner, outer, halfWidth) {
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = (i * 360) / n;
    d += poly([polar(50, 50, inner, a - 30), polar(50, 50, outer, a - halfWidth), polar(50, 50, outer, a + halfWidth), polar(50, 50, inner, a + 30)]);
  }
  return d;
}

function gearOutline(teeth, outer, root) {
  const pts = [];
  const step = 360 / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    pts.push(polar(50, 50, root, a - step * 0.3), polar(50, 50, outer, a - step * 0.16), polar(50, 50, outer, a + step * 0.16), polar(50, 50, root, a + step * 0.3));
  }
  return poly(pts);
}

// ---- Badge shapes: one closed outline each ----
const WING_L = 'M26 34L3 28L9 38L4 41L11 48L7 52L14 57L11 61L26 66Z';
export const SHAPE_PATHS = {
  shield: 'M50 6L88 20V52C88 74 70 88 50 95C30 88 12 74 12 52V20Z',
  shield_flat: 'M12 9H88V48C88 70 68 86 50 95C32 86 12 70 12 48Z',
  shield_crest: 'M12 15C24 15 32 11 38 6C44 11 56 11 62 6C68 11 76 15 88 15V50C88 72 68 86 50 95C32 86 12 72 12 50Z',
  circle: circle(44),
  oval: 'M4 50a46 33 0 1 0 92 0a46 33 0 1 0 -92 0Z',
  hexagon: regular(6, 46, 0),
  hexagon_flat: regular(6, 46, 30),
  diamond: regular(4, 46, 0),
  squircle: 'M32 8H68A24 24 0 0 1 92 32V68A24 24 0 0 1 68 92H32A24 24 0 0 1 8 68V32A24 24 0 0 1 32 8Z',
  plaque: 'M18 24H82A12 12 0 0 1 94 36V64A12 12 0 0 1 82 76H18A12 12 0 0 1 6 64V36A12 12 0 0 1 18 24Z',
  octagon: regular(8, 46, 22.5),
  pentagon: 'M12 9H88V56L50 94L12 56Z',
  pennant: 'M8 12H92L50 94Z',
  burst: star(18, 46, 40.5, 0),
  wings: `${circle(27)}${WING_L}M74 34L97 28L91 38L96 41L89 48L93 52L86 57L89 61L74 66Z`,
  arch: 'M12 94V44A38 38 0 0 1 88 44V94Z',
  ribbon: 'M4 30H96L86 50L96 70H4L14 50Z',
  keystone: 'M24 9H76L92 91H8Z',
  star5: star(5, 48, 23, 0, 50, 54),
  cog: gearOutline(12, 48, 41),
  triangle: 'M50 6L95 88H5Z',
  heater: 'M8 8C30 13 70 13 92 8C92 52 80 80 50 95C20 80 8 52 8 8Z',
  seal: star(28, 47, 43.5, 0),
  capsule: 'M28 26H72A24 24 0 0 1 72 74H28A24 24 0 0 1 28 26Z',
  lozenge: 'M20 24H80L96 50L80 76H20L4 50Z',
  roundel_tab: `${circle(39, 50, 44)}M36 76H64L58 96H42Z`,
};

// ---- Emblems. Each is a list of pieces: { d, rule?, stroke?, t? } all in one colour ----
const fill = (d, rule, t) => ({ d, rule, t });
const line = (d, stroke, cap = 'round') => ({ d, stroke, cap });
const WINGS_HALF = 'M48 44C38 34 22 30 7 34C13 38 17 42 21 46C16 46 12 47 9 48C17 54 25 56 31 56C28 58 26 60 25 62C33 65 42 61 48 54Z';
const HORN = 'M15 22C12 38 23 47 37 47V39C28 39 22 32 22 22Z';

export const EMBLEM_ART = {
  bolt: [fill('M57 20L31 55H46L41 80L69 44H54Z')],
  bolt_double: [fill('M43 22L25 52H36L32 76L53 44H41Z'), fill('M68 24L50 54H61L57 78L78 46H66Z')],
  spark: [fill(star(4, 31, 9, 0))],
  star: [fill(star(5, 30, 12.5, 0, 50, 52))],
  star8: [fill(star(8, 30, 16, 0))],
  stars3: [fill(star(5, 14, 6, 0, 50, 40)), fill(star(5, 10, 4.2, 0, 28, 60)), fill(star(5, 10, 4.2, 0, 72, 60))],
  sun: [fill(circle(13)), fill(rays(8, 18, 30, 8))],
  moon: [fill('M60 21A30 30 0 1 0 79 62A25 25 0 1 1 60 21Z')],
  peak: [fill('M19 72L42 31L51 46L58 38L81 72Z')],
  peaks_snow: [fill('M17 74L48 23L83 74ZM35 46L43 41L48 48L53 41L62 45L65 50L53 47L48 54L43 47L32 51Z', 'evenodd')],
  wave: [line('M22 44q7-11 14 0t14 0t14 0t14 0', 7), line('M22 62q7-11 14 0t14 0t14 0t14 0', 7)],
  flame: [fill('M52 20C62 33 72 45 68 60C65 73 57 80 50 80C43 80 35 73 32 60C30 50 37 45 41 36C45 41 49 40 52 20Z')],
  leaf: [fill('M50 18C73 31 76 55 50 82C24 55 27 31 50 18ZM48.6 42h2.8v36h-2.8Z', 'evenodd')],
  drop: [fill('M50 18C62 36 72 48 72 60A22 22 0 0 1 28 60C28 48 38 36 50 18Z')],
  tree: [fill('M50 17L66 40H59L74 61H55V80H45V61H26L41 40H34Z')],
  gear: [fill(gear(8, 31, 23.5, 9.5), 'evenodd')],
  wheel: [fill(circle(31) + circle(23), 'evenodd'), fill(circle(8)), fill(spokes(5, 6, 24, 4))],
  nut: [fill(regular(6, 30, 30) + circle(13), 'evenodd')],
  wrench: [fill('M43 46V79A7 7 0 0 0 57 79V46A17 17 0 0 0 64 21V34L57 39H43L36 34V21A17 17 0 0 0 43 46Z', null, 'rotate(40 50 50)')],
  gauge: [line('M25 64A28 28 0 1 1 75 64', 7), fill('M46.5 60L67 33L54.5 63Z'), fill(circle(6, 50, 61))],
  horseshoe: [line('M35 76V47A15 15 0 0 1 65 47V76', 10, 'butt')],
  chevron: [fill('M28 46L50 29L72 46V57L50 40L28 57Z'), fill('M28 65L50 48L72 65V76L50 59L28 76Z')],
  arrow: [fill('M50 22L74 50H60V78H40V50H26Z')],
  wing: [fill('M20 40C38 29 62 29 82 35C72 39 63 42 57 46C65 46 71 46 77 48C67 54 58 56 50 56C56 58 60 60 64 63C49 69 32 64 20 40Z')],
  wings: [fill(WINGS_HALF), fill(WINGS_HALF, null, MIRROR), fill(circle(5, 50, 49))],
  swoosh: [fill('M15 64C32 34 62 27 87 33C66 36 48 46 39 66C33 62 23 61 15 64Z')],
  road: [fill('M39 21H61L81 79H19ZM48.6 27h2.8v8h-2.8ZM48 43h4v10h-4ZM47 61h6v13h-6Z', 'evenodd')],
  flag: [fill('M25 20h6v60h-6Z'), fill('M31 23C45 16 56 31 77 24V51C56 58 45 43 31 50ZM40 29v8h9v-8ZM58 36v8h9v-8Z', 'evenodd')],
  speed_lines: [fill('M22 32H80L73 41H22Z'), fill('M30 45.5H72L65 54.5H30Z'), fill('M38 59H64L57 68H38Z')],
  fox: [fill('M21 21L41 36H59L79 21L75 52L50 81L25 52ZM35 47L45 52L36 55ZM65 47L55 52L64 55Z', 'evenodd')],
  cat: [fill(`M24 23L40 38C46 36 54 36 60 38L76 23V56C76 70 64 79 50 79C36 79 24 70 24 56Z${circle(4.5, 40, 55)}${circle(4.5, 60, 55)}`, 'evenodd')],
  bull: [fill(HORN), fill(HORN, null, MIRROR), fill('M33 40H67L63 65L50 81L37 65ZM42 50h4v5h-4ZM54 50h4v5h-4Z', 'evenodd')],
  eagle: [fill('M50 28L58 40C68 34 80 34 91 40C83 42 77 46 73 52C67 52 62 54 58 58L50 80L42 58C38 54 33 52 27 52C23 46 17 42 9 40C20 34 32 34 42 40Z')],
  owl: [fill(`M29 24L41 32H59L71 24V56C71 71 62 80 50 80C38 80 29 71 29 56Z${circle(7.5, 40.5, 47)}${circle(7.5, 59.5, 47)}M50 55L54 62H46Z`, 'evenodd')],
  fish: [fill(`M16 50C29 33 50 31 65 44L83 31V69L65 56C50 69 29 67 16 50Z${circle(3.5, 31, 47)}`, 'evenodd')],
  paw: [fill('M50 50C60 50 69 60 67 69C65 77 56 75 50 75C44 75 35 77 33 69C31 60 40 50 50 50Z'),
    fill(circle(6.5, 29, 45)), fill(circle(7, 42, 32)), fill(circle(7, 58, 32)), fill(circle(6.5, 71, 45))],
  antlers: [line('M50 80V58M50 59C40 57 31 48 29 33M50 59C60 57 69 48 71 33M33 47L23 43M31 39L24 30M67 47L77 43M69 39L76 30', 5.5)],
  fin: [fill('M30 66C36 43 48 27 67 21C63 38 65 54 73 66Z'), line('M18 74q8-7 16 0t16 0t16 0t16 0', 5)],
  bird: [fill('M12 40C29 36 42 40 50 50C56 38 70 29 89 29C79 36 73 44 69 56L79 71L62 65C54 71 44 71 36 65C40 61 42 56 40 52C34 46 23 42 12 40Z')],
  crown: [fill('M21 68L16 33L35 50L50 25L65 50L84 33L79 68Z'), fill('M21 72h58v7H21Z')],
  ring: [line(circle(19), 8), fill(circle(5.5))],
  target: [fill(circle(30) + circle(22), 'evenodd'), fill(circle(14) + circle(6), 'evenodd')],
  gem: [fill('M30 28H70L83 44L50 81L17 44ZM27 43h46v2.6h-46Z', 'evenodd')],
  anchor: [line('M50 32V78M35 45H65M25 59C27 72 38 79 50 79C62 79 73 72 75 59', 6), line(circle(6, 50, 25), 4.5)],
  hex3: [fill(regular(6, 14, 0, 50, 33)), fill(regular(6, 14, 0, 36.5, 58)), fill(regular(6, 14, 0, 63.5, 58))],
  delta: [fill(regular(3, 33, 0, 50, 56) + regular(3, 14, 0, 50, 58), 'evenodd')],
  infinity: [line('M50 50C42 37 25 37 25 50C25 63 42 63 50 50C58 37 75 37 75 50C75 63 58 63 50 50Z', 7)],
  heart: [fill('M50 80L24 52A15.5 15.5 0 0 1 50 34A15.5 15.5 0 0 1 76 52Z')],
  globe: [line(circle(27), 4.5), line('M23 50H77M50 23C36 36 36 64 50 77M50 23C64 36 64 64 50 77', 4)],
  wolf: [fill(`M23 19L38 34H62L77 19L75 49L63 64L50 82L37 64L25 49Z${circle(3.8, 40, 47)}${circle(3.8, 60, 47)}M44 66H56L50 73Z`, 'evenodd')],
  bear: [fill(circle(10, 29, 31)), fill(circle(10, 71, 31)), fill(`${circle(27, 50, 55)}${circle(3.6, 40, 50)}${circle(3.6, 60, 50)}M44 62H56L50 69Z`, 'evenodd')],
  hare: [fill('M41 50C34 33 33 14 39 12C46 14 47 33 45 50Z'), fill('M59 50C66 33 67 14 61 12C54 14 53 33 55 50Z'), fill(`${circle(20, 50, 62)}${circle(3, 42, 59)}${circle(3, 58, 59)}`, 'evenodd')],
  rocket: [fill(`M50 13C62 23 66 40 64 60H36C34 40 38 23 50 13Z${circle(6.5, 50, 38)}`, 'evenodd'), fill('M36 48L23 66H37Z'), fill('M64 48L77 66H63Z'), fill('M42 63H58L50 85Z')],
  piston: [fill('M31 20H69V44H31ZM31 26.5H69V29.5H31ZM31 33H69V36H31Z', 'evenodd'), fill('M45 44H55L58 68H42Z'), fill(`${circle(11, 50, 73)}${circle(4.8, 50, 73)}`, 'evenodd')],
  compass: [line(circle(29), 5), fill(star(4, 25, 6.5, 0)), fill(circle(3.6))],
  key: [fill(`${circle(14, 33, 50)}${circle(6, 33, 50)}`, 'evenodd'), fill('M46 46.5H84V53.5H46Z'), fill('M70 53H76V63H70Z'), fill('M79 53H84V60H79Z')],
  comet: [fill('M57 31L13 72L30 67L21 84L63 45Z'), fill(circle(13, 64, 37))],
  snowflake: [line('M50 18V82M22 34L78 66M22 66L78 34', 5.5), line('M50 29L42 22M50 29L58 22M50 71L42 78M50 71L58 78M31 39L24 46M31 39L28 29M69 61L76 54M69 61L72 71M31 61L28 71M31 61L24 54M69 39L72 29M69 39L76 46', 3.8)],
  feather: [fill('M72 16C48 24 33 45 29 71L25 84L32 79C53 70 69 49 74 20ZM31 76L66 30L67.5 31.2L32.5 77.2Z', 'evenodd')],
  trophy: [fill('M31 19H69V34C69 48 61 57 50 57C39 57 31 48 31 34Z'), line('M31 25H21C21 40 29 45 34 45M69 25H79C79 40 71 45 66 45', 4.5), fill('M46 56H54V69H46Z'), fill('M35 69H65V78H35Z')],
  planet: [fill(circle(19)), { ...line('M12 50a38 11 0 1 0 76 0a38 11 0 1 0 -76 0', 4.5), t: 'rotate(-18 50 50)' }],
  turbo: [fill(`${circle(32)}${circle(25.5)}`, 'evenodd'), ...Array.from({ length: 8 }, (_, i) => fill('M50 50Q59 37 51 26L56 25Q67 39 53 51Z', null, `rotate(${i * 45} 50 50)`)), fill(circle(6))],
  mountain_sun: [fill(circle(11, 64, 33)), fill('M14 76L39 40L51 56L59 47L86 76Z')],
};

// ---- Accent shapes. `shape` is the id of the logo's badge shape, for accents that follow it ----
export function accentArt(id, shapeId) {
  switch (id) {
    case 'inset': return [{ ...line(SHAPE_PATHS[shapeId] || SHAPE_PATHS.circle, 2.8), t: 'translate(50 50) scale(0.82) translate(-50 -50)', inset: true }];
    case 'ring': return [line(circle(33), 2.6)];
    case 'underline': return [fill('M30 71H70A2.5 2.5 0 0 1 70 76H30A2.5 2.5 0 0 1 30 71Z')];
    case 'bars': return [fill('M24 68H76V72H24Z'), fill('M32 76H68V79.5H32Z')];
    case 'dots3': return [fill(circle(3.4, 38, 76)), fill(circle(3.4, 50, 76)), fill(circle(3.4, 62, 76))];
    case 'side_stars': return [fill(star(5, 7, 3, 0, 22, 50)), fill(star(5, 7, 3, 0, 78, 50))];
    case 'wings_back': return [fill('M50 40C36 24 16 20 0 26C6 31 10 36 13 41C8 41 4 42 1 44C9 51 17 54 23 54C20 57 18 60 17 63C28 67 42 62 50 54Z'),
      fill('M50 40C36 24 16 20 0 26C6 31 10 36 13 41C8 41 4 42 1 44C9 51 17 54 23 54C20 57 18 60 17 63C28 67 42 62 50 54Z', null, MIRROR)];
    case 'laurel': return [{ ...line('M40 92C14 84 2 58 14 30', 5.5, 'round'), dash: '0.1 8.5' }, { ...line('M60 92C86 84 98 58 86 30', 5.5, 'round'), dash: '0.1 8.5' },
      line('M40 92C14 84 2 58 14 30', 1.6), line('M60 92C86 84 98 58 86 30', 1.6)];
    case 'burst_back': return [fill(star(22, 50, 43, 0))];
    case 'banner': return [fill('M8 60H92L85 68L92 76H8L15 68Z')];
    case 'crown_top': return [fill('M38 16L35 2L44 9L50 0L56 9L65 2L62 16Z')];
    case 'chevron_low': return [fill('M36 68L50 77L64 68V73L50 82L36 73Z')];
    case 'ring_double': return [line(circle(37), 2.2), line(circle(32), 1.4)];
    case 'ring_dots': return Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(50, 50, 38, i * 15); return fill(circle(1.7, x, y)); });
    case 'stars_arc': return [-48, -24, 0, 24, 48].map((a) => { const [x, y] = polar(50, 52, 38, a); return fill(star(5, a === 0 ? 6 : 4.6, a === 0 ? 2.5 : 1.9, 0, x, y)); });
    case 'pinstripes': return [line('M12 43H88', 1.6), line('M12 57H88', 1.6)];
    case 'corner_dots': return [[22, 22], [78, 22], [22, 78], [78, 78]].map(([x, y]) => fill(circle(3.2, x, y)));
    case 'ribbon_tails': return [fill('M16 66H84V80H16Z'), fill('M16 66L5 70L10 76L5 82L16 80Z'), fill('M84 66L95 70L90 76L95 82L84 80Z')];
    case 'rays_back': return [fill(rays(24, 40, 58, 3.2))];
    case 'flags_crossed': {
      const flag = 'M58 8L86 16L74 40L46 32ZM62 13l6 2-2.6 5.4-6-1.8ZM73 16l6 1.8-2.6 5.4-6-1.8ZM58 24l6 1.8-2.6 5.4-6-1.8ZM69 27.4l6 1.8-2.6 5.4-6-1.8Z';
      return [line('M18 94L60 6', 3.2), fill(flag, 'evenodd'), { ...line('M18 94L60 6', 3.2), t: MIRROR }, fill(flag, 'evenodd', MIRROR)];
    }
    case 'shield_back': return [{ ...fill(SHAPE_PATHS[shapeId] || SHAPE_PATHS.circle), t: 'translate(50 50) scale(1.14) translate(-50 -50)' }];
    case 'halo_back': return [fill(circle(52) + circle(46), 'evenodd')];
    default: return [];
  }
}

// Paths that curved text follows.
export const TEXT_ARC = { arc: 'M17 52A33 33 0 0 1 83 52', arc_down: 'M13 48A37 37 0 0 0 87 48' };

// ---- Patterns: drawn inside the badge shape in a second colour, clipped to it ----
export function patternArt(id) {
  switch (id) {
    case 'split': return 'M50 -5H105V105H50Z';
    case 'split_diag': return 'M-5 105L105 -5V105Z';
    case 'band_top': return 'M-5 -5H105V33H-5Z';
    case 'band_mid': return 'M-5 41H105V59H-5Z';
    case 'stripes': return Array.from({ length: 7 }, (_, i) => `M${i * 16 - 2} -5h8v110h-8Z`).join('');
    case 'pinstripe': return Array.from({ length: 14 }, (_, i) => `M${i * 8 + 1} -5h1.3v110h-1.3Z`).join('');
    case 'chequer': { let d = ''; for (let i = 0; i < 9; i += 1) for (let j = 0; j < 9; j += 1) if ((i + j) % 2 === 0) d += `M${i * 12.5 - 6} ${j * 12.5 - 6}h12.5v12.5h-12.5Z`; return d; }
    case 'carbon': { let d = ''; for (let i = 0; i < 26; i += 1) for (let j = 0; j < 26; j += 1) if ((i + j) % 2 === 0) d += `M${i * 4} ${j * 4}h4v2h-4Z`; else d += `M${i * 4} ${j * 4}h2v4h-2Z`; return d; }
    case 'sunburst': return rays(18, 0, 80, 5);
    case 'rings': return [44, 34, 24, 14].map((r) => circle(r) + circle(r - 4)).join('');
    default: return '';
  }
}
