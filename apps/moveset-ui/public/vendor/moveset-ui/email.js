/* Moveset UI, Email field: <moveset-email>. A force field stops the characters that cannot be there.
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
// ---- src/controls/email.js
// EMAIL FIELD blocked it: a character that can't be in an address flies in, and a wall goes up in time to break it.
Moveset.define('email', {
  main: 'mail',
  press: 'focus',
  attrs: ['value', 'placeholder', 'keys', 'required'],
  props: ['value'],
  methods: ['send'],
  knobs: { flightMs: 260, shards: 1, shake: 1 },
  html: `<canvas class="cap" id="cap" aria-hidden="true"></canvas>
<div class="field" id="field"><canvas id="box"></canvas><input id="mail" type="text" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"><button class="send" type="button" id="send" aria-label="Send"><canvas></canvas></button></div>
<canvas class="kcap" id="kcap" aria-hidden="true"></canvas><div class="keys" id="keys" role="group" aria-label="Characters to throw at the field"></div>`,
  css: `.cap{left:3px;top:138px}.field{left:0;top:150px;width:504px;height:90px}.field>*{position:absolute;left:0;top:0}.field input{width:420px;height:90px;opacity:0;border:0;padding:0 24px;font:18px monospace;cursor:text;-webkit-user-select:text;user-select:text}.field .send{left:426px;top:15px}.keys{right:0;top:33px;display:grid;grid-template-columns:repeat(3,81px);gap:6px}.kcap{left:645px;top:0}`,
  slim: `.cap{left:18px;top:258px}.field{left:15px;top:333px;width:318px}.field input{width:234px}.field .send{left:240px}.keys{right:48px;top:66px}.kcap{right:auto;left:51px;top:33px}`,
  setup(S) {
    const {
      $,
      root,
      L,
      P,
      attr,
      has,
      fire,
      sync,
      tell,
      after,
      spot,
      add,
      move,
      quake,
      narrow,
      pal,
      label,
      size,
      box,
      text,
      width,
      pixels,
      shout,
      plain,
      clamp,
      rnd,
      hex,
      snd,
      PX,
      C,
      BAYER,
      WARD,
    } = S;
    const NAME = () => plain(attr('label', 'Email')),
      FIELD = () => shout(NAME()) + ' FIELD',
      mail = $('mail');
    mail.value = attr('value', '');
    const OPEN = ['.....', '.....', '.....', '#...#', '#...#', '#####'].map((r) => [...r].map((c) => c === '#'));
    let shots = [],
      hits = [],
      wall = 0,
      wallTo = -1e9,
      jolt = -1e9,
      ok = 0,
      okAt = -1e9,
      lit = {};
    const inkC = hex('#241339'),
      red = ['#ffb3a3', '#e63a3f', '#9c1f3d'].map(hex),
      TINT = ['#17a6c4', '#3f86ea', '#7a5cf0', '#c052d0', '#ea5aa4'].map(hex),
      PALE = ['#a6f4f2', '#b4d6ff', '#cfc0ff', '#f0b8f4', '#ffc2de'].map(hex);
    const W = () => (narrow() ? 106 : 168),
      glyph = (c) => (c === ' ' ? OPEN : pixels(c));
    let keyBtns = [];
    const makeKeys = () => {
      $('keys').replaceChildren();
      keyBtns = [...new Set(attr('keys', '') || (has('keys') ? '!#%*$ ' : ''))].map((c) => {
        const b = document.createElement('button'),
          cv = document.createElement('canvas');
        b.append(cv);
        b.setAttribute('aria-label', 'Throw ' + (c === ' ' ? 'a space' : c));
        $('keys').append(b);
        b.onclick = () => throwAt(c, b);
        return { c, b, cv };
      });
      $('kcap').hidden = !keyBtns.length;
    };
    makeKeys();
    function paintKeys() {
      const p = pal();
      for (const k of keyBtns) {
        const d = lit[k.c] > S.now,
          id = d + '' + S.dark;
        if (k.id === id) continue;
        k.id = id;
        const x = size(k.cv, 27, 25),
          y = d ? 2 : 0;
        box(x, 0, y, 27, 25 - y, p.ink, 3);
        box(x, 1, y + 1, 25, 23 - y, p.edge);
        box(x, 2, y + 1, 23, d ? 19 : 18, p.face, 2);
        const g = glyph(k.c),
          s = 2,
          w = g[0].length * s,
          h = g.length * s;
        x.fillStyle = '#e63a3f';
        g.forEach((r, j) =>
          r.forEach((o, i) => {
            if (o) x.fillRect(Math.round((27 - w) / 2) + i * s, y + Math.round((20 - h) / 2) + 1 + j * s, s, s);
          }),
        );
      }
    }
    let seen = '',
      lad = () => (narrow() ? 0 : width(NAME()) + 11);
    const status = () => {
      const v = mail.value;
      return !v ? (has('required') ? ['valueMissing', 'Fill in the address'] : null) : trouble(v) ? ['typeMismatch', trouble(v)] : null;
    };
    function paintField() {
      const foc = root.activeElement === mail,
        key = [
          W(),
          S.dark,
          mail.value,
          foc,
          foc && Math.floor(S.now / 480) % 2,
          mail.selectionStart,
          mail.selectionEnd,
          ok,
          ok && Math.min(500, S.now - okAt),
        ].join();
      if (key === seen) return;
      seen = key;
      const p = pal(),
        w = W(),
        x = size($('box'), w, 30),
        good = ok ? clamp((S.now - okAt) / 420) : 0,
        l0 = lad();
      box(x, 0, 0, w, 30, foc ? '#7a5cf0' : p.ink, 3);
      box(x, 1, 1, w - 2, 28, foc ? '#7a5cf0' : p.edge);
      box(x, 2, 2, w - 4, 26, p.face);
      x.fillStyle = p.edge;
      x.fillRect(3, 3, w - 6, 2);
      if (ok && good >= 1) {
        box(x, 0, 0, w, 30, '#2fa35a', 3);
        box(x, 2, 2, w - 4, 26, p.face);
      } else if (ok) {
        const per = 2 * (w + 30),
          n = Math.floor(per * good);
        for (let i = 0; i < n; i++) {
          const e = i < w ? [i, 0] : i < w + 30 ? [w - 1, i - w] : i < 2 * w + 30 ? [w - 1 - (i - w - 30), 29] : [0, 29 - (i - 2 * w - 30)];
          x.fillStyle = n - i < 26 && good < 1 ? '#f6ffc4' : '#2fa35a';
          x.fillRect(Math.min(w - 2, e[0]), Math.min(28, e[1]), 2, 2);
        }
      }
      const v = mail.value,
        room = w - 44 - l0,
        end = foc ? (mail.selectionEnd ?? v.length) : v.length,
        wEnd = width(v.slice(0, end)) + 1,
        sc = Math.max(0, wEnd - room);
      if (l0) text(x, NAME(), 9, 12, p.soft);
      x.save();
      x.beginPath();
      x.rect(8 + l0, 4, room + 3, 22);
      x.clip();
      x.translate(l0, 0);
      if (foc && mail.selectionStart !== mail.selectionEnd) {
        const a = v.slice(0, mail.selectionStart),
          b = v.slice(0, mail.selectionEnd);
        x.fillStyle = S.dark ? '#4a3c86' : '#d9ccff';
        const xa = a ? width(a) + 1 : 0;
        x.fillRect(9 - sc + xa, 8, width(b) + 1 - xa, 14);
      }
      if (v) text(x, v, 9 - sc, 12, p.fg);
      else text(x, plain(attr('placeholder', 'you@place.com')), 9, 12, p.soft);
      if (foc && Math.floor(S.now / 480) % 2 === 0) {
        x.fillStyle = '#7a5cf0';
        x.fillRect(9 - sc + (end ? wEnd : 0), 9, 1, 12);
      }
      x.restore();
      const s = size($('send').firstChild, 24, 20),
        c = ok ? '#2fa35a' : p.fg;
      box(s, 0, 0, 24, 20, c);
      if (!ok) box(s, 1, 1, 22, 16, p.sel, 1);
      s.fillStyle = ok ? '#ffffff' : p.fg;
      if (ok) {
        for (let i = 0; i < 4; i++) s.fillRect(7 + i, 9 + i, 2, 2);
        for (let i = 0; i < 7; i++) s.fillRect(10 + i, 12 - i, 2, 2);
      } else {
        s.fillRect(6, 8, 9, 2);
        for (let i = 0; i < 4; i++) s.fillRect(13 + i, 5 + i, 2, 8 - 2 * i);
      }
    }
    // The force field is the field's own outline pushed outwards: honeycomb between IN and OUT pixels from its edge, solid at the
    // rim and thinning towards the field. Every pixel knows its cell, so the cells close, light up and fade whole.
    const IN = 2,
      OUT = 13,
      RC = 3;
    let shell = null;
    const outline = (px, py, hx, hy) => {
      const cx = hx - RC,
        cy = hy - RC,
        qx = px - clamp(px, -cx, cx),
        qy = py - clamp(py, -cy, cy),
        d = Math.hypot(qx, qy) - RC,
        ro = RC + 8,
        q = (ro * Math.PI) / 2;
      let u; // d: distance from the edge, u: distance along it, clockwise from top left
      if (!qx && qy <= 0) u = px + cx;
      else if (qx > 0 && qy < 0) u = 2 * cx + ro * Math.atan2(qx, -qy);
      else if (qx > 0 && !qy) u = 2 * cx + q + py + cy;
      else if (qx > 0) u = 2 * cx + q + 2 * cy + ro * Math.atan2(qy, qx);
      else if (!qx) u = 2 * cx + 2 * q + 2 * cy + cx - px;
      else if (qy > 0) u = 4 * cx + 2 * q + 2 * cy + ro * Math.atan2(-qx, qy);
      else if (!qy) u = 4 * cx + 3 * q + 2 * cy + cy - py;
      else u = 4 * cx + 3 * q + 4 * cy + ro * Math.atan2(-qy, -qx);
      return { d, u, per: 4 * cx + 4 * cy + 4 * q };
    };
    function ring() {
      const w = W();
      if (shell?.w === w) return shell;
      const hx = w / 2,
        hy = 15,
        px = [];
      let per;
      for (let y = -hy - OUT - 1; y < hy + OUT + 1; y++)
        for (let x = -hx - OUT - 1; x < hx + OUT + 1; x++) {
          const o = outline(x + 0.5, y + 0.5, hx, hy);
          per = o.per;
          if (o.d < IN || o.d >= OUT) continue;
          let a = 1e9,
            b = 1e9,
            mx = 0,
            my = 0;
          const r = Math.round((y + 0.5) / 7);
          for (let j = r - 1; j <= r + 1; j++)
            for (let k = -1; k <= 1; k++) {
              const off = (j & 1) * 4,
                qx = (Math.round((x + 0.5 - off) / 8) + k) * 8 + off,
                e = Math.hypot(x + 0.5 - qx, y + 0.5 - j * 7);
              if (e < a) {
                b = a;
                a = e;
                mx = qx;
                my = j * 7;
              } else if (e < b) b = e;
            }
          px.push([x, y, o.d, o.u, b - a < 1.15, outline(mx + 0.01, my + 0.01, hx, hy).u]);
        }
      return (shell = { w, hx, hy, per, px });
    }
    const host = S.host,
      heart = () => spot($('box'), 0.5, 0.5),
      gap = (a, b, per) => {
        const d = Math.abs(a - b) % per;
        return Math.min(d, per - d);
      };
    let door = 0; // where along the outline the danger is coming from: the shell closes from there
    function meet(x0, y0) {
      const [cx, cy] = heart(),
        { hx, hy } = ring(),
        tx = cx + (narrow() ? (rnd() - 0.5) * hx : hx - 6),
        ty = cy + (narrow() ? -hy : (rnd() - 0.5) * 16);
      for (let i = 0; i <= 400; i++) {
        const x = x0 + ((tx - x0) * i) / 400,
          y = y0 + ((ty - y0) * i) / 400,
          o = outline(x - cx, y - cy, hx, hy);
        if (o.d < OUT + 6) {
          const e = 0.5,
            nx = outline(x - cx + e, y - cy, hx, hy).d - outline(x - cx - e, y - cy, hx, hy).d,
            ny = outline(x - cx, y - cy + e, hx, hy).d - outline(x - cx, y - cy - e, hx, hy).d;
          return { x, y, u: o.u, a: Math.atan2(ny, nx) };
        }
      }
      return { x: tx, y: ty, u: 0, a: 0 };
    }
    function throwAt(c, from) {
      const k = keyBtns.find((q) => q.c === c),
        b = from || k?.b;
      lit[c] = S.now + 130;
      const [cx, cy] = heart(),
        [x, y] = b ? spot(b, 0.5, 0.4) : narrow() ? [cx + 20, cy - 110] : [cx + ring().hx + 130, cy - 50],
        m = meet(x, y);
      if (wall < 0.05) door = m.u;
      shots.push({ c, x, y, m, t0: S.now + 90, len: P.flightMs });
      wallTo = Math.max(wallTo, S.now + 90 + P.flightMs + 1000);
      snd.leap();
      ok = 0;
    }
    const legal = /[A-Za-z0-9._+@-]/;
    mail.oninput = () => {
      const v = mail.value,
        at = mail.selectionEnd;
      let out = '',
        cut = 0;
      const bad = [];
      [...v].forEach((c, i) => {
        if (legal.test(c) && !(c === '@' && out.includes('@'))) out += c;
        else {
          bad.push(c);
          if (i < at) cut++;
        }
      });
      ok = 0;
      if (bad.length) {
        mail.value = out;
        mail.setSelectionRange(at - cut, at - cut);
        bad.slice(0, 5).forEach((c, i) => after(i * 90, () => throwAt(c)));
      } else snd.tick();
      sync();
      fire('input', { value: mail.value });
    };
    mail.onchange = () => fire('change', { value: mail.value });
    const refuse = (m) => {
      wallTo = S.now + 1100;
      jolt = S.now;
      snd.ping();
      const [sx, sy] = spot($('send'), 1, 0.5),
        at = meet(sx + 30, sy);
      if (wall < 0.05) door = at.u;
      hits.push({ u: at.u, t0: S.now });
      tell(m, { hold: 3200 });
      mail.focus({ preventScroll: true });
    };
    const trouble = (v) => {
      const [a, b] = v.split('@');
      return !v
        ? `${FIELD()} is empty!`
        : !v.includes('@')
          ? 'It still needs an @!'
          : !a
            ? 'What comes before the @?'
            : !b
              ? 'What comes after the @?'
              : !/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(b)
                ? 'That ending is not finished!'
                : '';
    };
    function send() {
      if (ok) return tell(`${FIELD()} already let it in!`);
      const bad = trouble(mail.value);
      if (bad) return refuse(bad);
      ok = 1;
      okAt = S.now;
      wallTo = -1e9;
      snd.sunburst();
      tell(`${FIELD()} let it in!`, { hold: 3200 });
      if (fire('send', { value: mail.value }, true)) host.form?.requestSubmit();
    }
    $('send').onclick = send;
    mail.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        send();
      }
    };
    function drawGlyph(c, cx, cy, s, pal3, outline = true) {
      const g = glyph(c),
        w = g[0].length,
        h = g.length,
        X = Math.round(cx - (w * s) / 2),
        Y = Math.round(cy - (h * s) / 2),
        put = (dx, dy, f) =>
          g.forEach((r, j) =>
            r.forEach((o, i) => {
              if (o) for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) L.p(X + i * s + u + dx, Y + j * s + v + dy, f(v));
            }),
          );
      if (outline)
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [2, 2],
          [1, 2],
          [2, 1],
        ])
          put(a, b, () => inkC);
      put(1, 1, () => pal3[2]);
      put(0, 0, (v) => (v === 0 ? pal3[0] : pal3[1]));
    }
    function shield(t) {
      const { per, px } = ring(),
        [cx, cy] = heart().map(Math.round),
        reach = wall * (per / 2 + 6),
        T = S.dark ? PALE : TINT,
        F = S.dark ? TINT : PALE,
        live = hits.map((h) => [h.u, S.now - h.t0]).filter((h) => h[1] < 620);
      for (const [x, y, d, u, edge, cu] of px) {
        const g = gap(cu, door, per);
        if (g > reach) continue;
        const qi = Math.min(4, ((0.5 + 0.5 * Math.sin((u / per) * 12.566 - t * 1.6)) * 5) | 0),
          rim = d > OUT - 1.6;
        let hot = reach - g < 7 && wall < 0.97 ? 1 : 0;
        for (const [hu, e] of live) {
          const o = gap(cu, hu, per);
          if ((Math.abs(o - e * 0.34) < 11 && e < 560) || (o < 9 && e < 240)) hot = 1;
        }
        const thin = (d - IN) / (OUT - IN),
          dot = BAYER[(y & 3) * 4 + (x & 3)];
        if (rim) L.p(cx + x, cy + y, hot && S.dark ? C.core : T[qi]);
        else if (edge) {
          L.p(cx + x, cy + y, hot && S.dark ? C.core : T[qi]);
        } else if (hot) L.p(cx + x, cy + y, S.dark ? T[qi] : F[qi]);
        else if (thin * 0.6 + 0.08 > dot) L.p(cx + x, cy + y, F[qi]);
      }
    }
    return {
      form: () => ({ value: mail.value, bad: status() }),
      reset() {
        this.api.value = attr('value', '');
      },
      api: {
        get value() {
          return mail.value;
        },
        set value(v) {
          mail.value = [...String(v)].filter((c) => legal.test(c)).join('');
          ok = 0;
        },
        send,
      },
      attr(n, v) {
        if (n === 'value') this.api.value = v ?? '';
        if (n === 'keys') makeKeys();
        S.paint();
      },
      paint() {
        seen = '';
        paintField();
        paintKeys();
        $('cap').style.display = narrow() ? '' : 'none';
        label($('cap'), NAME(), pal().fg);
        mail.setAttribute('aria-label', NAME());
        mail.style.paddingLeft = (8 + lad()) * PX + 'px';
        label($('kcap'), 'Throw one');
      },
      frame(s, t) {
        paintField();
        paintKeys();
        const je = S.now - jolt,
          [jx, jy] = quake(clamp(1 - je / 200) * P.shake),
          kick = je < 200 ? 5 * (1 - je / 200) : 0;
        move($('field'), jx - (narrow() ? 0 : kick), jy + (narrow() ? kick : 0));
        wall += ((S.now < wallTo ? 1 : 0) - wall) * (1 - Math.exp(-s * (S.now < wallTo ? 15 : 9)));
        if (S.now < wallTo && wall > 0.985) wall = 1;
        if (wall > 0.02) shield(t);
        hits = hits.filter((h) => S.now - h.t0 < 620);
        shots = shots.filter((o) => {
          const e = S.now - o.t0;
          if (e < 0) return true;
          const k = clamp(e / o.len),
            { x: hx, y: hy, a: na } = o.m,
            z = k * k * 0.55 + k * 0.45,
            X = o.x + (hx - o.x) * z,
            Y = o.y + (hy - o.y) * z;
          if (k >= 1) {
            hits.push({ u: o.m.u, t0: S.now });
            jolt = S.now;
            fire('blocked', { char: o.c });
            snd.ping();
            snd.shatter();
            tell(o.c === ' ' ? `${FIELD()} blocked a space!` : `${FIELD()} blocked ${o.c}!`);
            glyph(o.c).forEach((r, j) =>
              r.forEach((on, i) => {
                if (on)
                  for (let q = 0; q < 2 * P.shards; q++) {
                    const v = 50 + rnd() * 130,
                      a = na + (rnd() - 0.5) * 2;
                    add({
                      x: hx + (i - 2) * 3,
                      y: hy + (j - 3) * 3,
                      vx: Math.cos(a) * v,
                      vy: Math.sin(a) * v - 40,
                      g: 330,
                      l: 0.45 + rnd() * 0.5,
                      c: red[(rnd() * 3) | 0],
                      s: 1 + ((rnd() * 3) | 0),
                    });
                  }
              }),
            );
            add({ l: 0.2, draw: (_, q) => L.orb(hx - Math.cos(na) * 6, hy - Math.sin(na) * 6, 9 * (1 - q) + 0.1, t, S.dark, 13, WARD) });
            return false;
          }
          const L_ = Math.hypot(hx - o.x, hy - o.y),
            ux = (hx - o.x) / L_,
            uy = (hy - o.y) / L_;
          for (let i = 0; i < 46 * k + 6; i++)
            for (let w = -6; w <= 6; w++) {
              const px = Math.round(X - ux * (i + 6) - uy * w),
                py = Math.round(Y - uy * (i + 6) + ux * w);
              if ((px + py) & 1 && (((w * 7 + 91) * 13) % 11) / 11 > i / 52 && Math.abs(w) < 7 - i * 0.06) L.p(px, py, i < 14 ? red[1] : red[2]);
            }
          drawGlyph(o.c, X, Y, 3, red);
          return true;
        });
      },
    };
  },
});
})();
