// Liquid Glass for the web, ported from rust-glass (MasterKPG/rust-glass, MIT/Apache-2.0).
//
// rust-glass draws its glass in a wgpu shader. A browser page cannot run that
// shader over its own DOM, so this file rebuilds the same optics with an SVG
// filter used as a backdrop-filter:
//
// - The surface is flat in the middle and curves down within `depth` of the
//   outline. A ray through the curve is bent towards the middle by up to
//   `refraction` pixels, so the edge shows the backdrop from further inside.
// - A thin ring of `outer_depth` at the outline bends the other way.
// - Red bends more than blue (`dispersion`).
//
// The bend is written into a displacement map (red = x, green = y) drawn on a
// canvas for each element's size and corner radius. Only Chromium applies SVG
// filters in backdrop-filter; other browsers keep the blur, tint and rim light
// from CSS, which is the rust-glass look without the bend.

export const MATERIALS = {
  // Material::REGULAR: controls and bars.
  regular: { refraction: 17, depth: 13, outerRefraction: 3, outerDepth: 4, dispersion: 0.1 },
  // Material::THICK: menus, sheets, panels.
  thick: { refraction: 34, depth: 26, outerRefraction: 4, outerDepth: 5, dispersion: 0.1 },
  // Material::CLEAR: small lenses over busy content.
  clear: { refraction: 24, depth: 18, outerRefraction: 4, outerDepth: 4, dispersion: 0.2 }
};

const SELECTORS = [
  ['.prompt-bar__field', 'regular'],
  ['.limit-card', 'regular'],
  ['.mode-tabs', 'clear'],
  ['.suggestion', 'regular'],
  ['.version-card', 'regular'],
  ['.settings', 'thick'],
  ['.context-meter__panel', 'regular']
];

const svgNS = 'http://www.w3.org/2000/svg';
let defs = null;
let counter = 0;
const state = new WeakMap();

export function supportsLens() {
  // Chromium is the only engine that renders url() filters in backdrop-filter.
  return /Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#x) blur(1px)');
}

function ensureDefs() {
  if (defs) return defs;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  defs = document.createElementNS(svgNS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

// Signed distance to a rounded rectangle centred at the origin (negative inside),
// and the outward normal.
function sdRoundRect(px, py, hw, hh, r) {
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const outside = Math.hypot(ox, oy);
  const d = outside + Math.min(Math.max(qx, qy), 0) - r;
  let nx;
  let ny;
  if (outside > 0) {
    nx = ox / outside;
    ny = oy / outside;
  } else if (qx > qy) {
    nx = 1;
    ny = 0;
  } else {
    nx = 0;
    ny = 1;
  }
  return [d, nx * Math.sign(px || 1), ny * Math.sign(py || 1)];
}

// The displacement map: 128 is no shift, 0..255 covers -scale/2..+scale/2.
function buildMap(w, h, radius, m) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw, hh);
  const max = m.refraction;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [d, nx, ny] = sdRoundRect(x + 0.5 - hw, y + 0.5 - hh, hw, hh, r);
      const inset = -d; // distance in from the outline
      let bend = 0;
      if (inset >= 0 && inset < m.depth) {
        // A circular shoulder: steepest at the outline, flat at `depth`.
        const t = 1 - inset / m.depth;
        bend = m.refraction * (1 - Math.sqrt(1 - t * t));
      }
      if (inset >= 0 && inset < m.outerDepth) {
        const t = 1 - inset / m.outerDepth;
        bend -= m.outerRefraction * t * t;
      }
      // Sample from further inside: shift opposite the outward normal.
      const sx = -nx * bend;
      const sy = -ny * bend;
      const i = (y * w + x) * 4;
      img.data[i] = 128 + (sx / max) * 127;
      img.data[i + 1] = 128 + (sy / max) * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

function makeFilter(id, url, w, h, m) {
  const f = document.createElementNS(svgNS, 'filter');
  f.setAttribute('id', id);
  f.setAttribute('x', '0');
  f.setAttribute('y', '0');
  f.setAttribute('width', String(w));
  f.setAttribute('height', String(h));
  f.setAttribute('filterUnits', 'userSpaceOnUse');
  f.setAttribute('color-interpolation-filters', 'sRGB');
  const scale = m.refraction * 2;
  // Red bends a little more and blue a little less than green.
  const channels = [
    ['r', scale * (1 + m.dispersion), '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['g', scale, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['b', scale * (1 - m.dispersion), '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']
  ];
  f.innerHTML =
    `<feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>` +
    channels
      .map(
        ([c, s, matrix]) =>
          `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s.toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="d${c}"/>` +
          `<feColorMatrix in="d${c}" type="matrix" values="${matrix}" result="${c}"/>`
      )
      .join('') +
    `<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
  return f;
}

function apply(el, kind) {
  const rect = el.getBoundingClientRect();
  const w = Math.round(rect.width);
  const h = Math.round(rect.height);
  if (w < 8 || h < 8) return;
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const key = `${w}x${h}r${radius}`;
  const s = state.get(el) || {};
  if (s.key === key) return;
  const m = MATERIALS[kind];
  const id = s.id || `lg-${++counter}`;
  const old = document.getElementById(id);
  if (old) old.remove();
  ensureDefs().appendChild(makeFilter(id, buildMap(w, h, radius, m), w, h, m));
  el.style.setProperty('--lens', `url(#${id})`);
  state.set(el, { id, key, ro: s.ro });
}

export function startLiquidGlass() {
  document.documentElement.dataset.glass = 'on';
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  if (!supportsLens()) return;
  document.documentElement.dataset.lens = 'on';

  const ro = new ResizeObserver(entries => {
    for (const e of entries) {
      const kind = e.target.dataset.lensKind;
      if (kind) apply(e.target, kind);
    }
  });
  const scan = () => {
    for (const [sel, kind] of SELECTORS) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.dataset.lensKind) continue;
        el.dataset.lensKind = kind;
        ro.observe(el);
        apply(el, kind);
      }
    }
  };
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
}
