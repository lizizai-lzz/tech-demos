/* Moveset UI, Password: <moveset-password>. Paper, wood, stone, iron, steel.
   One file, no dependencies, MIT. github.com/finktheartist/moveset-ui
   Built by tools/build.mjs from src/. Edit that, not this file. */
// ==== the shared core
if (!window.Moveset?.define) (() => {
'use strict';
// ---- src/core/pixels.js
// The effect layer: one low-res pixel buffer over the whole page. Nothing here has a background.
const PX = 3;
const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0;
};
const C = Object.fromEntries(
  Object.entries({
    core: '#fffef2',
    cream: '#fff3b8',
    yellow: '#ffe066',
    gold: '#ffb938',
    orange: '#f67b30',
    rose: '#d8477b',
    violet: '#8a3fb0',
    deep: '#4a2478',
    ink: '#241339',
  }).map(([k, v]) => [k, hex(v)]),
);
// Colour ramps, hottest first. glow = the dithered rim on [dark, white] pages.
const ramp = (a, g) => Object.assign(a.map(hex), { glow: g.map((p) => p.map(hex)) });
const FIRE = ramp(
  ['#fffef2', '#fff3b8', '#ffe066', '#ffb938', '#f67b30', '#d8477b', '#8a3fb0'],
  [
    ['#8a3fb0', '#4a2478'],
    ['#8a3fb0', '#d8477b'],
  ],
);
const VOLT = ramp(
  ['#fffef2', '#fff9c4', '#ffe84d', '#ffc928', '#f59a1f', '#c2603a', '#7a3fa0'],
  [
    ['#c2603a', '#5a2c7c'],
    ['#f59a1f', '#ffc928'],
  ],
);
const SUN = ramp(
  ['#fffef2', '#f6ffc4', '#d3f76a', '#8fe04e', '#3fbf5a', '#178a5c', '#0e5a52'],
  [
    ['#178a5c', '#0b4440'],
    ['#3fbf5a', '#8fe04e'],
  ],
);
const WARD = ramp(
  ['#ffffff', '#e2fbff', '#9ff0f2', '#54cfe0', '#6f8ff0', '#a05ce0', '#6a3ab0'],
  [
    ['#6a3ab0', '#3a2478'],
    ['#a05ce0', '#54cfe0'],
  ],
);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const perm = new Uint8Array(512);
{
  let s = 7;
  const a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = a[i & 255];
}
const sm = (t) => t * t * (3 - 2 * t);
function noise(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    u = sm(x - xi),
    v = sm(y - yi),
    h = (a, b) => perm[perm[a & 255] + (b & 255)] / 255;
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
let seed = 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

// Two kinds of layer. A box layer sits on its control and reaches REACH art pixels past it on every side.
// A page layer covers the whole window. Both keep their grid lined up with the control's own pixels.
const REACH = 96;
class Layer {
  constructor(cv, page) {
    this.cv = cv;
    this.page = page;
    this.ctx = cv.getContext('2d');
    this.w = this.h = 0;
  }
  fit(r) {
    // r is where the control is in the window
    let w, h;
    if (this.page) {
      w = Math.ceil(innerWidth / PX) + 2;
      h = Math.ceil(innerHeight / PX) + 2;
      this.ox = (r.left % PX) - PX;
      this.oy = (r.top % PX) - PX;
      this.cv.style.transform = `translate(${this.ox}px,${this.oy}px)`;
    } else {
      w = Math.round(r.width / PX) + 2 * REACH;
      h = Math.round(r.height / PX) + 2 * REACH;
      this.ox = r.left - REACH * PX;
      this.oy = r.top - REACH * PX;
    }
    if (w !== this.w || h !== this.h) {
      this.w = this.cv.width = w;
      this.h = this.cv.height = h;
      this.cv.style.width = w * PX + 'px';
      this.cv.style.height = h * PX + 'px';
      this.img = this.ctx.createImageData(w, h);
      this.buf = new Uint32Array(this.img.data.buffer);
      this.was = this.used = false;
    }
  }
  at(x, y) {
    return [(x - this.ox) / PX, (y - this.oy) / PX];
  }
  clear() {
    if (this.used) this.buf.fill(0);
    this.was = this.used;
    this.used = false;
  }
  hole(r) {
    const [x0, y0] = this.at(r.left, r.top).map((v) => Math.max(0, Math.round(v))),
      [x1, y1] = this.at(r.right, r.bottom).map(Math.round);
    for (let y = y0; y < Math.min(y1, this.h); y++) this.buf.fill(0, y * this.w + x0, y * this.w + Math.max(x0, Math.min(x1, this.w)));
  }
  flush() {
    if (this.used || this.was) this.ctx.putImageData(this.img, 0, 0);
    if (this.page && this.used !== this.seen) {
      this.seen = this.used;
      this.cv.style.visibility = this.used ? '' : 'hidden';
    }
  }
  p(x, y, c) {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) {
      this.buf[y * this.w + x] = c;
      this.used = true;
    }
  }
  sq(x, y, s, c) {
    x = Math.round(x - s / 2);
    y = Math.round(y - s / 2);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.p(x + i, y + j, c);
  }
  line(x0, y0, x1, y1, c, s = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.sq(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, s, c);
  }

  // A ball of light with a ragged, dithered rim.
  orb(cx, cy, r, t, dark, spikes = 0, R_ = FIRE) {
    const R = r * (spikes ? 3.5 : 2.1) + 3,
      f = Math.floor(t * 20),
      len = []; // spikes: evenly spaced points whose lengths flicker, long next to short
    for (let i = 0; i < spikes; i++) len.push((i % 2 ? 0.28 : 0.8) + (perm[(f * 17 + i * 29) & 255] / 255) * 0.35);
    for (let y = Math.floor(cy - R); y <= cy + R; y++)
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x + 0.5 - cx,
          dy = y + 0.5 - cy,
          d = Math.hypot(dx, dy);
        if (d > R) continue;
        const a = Math.atan2(dy, dx);
        let k;
        if (spikes) {
          const q = (((a + Math.PI) / 6.2832) * spikes + f * 0.37) % spikes,
            i = Math.floor(q),
            e = 1 - Math.abs(q - i - 0.5) * 2;
          k = 0.82 + len[i % spikes] * e * e;
        } else k = 1 + (noise((dx / d) * 2 + 20, (dy / d) * 2 + 20 + t * 9) - 0.5) * 0.3;
        this.band(x, y, d / (r * k), dark, R_);
      }
  }
  band(x, y, r, dark, R = FIRE) {
    const i = r < 0.5 ? 0 : r < 0.64 ? 1 : r < 0.76 ? 2 : r < 0.88 ? 3 : r < 1 ? 4 : r < 1.1 ? 5 : r < 1.2 ? 6 : -1;
    if (i >= 0) return this.p(x, y, R[i]);
    if (r < 1.62 && ((1.62 - r) / 0.42) * 0.72 > BAYER[(y & 3) * 4 + (x & 3)]) this.p(x, y, R.glow[dark ? 0 : 1][r < 1.35 ? 0 : 1]);
  }
  // A thick jagged stroke, drawn whole one colour at a time so the layers nest.
  path(pts, s0, s1, c, dith) {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i],
        [x1, y1] = pts[i + 1],
        m = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let j = 0; j <= m; j++) {
        const s = Math.max(1, Math.round(s0 + ((s1 - s0) * (i + j / m)) / n)),
          X = Math.round(x0 + ((x1 - x0) * j) / m - s / 2),
          Y = Math.round(y0 + ((y1 - y0) * j) / m - s / 2);
        for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) if (!dith || (X + u + Y + v) & 1) this.p(X + u, Y + v, c);
      }
    }
  }
  volt(pts, w, dark, taper = 0.55, R = VOLT) {
    if (w <= 1) {
      this.path(pts, 3, 2, R[4]);
      return this.path(pts, 1, 1, R[1]);
    }
    const g = R.glow[dark ? 0 : 1];
    if (w > 2) this.path(pts, w + 7, (w + 7) * taper, g[0], 1);
    this.path(pts, w + 4, (w + 4) * taper, R[5]);
    this.path(pts, w + 2, (w + 2) * taper, R[3]);
    this.path(pts, w, w * taper, R[1]);
    if (w > 3) this.path(pts, w - 3, (w - 3) * taper, R[0]);
  }
  // Stretch a sprite: x is its middle, y its foot. The outer columns are always drawn, so a squashed box keeps its outline.
  blit(S, x, y, sx = 1, sy = 1, f, lean = 0) {
    const w = Math.max(1, Math.round(S.w * sx)),
      h = Math.max(1, Math.round(S.h * sy)),
      X = Math.round(x - w / 2),
      Y = Math.round(y - h);
    for (let j = 0; j < h; j++) {
      const v = Math.min(S.h - 1, (((j + 0.5) * S.h) / h) | 0);
      for (let i = 0; i < w; i++) {
        const u = i === 0 ? 0 : i === w - 1 ? S.w - 1 : Math.min(S.w - 1, (((i + 0.5) * S.w) / w) | 0);
        let c = S.d[v * S.w + u];
        if (!(c >>> 24)) continue;
        if (f && !(c = f(c, u, v))) continue;
        this.p(X + i + Math.round(lean * (h - j)), Y + j, c);
      }
    }
  }
  // The beam. w grows toward the far end so it reads as coming at you, not as a line.
  beam(ax, ay, bx, by, w0, w1, t, amp, dark) {
    const L = Math.hypot(bx - ax, by - ay) || 1,
      dx = (bx - ax) / L,
      dy = (by - ay) / L,
      nx = -dy,
      ny = dx,
      M = Math.max(w0, w1) * 1.9;
    this.rings(ax, ay, dx, dy, nx, ny, L, w0, w1, t, amp, false);
    const x0 = Math.floor(Math.min(ax, bx) - M),
      x1 = Math.ceil(Math.max(ax, bx) + M),
      y0 = Math.floor(Math.min(ay, by) - M),
      y1 = Math.ceil(Math.max(ay, by) + M);
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) {
        const px = x + 0.5 - ax,
          py = y + 0.5 - ay,
          u = px * dx + py * dy,
          v = px * nx + py * ny,
          k = clamp(u / L),
          w = (w0 + (w1 - w0) * k) * amp;
        if (w < 0.4) continue;
        const over = u < 0 ? -u : u > L ? u - L : 0;
        let r = Math.hypot(v, over) / w;
        if (r > 1.9) continue;
        const edge = noise(u * 0.07 - t * 16, v > 0 ? 3 : 90) - 0.5,
          streak = noise(u * 0.045 - t * 20, v * 0.62 + 50) - 0.5;
        r = r * (1 - edge * 0.5) - streak * 0.42 * clamp(r * 1.6);
        this.band(x, y, r, dark);
      }
    this.rings(ax, ay, dx, dy, nx, ny, L, w0, w1, t, amp, true);
    for (let i = 0; i < 3; i++) this.arc(ax, ay, dx, dy, nx, ny, L, w0, w1, amp, Math.floor(t * 15) * 31 + i * 977, i % 2 ? 1 : -1);
  }
  rings(ax, ay, dx, dy, nx, ny, L, w0, w1, t, amp, front) {
    const gap = 30;
    for (let o = (t * 150) % gap; o < L - 4; o += gap) {
      const k = o / L,
        w = (w0 + (w1 - w0) * k) * amp * 1.34,
        d = w * 0.4;
      let px, py;
      for (let i = 0; i <= 28; i++) {
        const a = (front ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * i) / 28,
          u = o + Math.cos(a) * d,
          v = Math.sin(a) * w,
          x = ax + dx * u + nx * v,
          y = ay + dy * u + ny * v;
        if (i) {
          this.line(px, py, x, y, front ? C.gold : C.violet, front ? 3 : 2);
          if (front) this.line(px, py, x, y, C.core, 1);
        }
        px = x;
        py = y;
      }
    }
  }
  arc(ax, ay, dx, dy, nx, ny, L, w0, w1, amp, s, side) {
    const r = (i) => perm[(s + i * 13) & 255] / 255;
    let u = r(0) * L * 0.7,
      px,
      py;
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const k = clamp(u / L),
        w = (w0 + (w1 - w0) * k) * amp,
        v = side * w * (0.95 + r(i + 1) * 0.75),
        x = ax + dx * u + nx * v,
        y = ay + dy * u + ny * v;
      if (i) {
        this.line(px, py, x, y, C.rose, 2);
        this.line(px, py, x, y, C.cream, 1);
      }
      px = x;
      py = y;
      u += 4 + r(i + 20) * 7;
      if (u > L) break;
    }
  }
}

