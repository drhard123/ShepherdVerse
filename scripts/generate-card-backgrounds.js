/* global __dirname, Buffer */
// Draws the verse card backgrounds in assets/cards and the screen artwork in assets/divine.
// All artwork is original and generated here.
// Usage: node scripts/generate-card-backgrounds.js [id ...]   (needs Edge or Chrome; set BROWSER to override)
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

const W = 1080;
let H = 1350;
const assets = path.resolve(__dirname, '../assets');
// Everything else is a 1080 x 1350 verse card.
const SCREENS = { header: 900, dawn: 2340 };

// Seeded so that every run draws the same picture.
function random(seed) {
  let s = seed;
  return (min = 0, max = 1) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return min + (s / 4294967296) * (max - min);
  };
}
const f = n => n.toFixed(1);
const gradient = (id, stops, attrs = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const radial = (id, stops, attrs = '') =>
  `<radialGradient id="${id}" ${attrs}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const blur = (id, size) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${size}"/></filter>`;
const full = fill => `<rect width="${W}" height="${H}" fill="${fill}"/>`;

// Soft clouds: fractal noise turned into the opacity of a flat colour.
const clouds = (id, colour, seed, density, frequency = '0.0028 0.0075') => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(colour.slice(i, i + 2), 16) / 255);
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="6" seed="${seed}"/>
    <feColorMatrix values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 3.4 0 0 0 ${density}"/></filter>`;
};
const rays = (r, x, y, count, length, from, to, fill) => Array.from({ length: count }, (_, i) => {
  const a = from + ((to - from) * (i + r(0.1, 0.9))) / count;
  const w = r(0.008, 0.045);
  const point = t => `${f(x + Math.cos(t) * length)},${f(y + Math.sin(t) * length)}`;
  return `<polygon points="${x},${y} ${point(a - w)} ${point(a + w)}" fill="${fill}" opacity="${f(r(0.25, 0.95))}"/>`;
}).join('');
const stars = (r, count, maxY) => Array.from({ length: count }, () => {
  const size = r() ** 5 * 3.2 + 0.7;
  return `<circle cx="${f(r(0, W))}" cy="${f(r(0, maxY))}" r="${f(size)}" fill="${r() > 0.75 ? '#FFE9B8' : '#FFFFFF'}" opacity="${f(r(0.3, 1))}"/>`;
}).join('');
// A smooth ridge line: a few sine waves, closed down to the bottom edge.
const ridge = (r, y, height, rough = 1) => {
  const waves = [1, 2.3, 4.1, 8.7, 17].map((k, i) => [k * r(0.8, 1.2), r(0, 6.28), i < 2 ? 1 / (i + 1) : rough / (i + 1.5)]);
  let d = `M0,${H}`;
  for (let x = 0; x <= W; x += 6) {
    d += ` L${x},${f(y - height * waves.reduce((sum, [k, p, a]) => sum + a * Math.sin((x / W) * 6.28 * k + p), 0) * 0.5)}`;
  }
  return `${d} L${W},${H}Z`;
};
// Rugged mountains by midpoint displacement.
const mountains = (r, y, height, detail = 0.52) => {
  let line = [y + r(-0.3, 0.3) * height, y - height * r(0.5, 0.8), y + height * 0.25, y - height * r(0.3, 0.7), y + r(-0.3, 0.3) * height];
  for (let step = height * 0.5; line.length < 500; step *= detail) {
    line = line.flatMap((v, i) => (i ? [(line[i - 1] + v) / 2 + r(-step, step), v] : [v]));
  }
  return `M0,${H} ${line.map((v, i) => `L${f((i / (line.length - 1)) * W)},${f(v)}`).join(' ')} L${W},${H}Z`;
};
const cross = (x, base, height, colour) => {
  const w = height * 0.075;
  return `<g fill="${colour}"><rect x="${f(x - w / 2)}" y="${f(base - height)}" width="${f(w)}" height="${f(height)}"/>
    <rect x="${f(x - height * 0.29)}" y="${f(base - height * 0.76)}" width="${f(height * 0.58)}" height="${f(w)}"/></g>`;
};
// A branch along a quadratic curve with paired, veined leaves.
const branch = (r, [x0, y0], [cx, cy], [x1, y1], leaves, size, colours) => {
  let art = `<path d="M${x0},${y0} Q${cx},${cy} ${x1},${y1}" fill="none" stroke="#6B6B3A" stroke-width="5" stroke-linecap="round"/>`;
  for (let i = 1; i <= leaves; i++) {
    const t = i / leaves;
    const x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1;
    const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1;
    const angle = Math.atan2(2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx)) * 57.3;
    for (const side of [-1, 1]) {
      const l = size * (1.1 - t * 0.45) * r(0.85, 1.15);
      const w = l * 0.17;
      art += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(angle + side * r(32, 55))})">
        <path d="M0,0 C${f(l * 0.3)},${f(-w * 1.5)} ${f(l * 0.75)},${f(-w)} ${f(l)},0 C${f(l * 0.75)},${f(w)} ${f(l * 0.3)},${f(w * 1.5)} 0,0Z" fill="${colours[Math.floor(r(0, colours.length))]}"/>
        <path d="M4,0 L${f(l * 0.9)},0" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="1.6"/></g>`;
      if (i % 3 === 0 && side === 1) art += `<ellipse cx="${f(x + r(-16, 16))}" cy="${f(y + 24)}" rx="11" ry="15" fill="#4B4A2A"/>`;
    }
  }
  return art;
};

const SCENES = {
  // Light falling from above, behind the title of every screen.
  header() {
    const r = random(63);
    return `<defs>
      ${gradient('base', [[0, '#3F7A3D'], [0.3, '#2A5C2D'], [1, '#17391B']])}
      ${radial('glow', [[0, '#FFE9A8', 0.62], [0.35, '#E9C766', 0.24], [1, '#E9C766', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="-60" r="640"`)}
      ${radial('ray', [[0, '#FFF1C4', 0.5], [0.5, '#F3D27C', 0.17], [1, '#F3D27C', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="-120" r="1000"`)}
      ${clouds('c', '#BFE0B4', 19, -1.75)}${blur('b', 7)}</defs>
      ${full('url(#base)')}<rect width="${W}" height="${H}" filter="url(#c)" opacity=".16"/>
      <g filter="url(#b)">${rays(r, 540, -120, 20, 1200, 0.3, 2.84, 'url(#ray)')}</g>${full('url(#glow)')}
      <g fill="none" stroke="#F3D27C">${[250, 335, 420, 505].map((d, i) => `<circle cx="540" cy="-60" r="${d}" stroke-width="2" opacity="${0.24 - i * 0.05}"/>`).join('')}</g>`;
  },
  // The first light of morning over a hill with a cross, behind onboarding.
  dawn() {
    const r = random(52);
    return `<defs>
      ${gradient('sky', [[0, '#07160F'], [0.38, '#12362A'], [0.62, '#2F6049'], [0.76, '#A79A58'], [0.85, '#F4CB78']])}
      ${radial('sun', [[0, '#FFFDF0'], [0.1, '#FFF0BE', 0.95], [0.4, '#FFD98A', 0.38], [1, '#FFD98A', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="1960" r="760"`)}
      ${radial('ray', [[0, '#FFF1C4', 0.6], [0.55, '#FFE3A0', 0.14], [1, '#FFE3A0', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="1960" r="1750"`)}
      ${clouds('c', '#FFE2A8', 27, -1.8, '0.002 0.009')}${blur('b', 10)}
      ${gradient('m', [[0.45, '#000'], [0.72, '#999'], [0.86, '#fff']])}<mask id="k">${full('url(#m)')}</mask>
      ${gradient('hill', [[0, '#14301F'], [1, '#050D08']], 'gradientUnits="userSpaceOnUse" x1="0" y1="2000" x2="0" y2="2340"')}</defs>
      ${full('url(#sky)')}<g opacity=".8">${stars(r, 260, 1150)}</g>
      <g mask="url(#k)" opacity=".5"><rect width="${W}" height="${H}" filter="url(#c)"/></g>
      <g filter="url(#b)">${rays(r, 540, 1960, 22, 1900, 3.35, 6.07, 'url(#ray)')}</g>${full('url(#sun)')}
      <path d="${ridge(r, 2050, 70)}" fill="#3C5B3A" opacity=".8"/>
      <path d="M0,${H} L0,2160 C240,2130 380,2042 540,2036 C700,2042 850,2130 ${W},2150 L${W},${H}Z" fill="url(#hill)"/>
      ${cross(540, 2046, 210, '#0C1D13')}`;
  },
  heaven() {
    const r = random(11);
    return `<defs>
      ${gradient('sky', [[0, '#F7D58B'], [0.2, '#D99A4E'], [0.45, '#7D5160'], [0.72, '#33305C'], [1, '#14173A']])}
      ${radial('glow', [[0, '#FFFDF0'], [0.25, '#FFEDB5', 0.85], [1, '#FFD27A', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="20" r="720"`)}
      ${radial('ray', [[0, '#FFFBE6', 0.75], [0.5, '#FFE3A0', 0.28], [1, '#FFE3A0', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="-80" r="1350"`)}
      ${clouds('c1', '#FFF1D0', 4, -1.65)}${clouds('c2', '#8D86B8', 21, -1.45)}${blur('b', 7)}
      ${gradient('m1', [[0, '#fff'], [0.24, '#fff'], [0.42, '#000']])}${gradient('m2', [[0.66, '#000'], [0.95, '#fff']])}
      <mask id="top">${full('url(#m1)')}</mask><mask id="bottom">${full('url(#m2)')}</mask></defs>
      ${full('url(#sky)')}${full('url(#glow)')}
      <g mask="url(#top)"><rect width="${W}" height="${H}" filter="url(#c1)"/></g>
      <g filter="url(#b)" style="mix-blend-mode:screen">${rays(r, 540, -80, 22, 1500, 0.35, 2.79, 'url(#ray)')}</g>
      <g mask="url(#bottom)"><rect width="${W}" height="${H}" filter="url(#c2)"/></g>`;
  },
  calvary() {
    const r = random(5);
    return `<defs>
      ${gradient('sky', [[0, '#1B1238'], [0.3, '#4A1F55'], [0.52, '#94364F'], [0.68, '#DE6B3C'], [0.8, '#FFC66B']])}
      ${radial('sun', [[0, '#FFFBE8'], [0.12, '#FFE9A8', 0.95], [0.4, '#FFB95A', 0.45], [1, '#FF9A4A', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="1045" r="620"`)}
      ${radial('ray', [[0, '#FFF3C4', 0.7], [0.6, '#FFC978', 0.12], [1, '#FFC978', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="1045" r="900"`)}
      ${clouds('c', '#FFB27A', 9, -1.8, '0.002 0.011')}${blur('b', 8)}
      ${gradient('m', [[0.1, '#000'], [0.5, '#999'], [0.75, '#fff']])}<mask id="k">${full('url(#m)')}</mask>
      ${gradient('hill', [[0, '#2A1230'], [1, '#0C0614']])}</defs>
      ${full('url(#sky)')}<g opacity=".7">${stars(r, 90, 480)}</g>
      <g mask="url(#k)" opacity=".6"><rect width="${W}" height="${H}" filter="url(#c)"/></g>
      <g filter="url(#b)">${rays(r, 540, 1045, 20, 1000, 3.3, 6.12, 'url(#ray)')}</g>${full('url(#sun)')}
      <path d="${ridge(r, 1135, 46)}" fill="#5B2440" opacity=".85"/>
      <path d="M0,${H} L0,1225 C220,1200 360,1085 540,1078 C720,1085 860,1200 ${W},1215 L${W},${H}Z" fill="url(#hill)"/>
      ${cross(540, 1090, 250, '#1A0B20')}${cross(368, 1135, 178, '#1A0B20')}${cross(712, 1135, 178, '#1A0B20')}`;
  },
  bethlehem() {
    const r = random(23);
    const houses = Array.from({ length: 17 }, (_, i) => {
      const w = r(48, 88);
      const h = r(40, 105);
      const x = 215 + i * 39;
      const y = 1200 - 40 * Math.sin((i / 16) * 3.14);
      const roof = r() > 0.72 ? `<ellipse cx="${f(x + w / 2)}" cy="${f(y - h)}" rx="${f(w / 2.6)}" ry="${f(w / 2.8)}"/>` : '';
      const light = r() > 0.35 ? `<rect x="${f(x + w * 0.4)}" y="${f(y - h * 0.65)}" width="9" height="15" rx="4" fill="#FFD27A"/>` : '';
      return `<g fill="#0A1028"><rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h + 90)}"/>${roof}${light}</g>`;
    }).join('');
    // Four long, thin points: both control points sit close to the centre.
    const flare = (w, h) => {
      const n = 7;
      const at = (x, y) => `${f(540 + x)},${f(215 + y)}`;
      const ends = [[0, -h], [w, 0], [0, h * 1.7], [-w, 0]];
      return `M${at(...ends[0])} ${ends.map(([x, y], i) => {
        const [x2, y2] = ends[(i + 1) % 4];
        const [cx, cy] = [Math.sign(x + x2) * n, Math.sign(y + y2) * n];
        return `C${at(cx, cy)} ${at(cx, cy)} ${at(x2, y2)}`;
      }).join(' ')}Z`;
    };
    return `<defs>
      ${gradient('sky', [[0, '#050A20'], [0.45, '#10204D'], [0.75, '#29407C'], [0.9, '#5E6BA3']])}
      ${radial('glow', [[0, '#FFFFFF', 0.95], [0.12, '#CFE0FF', 0.55], [1, '#7FA2FF', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="215" r="400"`)}
      ${gradient('beam', [[0, '#EAF1FF', 0.42], [1, '#EAF1FF', 0]])}${clouds('c', '#8EA6E8', 33, -1.7, '0.0022 0.0042')}${blur('b', 16)}${blur('s', 2)}</defs>
      ${full('url(#sky)')}<g opacity=".5" transform="rotate(-28 540 500) scale(1.5) translate(-180 -180)"><rect width="${W}" height="700" filter="url(#c)" opacity=".55"/></g>
      ${stars(r, 420, 1080)}<polygon points="528,215 552,215 690,1180 390,1180" fill="url(#beam)" filter="url(#b)"/>
      ${full('url(#glow)')}<path d="${flare(165, 170)}" fill="#FFFFFF" filter="url(#s)"/>
      <g transform="rotate(45 540 215)"><path d="${flare(62, 38)}" fill="#FFF6DA" filter="url(#s)"/></g>
      <path d="${ridge(r, 1165, 70)}" fill="#1B2A5C"/>${houses}<path d="${ridge(r, 1222, 34)}" fill="#050918"/>`;
  },
  waters() {
    const r = random(41);
    const layers = [[905, 190, '#6C98AB'], [965, 120, '#437489'], [1012, 70, '#255468']].map(([y, h, c]) => `<path d="${mountains(r, y, h)}" fill="${c}"/>`).join('');
    const ripples = Array.from({ length: 85 }, () => {
      const y = r(1060, 1340);
      const w = r(30, 210) * ((y - 945) / 280);
      const x = r() > 0.45 ? 540 + r(-1, 1) * 160 : r(0, W);
      return `<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(1.2 + (y - 1045) / 130)}" rx="2" fill="#FFE8C2" opacity="${f(r(0.12, 0.5))}"/>`;
    }).join('');
    const reeds = Array.from({ length: 46 }, () => {
      const left = r() > 0.5;
      const x = left ? r(-10, 210) : r(870, 1090);
      const h = r(90, 270) * (1 - Math.abs(left ? x : W - x) / 340);
      return `<path d="M${f(x)},${H} q${f(r(-8, 8))},${f(-h * 0.6)} ${f(r(-34, 34))},${f(-h)}" fill="none" stroke="#08222D" stroke-width="${f(r(3, 6))}" stroke-linecap="round"/>`;
    }).join('');
    return `<defs>
      ${gradient('sky', [[0, '#0F3349'], [0.4, '#245A73'], [0.56, '#5C8A92'], [0.68, '#D9BF9C'], [0.74, '#F6CFA0']])}
      ${radial('sun', [[0, '#FFFDF2'], [0.08, '#FFF0C8', 0.95], [0.35, '#FFD9A0', 0.4], [1, '#FFD9A0', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="885" r="400"`)}
      ${gradient('lake', [[0, '#F3CC9F', 0.35], [0.2, '#2B6076', 0.55], [1, '#071F2B', 0.97]])}
      ${clouds('c', '#FFE3C4', 14, -1.75, '0.002 0.012')}${blur('b', 5)}${gradient('m', [[0, '#222'], [0.35, '#444'], [0.62, '#fff'], [0.7, '#000']])}
      <mask id="k">${full('url(#m)')}</mask><clipPath id="water"><rect y="1042" width="${W}" height="${H}"/></clipPath><clipPath id="land"><rect width="${W}" height="1042"/></clipPath></defs>
      ${full('url(#sky)')}<g mask="url(#k)" opacity=".65"><rect width="${W}" height="${H}" filter="url(#c)"/></g>${full('url(#sun)')}
      <g clip-path="url(#land)">${layers}</g>
      <g clip-path="url(#water)"><rect y="1042" width="${W}" height="308" fill="#2B6076"/>
        <g transform="translate(0 2084) scale(1 -1)" filter="url(#b)" opacity=".75">${full('url(#sky)')}${full('url(#sun)')}${layers}</g>
        <rect y="1042" width="${W}" height="308" fill="url(#lake)"/>${ripples}</g>${reeds}`;
  },
  glass() {
    const r = random(77);
    const colours = ['#B3202E', '#1F4FA3', '#D9992B', '#1C7A55', '#6A2E91', '#2F86B8', '#C4552B', '#E3B94A', '#274B9B', '#8E1F4C'];
    // Panes fan out from the window in rings with jittered corners.
    const rings = [0, 190, 380, 570, 760, 950, 1150];
    const n = 26;
    const p = rings.map((d, k) => Array.from({ length: n }, (_, i) => {
      const a = ((i + (k % 2) * 0.5 + r(-0.16, 0.16)) / n) * 6.283;
      return [540 + Math.cos(a) * (d + r(-28, 28)), 675 + Math.sin(a) * (d + r(-28, 28)) * 1.12];
    }));
    let panes = '';
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const odd = k % 2;
        const a = [p[k][i], p[k][j], p[k + 1][odd ? j : i]];
        const b = [p[k + 1][i], p[k + 1][j], p[k][odd ? i : j]];
        for (const t of [a, b]) panes += `<polygon points="${t.map(q => q.map(f).join(',')).join(' ')}" fill="${colours[Math.floor(r(0, colours.length))]}" fill-opacity="${f(r(0.7, 1))}"/>`;
      }
    }
    const arch = i => `M${150 + i},${1235 - i} L${150 + i},560 C${150 + i},${330 + i * 0.6} ${390 + i * 0.4},${175 + i} 540,${95 + i * 1.5} C${690 - i * 0.4},${175 + i} ${930 - i},${330 + i * 0.6} ${930 - i},560 L${930 - i},${1235 - i}Z`;
    return `<defs>
      ${radial('light', [[0, '#FFF6D8', 0.6], [0.55, '#FFE9B0', 0.12], [1, '#000018', 0.55]], `gradientUnits="userSpaceOnUse" cx="540" cy="420" r="1000"`)}
      ${radial('inner', [[0, '#2B3C7E'], [0.55, '#16214F'], [1, '#0A1030']], `gradientUnits="userSpaceOnUse" cx="540" cy="330" r="900"`)}
      ${gradient('gold', [[0, '#FFF0B8'], [0.5, '#D4A437'], [1, '#8C6217']])}
      ${radial('halo', [[0, '#FFE9A8', 0.6], [1, '#FFE9A8', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="285" r="230"`)}
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .9 0 0 0 -.32"/></filter></defs>
      ${full('#0B0B18')}<g stroke="#0B0B18" stroke-width="9" stroke-linejoin="round">${panes}</g>
      <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".5"/>${full('url(#light)')}
      <path d="${arch(0)}" fill="url(#inner)" stroke="#0B0B18" stroke-width="34"/><path d="${arch(0)}" fill="none" stroke="url(#gold)" stroke-width="12"/>
      <path d="${arch(26)}" fill="none" stroke="url(#gold)" stroke-width="3" opacity=".8"/>
      ${full('url(#halo)')}${cross(540, 365, 155, 'url(#gold)')}`;
  },
  dove() {
    const r = random(8);
    return `<defs>
      ${gradient('sky', [[0, '#8DB9DC'], [0.35, '#C4DDEC'], [0.7, '#F1EFE4'], [1, '#FBE9CC']])}
      ${radial('glow', [[0, '#FFFFFF'], [0.3, '#FFFFFF', 0.75], [1, '#FFFFFF', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="235" r="560"`)}
      ${radial('ray', [[0, '#FFFFFF', 0.95], [0.6, '#FFF7DF', 0.35], [1, '#FFF7DF', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="235" r="1200"`)}
      ${clouds('c', '#FFFFFF', 17, -1.4)}${blur('b', 9)}${gradient('m', [[0, '#bbb'], [0.32, '#444'], [0.7, '#333'], [0.9, '#fff']])}<mask id="k">${full('url(#m)')}</mask>
      ${gradient('wing', [[0, '#FFFFFF'], [1, '#C6D8E8']])}
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#2E5E86" flood-opacity=".45"/></filter></defs>
      ${full('url(#sky)')}<g mask="url(#k)"><rect width="${W}" height="${H}" filter="url(#c)"/></g>
      <g filter="url(#b)">${rays(r, 540, 235, 30, 1300, 0, 6.283, 'url(#ray)')}</g>${full('url(#glow)')}
      <g filter="url(#shadow)" fill="url(#wing)" stroke="#9DB9CF" stroke-width="2.5" stroke-linejoin="round" transform="translate(540 240)">
        ${[-1, 1].map(side => `<g transform="scale(${side} 1)">
          <path d="M14,-26 C62,-92 128,-132 236,-140 C226,-122 214,-112 200,-104 C216,-104 222,-102 230,-98 C214,-80 196,-72 178,-68 C192,-66 198,-62 204,-57 C184,-42 166,-37 148,-36 C158,-32 164,-28 168,-21 C140,-4 112,2 84,4 C60,10 34,16 12,24Z"/>
          <path d="M40,-22 C88,-62 134,-84 196,-103 M36,-8 C84,-36 124,-50 176,-67 M32,6 C70,-14 104,-24 146,-36" fill="none"/></g>`).join('')}
        <path d="M0,22 L-46,104 C-30,100 -22,104 -15,112 C-10,106 -5,106 0,114 C5,106 10,106 15,112 C22,104 30,100 46,104Z"/>
        <path d="M0,-74 C15,-74 21,-60 18,-48 C30,-24 28,20 0,54 C-28,20 -30,-24 -18,-48 C-21,-60 -15,-74 0,-74Z"/>
        <path d="M-5,-72 L0,-90 L5,-72Z" fill="#E0A94A" stroke="none"/></g>`;
  },
  olive() {
    const r = random(29);
    const greens = ['#6F7F45', '#87955A', '#566B3A', '#9AA56E', '#74854F'];
    return `<defs>
      ${radial('paper', [[0, '#FFFCF2'], [0.65, '#F8EFDA'], [1, '#E6D3AC']], 'cx=".5" cy=".5" r=".78"')}
      ${gradient('gold', [[0, '#E9CB7A'], [0.5, '#B58A2E'], [1, '#E2C06A']], 'x1="0" y1="0" x2="1" y2="1"')}
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="6"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .33 0 0 0 0 .15 .5 0 0 0 -.19"/></filter>
      <filter id="wash"><feTurbulence type="fractalNoise" baseFrequency=".004" numOctaves="4" seed="12"/><feColorMatrix values="0 0 0 0 .78 0 0 0 0 .64 0 0 0 0 .36 1.4 0 0 0 -.62"/></filter>
      <filter id="shadow"><feDropShadow dx="3" dy="6" stdDeviation="5" flood-color="#5A4A20" flood-opacity=".3"/></filter></defs>
      ${full('url(#paper)')}<rect width="${W}" height="${H}" filter="url(#wash)" opacity=".5"/><rect width="${W}" height="${H}" filter="url(#grain)" opacity=".55"/>
      <rect x="46" y="46" width="988" height="1258" fill="none" stroke="url(#gold)" stroke-width="7"/><rect x="64" y="64" width="952" height="1222" fill="none" stroke="url(#gold)" stroke-width="2"/>
      <g filter="url(#shadow)">${branch(r, [30, 420], [70, 90], [560, 88], 13, 118, greens)}${branch(r, [40, 250], [130, 190], [300, 250], 6, 84, greens)}
        ${branch(r, [1050, 930], [1010, 1260], [520, 1262], 13, 118, greens)}${branch(r, [1040, 1100], [950, 1160], [780, 1100], 6, 84, greens)}</g>`;
  },
  royal() {
    const corner = `<path d="M70,330 C70,170 170,70 330,70 M70,270 C120,270 150,240 150,200 C150,170 120,160 108,180 C98,200 120,214 132,202 M270,70 C270,120 240,150 200,150 C170,150 160,120 180,108 C200,98 214,120 202,132 M150,150 C200,200 250,190 262,232 C268,262 236,270 228,248 M150,150 C200,200 190,250 232,262"/>
      <path d="M96,96 q34,-14 56,18 q-34,14 -56,-18Z M96,96 q-14,34 18,56 q14,-34 -18,-56Z" fill="url(#gold)"/>
      <circle cx="330" cy="70" r="8" fill="url(#gold)"/><circle cx="70" cy="330" r="8" fill="url(#gold)"/>`;
    const corners = ['', `translate(${W} 0) scale(-1 1)`, `translate(0 ${H}) scale(1 -1)`, `translate(${W} ${H}) scale(-1 -1)`].map(t => `<g transform="${t}">${corner}</g>`).join('');
    return `<defs>
      ${radial('velvet', [[0, '#8A1F3A'], [0.55, '#5A1026'], [1, '#260510']], 'cx=".5" cy=".42" r=".8"')}
      <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="700" y2="900" spreadMethod="reflect"><stop offset="0" stop-color="#FFF1BC"/><stop offset=".35" stop-color="#D4A437"/><stop offset=".7" stop-color="#9A6E1E"/><stop offset="1" stop-color="#F3D27C"/></linearGradient>
      <pattern id="damask" width="180" height="240" patternUnits="userSpaceOnUse"><g fill="none" stroke="#FFB9A8" stroke-width="3">
        <path id="d" d="M90,14 C126,56 142,84 90,122 C38,84 54,56 90,14Z M90,44 C104,64 108,80 90,98 C72,80 76,64 90,44Z M90,122 C112,142 140,132 138,108 M90,122 C68,142 40,132 42,108"/>
        <path d="M0,134 C36,176 52,204 0,242 M180,134 C144,176 128,204 180,242 M0,242 C22,262 50,252 48,228 M180,242 C158,262 130,252 132,228"/></g></pattern>
      ${radial('halo', [[0, '#FFD98A', 0.5], [1, '#FFD98A', 0]], `gradientUnits="userSpaceOnUse" cx="540" cy="215" r="330"`)}
      <filter id="shadow"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".5"/></filter></defs>
      ${full('url(#velvet)')}${full('url(#damask)').replace('/>', ' opacity=".09"/>')}${full('url(#halo)')}
      <g filter="url(#shadow)" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round">
        <path d="M380,48 H700 M380,${H - 48} H700 M48,380 V970 M${W - 48},380 V970"/><path d="M400,62 H680 M400,${H - 62} H680 M62,400 V950 M${W - 62},400 V950" stroke-width="2"/>${corners}</g>
      <g filter="url(#shadow)">${cross(540, 305, 175, 'url(#gold)')}<circle cx="540" cy="178" r="46" fill="none" stroke="url(#gold)" stroke-width="6"/></g>`;
  },
};

const candidates = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const browser = candidates.find(file => file && fs.existsSync(file));
if (!browser) throw new Error('Edge or Chrome not found. Set BROWSER to its path.');

async function draw(id, work) {
  // The scene is built before the first await, so parallel drawings never share H.
  H = SCREENS[id] ?? 1350;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${SCENES[id]()}</svg>`;
  const page = path.join(work, `${id}.html`);
  // The page redraws the SVG on a canvas and leaves the JPEG in its body for --dump-dom.
  fs.writeFileSync(page, `<body><script>const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=${W};c.height=${H};
    c.getContext('2d').drawImage(i,0,0);document.body.dataset.jpeg=c.toDataURL('image/jpeg',.86)};
    i.onerror=()=>{document.body.dataset.jpeg='error'};i.src='data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}'</script></body>`);
  const { stdout } = await promisify(execFile)(browser, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(work, `profile-${id}`)}`, '--virtual-time-budget=15000', '--dump-dom', `file:///${page.replace(/\\/g, '/')}`],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const data = stdout.match(/data-jpeg="data:image\/jpeg;base64,([^"]+)"/);
  if (!data) throw new Error(`Could not draw ${id}.`);
  const jpeg = Buffer.from(data[1], 'base64');
  const out = path.join(assets, SCREENS[id] ? 'divine' : 'cards');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, `${id}.jpg`), jpeg);
  console.log(`${id}.jpg  ${Math.round(jpeg.length / 1024)} KB`);
}

async function main() {
  const queue = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SCENES);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
  try {
    // Two browsers at a time is quicker without straining the computer.
    const results = await Promise.allSettled([0, 1].map(async () => {
      while (queue.length) await draw(queue.shift(), work);
    }));
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
  } finally {
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
