// Code-drawn backdrops for the Test Track and the factory hall: first versions of the
// track_backdrop and factory_wall art slots. A supplied file replaces them. Pure: returns SVG markup.
const hash = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// The proving ground at dusk: mountains, hills and trees, a grandstand with its crowd, floodlights and the pits.
export function trackBackdrop() {
  const W = 400; const H = 120;
  let crowd = '';
  for (let x = 152; x < 246; x += 2.2) for (let row = 0; row < 4; row += 1) {
    const c = ['#e8d9c6', '#c8372d', '#2f5fd0', '#e9b84d', '#d8d2c8', '#5a8a6a'][Math.floor(hash(x * 3 + row) * 6)];
    crowd += `<circle cx="${(x + (row % 2) * 1.1).toFixed(1)}" cy="${(92 - row * 4.2).toFixed(1)}" r=".9" fill="${c}" fill-opacity=".7"/>`;
  }
  let trees = '';
  for (let x = -4; x < W + 4; x += 5 + hash(x) * 4) { const t = 6 + hash(x + 9) * 7; trees += `<path d="M${x.toFixed(1)} 104L${(x + 3).toFixed(1)} ${(104 - t).toFixed(1)}L${(x + 6).toFixed(1)} 104Z" fill="#141a1d"/>`; }
  const tower = (x) => `<path d="M${x} 104V44" stroke="#2b3036" stroke-width="1.4"/><rect x="${x - 6}" y="40" width="12" height="5" rx="1" fill="#2b3036"/>`
    + [-4, 0, 4].map((d) => `<circle cx="${x + d}" cy="42.5" r="1.3" fill="#fff6dd"/>`).join('') + `<circle cx="${x}" cy="42.5" r="12" fill="url(#tbGlow)"/>`;
  let windows = '';
  for (let x = 290; x < 352; x += 6) windows += `<rect x="${x}" y="88" width="4" height="4" fill="#ffd38a" fill-opacity="${0.4 + hash(x) * 0.5}"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="tbFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55606c"/><stop offset="1" stop-color="#3a434c"/></linearGradient>
      <linearGradient id="tbMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3238"/><stop offset="1" stop-color="#1a2024"/></linearGradient>
      <radialGradient id="tbGlow"><stop offset="0" stop-color="#fff2cc" stop-opacity=".55"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></radialGradient>
      <linearGradient id="tbStand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4048"/><stop offset="1" stop-color="#1f2328"/></linearGradient>
    </defs>
    <path d="M0 74L30 52L52 62L84 38L112 56L140 46L170 64L200 44L236 60L262 40L300 58L330 46L364 62L400 50V120H0Z" fill="url(#tbFar)" opacity=".75"/>
    <path d="M84 38L92 44L88 45L96 50L84 46L78 49Z" fill="#c9d0d8" opacity=".35"/><path d="M262 40L270 46L266 47L274 52L262 48L256 51Z" fill="#c9d0d8" opacity=".35"/>
    <path d="M0 92C40 78 80 84 120 80S200 70 240 80S320 74 360 82L400 80V120H0Z" fill="url(#tbMid)"/>
    ${trees}
    ${tower(140)}${tower(256)}
    <path d="M148 104V84L156 74H244L252 84V104Z" fill="url(#tbStand)"/>
    <path d="M144 76L160 64H240L256 76Z" fill="#4a5058"/><path d="M144 76H256" stroke="#fff" stroke-opacity=".15" stroke-width=".6"/>
    ${[166, 186, 206, 226].map((x) => `<path d="M${x} 66V78" stroke="#2b3036" stroke-width="1"/>`).join('')}
    ${crowd}
    <rect x="284" y="84" width="74" height="20" fill="#2a2f35"/><rect x="284" y="82" width="74" height="3" fill="#3c4248"/>${windows}
    <path d="M300 82V70H312V82" fill="#2a2f35"/><rect x="302" y="72" width="8" height="5" fill="#9cc6e6" fill-opacity=".5"/>
  </svg>`;
}

// The factory hall: roof trusses, tall daylight windows between steel columns, and hanging lamps.
export function factoryWall() {
  const W = 400; const H = 100;
  let bays = '';
  for (let x = 0; x < W; x += 50) {
    bays += `<rect x="${x + 8}" y="14" width="34" height="40" fill="url(#fwWin)"/>`
      + `<path d="M${x + 25} 14V54M${x + 8} 34H${x + 42}" stroke="#2a2b2f" stroke-width="1.2"/>`
      + `<path d="M${x + 9} 15H${x + 41}" stroke="#fff" stroke-opacity=".25" stroke-width=".5"/>`
      + `<path d="M${x + 8} 54L${x - 2} 100H${x + 52}L${x + 42} 54Z" fill="url(#fwShaft)"/>`
      + `<rect x="${x - 2}" y="0" width="4" height="${H}" fill="url(#fwCol)"/>`
      + `<path d="M${x + 25} 0V8" stroke="#111214" stroke-width=".6"/><path d="M${x + 20} 12L${x + 22} 8H${x + 28}L${x + 30} 12Z" fill="#3a3c41"/><ellipse cx="${x + 25}" cy="12.4" rx="5" ry="1.2" fill="#fff4d6"/>`;
  }
  let truss = '';
  for (let x = 0; x < W; x += 12.5) truss += `<path d="M${x} 1L${x + 6.25} 8L${x + 12.5} 1" fill="none" stroke="#2f3034" stroke-width="1"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="fwBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1012"/><stop offset=".5" stop-color="#1b1c1f"/><stop offset="1" stop-color="#25262a"/></linearGradient>
      <linearGradient id="fwWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9cfe0" stop-opacity=".55"/><stop offset="1" stop-color="#6f8aa0" stop-opacity=".25"/></linearGradient>
      <linearGradient id="fwShaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe2f0" stop-opacity=".09"/><stop offset="1" stop-color="#cfe2f0" stop-opacity="0"/></linearGradient>
      <linearGradient id="fwCol" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0c0d0e"/><stop offset=".4" stop-color="#34363b"/><stop offset="1" stop-color="#0c0d0e"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#fwBack)"/>
    <rect width="${W}" height="9" fill="#151618"/>${truss}<path d="M0 8.5H${W}" stroke="#3a3b40" stroke-width="1"/>
    ${bays}
    <rect y="62" width="${W}" height="2" fill="#0e0f10"/><path d="M0 62H${W}" stroke="#fff" stroke-opacity=".06" stroke-width=".4"/>
  </svg>`;
}