// A lightning route between two points; the same seed always gives the same route.
function jag(x0, y0, x1, y1, n, amp, s, wild) {
  const L = Math.hypot(x1 - x0, y1 - y0) || 1,
    nx = -(y1 - y0) / L,
    ny = (x1 - x0) / L,
    r = (i) => perm[(s * 31 + i * 57) & 255] / 255,
    out = [[x0, y0]];
  for (let i = 1; i < n; i++) {
    const k = (i + (r(i) - 0.5) * 0.5) / n,
      o =
        (r(i + 40) * 0.6 + 0.4) * (wild ? (r(i + 80) > 0.5 ? 1 : -1) * (0.3 + r(i + 90)) : i & 1 ? 1 : -1) * amp * Math.min(1, (1 - k) * 2.2 + 0.15);
    out.push([x0 + (x1 - x0) * k + nx * o, y0 + (y1 - y0) * k + ny * o]);
  }
  out.push([x1, y1]);
  return out;
}

// A puff of dust or stuffing: a shaded ball that swells, then thins out.
function puff(L, x, y, r, k, [a, b, c]) {
  const q = r * (k < 0.3 ? 0.5 + k * 1.7 : 1);
  for (let j = Math.floor(-q - 1); j <= q + 1; j++)
    for (let i = Math.floor(-q - 1); i <= q + 1; i++) {
      const d = Math.hypot(i, j);
      if (d > q) continue;
      const X = Math.round(x + i),
        Y = Math.round(y + j);
      if (k > 0.5 && (k - 0.5) * 2.2 > BAYER[(Y & 3) * 4 + (X & 3)]) continue;
      L.p(X, Y, d > q - 1 ? c : j > q * 0.3 ? b : a);
    }
}
// ---- src/core/letters.js
// Hand-drawn bitmap lettering: 7 px capitals, 2 px descenders. One string per glyph, rows split by '/'.
const G = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '###/.#./.#./.#./.#./.#./###',
  J: '...##/....#/....#/....#/#...#/#...#/.###.',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  a: '..../..../.##./...#/.###/#..#/.###',
  b: '#.../#.../###./#..#/#..#/#..#/###.',
  c: '..../..../.###/#.../#.../#.../.###',
  d: '...#/...#/.###/#..#/#..#/#..#/.###',
  e: '..../..../.##./#..#/####/#.../.###',
  f: '.##/#../###/#../#../#../#..',
  g: '..../..../.###/#..#/#..#/#..#/.###/...#/###.',
  h: '#.../#.../###./#..#/#..#/#..#/#..#',
  i: '#/./#/#/#/#/#',
  j: '.#/../.#/.#/.#/.#/.#/.#/#.',
  k: '#.../#.../#..#/#.#./##../#.#./#..#',
  l: '#./#./#./#./#./#./.#',
  m: '...../...../####./#.#.#/#.#.#/#.#.#/#.#.#',
  n: '..../..../###./#..#/#..#/#..#/#..#',
  o: '..../..../.##./#..#/#..#/#..#/.##.',
  p: '..../..../###./#..#/#..#/#..#/###./#.../#...',
  q: '..../..../.###/#..#/#..#/#..#/.###/...#/...#',
  r: '.../.../#.#/##./#../#../#..',
  s: '..../..../.###/#.../.##./...#/###.',
  t: '#../#../###/#../#../#../.##',
  u: '..../..../#..#/#..#/#..#/#..#/.###',
  v: '...../...../#...#/#...#/#...#/.#.#./..#..',
  w: '...../...../#...#/#.#.#/#.#.#/#.#.#/.#.#.',
  x: '...../...../#...#/.#.#./..#../.#.#./#...#',
  y: '..../..../#..#/#..#/#..#/#..#/.###/...#/###.',
  z: '..../..../####/...#/.##./#.../####',
  0: '.##./#..#/#..#/#..#/#..#/#..#/.##.',
  1: '.#/##/.#/.#/.#/.#/.#',
  2: '.##./#..#/...#/..#./.#../#.../####',
  3: '###./...#/...#/.##./...#/...#/###.',
  4: '#..#/#..#/#..#/####/...#/...#/...#',
  5: '####/#.../###./...#/...#/#..#/.##.',
  6: '.##./#.../###./#..#/#..#/#..#/.##.',
  7: '####/...#/..#./..#./.#../.#../.#..',
  8: '.##./#..#/#..#/.##./#..#/#..#/.##.',
  9: '.##./#..#/#..#/.###/...#/...#/.##.',
  '.': './././././#/#',
  ',': '../../../../../.#/.#/#.',
  '!': '#/#/#/#/#/./#',
  '?': '.##./#..#/...#/..#./.#../..../.#..',
  '-': '.../.../.../###/.../.../...',
  "'": '#/#/./././././',
  _: '..../..../..../..../..../..../####',
  ' ': '../../../../../../..',
  '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.',
  '#': '.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.',
  '%': '##..#/##..#/...#./..#../.#.../#..##/#..##',
  '*': '...../#.#.#/.###./#####/.###./#.#.#/.....',
  '+': '...../..#../..#../#####/..#../..#../.....',
  $: '..#../.####/#.#../.###./..#.#/####./..#..',
  '/': '....#/...#./...#./..#../.#.../.#.../#....',
  ':': '././#/././#/.',
  '=': '..../..../####/..../####/..../....',
  '(': '.#/#./#./#./#./#./.#',
  ')': '#./.#/.#/.#/.#/.#/#.',
  '&': '.##../#..#./.##../.##.#/#..#./#..#./.##.#',
};
const BIG = {
  // 2 px strokes, 11 px tall, for button faces
  C: [
    [1, 0, 6, 2],
    [0, 1, 2, 9],
    [1, 9, 6, 2],
  ],
  M: [
    [0, 0, 2, 11],
    [7, 0, 2, 11],
    [2, 2, 1, 3],
    [3, 3, 1, 3],
    [4, 4, 1, 3],
    [5, 3, 1, 3],
    [6, 2, 1, 3],
  ],
  X: [
    [0, 0, 2, 4],
    [5, 0, 2, 4],
    [1, 3, 2, 2],
    [4, 3, 2, 2],
    [2, 4, 3, 3],
    [1, 6, 2, 2],
    [4, 6, 2, 2],
    [0, 7, 2, 4],
    [5, 7, 2, 4],
  ],
  Z: [
    [0, 0, 7, 2],
    [5, 2, 2, 2],
    [3, 4, 2, 2],
    [2, 5, 2, 2],
    [0, 7, 2, 2],
    [0, 9, 7, 2],
  ],
  A: [
    [1, 0, 5, 2],
    [0, 1, 2, 10],
    [5, 1, 2, 10],
    [2, 5, 3, 2],
  ],
  B: [
    [0, 0, 2, 11],
    [2, 0, 4, 2],
    [5, 1, 2, 3],
    [2, 4, 4, 2],
    [5, 6, 2, 4],
    [2, 9, 4, 2],
  ],
  D: [
    [0, 0, 2, 11],
    [2, 0, 4, 2],
    [2, 9, 4, 2],
    [5, 1, 2, 2],
    [5, 8, 2, 2],
    [6, 2, 2, 7],
  ],
  E: [
    [0, 0, 2, 11],
    [2, 0, 5, 2],
    [2, 4, 4, 2],
    [2, 9, 5, 2],
  ],
  F: [
    [0, 0, 2, 11],
    [2, 0, 5, 2],
    [2, 4, 4, 2],
  ],
  H: [
    [0, 0, 2, 11],
    [5, 0, 2, 11],
    [2, 4, 3, 2],
  ],
  I: [[0, 0, 2, 11]],
  L: [
    [0, 0, 2, 11],
    [2, 9, 5, 2],
  ],
  N: [
    [0, 0, 2, 11],
    [5, 0, 2, 11],
    [2, 2, 1, 3],
    [3, 4, 1, 3],
    [4, 6, 1, 3],
  ],
  O: [
    [1, 0, 5, 2],
    [1, 9, 5, 2],
    [0, 1, 2, 9],
    [5, 1, 2, 9],
  ],
  P: [
    [0, 0, 2, 11],
    [2, 0, 4, 2],
    [5, 1, 2, 5],
    [2, 5, 4, 2],
  ],
  R: [
    [0, 0, 2, 11],
    [2, 0, 4, 2],
    [5, 1, 2, 4],
    [2, 5, 4, 2],
    [4, 7, 2, 2],
    [5, 8, 2, 3],
  ],
  S: [
    [1, 0, 6, 2],
    [0, 1, 2, 4],
    [1, 4, 5, 2],
    [5, 5, 2, 5],
    [0, 9, 6, 2],
  ],
  T: [
    [0, 0, 8, 2],
    [3, 2, 2, 9],
  ],
  U: [
    [0, 0, 2, 10],
    [5, 0, 2, 10],
    [1, 9, 5, 2],
  ],
  V: [
    [0, 0, 2, 7],
    [5, 0, 2, 7],
    [1, 6, 2, 3],
    [4, 6, 2, 3],
    [2, 9, 3, 2],
  ],
};
Object.assign(BIG, {
  G: [
    [1, 0, 6, 2],
    [0, 1, 2, 9],
    [1, 9, 6, 2],
    [5, 5, 2, 5],
    [4, 5, 2, 2],
  ],
  J: [
    [5, 0, 2, 10],
    [0, 7, 2, 3],
    [1, 9, 5, 2],
  ],
  K: [
    [0, 0, 2, 11],
    [5, 0, 2, 3],
    [4, 3, 2, 2],
    [2, 4, 3, 3],
    [4, 6, 2, 2],
    [5, 8, 2, 3],
  ],
  Q: [
    [1, 0, 5, 2],
    [1, 9, 5, 2],
    [0, 1, 2, 9],
    [5, 1, 2, 8],
    [3, 6, 2, 2],
    [4, 8, 2, 2],
    [5, 9, 3, 2],
  ],
  W: [
    [0, 0, 2, 11],
    [7, 0, 2, 11],
    [2, 7, 1, 3],
    [3, 6, 1, 3],
    [4, 5, 1, 3],
    [5, 6, 1, 3],
    [6, 7, 1, 3],
  ],
  Y: [
    [0, 0, 2, 4],
    [6, 0, 2, 4],
    [1, 3, 2, 2],
    [5, 3, 2, 2],
    [2, 4, 4, 2],
    [3, 5, 2, 6],
  ],
  0: [
    [1, 0, 5, 2],
    [1, 9, 5, 2],
    [0, 1, 2, 9],
    [5, 1, 2, 9],
  ],
  1: [
    [2, 0, 2, 11],
    [0, 1, 2, 2],
  ],
  2: [
    [0, 0, 6, 2],
    [5, 1, 2, 4],
    [1, 4, 5, 2],
    [0, 5, 2, 5],
    [0, 9, 7, 2],
  ],
  3: [
    [0, 0, 6, 2],
    [5, 1, 2, 4],
    [1, 4, 5, 2],
    [5, 5, 2, 5],
    [0, 9, 6, 2],
  ],
  4: [
    [0, 0, 2, 6],
    [5, 0, 2, 11],
    [0, 4, 7, 2],
  ],
  5: [
    [0, 0, 7, 2],
    [0, 1, 2, 4],
    [0, 4, 6, 2],
    [5, 5, 2, 5],
    [0, 9, 6, 2],
  ],
  6: [
    [1, 0, 6, 2],
    [0, 1, 2, 9],
    [1, 9, 5, 2],
    [2, 4, 4, 2],
    [5, 5, 2, 5],
  ],
  7: [
    [0, 0, 7, 2],
    [5, 2, 2, 3],
    [4, 5, 2, 3],
    [3, 8, 2, 3],
  ],
  8: [
    [1, 0, 5, 2],
    [0, 1, 2, 4],
    [5, 1, 2, 4],
    [1, 4, 5, 2],
    [0, 5, 2, 5],
    [5, 5, 2, 5],
    [1, 9, 5, 2],
  ],
  9: [
    [1, 0, 5, 2],
    [0, 1, 2, 4],
    [5, 1, 2, 9],
    [1, 4, 5, 2],
    [0, 9, 6, 2],
  ],
  ' ': [],
  '-': [[0, 5, 5, 2]],
  '!': [
    [0, 0, 2, 7],
    [0, 9, 2, 2],
  ],
});
const bigStep = (c) =>
  c === 'M' || c === 'W' ? 9 : c === 'D' || c === 'T' || c === 'Y' ? 8 : c === '-' ? 5 : c === '1' || c === ' ' ? 4 : c === 'I' || c === '!' ? 2 : 7;
const glyph = {};
for (const k in G) glyph[k] = G[k].split('/').map((r) => [...r].map((c) => c === '#'));
const width = (s) => [...s].reduce((w, c) => w + (glyph[c] || glyph['?'])[0].length + 1, -1);
function text(ctx, s, x, y, color, upto = 1e9) {
  ctx.fillStyle = color;
  let n = 0;
  for (const c of s) {
    if (n++ >= upto) break;
    const g = glyph[c] || glyph['?'];
    g.forEach((r, j) => r.forEach((on, i) => on && ctx.fillRect(x + i, y + j, 1, 1)));
    x += g[0].length + 1;
  }
  return x;
}
const bigWidth = (s) => [...s].reduce((w, c) => w + bigStep(c) + 2, -2);
function big(ctx, s, x, y, color) {
  ctx.fillStyle = color;
  for (const c of s) {
    for (const r of BIG[c] || []) ctx.fillRect(x + r[0], y + r[1], r[2], r[3]);
    x += bigStep(c) + 2;
  }
  return x;
}
const pixels = (s) => glyph[s] || glyph['?'];

// Only these letters exist, so accents are dropped and a missing sign shows as "?". cut() shortens words to a width.
const plain = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
const shout = (s) => plain(s).toUpperCase();
const cut = (s, max) => {
  if (width(s) <= max) return s;
  while (s && width(s + '..') > max) s = s.slice(0, -1);
  return s.trimEnd() + '..';
};
// ---- src/core/sound.js
const snd = (() => {
  // Small chip synth: everything is made here, nothing sampled.
  let ac, out, noiseBuf;
  const sound = { on: true };
  function boot() {
    if (ac) {
      ac.resume();
      return true;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return false;
    ac = new A();
    out = ac.createGain();
    out.gain.value = 0.32;
    const c = ac.createDynamicsCompressor();
    out.connect(c);
    c.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let r = 0x7fff,
      v = 1;
    for (let i = 0; i < d.length; i++) {
      if (i % 5 === 0) {
        const b = (r ^ (r >> 1)) & 1;
        r = (r >> 1) | (b << 14);
        v = r & 1 ? 1 : -1;
      }
      d[i] = v;
    }
    return true;
  }
  const env = (g, t, pts) => {
    g.gain.setValueAtTime(0.0001, t);
    for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t + dt);
  };
  function osc(type, t, len, freqs, pts, dest = out) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    const lift = type === 'square' ? 2.4 : type === 'triangle' ? 2 : 1;
    pts = pts.map(([d, v]) => [d, v > 0.001 ? v * lift : v]);
    o.type = type;
    freqs.forEach(([dt, f, ramp]) => (ramp ? o.frequency.exponentialRampToValueAtTime(f, t + dt) : o.frequency.setValueAtTime(f, t + dt)));
    env(g, t, pts);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + len);
    return [o, g];
  }
  const may = () => sound.on && !clock.manual && navigator.userActivation?.hasBeenActive !== false; // browsers allow sound after the first tap or key
  const go =
    (f) =>
    (...a) => {
      if (may() && boot()) f(ac.currentTime + 0.005, ...a);
    };
  const blip = go((t) =>
    osc(
      'square',
      t,
      0.03,
      [[0, 620]],
      [
        [0.002, 0.1],
        [0.022, 0.0001],
      ],
    ),
  );
  const tick = go((t) =>
    osc(
      'square',
      t,
      0.05,
      [
        [0, 880],
        [0.02, 1320],
      ],
      [
        [0.003, 0.09],
        [0.045, 0.0001],
      ],
    ),
  );
  const charge = go((t, len) => {
    const st = [];
    for (let i = 0; i < 16; i++) st.push([(i * len) / 16, 140 * Math.pow(2, i / 5) * (i % 2 ? 1.5 : 1)]);
    osc('square', t, len, st, [
      [0.02, 0.06],
      [len * 0.95, 0.17],
      [len, 0.0001],
    ]);
    osc(
      'triangle',
      t,
      len,
      [
        [0, 70],
        [len, 420, 1],
      ],
      [
        [0.02, 0.15],
        [len, 0.25],
      ],
    );
  });
  const beam = go((t, len) => {
    const n = ac.createBufferSource(),
      g = ac.createGain(),
      f = ac.createBiquadFilter();
    n.buffer = noiseBuf;
    n.loop = true;
    f.type = 'lowpass';
    f.frequency.setValueAtTime(7000, t);
    f.frequency.exponentialRampToValueAtTime(900, t + len + 0.3);
    env(g, t, [
      [0.004, 0.6],
      [0.09, 0.34],
      [len, 0.3],
      [len + 0.32, 0.0001],
    ]);
    n.connect(f);
    f.connect(g);
    g.connect(out);
    n.start(t);
    n.stop(t + len + 0.35);
    const st = [];
    for (let i = 0; i * 0.03 < len; i++) st.push([i * 0.03, i % 2 ? 196 : 294]);
    osc('sawtooth', t, len + 0.1, st, [
      [0.005, 0.22],
      [len, 0.16],
      [len + 0.1, 0.0001],
    ]);
    osc(
      'sine',
      t,
      0.4,
      [
        [0, 170],
        [0.35, 38, 1],
      ],
      [
        [0.004, 0.9],
        [0.4, 0.0001],
      ],
    );
  });
  const gone = go((t) => {
    [523, 392, 262].forEach((f, i) =>
      osc(
        'square',
        t + i * 0.075,
        0.09,
        [[0, f]],
        [
          [0.003, 0.09],
          [0.08, 0.0001],
        ],
      ),
    );
  });
  const ready = go((t) => {
    [659, 988].forEach((f, i) =>
      osc(
        'square',
        t + i * 0.07,
        0.1,
        [[0, f]],
        [
          [0.003, 0.08],
          [0.09, 0.0001],
        ],
      ),
    );
  });
  const back = go((t) => {
    [392, 523, 659, 784].forEach((f, i) =>
      osc(
        'square',
        t + i * 0.06,
        0.1,
        [[0, f]],
        [
          [0.003, 0.09],
          [0.09, 0.0001],
        ],
      ),
    );
  });
  const nope = go((t) => {
    [0, 0.11].forEach((d) =>
      osc(
        'square',
        t + d,
        0.08,
        [[0, 150]],
        [
          [0.003, 0.14],
          [0.07, 0.0001],
        ],
      ),
    );
  });
  // ---- the other moves ----
  function hiss(t, len, pts, f0, f1, type = 'lowpass', q = 0.7) {
    const n = ac.createBufferSource(),
      g = ac.createGain(),
      f = ac.createBiquadFilter();
    n.buffer = noiseBuf;
    n.loop = true;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + len);
    env(g, t, pts);
    n.connect(f);
    f.connect(g);
    g.connect(out);
    n.start(t, Math.random() * 0.5);
    n.stop(t + len + 0.02);
  }
  const arp = (t, fs, gap, v = 0.09, type = 'square', l = 0.1) =>
    fs.forEach((f, i) =>
      osc(
        type,
        t + i * gap,
        l,
        [[0, f]],
        [
          [0.003, v],
          [l * 0.9, 0.0001],
        ],
      ),
    );
  const crack = go((t, big = 1) => {
    hiss(
      t,
      0.3,
      [
        [0.002, 0.55 * big],
        [0.05, 0.2],
        [0.28, 0.0001],
      ],
      8000,
      500,
    );
    osc(
      'sawtooth',
      t,
      0.16,
      [
        [0, 1400],
        [0.14, 90, 1],
      ],
      [
        [0.002, 0.2 * big],
        [0.15, 0.0001],
      ],
    );
  });
  const zap = go((t, len = 0.5) => {
    const st = [];
    for (let i = 0; i * 0.022 < len; i++) st.push([i * 0.022, 180 + ((i * 7919) % 9) * 95]);
    osc('square', t, len, st, [
      [0.004, 0.11],
      [len * 0.8, 0.08],
      [len, 0.0001],
    ]);
  });
  const leap = go((t) => {
    osc(
      'square',
      t,
      0.24,
      [
        [0, 240],
        [0.22, 1500, 1],
      ],
      [
        [0.004, 0.1],
        [0.23, 0.0001],
      ],
    );
  });
  const fall = go((t, len = 0.4) =>
    osc(
      'square',
      t,
      len,
      [
        [0, 1300],
        [len, 260, 1],
      ],
      [
        [0.02, 0.06],
        [len, 0.0001],
      ],
    ),
  );
  const thud = go((t) => {
    osc(
      'sine',
      t,
      0.22,
      [
        [0, 150],
        [0.2, 45, 1],
      ],
      [
        [0.003, 0.8],
        [0.21, 0.0001],
      ],
    );
    hiss(
      t,
      0.16,
      [
        [0.003, 0.28],
        [0.15, 0.0001],
      ],
      1400,
      300,
    );
  });
  const poof = go((t) =>
    hiss(
      t,
      0.32,
      [
        [0.01, 0.3],
        [0.3, 0.0001],
      ],
      3200,
      400,
    ),
  );
  const stitch = go((t, k) =>
    osc(
      'triangle',
      t,
      0.04,
      [[0, 420 + 500 * k]],
      [
        [0.002, 0.16],
        [0.035, 0.0001],
      ],
    ),
  );
  const leak = go((t) =>
    osc(
      'square',
      t,
      0.4,
      [
        [0, 620],
        [0.38, 110, 1],
      ],
      [
        [0.01, 0.09],
        [0.39, 0.0001],
      ],
    ),
  );
  const sunburst = go((t) => {
    hiss(
      t,
      0.6,
      [
        [0.004, 0.4],
        [0.12, 0.2],
        [0.58, 0.0001],
      ],
      9000,
      700,
    );
    arp(t, [523, 659, 784, 1047, 1319], 0.05, 0.1);
  });
  const ping = go((t, i = 0) => {
    arp(
      t,
      [1175, 1760, 2349].map((f) => f * (1 + i * 0.06)),
      0.028,
      0.1,
      'triangle',
      0.16,
    );
    hiss(
      t,
      0.09,
      [
        [0.002, 0.16],
        [0.08, 0.0001],
      ],
      9000,
      3000,
      'highpass',
    );
  });
  const shatter = go((t) => {
    hiss(
      t,
      0.4,
      [
        [0.002, 0.35],
        [0.38, 0.0001],
      ],
      9000,
      2400,
      'highpass',
    );
    arp(t, [2637, 2093, 2794, 1568, 1976], 0.035, 0.07, 'triangle', 0.12);
  });
  const chill = go((t) => arp(t, [2093, 1760, 1568, 1319, 1568], 0.05, 0.08, 'triangle', 0.16));
  const lull = go((t) => arp(t, [440, 370, 311, 247], 0.13, 0.09, 'triangle', 0.24));
  const flare = go((t) =>
    hiss(
      t,
      0.5,
      [
        [0.05, 0.4],
        [0.48, 0.0001],
      ],
      500,
      2600,
      'bandpass',
      1,
    ),
  );
  const dizzy = go((t) => {
    const st = [];
    for (let i = 0; i < 14; i++) st.push([i * 0.04, 500 + Math.sin(i * 1.3) * 190]);
    osc('square', t, 0.56, st, [
      [0.005, 0.08],
      [0.55, 0.0001],
    ]);
  });
  const surf = new Map(); // one bed of surf for each slider
  function sea(v, who) {
    let q = surf.get(who);
    if (!may() || !ac) {
      if (q) q.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      return;
    }
    if (!q) {
      if (v < 0.02) return;
      const n = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      n.buffer = noiseBuf;
      n.loop = true;
      f.type = 'lowpass';
      g.gain.value = 0;
      n.connect(f);
      f.connect(g);
      g.connect(out);
      n.start();
      surf.set(who, (q = { f, g }));
    }
    q.g.gain.setTargetAtTime(v * 0.5, ac.currentTime, 0.06);
    q.f.frequency.setTargetAtTime(300 + v * 2600, ac.currentTime, 0.08);
  }
  const wake = () => may() && boot();
  // ---- the second seven ----
  const wob = (f, d, n, len) => {
    const st = [];
    for (let i = 0; i < n; i++) st.push([(i * len) / n, f(i / n) + Math.sin(i * 1.7) * d]);
    return st;
  };
  const waft = go((t, len = 0.6) => {
    osc(
      'triangle',
      t,
      len,
      wob((k) => 330 + Math.sin(k * 3.1) * 190, 26, 22, len),
      [
        [0.08, 0.12],
        [len * 0.7, 0.09],
        [len, 0.0001],
      ],
    );
  });
  const lick = go((t) =>
    osc(
      'square',
      t,
      0.2,
      [
        [0, 200],
        [0.09, 760, 1],
        [0.18, 260, 1],
      ],
      [
        [0.01, 0.08],
        [0.19, 0.0001],
      ],
    ),
  );
  const seep = go((t, n = 1) => {
    osc(
      'square',
      t,
      0.22,
      [
        [0, 300 - n * 22],
        [0.07, 210 - n * 18],
        [0.14, 150 - n * 12],
      ],
      [
        [0.004, 0.1],
        [0.21, 0.0001],
      ],
    );
    [0, 0.06, 0.13].forEach((d, i) =>
      osc(
        'sine',
        t + d,
        0.06,
        [
          [0, 260 + i * 130 + n * 30],
          [0.05, 700 + i * 160, 1],
        ],
        [
          [0.004, 0.16],
          [0.055, 0.0001],
        ],
      ),
    );
  });
  const clang = go((t) => {
    arp(t, [1244, 1867, 2790, 3520], 0.004, 0.1, 'triangle', 0.7);
    hiss(
      t,
      0.12,
      [
        [0.001, 0.4],
        [0.11, 0.0001],
      ],
      9000,
      2600,
      'highpass',
    );
    osc(
      'sine',
      t,
      0.2,
      [
        [0, 190],
        [0.18, 60, 1],
      ],
      [
        [0.002, 0.6],
        [0.19, 0.0001],
      ],
    );
  });
  const boing = go((t) => {
    const st = [];
    for (let i = 0; i < 14; i++) st.push([i * 0.022, 210 + (i % 2 ? 190 : 0) + i * 24]);
    osc('triangle', t, 0.32, st, [
      [0.004, 0.16],
      [0.31, 0.0001],
    ]);
  });
  const hum = go((t, len = 1) => {
    osc(
      'sine',
      t,
      len,
      wob((k) => 420 + k * 260, 34, 44, len),
      [
        [0.1, 0.22],
        [len * 0.8, 0.2],
        [len, 0.0001],
      ],
    );
    osc(
      'triangle',
      t,
      len,
      wob((k) => 636 + k * 390, 40, 44, len),
      [
        [0.2, 0.05],
        [len * 0.8, 0.06],
        [len, 0.0001],
      ],
    );
  });
  const gulp = go((t, i = 0) =>
    osc(
      'square',
      t,
      0.07,
      [
        [0, 420 + i * 55],
        [0.06, 640 + i * 75, 1],
      ],
      [
        [0.003, 0.07],
        [0.065, 0.0001],
      ],
    ),
  );
  const rumble = go((t, len = 0.8) => {
    hiss(
      t,
      len,
      [
        [0.05, 0.5],
        [len * 0.8, 0.42],
        [len, 0.0001],
      ],
      260,
      340,
    );
    osc(
      'sine',
      t,
      len,
      wob(() => 58, 12, 30, len),
      [
        [0.05, 0.4],
        [len * 0.8, 0.34],
        [len, 0.0001],
      ],
    );
  });
  const slash = go((t) => {
    [0, 0.045, 0.09].forEach((d) => {
      hiss(
        t + d,
        0.2,
        [
          [0.004, 0.3],
          [0.19, 0.0001],
        ],
        9000,
        1100,
        'bandpass',
        0.9,
      );
      osc(
        'sawtooth',
        t + d,
        0.1,
        [
          [0, 1900],
          [0.09, 260, 1],
        ],
        [
          [0.002, 0.06],
          [0.095, 0.0001],
        ],
      );
    });
    osc(
      'sine',
      t + 0.2,
      0.5,
      [
        [0, 120],
        [0.45, 36, 1],
      ],
      [
        [0.02, 0.5],
        [0.49, 0.0001],
      ],
    );
  });

  return {
    sound,
    blip,
    tick,
    charge,
    beam,
    gone,
    ready,
    back,
    nope,
    crack,
    zap,
    leap,
    fall,
    thud,
    poof,
    stitch,
    leak,
    sunburst,
    ping,
    shatter,
    chill,
    lull,
    flare,
    dizzy,
    sea,
    wake,
    waft,
    lick,
    seep,
    clang,
    boing,
    hum,
    gulp,
    rumble,
    slash,
  };
})();
// ---- src/core/control.js
// What every move shares: a clock, a layer for the effect, the text bar, and the element around it all.
// A control is written as one function that is given its own stage (S) and returns how to paint it and what to do each frame.
const clock = { manual: false },
  stages = new Set(),
  still = matchMedia('(prefers-reduced-motion: reduce)');
const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

// ---- light or dark. A control reads the colour behind it, so it matches any page without being told.
const swatch = document.createElement('canvas').getContext('2d', { willReadFrequently: true }),
  known = new Map();
let forced = null; // while the dark mode switch tears the page, the answer is held
function colour(css) {
  if (known.has(css)) return known.get(css);
  swatch.canvas.width = swatch.canvas.height = 1;
  swatch.fillStyle = css;
  swatch.fillRect(0, 0, 1, 1);
  const d = swatch.getImageData(0, 0, 1, 1).data;
  const v = d[3] < 128 ? null : '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('');
  if (known.size > 300) known.clear();
  known.set(css, v);
  return v;
}
function behind(el) {
  for (let n = el; n; n = n.parentElement || n.getRootNode().host) {
    const v = colour(getComputedStyle(n).backgroundColor);
    if (v) return v;
  }
  return '#ffffff';
}
const isDark = (h) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11 < 105;
const reskin = () => {
  for (const s of stages) s.skin();
};
let watching = false;
function watchPage() {
  if (watching) return;
  watching = true;
  const o = new MutationObserver(reskin),
    what = { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] };
  o.observe(document.documentElement, what);
  if (document.body) o.observe(document.body, what);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reskin);
  addEventListener(
    'transitionend',
    (e) => {
      if (e.propertyName === 'background-color') reskin();
    },
    true,
  );
  addEventListener('load', reskin);
}

// ---- one clock for the page
let last = 0,
  ticking = false;
function advance(dt) {
  for (const s of [...stages]) s.step(dt);
}
function tick(n) {
  if (!stages.size) {
    ticking = false;
    return;
  }
  if (!clock.manual) advance(Math.min(40, Math.max(0, n - last)));
  last = n;
  requestAnimationFrame(tick);
}

// ---- the drawn parts
const RED = { l: '#ff8f7d', m: '#e63a3f', d: '#9c1f3d', s: '#8b1836' },
  BLUE = { l: '#8cc4ff', m: '#3b7be0', d: '#1f3f96', s: '#1c3a86' },
  GREEN = { l: '#a8ee8a', m: '#2fa35a', d: '#14624a', s: '#12583f' },
  GREY = { l: '#cfc7d8', m: '#a59bb3', d: '#776d87', s: '#5e5570' };
const size = (cv, w, h) => {
  if (cv.width !== w || cv.height !== h || !cv.style.width) {
    cv.width = w;
    cv.height = h;
    cv.style.width = w * PX + 'px';
    cv.style.height = h * PX + 'px';
  }
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.clearRect(0, 0, w, h);
  return x;
};
function box(x, X, Y, W, H, c, r = 2) {
  x.fillStyle = c;
  for (let j = 0; j < H; j++) {
    const e = Math.min(j, H - 1 - j),
      n = e < r ? (r === 3 ? [3, 1, 1][e] : [2, 1][e]) : 0;
    x.fillRect(X + n, Y + j, W - 2 * n, 1);
  }
}
const faceWidth = (label) => bigWidth(label) + 19; // how wide a button has to be for its word
function chip(cv, w, h, s, fill, fg, ink) {
  const x = size(cv, w, h);
  box(x, 0, 0, w, h, ink);
  box(x, 1, 1, w - 2, h - 2, fill, 1);
  text(x, s, Math.round((w - width(s)) / 2), Math.round((h - 7) / 2), fg);
}
function sprite(cv) {
  const g = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
  return { w: g.width, h: g.height, d: new Uint32Array(g.data.buffer.slice(0)) };
}
const off = (w, h, f) => {
  const cv = document.createElement('canvas'),
    x = size(cv, w, h);
  f(x);
  return sprite(cv);
};
const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);

const BASE = `
:host { display: block; position: relative; width: 100%; min-width: 0; container-type: inline-size; contain: layout; -webkit-tap-highlight-color: transparent; }
:host([hidden]), [hidden] { display: none !important; }
:host(:disabled), :host([disabled]) { opacity: .45; }
* { box-sizing: border-box; }
canvas { display: block; image-rendering: pixelated; }
button { appearance: none; border: 0; background: none; padding: 0; margin: 0; cursor: pointer; touch-action: manipulation; display: block; }
.unit { position: relative; width: 900px; height: calc(372px + var(--more, 0px)); margin: 0 auto; -webkit-user-select: none; user-select: none; } .unit > * { position: absolute; }
#fx { left: -${REACH * PX}px; top: -${REACH * PX}px; z-index: 5; pointer-events: none; max-width: none; }
.bar { left: 0; top: calc(288px + var(--more, 0px)); z-index: 6; visibility: hidden; } .undo { position: absolute; right: 24px; top: 18px; }
:host([quiet]) .bar { display: none; }
:focus-visible, .focus { outline: 3px solid #8a3fb0; outline-offset: 3px; }
.list { margin: 0; padding: 0; list-style: none; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@container (max-width: 899.9px) { .unit { width: 348px; height: calc(600px + var(--more, 0px)); } .bar { top: calc(465px + var(--more, 0px)); } .undo { top: 54px; right: 18px; } }`;

function stage(host, root, def) {
  const $ = (id) => root.getElementById(id),
    unit = $('unit'),
    bar = { y: 0, v: 0, up: false, msg: '', typed: 0, until: 0, undo: null },
    queue = [],
    pages = [],
    wins = [];
  let now = 0,
    dark = false,
    back = '#ffffff',
    slim = false,
    live = [],
    drawn = '',
    awake = 0,
    seen = true,
    first = true;
  const L = new Layer($('fx'), false),
    P = {};
  const S = {
    $,
    host,
    root,
    unit,
    L,
    P,
    snd,
    PX,
    C,
    FIRE,
    VOLT,
    SUN,
    WARD,
    BAYER,
    RED,
    BLUE,
    GREEN,
    GREY,
    Layer,
    hex,
    perm,
    noise,
    rnd,
    clamp,
    jag,
    puff,
    width,
    text,
    big,
    bigWidth,
    pixels,
    plain,
    shout,
    cut,
    size,
    box,
    faceWidth,
    chip,
    sprite,
    off,
    ease,
    get now() {
      return now;
    },
    get dark() {
      return dark;
    },
    get calm() {
      return still.matches;
    },
    narrow: () => slim,
  };
  const attr = (n, d) => host.getAttribute(n) ?? d;
  S.attr = attr;
  S.has = (n) => host.hasAttribute(n);
  S.num = (n, d) => {
    const v = parseFloat(host.getAttribute(n));
    return Number.isFinite(v) ? v : d;
  };
  // "one|note; two|note" becomes [['one', 'note'], ['two', 'note']]
  S.list = (n, d) =>
    attr(n, d)
      .split(';')
      .map((s) => s.split('|').map((q) => q.trim()))
      .filter((q) => q[0]);
  S.tune = (k) => {
    P[k] = S.num(kebab(k), def.knobs[k]);
  };
  for (const k in def.knobs) S.tune(k);
  S.fire = (type, detail, cancelable = false) => host.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable, detail }));
  S.win = (type, f) => {
    wins.push([type, f]);
    if (stages.has(S)) addEventListener(type, f);
  };
  S.more = (px) => unit.style.setProperty('--more', Math.max(0, px) + 'px'); // a longer list pushes the text bar down
  S.pageLayer = (under) => {
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `position:fixed;left:0;top:0;margin:0;max-width:none;pointer-events:none;image-rendering:pixelated;visibility:hidden;z-index:${under ? -1 : 2147483000}`;
    const l = new Layer(cv, true);
    l.under = under;
    pages.push(l);
    if (stages.has(S)) document.body.append(cv);
    return l;
  };

  S.pal = () =>
    dark
      ? { ink: '#a79fce', face: '#1a1828', edge: '#0a0910', fg: '#f4f0ff', soft: '#8c85ad', sel: '#2c2542', back }
      : { ink: '#241339', face: '#ffffff', edge: '#d9d3e6', fg: '#241339', soft: '#7d7694', sel: '#fff1c9', back };
  S.button = (cv, label, { level = 1, down = false, hue = RED, paint, fg, w = faceWidth(label) } = {}) => {
    // level: 0 spent .. 1 ready
    const x = size(cv, w, 29),
      y = down ? 2 : 0,
      h = 29 - y,
      ink = dark ? '#ffe9e2' : '#241339';
    const face = (q) => {
      box(x, 0, y, w, h, ink, 3);
      box(x, 1, y + 1, w - 2, h - 2, q.d);
      box(x, 1, y + 1, w - 2, (down ? 27 : 24) - y, q.l, 2);
      box(x, 1, y + 2, w - 2, (down ? 25 : 22) - y, q.m, 2);
    };
    face(level >= 1 ? hue : GREY);
    if (level > 0 && level < 1) {
      x.save();
      x.beginPath();
      const e = Math.round((w - 2) * level);
      for (let j = 0; j < 29; j++) x.rect(0, j, 1 + e + (j % 4 < 2 ? 0 : 1), 1);
      x.clip();
      face(hue);
      x.restore();
    }
    paint?.(x, w, y);
    const tx = Math.round((w - bigWidth(label)) / 2),
      ty = y + 7;
    if (!fg) big(x, label, tx + 1, ty + 1, level >= 1 ? hue.s : GREY.s);
    big(x, label, tx, ty, fg || (level >= 1 ? '#ffffff' : '#ece7f2'));
  };
  S.label = (cv, s, c) => {
    const x = size(cv, width(s) + 1, 9);
    text(x, s, 0, 0, c || S.pal().soft);
  };
  S.row = (cv, w, h, on, draw) => {
    const p = S.pal(),
      x = size(cv, w, h);
    box(x, 6, 0, w - 6, h, p.ink);
    box(x, 7, 1, w - 8, h - 2, p.edge, 1);
    box(x, 7, 1, w - 8, h - 4, on ? p.sel : p.face, 1);
    draw(x, p);
  };
  const spot = (el, fx, fy) => {
    const r = el.getBoundingClientRect();
    return L.at(r.left + r.width * fx, r.top + r.height * fy);
  };
  S.spot = spot;
  S.spotOn = (l) => (el, fx, fy) => {
    const r = el.getBoundingClientRect();
    return l.at(r.left + r.width * fx, r.top + r.height * fy);
  };
  S.cursor = (el, away = 0) => {
    const [cx, cy] = spot(el, 0, 0.5),
      c = dark ? C.gold : C.ink;
    for (let i = 0; i < 5; i++)
      for (let j = -4 + i; j <= 4 - i; j++) L.p(Math.round(cx) - 2 - away + (Math.floor(now / 340) % 2) + i, Math.floor(cy) - 1 + j, c);
  };
  S.after = (ms, f) => {
    const e = [now + ms, f];
    queue.push(e);
    return () => {
      const i = queue.indexOf(e);
      if (i >= 0) queue.splice(i, 1);
    };
  };
  S.hopY = (t0, len = 420) => {
    const k = (now - t0) / len;
    return k < 1 && k >= 0 ? -Math.abs(Math.sin(k * Math.PI * 2)) * 12 * (1 - k) : 0;
  };
  S.quake = (m) => (still.matches || !m ? [0, 0] : [Math.round((rnd() - 0.5) * 2.4) * PX * m, Math.round((rnd() - 0.5) * 1.8) * PX * m]);
  S.move = (el, x = 0, y = 0) => {
    el.style.transform = x || y ? `translate(${Math.round(x)}px,${Math.round(y)}px)` : '';
  };
  S.add = (o) => {
    o.t = 0;
    live.push(o);
  };

  // ---- the text bar. A "say" event goes first, so a page can change the words or keep the bar shut.
  S.tell = (msg, { undo = null, hold = 2600 } = {}) => {
    awake = now + 9000;
    const e = new CustomEvent('say', { cancelable: true, detail: { text: msg, undo: !!undo } });
    if (!host.dispatchEvent(e)) return;
    msg = plain(e.detail.text);
    $('say').textContent = msg;
    Object.assign(bar, { msg, typed: 0, up: true, undo, until: now + msg.length * 26 + hold });
    $('undo').hidden = !undo;
  };
  $('undo').onclick = () => bar.undo?.();
  function drawBar() {
    const key = [bar.msg, Math.floor(bar.typed), slim, !!bar.undo, Math.floor(now / 380) % 2].join();
    if (key === drawn) return;
    drawn = key;
    const w = slim ? 116 : 300,
      h = slim ? 40 : 28,
      x = size($('bar').firstChild, w, h),
      n = Math.floor(bar.typed),
      room = w - 20 - (bar.undo && !slim ? 40 : 0);
    box(x, 0, 0, w, h, '#241339', 3);
    box(x, 1, 1, w - 2, h - 2, '#ffffff', 2);
    box(x, 3, 3, w - 6, h - 6, '#6f6496', 1);
    box(x, 4, 4, w - 8, h - 8, '#ffffff', 1);
    const lines = [''];
    for (const word of bar.msg.split(' ')) {
      const l = lines[lines.length - 1],
        j = l ? l + ' ' + word : word;
      if (slim && l && width(j) > room) lines.push(word);
      else lines[lines.length - 1] = j;
    }
    const most = slim ? 2 : 1;
    if (lines.length > most) lines[most - 1] = lines.splice(most - 1).join(' ');
    let from = 0;
    lines.forEach((l, i) => {
      if (n > from) text(x, cut(l, room), 10, (slim ? 10 : 11) + i * 13, '#241339', n - from);
      from += l.length + 1;
    });
    if (n >= bar.msg.length && !bar.undo && Math.floor(now / 380) % 2 === 0) {
      x.fillStyle = '#e63a3f';
      for (let i = 0; i < 3; i++) x.fillRect(w - 13 + i, h - 10 + i, 5 - 2 * i, 1);
    }
  }
  const pop = (s, dt) => {
    if (bar.up && now > bar.until && !(bar.undo && ($('undo').matches(':hover') || (root.activeElement === $('undo') && now < bar.until + 6000))))
      bar.up = false;
    if (!bar.up && bar.y <= 0.001) return;
    bar.v += (((bar.up ? 1 : 0) - bar.y) * (bar.up ? 420 : 300) - bar.v * (bar.up ? 25 : 34)) * s;
    bar.y += bar.v * s;
    if (!bar.up && bar.y < 0.01) bar.y = bar.v = 0;
    const el = $('bar');
    el.style.visibility = bar.y > 0.02 ? 'visible' : 'hidden';
    el.style.transform = still.matches
      ? ''
      : `translateY(${(1 - bar.y) * 42}px) scale(${0.94 + 0.06 * Math.min(1.05, bar.y)},${clamp(bar.y, 0, 1.06)})`;
    el.style.opacity = clamp(bar.y * 2.2);
    const was = Math.floor(bar.typed);
    bar.typed = Math.min(bar.msg.length, bar.typed + dt / 26);
    if (Math.floor(bar.typed) !== was && was % 2 === 0) snd.blip();
    drawBar();
  };

  // ---- one frame
  const paint = () => S.move1?.paint(S.pal());
  S.paint = paint;
  S.skin = (force) => {
    const t = attr('theme'),
      b = behind(host),
      d = forced ?? (t === 'dark' || t === 'light' ? t === 'dark' : isDark(b));
    if (!force && d === dark && b === back) return;
    dark = d;
    back = t && isDark(b) !== d ? (d ? '#0d0c14' : '#ffffff') : b;
    chip($('undo').firstChild, 36, 16, 'UNDO', '#fff1c9', '#241339', '#241339');
    drawn = '';
    paint();
  };
  S.step = (dt) => {
    if (!S.move1) return;
    if (!seen && !queue.length && now > awake) return;
    const w = host.clientWidth;
    if (!w) return;
    if (w < 900 !== slim) {
      slim = w < 900;
      drawn = '';
      paint();
    }
    now += dt;
    for (let q = 0; q < queue.length; q++)
      if (queue[q][0] <= now) {
        const f = queue.splice(q--, 1)[0][1];
        f();
      }
    const s = dt / 1000,
      t = now / 1000,
      r = unit.getBoundingClientRect();
    L.fit(r);
    L.clear();
    for (const l of pages)
      if (!l.under) {
        l.fit(r);
        l.clear();
      }
    pop(s, dt);
    S.move1.frame(s, t, dt);
    live = live.filter((o) => {
      o.t += s;
      const k = o.t / o.l,
        Q = S.sparks || L;
      if (k >= 1) return false;
      if (o.t < 0) return true;
      if (o.draw) {
        o.draw(o, k, s);
        return true;
      }
      if (o.in) {
        const d = o.d * (1 - k * k),
          a = o.a + o.w * k;
        for (let i = 0; i < 4; i++) {
          const e = d + i * 1.6 * (1 + k * 2);
          Q.sq(o.x + Math.cos(a - i * 0.03) * e, o.y + Math.sin(a - i * 0.03) * e, i === 0 && k > 0.3 ? 2 : 1, i ? o.c : o.h || o.c);
        }
        return true;
      }
      o.vy += (o.g || 0) * s;
      const dr = 1 - (o.drag ?? 1.6) * s;
      o.vx *= dr;
      if (o.drag > 2) o.vy *= dr;
      o.x += o.vx * s;
      o.y += o.vy * s;
      if (!(k > 0.75 && (Math.round(o.x) + Math.round(o.y)) & 1)) Q.sq(o.x, o.y, o.s || 1, o.hot && k < 0.3 ? (k < 0.12 ? C.core : C.gold) : o.c);
      return true;
    });
    L.flush();
    for (const l of pages)
      if (!l.under) {
        if (l.used && bar.y > 0.02) l.hole($('bar').getBoundingClientRect()); // the words stay readable
        l.flush();
      }
    if (first) {
      first = false;
      unit.style.opacity = '';
      S.fire('ready');
    }
  };
  const eye = new IntersectionObserver(
    (e) => {
      seen = e.at(-1).isIntersecting;
      if (!seen) snd.sea(0, S);
    },
    { rootMargin: '120px' },
  );
  S.join = () => {
    stages.add(S);
    watchPage();
    for (const [t, f] of wins) addEventListener(t, f);
    for (const l of pages) document.body.append(l.cv);
    eye.observe(host);
    slim = host.clientWidth < 900;
    S.skin(true);
    if (!ticking) {
      ticking = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  };
  S.part = () => {
    stages.delete(S);
    for (const [t, f] of wins) removeEventListener(t, f);
    for (const l of pages) l.cv.remove();
    eye.disconnect();
    snd.sea(0, S);
    S.move1.gone?.();
  };
  S.awake = (ms) => {
    awake = now + ms;
  };
  return S;
}

// ---- the element
function define(name, def) {
  const tag = 'moveset-' + name;
  if (customElements.get(tag)) return;
  def.knobs ??= {};
  const knob = Object.fromEntries(Object.keys(def.knobs).map((k) => [kebab(k), k]));
  class Move extends HTMLElement {
    static formAssociated = true;
    static observedAttributes = ['theme', 'disabled', 'label', ...(def.attrs || []), ...Object.keys(knob)];
    constructor() {
      super();
      this.internals = this.attachInternals();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${BASE}${def.css}${def.slim ? `@container (max-width: 899.9px) { ${def.slim} }` : ''}</style><div class="unit" id="unit" style="opacity:0">${def.html}<div class="bar" id="bar"><canvas></canvas><button class="undo" type="button" id="undo" hidden aria-label="Undo"><canvas></canvas></button></div><canvas id="fx" aria-hidden="true"></canvas></div><div class="sr" aria-live="polite" id="say"></div>`;
      this.addEventListener('click', (e) => {
        if (e.composedPath()[0] === this && !this.off) this.press();
      }); // a <label for> outside clicks the element itself
    }
    get api() {
      if (!this.stage) {
        const S = (this.stage = stage(this, this.shadowRoot, def));
        S.sync = () => this.sync();
        S.move1 = def.setup(S);
      }
      return this.stage.move1;
    }
    get off() {
      return this.matches(':disabled') || this.hasAttribute('disabled');
    }
    get disabled() {
      return this.hasAttribute('disabled');
    }
    set disabled(v) {
      this.toggleAttribute('disabled', !!v);
    }
    get name() {
      return this.getAttribute('name') || '';
    }
    set name(v) {
      this.setAttribute('name', v);
    }
    get form() {
      return this.internals.form;
    }
    get validity() {
      return this.internals.validity;
    }
    get validationMessage() {
      return this.internals.validationMessage;
    }
    checkValidity() {
      return this.internals.checkValidity();
    }
    reportValidity() {
      return this.internals.reportValidity();
    }
    main() {
      return this.shadowRoot.getElementById(def.main);
    }
    focus(o) {
      this.main()?.focus(o);
    }
    press() {
      this.api;
      if (def.press === 'focus') this.focus();
      else {
        this.focus();
        this.main().click();
      }
    }
    sync() {
      const m = this.stage?.move1;
      if (!m?.form) return;
      const v = m.form();
      this.internals.setFormValue(v.value ?? null);
      if (v.bad) this.internals.setValidity({ [v.bad[0]]: true }, v.bad[1], this.main());
      else this.internals.setValidity({});
    }
    dress() {
      this.shadowRoot.getElementById('unit').inert = this.off;
      const l = this.getAttribute('aria-label') || [...this.internals.labels].map((n) => n.textContent.trim()).join(' ');
      if (l && def.press !== undefined) this.main()?.setAttribute('aria-label', l);
    }
    connectedCallback() {
      const early = {};
      if (!this.stage)
        for (const p of def.props || [])
          if (Object.hasOwn(this, p)) {
            early[p] = this[p];
            delete this[p];
          }
      this.api;
      this.stage.join();
      Object.assign(this, early);
      this.dress();
      this.sync();
    }
    disconnectedCallback() {
      this.stage.part();
    }
    formDisabledCallback() {
      this.dress();
    }
    formResetCallback() {
      this.api.reset?.();
      this.sync();
    }
    attributeChangedCallback(n, a, b) {
      if (a === b || !this.stage) return;
      if (knob[n]) this.stage.tune(knob[n]);
      else if (n === 'theme') this.stage.skin(true);
      else if (n !== 'disabled') this.stage.move1.attr?.(n, b);
      this.dress();
      this.sync();
    }
  }
  for (const p of def.props || [])
    Object.defineProperty(Move.prototype, p, {
      configurable: true,
      enumerable: true,
      get() {
        return this.api.api[p];
      },
      set(v) {
        this.api.api[p] = v;
        this.sync();
      },
    });
  for (const m of def.methods || [])
    Move.prototype[m] = function (...a) {
      const r = this.api.api[m](...a);
      this.sync();
      return r;
    };
  customElements.define(tag, Move);
}

// window.Moveset: what a page may want to switch, and what the controls are built from
const had = window.Moveset || {};
window.Moveset = {
  define,
  reskin,
  get muted() {
    return !snd.sound.on;
  },
  set muted(v) {
    snd.sound.on = !v;
  },
  hold(v) {
    forced = v;
    reskin();
  },
  behind,
  // for films and tests: stop the clock and turn it by hand
  get manual() {
    return clock.manual;
  },
  set manual(v) {
    clock.manual = !!v;
  },
  step: advance,
};
if (had.muted) window.Moveset.muted = true;
if (had.manual) window.Moveset.manual = true;
})();

// ==== the control
(() => {
'use strict';
// ---- src/controls/password.js
// PASSWORD hardens as you type: paper, wood, stone, iron, steel. TEST hits it with brute force, which is a glove on a spring.
Moveset.define('password', {
  main: 'pw',
  press: 'focus',
  attrs: ['value', 'placeholder', 'test', 'no-test', 'min-length', 'need', 'required'],
  props: ['value', 'strength', 'material'],
  methods: ['test'],
  knobs: { forgeMs: 460, punchMs: 190, shake: 1 },
  html: `<div class="field" id="field"><canvas id="box"></canvas><input id="pw" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="64"></div><canvas class="rules" id="rules" aria-hidden="true"></canvas>
<button class="go" type="button" id="go"><canvas></canvas></button>`,
  css: `.field{left:0;top:108px;width:528px;height:126px}.field>*{position:absolute;left:0;top:0}.field input{width:528px;height:126px;opacity:0;border:0;padding:0 36px;font:18px monospace;cursor:text;-webkit-user-select:text;user-select:text}.rules{left:0;top:243px}.go{right:0;top:129px}`,
  slim: `.field{top:96px;width:348px}.field input{width:348px}.rules{top:231px}.go{right:96px;top:357px}`,
  setup(S) {
    const {
      $,
      root,
      L,
      P,
      attr,
      has,
      num,
      fire,
      win,
      sync,
      tell,
      after,
      spot,
      cursor,
      add,
      move,
      quake,
      narrow,
      pal,
      button,
      size,
      box,
      sprite,
      off,
      text,
      width,
      faceWidth,
      shout,
      plain,
      clamp,
      rnd,
      noise,
      jag,
      hex,
      snd,
      C,
      VOLT,
    } = S;
    const pw = $('pw'),
      LONG = () => num('min-length', 8);
    pw.value = attr('value', '');
    const H = 42,
      F = 6,
      NAME = ['PAPER', 'WOOD', 'STONE', 'IRON', 'STEEL'],
      EASY = /pass|1234|qwert|letme|admin/i;
    let W = 0,
      lvl = 0,
      prev = 0,
      swap = -1e9,
      punch = null,
      hurt = null,
      down = false,
      glove,
      cracks = [];
    const hitAt_ = () => (narrow() ? [W / 2, H] : [W, H / 2]); // where the glove lands, in the field's own pixels
    const rules = () => {
        const v = pw.value;
        return [
          [`${LONG()}+`, v.length >= LONG()],
          ['Aa', /[a-z]/.test(v) && /[A-Z]/.test(v)],
          ['1', /\d/.test(v)],
          ['#', /[^A-Za-z0-9]/.test(v)],
        ];
      },
      score = () => (EASY.test(pw.value) || !pw.value ? 0 : rules().filter((r) => r[1]).length);
    lvl = prev = score();
    const INK = '#241339',
      st = (i, j) => (i + j * 0.9 + 400) % 62;
    function skin(l, i, j) {
      // the frame's colour at a pixel, by material; o is the depth in from the outer edge
      const o = Math.min(i, W - 1 - i, j, H - 1 - j),
        top = j < F && o === j,
        low = j > H - 1 - F && o === H - 1 - j,
        bolt = o === 2 || o === 3 ? ((top || low ? i : j) + 4) % (l === 3 ? 15 : 21) < 2 : false;
      const ci = Math.min(i, W - 1 - i),
        cj = Math.min(j, H - 1 - j);
      if (o === 0 || o === F - 1 || (ci < 3 && cj < 3 && ci + cj <= 3)) return l === 0 ? ((i + j) % 5 < 3 ? '#a89c86' : '#ece4d2') : INK;
      if (l === 0) return noise(i * 0.3, j * 0.3) > 0.62 ? '#ddd2ba' : '#f6f0e2';
      if (l === 1) {
        const g = top || low ? noise(i * 0.06, j * 1.3) : noise(i * 1.3, j * 0.06 + 9),
          cut = (top || low ? i : j + 11) % 34 === 0;
        return cut ? '#5a3018' : g > 0.62 ? '#8a4f26' : g > 0.4 ? '#b06c34' : '#cf8b48';
      }
      if (l === 2) {
        const u = top || low ? i + (o > 2 ? 6 : 0) : j + (o > 2 ? 6 : 0),
          g = noise(i * 0.5, j * 0.5);
        return u % 12 === 0 || o === 3 ? '#5f5a6e' : top && o < 3 ? '#c6c2d0' : g > 0.6 ? '#8d889c' : '#a8a3b5';
      }
      if (l === 3) return bolt ? (o === 2 ? '#c9d0dc' : '#2c3140') : o === 1 ? (low ? '#3a4152' : '#8f9ab0') : o === 4 ? '#3a4152' : '#5f6a80';
      const s = st(i, j);
      return bolt
        ? o === 2
          ? '#ffffff'
          : '#3f6e96'
        : s < 7
          ? '#ffffff'
          : s < 12
            ? '#e2f3ff'
            : o === 1
              ? low
                ? '#5f93bd'
                : '#ffffff'
              : o === 4
                ? '#5f93bd'
                : '#a9d2ee';
    }
    let key = '';
    const TEST = () => shout(attr('test', 'Test'));
    function paintField() {
      const foc = root.activeElement === pw,
        front = clamp((S.now - swap) / P.forgeMs) * (W + 28),
        k2 = [
          W,
          S.dark,
          lvl,
          prev,
          front | 0,
          pw.value,
          foc,
          foc && Math.floor(S.now / 480) % 2,
          pw.selectionStart,
          pw.selectionEnd,
          hurt ? ((S.now - hurt.t0) / 30) | 0 : -1,
        ].join();
      if (k2 === key) return;
      key = k2;
      const p = pal(),
        x = size($('box'), W, H),
        h = hurt ? S.now - hurt.t0 : 0,
        hole = hurt && lvl < 2 ? 30 * clamp((1700 - h) / 300) : 0,
        dent = hurt && lvl === 3 ? Math.round(5 * clamp((1700 - h) / 500)) : 0,
        [HX, HY] = hitAt_(),
        v_ = narrow();
      for (let j = 0; j < H; j++) {
        const cut = j === 0 || j === H - 1 ? 3 : j < 3 || j > H - 4 ? 1 : 0;
        for (let i = cut; i < W - cut; i++) {
          const o = Math.min(i, W - 1 - i, j, H - 1 - j);
          if (hole) {
            const q = Math.hypot((HX - i) * 0.95, (j - HY) * 1.1) + (noise(i * 0.45, j * 0.45) - 0.5) * 13;
            if (q < hole) continue;
            if (q < hole + 1.6) {
              x.fillStyle = lvl ? '#5a3018' : '#a89c86';
              x.fillRect(i, j, 1, 1);
              continue;
            }
          }
          let X = i,
            Y = j;
          if (dent) {
            if (v_) {
              if (j > 14) Y = Math.round(j - dent * Math.exp(-(((i - HX) / 9) ** 2)) * clamp((j - 14) / 20));
            } else if (i > W - 30) X = Math.round(i - dent * Math.exp(-(((j - HY) / 9) ** 2)) * clamp((i - W + 30) / 22));
          }
          if (o >= F) {
            x.fillStyle = p.face;
            x.fillRect(X, Y, 1, 1);
            if (o === F && j < H / 2) {
              x.fillStyle = p.edge;
              x.fillRect(X, Y, 1, 1);
            }
            continue;
          }
          const d = front - i - j * 0.3;
          x.fillStyle = d > 9 || prev === lvl ? skin(lvl, i, j) : d > 6 ? '#f67b30' : d > 3 ? '#ffd24a' : d > 0 ? '#fffef2' : skin(prev, i, j);
          x.fillRect(X, Y, 1, 1);
        }
      }
      const v = pw.value,
        dots = (n) => n * 6,
        room = W - 34,
        end = foc ? (pw.selectionEnd ?? v.length) : v.length,
        sc = Math.max(0, dots(end) - room),
        x0 = 15 - sc;
      x.save();
      x.beginPath();
      x.rect(12, 8, room + 8, 26);
      x.clip();
      if (foc && pw.selectionStart !== pw.selectionEnd) {
        x.fillStyle = S.dark ? '#4a3c86' : '#d9ccff';
        x.fillRect(x0 + dots(pw.selectionStart) - 1, 13, dots(pw.selectionEnd - pw.selectionStart), 15);
      }
      if (!v) text(x, plain(attr('placeholder', 'Make one up')), 15, 17, p.soft);
      else
        for (let i = 0; i < v.length; i++) {
          x.fillStyle = p.fg;
          x.fillRect(x0 + dots(i), 19, 4, 4);
          x.fillStyle = p.face;
          for (const [a, b] of [
            [0, 0],
            [3, 0],
            [0, 3],
            [3, 3],
          ])
            x.fillRect(x0 + dots(i) + a, 19 + b, 1, 1);
        }
      if (foc && Math.floor(S.now / 480) % 2 === 0) {
        x.fillStyle = '#7a5cf0';
        x.fillRect(x0 + dots(end) - 1, 14, 1, 13);
      }
      x.restore();
      if (hurt && lvl === 2) {
        for (const q of cracks)
          for (let n = 0; n < q.length - 1; n++) {
            const [a, b] = q[n],
              [c, d] = q[n + 1],
              m = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))) || 1;
            for (let i = 0; i <= m; i++) {
              const X = Math.round(a + ((c - a) * i) / m),
                Y = Math.round(b + ((d - b) * i) / m);
              x.fillStyle = INK;
              x.fillRect(X, Y, n < 2 ? 2 : 1, 1);
              x.fillStyle = '#ffffff';
              x.fillRect(X, Y + 1, 1, 1);
            }
          }
      }
    }
    function paintRules() {
      const p = pal(),
        R = rules(),
        x = size($('rules'), W, 13);
      let X = 1;
      for (const [s, on] of R) {
        const w = width(s) + 10;
        box(x, X, 0, w, 13, on ? '#2f6f9e' : S.dark ? p.sel : p.edge, 2);
        if (on) box(x, X + 1, 1, w - 2, 11, '#a9d2ee', 1);
        text(x, s, X + 5, 3, on ? '#12344f' : p.soft);
        X += w + 4;
      }
      const n = NAME[lvl];
      text(x, n, W - width(n) - 2, 3, p.soft);
    }
    const face = () => button($('go').firstChild, TEST(), { down, w: faceWidth(TEST()) + 6 });
    const makeGlove = () =>
      off(34, 30, (x) => {
        const c = { l: '#ff9d8c', m: '#e63a3f', d: '#a3213c', k: '#4a1024' };
        for (let j = 0; j < 30; j++)
          for (let i = 0; i < 34; i++) {
            const a = Math.hypot((i - 20) / 13, (j - 14) / 13.5),
              b = Math.hypot((i - 13) / 8, (j - 20) / 9),
              cuff = i < 9 && i >= 1 && j > 6 && j < 24,
              th = Math.hypot((i - 19) / 9, (j - 23) / 5);
            const m = Math.min(a, b);
            if (cuff && m > 0.92) {
              x.fillStyle = i === 1 || i === 8 || j === 7 || j === 23 ? '#241339' : i < 4 ? '#d9d3e6' : '#ffffff';
              x.fillRect(i, j, 1, 1);
              continue;
            }
            if (m > 1 && th > 1) continue;
            x.fillStyle =
              Math.min(m, th) > 0.9
                ? c.k
                : th < 0.9 && th > 0.72 && j < 22
                  ? c.d
                  : (i - 15) ** 2 / 30 + (j - 7) ** 2 / 8 < 1
                    ? c.l
                    : j > 20 || (a > 0.78 && j > 14)
                      ? c.d
                      : c.m;
            x.fillRect(i, j, 1, 1);
          }
      });
    // draw a sprite turned to an angle, pivoting on its left middle; sx, sy squash it along and across
    function turn(S, x, y, a, sx = 1, sy = 1) {
      const R = Math.hypot(S.w * sx, (S.h * sy) / 2) + 2,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let Y = Math.floor(y - R); Y <= y + R; Y++)
        for (let X = Math.floor(x - R); X <= x + R; X++) {
          const dx = X + 0.5 - x,
            dy = Y + 0.5 - y,
            u = (dx * c + dy * s) / sx,
            v = ((-dx * s + dy * c) / sy) * (Math.cos(a) < -0.1 ? -1 : 1) + S.h / 2;
          if (u < 0 || v < 0 || u >= S.w || v >= S.h) continue;
          const q = S.d[(v | 0) * S.w + (u | 0)];
          if (q >>> 24) L.p(X, Y, q);
        }
    }
    pw.oninput = () => {
      const n = score();
      snd.tick();
      hurt = null;
      if (n !== lvl) {
        prev = lvl;
        lvl = n;
        swap = S.now;
        if (n > prev) {
          n === 4 ? snd.clang() : snd.ping(n);
          tell(`PASSWORD hardened to ${NAME[n]}!`);
        } else {
          snd.leak();
          tell(`PASSWORD went soft: ${NAME[n]}.`);
        }
      }
      paintRules();
      sync();
      fire('input', { value: pw.value, strength: lvl });
    };
    pw.onchange = () => fire('change', { value: pw.value, strength: lvl });
    pw.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        test();
      }
    };
    function test() {
      if (punch) return;
      if (!pw.value) {
        snd.nope();
        pw.focus({ preventScroll: true });
        return tell('There is no PASSWORD to hit!');
      }
      hurt = null;
      punch = { t0: S.now, hit: false };
      snd.boing();
      tell(`${TEST()} used BRUTE FORCE!`, { hold: 1e6 });
    }
    $('go').onpointerdown = () => {
      down = true;
      face();
    };
    const lift = () => {
      if (down) {
        down = false;
        face();
      }
    };
    win('pointerup', lift);
    win('pointercancel', lift);
    $('go').onclick = test;
    function land(x, y, a) {
      hurt = { t0: S.now };
      const K = sprite($('box')),
        [bx, by] = spot($('box'), 0, 0),
        soft = lvl < 2;
      if (lvl === 4) {
        snd.clang();
        add({ l: 0.26, draw: (_, k) => L.orb(x, y, 13 * (1 - k * k) + 0.1, S.now / 1000, S.dark, 16, VOLT) });
        for (let i = 0; i < 46; i++) {
          const b = a + Math.PI + (rnd() - 0.5) * 2.6,
            v = 70 + rnd() * 200;
          add({
            x,
            y,
            vx: Math.cos(b) * v,
            vy: Math.sin(b) * v - 30,
            g: 300,
            l: 0.3 + rnd() * 0.5,
            c: VOLT[1 + ((rnd() * 4) | 0)],
            hot: 1,
            s: 1 + ((rnd() * 2) | 0),
          });
        }
      } else {
        snd.thud();
        (lvl === 3 ? snd.clang : snd.crack)();
      }
      if (soft)
        for (let j = 0; j < H; j += 2)
          for (let i = narrow() ? 24 : W - 34; i < (narrow() ? W - 24 : W); i += 2) {
            const c = K.d[j * W + i];
            if (!(c >>> 24) || Math.hypot(hitAt_()[0] - i, j - hitAt_()[1]) > 30 || rnd() < 0.4) continue;
            const v = 60 + rnd() * 170,
              b = a + (rnd() - 0.5) * 2.4;
            add({
              x: bx + i,
              y: by + j,
              vx: Math.cos(b) * v,
              vy: Math.sin(b) * v - 70,
              g: 340,
              l: 0.5 + rnd() * 0.7,
              c,
              s: 1 + ((rnd() * 3) | 0),
              drag: lvl ? 1.4 : 3,
            });
          }
      if (lvl === 2) {
        cracks = [0, 1, 2, 3, 4].map((i) =>
          narrow()
            ? jag(W / 2, H - 3, clamp(W / 2 + (i - 2) * 24, 2, W - 3), 2 + rnd() * 14, 7, 6, (rnd() * 200) | 0, 1)
            : jag(W - 3, H / 2, W - 28 - rnd() * 50, clamp(H / 2 + (i - 2) * 13, 1, H - 2), 7, 6, (rnd() * 200) | 0, 1),
        );
        for (let i = 0; i < 26; i++)
          add({
            x,
            y: y + (rnd() - 0.5) * 20,
            vx: 20 + rnd() * 100,
            vy: -rnd() * 110,
            g: 340,
            l: 0.4 + rnd() * 0.5,
            c: hex(['#c6c2d0', '#8d889c', '#5f5a6e'][(rnd() * 3) | 0]),
            s: 1 + ((rnd() * 3) | 0),
          });
      }
      tell(
        [
          'PASSWORD tore like paper!',
          'PASSWORD split like wood!',
          'PASSWORD cracked. Add one more!',
          'PASSWORD held, with a dent.',
          "It's not very effective...",
        ][lvl],
        { hold: 3000 },
      );
      fire('test', { strength: lvl, name: NAME[lvl].toLowerCase(), held: lvl > 2 });
      after(1700, () => {
        if (hurt && S.now - hurt.t0 > 1600) {
          hurt = null;
          if (lvl < 2) snd.poof();
        }
      });
    }
    return {
      form: () => ({
        value: pw.value,
        bad:
          !pw.value && has('required')
            ? ['valueMissing', 'Make up a password']
            : lvl < num('need', 0)
              ? ['customError', 'Make the password stronger']
              : null,
      }),
      reset() {
        this.api.value = attr('value', '');
      },
      api: {
        get value() {
          return pw.value;
        },
        set value(v) {
          pw.value = v;
          hurt = null;
          lvl = prev = score();
          S.paint();
        },
        get strength() {
          return lvl;
        },
        get material() {
          return NAME[lvl].toLowerCase();
        },
        test,
      },
      attr(n, v) {
        if (n === 'value') this.api.value = v ?? '';
        S.paint();
      },
      paint() {
        W = narrow() ? 116 : 176;
        key = '';
        glove ??= makeGlove();
        $('go').hidden = has('no-test');
        pw.setAttribute('aria-label', plain(attr('label', 'New password')));
        $('go').setAttribute('aria-label', `${plain(attr('test', 'Test'))} the password`);
        paintField();
        paintRules();
        face();
      },
      frame(s, t) {
        paintField();
        const [bx, by] = spot($('field'), 0, 0),
          fr = (S.now - swap) / P.forgeMs;
        if (fr < 1 && lvl > prev)
          for (let i = 0; i < 3; i++) {
            const e = rnd() < 0.5 ? 2 : H - 3;
            add({
              x: bx + fr * W,
              y: by + e,
              vx: (rnd() - 0.7) * 110,
              vy: -30 - rnd() * 80,
              g: 300,
              l: 0.25 + rnd() * 0.4,
              c: [C.gold, C.yellow, C.orange][(rnd() * 3) | 0],
              hot: 1,
            });
          }
        if (fr < 1.05) key = '';
        const hq = hurt ? S.now - hurt.t0 : 1e9;
        const [qx, qy] = quake(clamp(1 - hq / 260) * P.shake * (lvl === 4 ? 0.5 : 1.2));
        move($('field'), qx - (narrow() ? 0 : 9 * clamp(1 - hq / 220) * (lvl === 4 ? 0.3 : 1)), qy - (narrow() ? 9 * clamp(1 - hq / 220) : 0));
        if (punch) {
          const e = S.now - punch.t0,
            v = narrow(),
            from = spot($('go'), v ? 0.5 : 0, v ? 0 : 0.5),
            to = v ? [from[0], by + H] : [bx + W, by + H / 2],
            a = Math.atan2(to[1] - from[1], to[0] - from[0]),
            D = Math.hypot(to[0] - from[0], to[1] - from[1]) - 30,
            wind = 170,
            hitAt = wind + P.punchMs,
            soft = lvl < 2,
            stay = hitAt + (soft ? 200 : 110),
            back = stay + (lvl === 4 ? 620 : 300);
          let k,
            sx = 1,
            sy = 1,
            droop = 0;
          if (e < wind) {
            k = 0.06 + Math.sin((e / wind) * Math.PI * 0.5) * -0.1;
          } else if (e < hitAt) {
            const z = (e - wind) / P.punchMs;
            k = z * z * z;
            sx = 1.12;
            sy = 0.92;
          } else if (e < stay) {
            const z = (e - hitAt) / (stay - hitAt);
            k = soft ? 1 + 0.32 * (1 - (1 - z) ** 2) : 1;
            if (!soft) {
              sx = lvl === 4 ? 0.5 : 0.7;
              sy = lvl === 4 ? 1.35 : 1.2;
            }
          } else {
            const z = (e - stay) / (back - stay);
            k = (soft ? 1.32 : 1) * (1 - z * z);
            if (lvl === 4) {
              sx = 0.5 + 0.5 * Math.min(1, z * 2) + Math.sin(z * 26) * 0.16 * (1 - z);
              sy = 2 - sx;
              droop = Math.sin(z * Math.PI) * 0.5;
            }
          }
          if (!punch.hit && e >= hitAt) {
            punch.hit = true;
            land(...to, a);
          }
          const d = Math.max(4, D * k),
            an = a + droop * (v ? 0.7 : -1),
            hx = from[0] + Math.cos(an) * d,
            hy = from[1] + Math.sin(an) * d,
            n = Math.max(3, Math.round(4 + D / 12)),
            nx = -Math.sin(an),
            ny = Math.cos(an);
          for (const [w, c] of [
            [4, hex(INK)],
            [2, hex('#a9b2c4')],
          ]) {
            let px = from[0],
              py = from[1];
            for (let i = 1; i <= n; i++) {
              const u = i / n,
                z = (i % 2 ? 1 : -1) * (i === n ? 0 : 6),
                X = from[0] + (hx - from[0]) * u + nx * z,
                Y = from[1] + (hy - from[1]) * u + ny * z;
              L.line(px, py, X, Y, c, w);
              px = X;
              py = Y;
            }
          }
          turn(glove, hx, hy, an, sx, sy);
          if (e > wind && e < hitAt && !v)
            for (let i = 0; i < 5; i++) {
              const Y = Math.round(hy - 12 + i * 6),
                l = 8 + ((i * 13) % 14);
              for (let q = 0; q < l; q++) if (q & 1 && hx + 26 + q < from[0]) L.p(hx + 26 + q, Y, hex(S.dark ? '#a79fce' : '#c9c2d8'));
            }
          if (e > back) punch = null;
        } else if (root.activeElement !== pw && !has('no-test')) cursor($('go'), 5);
      },
    };
  },
});
})();
