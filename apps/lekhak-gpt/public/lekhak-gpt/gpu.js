// The lekhak-gpt engine with its model on the GPU (WebGPU).
//
// The WebAssembly build (engine/src/wasm.rs) does everything that decides: it draws each word's ink, keeps the eight
// tries, samples their tokens, keeps the best after each letter, and fits the path if asked. The GPU reads each
// word's ink (the encoder) and runs every model step. Up to four words are written at once: each step carries the
// live tries of all of them, one row each, so a sentence takes about as long as its longest word. Weights, each
// word's projected ink, and every try's memory of its own steps stay on the GPU.
//
//   import { loadGpuEngine } from './gpu.js';
//   const pen = await loadGpuEngine({ wasm, meta, weights });     // URLs or bytes, as loadEngine
//   const { strokes, tokens, steps } = await pen.write(word, { tries: 8 });
//   const all = await pen.writeMany(words, { tries: 8 }, (i, result) => {});   // results in order; each as it ends
//
// The same numbers as the CPU step (engine/src/model.rs) up to float rounding (write(word, { check }) compares each
// step); where the GPU has 16-bit floats, the tries' memories and the ink's keys and values are kept at 16 bits.

const bytes = async (src) => {
  if (src instanceof ArrayBuffer) return new Uint8Array(src);
  if (ArrayBuffer.isView(src)) return new Uint8Array(src.buffer, src.byteOffset, src.byteLength);
  const r = await fetch(src);
  if (!r.ok) throw new Error(`${src}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};

/** IEEE half bits to a float */
const half = (h) => {
  const e = (h >> 10) & 31, m = h & 1023, s = h & 32768 ? -1 : 1;
  return e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15);
};
/** a float to IEEE half bits (round to nearest even), for weights the GPU reads as f16 */
const toHalf = (() => {
  const f = new Float32Array(1), u = new Uint32Array(f.buffer);
  return (v) => {
    f[0] = v; const x = u[0], sign = (x >>> 16) & 0x8000; let e = ((x >>> 23) & 0xff) - 127 + 15; let m = x & 0x7fffff;
    if (e >= 31) return sign | 0x7c00;
    if (e <= 0) { if (e < -10) return sign; m |= 0x800000; const sh = 14 - e; let r = m >> sh; if ((m >> (sh - 1)) & 1 && ((m & ((1 << (sh - 1)) - 1)) || r & 1)) r++; return sign | r; }
    let r = (e << 10) | (m >> 13);
    if ((m >> 12) & 1 && ((m & 0xfff) || r & 1)) r++;
    return sign | r;
  };
})();

/** safetensors: name -> { shape, data: Float32Array }; float32, 16-bit floats, or 8-bit integers with a float32
 *  scale per row (the shrunk exports) */
function readTensors(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const n = Number(dv.getBigUint64(0, true));
  const head = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n)));
  const base = 8 + n, out = {};
  const f32s = (s, e) => { const o = new Float32Array((e - s) / 4); for (let i = 0; i < o.length; i++) o[i] = dv.getFloat32(base + s + 4 * i, true); return o; };
  for (const [k, v] of Object.entries(head)) {
    if (k === '__metadata__' || (k.endsWith('.scale') && head[k.slice(0, -6)])) continue;
    const [s, e] = v.data_offsets;
    let data;
    if (v.dtype === 'F32') data = f32s(s, e);
    else if (v.dtype === 'F16') { data = new Float32Array((e - s) / 2); for (let i = 0; i < data.length; i++) data[i] = half(dv.getUint16(base + s + 2 * i, true)); }
    else if (v.dtype === 'I8') {
      const sc = head[k + '.scale'], scale = f32s(...sc.data_offsets), row = (e - s) / scale.length;
      data = new Float32Array(e - s);
      for (let i = 0; i < data.length; i++) data[i] = dv.getInt8(base + s + i) * scale[Math.floor(i / row)];
    } else throw new Error(`lekhak-gpt: ${k} has dtype ${v.dtype}`);
    out[k] = { shape: v.shape, data };
  }
  return out;
}

/** (out x in) row-major to (in x out), so neighbouring threads read neighbouring weights */
function transpose(w, rows, cols) {
  const t = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) t[c * rows + r] = w[r * cols + c];
  return t;
}

const D = 256, NH = 8, DH = 32;

const COMMON = /* wgsl */ `
struct Dyn { B: u32, n: u32, nmax: u32, pad: u32 }
@group(0) @binding(0) var<uniform> dy: Dyn;
`;

const LINEAR = COMMON + /* wgsl */ `
struct P { M: u32, N: u32, K: u32, flags: u32 }
@group(0) @binding(1) var<uniform> p: P;
@group(0) @binding(2) var<storage, read> X: array<f32>;
@group(0) @binding(3) var<storage, read> Wt: array<f32>;
@group(0) @binding(4) var<storage, read> Bs: array<f32>;
@group(0) @binding(5) var<storage, read_write> Y: array<f32>;
// erf to 1.5e-7 (Abramowitz and Stegun 7.1.26), for PyTorch's exact GELU
fn erf(x: f32) -> f32 {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let col = g.x;
  if (col >= p.N) { return; }
  var M = p.M;
  if (M == 0u) { M = dy.B; }
  let r0 = g.y * 8u;
  if (r0 >= M) { return; }
  let rows = min(8u, M - r0);
  var acc = array<f32, 8>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  for (var k = 0u; k < p.K; k++) {
    let w = Wt[k * p.N + col];
    for (var r = 0u; r < rows; r++) { acc[r] += X[(r0 + r) * p.K + k] * w; }
  }
  for (var r = 0u; r < rows; r++) {
    var v = acc[r] + Bs[col];
    if ((p.flags & 1u) != 0u) { v = 0.5 * v * (1.0 + erf(v * 0.70710678)); }
    let o = (r0 + r) * p.N + col;
    if ((p.flags & 2u) != 0u) { v += Y[o]; }
    Y[o] = v;
  }
}`;


// each row (one try of one word): [word slot, try (slot * 8 + its try), token, step, steps in its memory, its word's
// first ink cell in the pool, its word's ink cells, where its sight rows start in WU]
const ROW = 8;

// a few rows against a weight matrix as PyTorch keeps it (out x in): 8 outputs a workgroup, 32 lanes splitting the
// inputs, 8 rows a workgroup in y
const GEMV = COMMON + /* wgsl */ `
struct P { M: u32, N: u32, K: u32, flags: u32 }
@group(0) @binding(1) var<uniform> p: P;
@group(0) @binding(2) var<storage, read> X: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> Wr: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> Bs: array<f32>;
@group(0) @binding(5) var<storage, read_write> Y: array<f32>;
var<workgroup> red: array<f32, 2048>;
fn erf(x: f32) -> f32 {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_id) li: vec3<u32>) {
  let tid = li.x; let cl = tid / 32u; let lane = tid % 32u;
  let col = wg.x * 8u + cl; let r0 = wg.y * 8u;
  let K4 = p.K / 4u;
  var acc = array<f32, 8>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  if (col < p.N) {
    for (var k = lane; k < K4; k += 32u) {
      let w = Wr[col * K4 + k];
      for (var r = 0u; r < 8u; r++) { acc[r] += dot(X[(r0 + r) * K4 + k], w); }
    }
  }
  for (var r = 0u; r < 8u; r++) { red[(cl * 8u + r) * 32u + lane] = acc[r]; }
  workgroupBarrier();
  for (var s = 16u; s > 0u; s >>= 1u) {
    if (lane < s) { for (var r = 0u; r < 8u; r++) { red[(cl * 8u + r) * 32u + lane] += red[(cl * 8u + r) * 32u + lane + s]; } }
    workgroupBarrier();
  }
  if (lane < 8u && r0 + lane < dy.B && col < p.N) {
    var v = red[(cl * 8u + lane) * 32u] + Bs[col];
    if ((p.flags & 1u) != 0u) { v = 0.5 * v * (1.0 + erf(v * 0.70710678)); }
    let o = (r0 + lane) * p.N + col;
    if ((p.flags & 2u) != 0u) { v += Y[o]; }
    Y[o] = v;
  }
}`;

// the same with subgroups (Apple, NVIDIA): a subgroup an output, summed in one subgroupAdd a row
const GEMV_SG = 'enable subgroups;\n' + COMMON + /* wgsl */ `
struct P { M: u32, N: u32, K: u32, flags: u32 }
@group(0) @binding(1) var<uniform> p: P;
@group(0) @binding(2) var<storage, read> X: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> Wr: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> Bs: array<f32>;
@group(0) @binding(5) var<storage, read_write> Y: array<f32>;
fn erf(x: f32) -> f32 {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) tid: u32, @builtin(subgroup_invocation_id) lane: u32, @builtin(subgroup_size) sgs: u32) {
  let col = wg.x * (128u / sgs) + tid / sgs; let r0 = wg.y * 8u;
  let K4 = p.K / 4u;
  var acc = array<f32, 8>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  if (col < p.N) {
    for (var k = lane; k < K4; k += sgs) {
      let w = Wr[col * K4 + k];
      for (var r = 0u; r < 8u; r++) { acc[r] += dot(X[(r0 + r) * K4 + k], w); }
    }
  }
  for (var r = 0u; r < 8u; r++) {
    let sum = subgroupAdd(acc[r]);
    if (lane == r && r0 + r < dy.B && col < p.N) {
      var v = sum + Bs[col];
      if ((p.flags & 1u) != 0u) { v = 0.5 * v * (1.0 + erf(v * 0.70710678)); }
      let o = (r0 + r) * p.N + col;
      if ((p.flags & 2u) != 0u) { v += Y[o]; }
      Y[o] = v;
    }
  }
}`;

const NORM = COMMON + /* wgsl */ `
@group(0) @binding(1) var<storage, read> X: array<f32>;
@group(0) @binding(2) var<storage, read> G: array<f32>;
@group(0) @binding(3) var<storage, read> Bn: array<f32>;
@group(0) @binding(4) var<storage, read_write> H: array<f32>;
var<workgroup> red: array<f32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_id) li: vec3<u32>) {
  let r = wg.x;
  if (r >= dy.B) { return; }
  let j = li.x;
  let v = X[r * 256u + j];
  red[j] = v;
  workgroupBarrier();
  for (var s = 128u; s > 0u; s >>= 1u) { if (j < s) { red[j] += red[j + s]; } workgroupBarrier(); }
  let mean = red[0] / 256.0;
  workgroupBarrier();
  red[j] = (v - mean) * (v - mean);
  workgroupBarrier();
  for (var s = 128u; s > 0u; s >>= 1u) { if (j < s) { red[j] += red[j + s]; } workgroupBarrier(); }
  let inv = inverseSqrt(red[0] / 256.0 + 1e-5);
  H[r * 256u + j] = (v - mean) * inv * G[j] + Bn[j];
}`;

const EMBED = COMMON + /* wgsl */ `
@group(0) @binding(1) var<storage, read> tokE: array<f32>;
@group(0) @binding(2) var<storage, read> stepE: array<f32>;
@group(0) @binding(3) var<storage, read> featWt: array<f32>;
@group(0) @binding(4) var<storage, read> featB: array<f32>;
@group(0) @binding(5) var<storage, read> info: array<u32>;
@group(0) @binding(6) var<storage, read> feats: array<f32>;
@group(0) @binding(7) var<storage, read_write> X: array<f32>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_id) li: vec3<u32>) {
  let i = wg.x;
  if (i >= dy.B) { return; }
  let j = li.x;
  var v = tokE[info[i * 8u + 2u] * 256u + j] + stepE[info[i * 8u + 3u] * 256u + j] + featB[j];
  for (var q = 0u; q < 97u; q++) { v += featWt[q * 256u + j] * feats[i * 97u + q]; }
  X[i * 256u + j] = v;
}`;

// a row's look back over its try's own steps; this step's key and value go into the try's memory (CT: f16 or f32)
const SELF = (h16) => (h16 ? 'enable f16;\n' : '') + COMMON + /* wgsl */ `
alias CT = ${h16 ? 'f16' : 'f32'};
@group(0) @binding(1) var<storage, read> qkv: array<f32>;
@group(0) @binding(2) var<storage, read_write> Kc: array<CT>;
@group(0) @binding(3) var<storage, read_write> Vc: array<CT>;
@group(0) @binding(4) var<storage, read_write> att: array<f32>;
@group(0) @binding(5) var<storage, read> info: array<u32>;
var<workgroup> sh: array<f32, 640>;
var<workgroup> red: array<f32, 64>;
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_id) li: vec3<u32>) {
  let i = wg.x; let h = wg.y; let tid = li.x;
  if (i >= dy.B) { return; }
  let tr = info[i * 8u + 1u];
  let T = info[i * 8u + 4u] + 1u;
  let base = tr * dy.pad;   // the try memories' stride in steps (gpu.js TC; grows as words need it)
  if (tid < 32u) {
    let o = (base + T - 1u) * 256u + h * 32u + tid;
    Kc[o] = CT(qkv[i * 768u + 256u + h * 32u + tid]);
    Vc[o] = CT(qkv[i * 768u + 512u + h * 32u + tid]);
  }
  var q: array<f32, 32>;
  for (var j = 0u; j < 32u; j++) { q[j] = qkv[i * 768u + h * 32u + j]; }
  var m = -1e30;
  for (var s = tid; s < T; s += 64u) {
    var a = 0.0;
    if (s == T - 1u) {
      for (var j = 0u; j < 32u; j++) { a += q[j] * qkv[i * 768u + 256u + h * 32u + j]; }
    } else {
      let o = (base + s) * 256u + h * 32u;
      for (var j = 0u; j < 32u; j++) { a += q[j] * f32(Kc[o + j]); }
    }
    a *= 0.17677669;
    sh[s] = a; m = max(m, a);
  }
  red[tid] = m;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s >>= 1u) { if (tid < s) { red[tid] = max(red[tid], red[tid + s]); } workgroupBarrier(); }
  let mx = red[0];
  workgroupBarrier();
  var sum = 0.0;
  for (var s = tid; s < T; s += 64u) { let e = exp(sh[s] - mx); sh[s] = e; sum += e; }
  red[tid] = sum;
  workgroupBarrier();
  for (var s = 32u; s > 0u; s >>= 1u) { if (tid < s) { red[tid] += red[tid + s]; } workgroupBarrier(); }
  let total = red[0];
  workgroupBarrier();
  let j = tid % 32u; let half = tid / 32u;
  var acc = 0.0;
  for (var s = half; s < T; s += 2u) {
    let v = select(f32(Vc[(base + s) * 256u + h * 32u + j]), qkv[i * 768u + 512u + h * 32u + j], s == T - 1u);
    acc += sh[s] * v;
  }
  red[tid] = acc;
  workgroupBarrier();
  if (tid < 32u) { att[i * 256u + h * 32u + tid] = (red[tid] + red[tid + 32u]) / total; }
}`;

// a row's look over its word's ink: scores (its key, sight's bias, padding) kept in registers, 24 cells a thread at
// most (a strip is at most 192 x 32 cells); with subgroups, the threads' sums are added by subgroup, then across
// the workgroup's 8 subgroups. KV: each cell's keys then values, 128 vec4s each, in the word's part of the pool.
const CROSS = (h16, sg) => (h16 ? 'enable f16;\n' : '') + (sg ? 'enable subgroups;\n' : '') + COMMON + /* wgsl */ `
alias CT = ${h16 ? 'f16' : 'f32'};
struct C { l: u32, p1: u32, p2: u32, p3: u32 }
@group(0) @binding(1) var<uniform> c: C;
@group(0) @binding(2) var<storage, read> qx: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> KV: array<vec4<CT>>;
@group(0) @binding(4) var<storage, read> WU: array<f32>;
@group(0) @binding(5) var<storage, read> NEG: array<f32>;
@group(0) @binding(6) var<storage, read_write> att: array<f32>;
@group(0) @binding(7) var<storage, read> sb: array<f32>;
@group(0) @binding(8) var<storage, read> info: array<u32>;
var<workgroup> part: array<f32, 256>;
var<workgroup> part4: array<vec4<f32>, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) tid: u32${sg ? ', @builtin(subgroup_invocation_id) lane: u32, @builtin(subgroup_size) sgs: u32' : ''}) {
  let i = wg.x; let h = wg.y;
  if (i >= dy.B) { return; }
  let kb = info[i * 8u + 5u]; let n = info[i * 8u + 6u]; let wo = info[i * 8u + 7u];
  let w0 = sb[c.l * 16u + h]; let w1 = sb[c.l * 16u + 8u + h];
  var q: array<vec4<f32>, 8>;
  for (var j = 0u; j < 8u; j++) { q[j] = qx[i * 64u + h * 8u + j]; }
  var sc: array<f32, 24>;
  var m = -1e30;
  for (var r = 0u; r < 24u; r++) {
    let k = tid + r * 256u;
    var a = -1e30;
    if (k < n) {
      a = 0.0;
      let o = (kb + k) * 128u + h * 8u;
      for (var j = 0u; j < 8u; j++) { a += dot(q[j], vec4<f32>(KV[o + j])); }
      a = a * 0.17677669 + NEG[kb + k] + w0 * WU[wo + k] + w1 * WU[wo + n + k];
    }
    sc[r] = a; m = max(m, a);
  }
  ${sg ? `m = subgroupMax(m);
  let sid = tid / sgs; let nsg = 256u / sgs;
  if (lane == 0u) { part[sid] = m; }` : `let sid = tid; let nsg = 256u;
  part[tid] = m;`}
  workgroupBarrier();
  var mx = -1e30;
  for (var g = 0u; g < nsg; g++) { mx = max(mx, part[g]); }
  workgroupBarrier();
  var sum = 0.0;
  var acc: array<vec4<f32>, 8>;
  for (var j = 0u; j < 8u; j++) { acc[j] = vec4<f32>(0.0); }
  for (var r = 0u; r < 24u; r++) {
    let k = tid + r * 256u;
    if (k < n) {
      let e = exp(sc[r] - mx);
      sum += e;
      let o = (kb + k) * 128u + 64u + h * 8u;
      for (var j = 0u; j < 8u; j++) { acc[j] += e * vec4<f32>(KV[o + j]); }
    }
  }
  ${sg ? `sum = subgroupAdd(sum);
  for (var j = 0u; j < 8u; j++) { acc[j] = subgroupAdd(acc[j]); }
  if (lane == 0u) {
    part[sid] = sum;
    for (var j = 0u; j < 8u; j++) { part4[sid * 8u + j] = acc[j]; }
  }
  workgroupBarrier();
  if (tid < 8u) {
    var o = vec4<f32>(0.0); var total = 0.0;
    for (var g = 0u; g < nsg; g++) { o += part4[g * 8u + tid]; total += part[g]; }` : `
  // without subgroups: the 256 threads' sums through workgroup memory, a vec4 of the 32 values at a time
  part[tid] = sum;
  workgroupBarrier();
  for (var s = 128u; s > 0u; s >>= 1u) { if (tid < s) { part[tid] += part[tid + s]; } workgroupBarrier(); }
  let total = part[0];
  var o = vec4<f32>(0.0);
  for (var j = 0u; j < 8u; j++) {
    workgroupBarrier();
    part4[tid] = acc[j];
    workgroupBarrier();
    for (var s = 128u; s > 0u; s >>= 1u) { if (tid < s) { part4[tid] += part4[tid + s]; } workgroupBarrier(); }
    if (tid == j) { o = part4[0]; }
  }
  if (tid < 8u) {`}
    o /= total;
    let base = i * 256u + h * 32u + tid * 4u;
    att[base] = o.x; att[base + 1u] = o.y; att[base + 2u] = o.z; att[base + 3u] = o.w;
  }
}`;

// a word's ink keys and values (float32, from the encoder) into its part of the pool
const POOL = (h16) => (h16 ? 'enable f16;\n' : '') + /* wgsl */ `
alias CT = ${h16 ? 'f16' : 'f32'};
struct Q { n: u32, at: u32, p1: u32, p2: u32 }
@group(0) @binding(0) var<uniform> q: Q;
@group(0) @binding(1) var<storage, read> X: array<f32>;
@group(0) @binding(2) var<storage, read_write> Y: array<CT>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let idx = g.x + g.y * 65535u * 256u;
  if (idx >= q.n * 512u) { return; }
  Y[q.at * 512u + idx] = CT(X[idx]);
}`;

// ── the encoder on the GPU: convolutions, group norms, then the projection to the decoder's width ───────────────
const CONV = /* wgsl */ `
struct Q { ci: u32, co: u32, h: u32, w: u32, ho: u32, wo: u32, stride: u32, k: u32, gelu: u32, p1: u32, p2: u32, p3: u32 }
@group(0) @binding(0) var<uniform> q: Q;
@group(0) @binding(1) var<storage, read> X: array<f32>;
@group(0) @binding(2) var<storage, read> Wc: array<f32>;
@group(0) @binding(3) var<storage, read> Bc: array<f32>;
@group(0) @binding(4) var<storage, read_write> Y: array<f32>;
fn erf(x: f32) -> f32 {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
// one output pixel of four output channels a thread; padding k/2
@compute @workgroup_size(16, 16, 1)
fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let ox = g.x; let oy = g.y; let c0 = g.z * 4u;
  if (ox >= q.wo || oy >= q.ho) { return; }
  let pad = i32(q.k / 2u);
  var acc = vec4<f32>(0.0);
  let kk = q.k * q.k;
  for (var ci = 0u; ci < q.ci; ci++) {
    for (var ky = 0u; ky < q.k; ky++) {
      let iy = i32(oy * q.stride + ky) - pad;
      if (iy < 0 || iy >= i32(q.h)) { continue; }
      for (var kx = 0u; kx < q.k; kx++) {
        let ix = i32(ox * q.stride + kx) - pad;
        if (ix < 0 || ix >= i32(q.w)) { continue; }
        let v = X[(ci * q.h + u32(iy)) * q.w + u32(ix)];
        let wi = (ci * q.k + ky) * q.k + kx;
        let st = q.ci * kk;
        acc += v * vec4<f32>(Wc[c0 * st + wi], Wc[min(c0 + 1u, q.co - 1u) * st + wi], Wc[min(c0 + 2u, q.co - 1u) * st + wi], Wc[min(c0 + 3u, q.co - 1u) * st + wi]);
      }
    }
  }
  let n = q.ho * q.wo; let o = oy * q.wo + ox;
  for (var r = 0u; r < 4u; r++) {
    let co = c0 + r;
    if (co >= q.co) { break; }
    var v = acc[r] + Bc[co];
    if (q.gelu != 0u) { v = 0.5 * v * (1.0 + erf(v * 0.70710678)); }
    Y[co * n + o] = v;
  }
}`;

const GNSTAT = /* wgsl */ `
struct G { c: u32, n: u32, gelu: u32, res: u32 }
@group(0) @binding(0) var<uniform> q: G;
@group(0) @binding(1) var<storage, read> X: array<f32>;
@group(0) @binding(2) var<storage, read_write> stat: array<f32>;
var<workgroup> red: array<f32, 256>;
// eight groups of channels, one workgroup each: mean, then variance about it
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_id) li: vec3<u32>) {
  let g = wg.x; let tid = li.x;
  let len = q.c / 8u * q.n; let base = g * len;
  var s = 0.0;
  for (var k = tid; k < len; k += 256u) { s += X[base + k]; }
  red[tid] = s;
  workgroupBarrier();
  for (var t = 128u; t > 0u; t >>= 1u) { if (tid < t) { red[tid] += red[tid + t]; } workgroupBarrier(); }
  let mean = red[0] / f32(len);
  workgroupBarrier();
  var v = 0.0;
  for (var k = tid; k < len; k += 256u) { let d = X[base + k] - mean; v += d * d; }
  red[tid] = v;
  workgroupBarrier();
  for (var t = 128u; t > 0u; t >>= 1u) { if (tid < t) { red[tid] += red[tid + t]; } workgroupBarrier(); }
  if (tid == 0u) { stat[g * 2u] = mean; stat[g * 2u + 1u] = inverseSqrt(red[0] / f32(len) + 1e-5); }
}`;

const GNAPPLY = /* wgsl */ `
struct G { c: u32, n: u32, gelu: u32, res: u32 }
@group(0) @binding(0) var<uniform> q: G;
@group(0) @binding(1) var<storage, read_write> X: array<f32>;
@group(0) @binding(2) var<storage, read> stat: array<f32>;
@group(0) @binding(3) var<storage, read> gam: array<f32>;
@group(0) @binding(4) var<storage, read> bet: array<f32>;
@group(0) @binding(5) var<storage, read> R: array<f32>;
fn erf(x: f32) -> f32 {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
// in place: normalised, scaled, the skip added (res), then GELU
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gi: vec3<u32>) {
  let idx = gi.x + gi.y * 65535u * 256u;
  if (idx >= q.c * q.n) { return; }
  let c = idx / q.n; let g = c / (q.c / 8u);
  var v = (X[idx] - stat[g * 2u]) * stat[g * 2u + 1u] * gam[c] + bet[c];
  if (q.res != 0u) { v += R[idx]; }
  if (q.gelu != 0u) { v = 0.5 * v * (1.0 + erf(v * 0.70710678)); }
  X[idx] = v;
}`;

// (channels x cells) to (cells x channels)
const ROWS = /* wgsl */ `
struct Q { c: u32, n: u32, p1: u32, p2: u32 }
@group(0) @binding(0) var<uniform> q: Q;
@group(0) @binding(1) var<storage, read> X: array<f32>;
@group(0) @binding(2) var<storage, read_write> Y: array<f32>;
@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let idx = g.x + g.y * 65535u * 256u;
  if (idx >= q.c * q.n) { return; }
  let i = idx / q.c; let c = idx % q.c;
  Y[idx] = X[c * q.n + i];
}`;


// ── the writer's choice on the GPU (2026-12-10) ──────────────────────────────────────────────────────────────────
// After each step, one workgroup a try does what the web writer's walk does with the step's scores:
// ranks the tokens (try 0 by its scores, the others with Gumbel noise at temp), takes the best one the pen may make
// among the top 60 (not off the strip, not across paper onto another piece, not far off the ink), moves the pen, marks
// the centre line it wrote (sight), and lays out the next step's row: its token, step, memory length, written and
// unwritten cells and features. So K steps go in one submit, and only the chosen tokens come back; the writer replays
// them to build its strokes. The state (per try 16 numbers, then first/got/done, then the record) is the writer's own,
// uploaded at each batch.
//   header per try: 0 cx, 1 cy, 2 down, 3 piece, 4 t, 5 n, 6 tok, 7 stop, 8 ended, 9 step in batch
//   st[128 + r]: row r's try. record[k * 8 + b]: -1 not stepped, -2 ended, else the token
const DECIDE = /* wgsl */ `
struct Par { row0: u32, wo0: u32, nr: u32, M: u32, Ms: u32, nsk: u32, GW: u32, GH: u32,
             cols: u32, V: u32, seed: u32, flags: u32, cap: u32, maxtok: u32, END: u32, PAD: u32,
             BOS: u32, FO: u32, GO: u32, DO: u32, RO: u32, K: u32, oCsr: u32, oList: u32,
             oCell: u32, oNeed: u32, oTX: u32, oTY: u32, oTL: u32, p0: u32, temp: f32, edge: f32,
             grid: f32, p1: u32, p2: u32, p3: u32 }
@group(0) @binding(0) var<uniform> p: Par;
@group(0) @binding(1) var<storage, read> lg: array<f32>;
@group(0) @binding(2) var<storage, read_write> info: array<u32>;
@group(0) @binding(3) var<storage, read_write> feats: array<f32>;
@group(0) @binding(4) var<storage, read_write> WU: array<f32>;
@group(0) @binding(5) var<storage, read> ex: array<u32>;
@group(0) @binding(6) var<storage, read> geo: array<u32>;
@group(0) @binding(7) var<storage, read_write> st: array<i32>;
var<workgroup> keys: array<f32, 2304>;
var<workgroup> rk: array<f32, 256>;
var<workgroup> ri: array<u32, 256>;
var<workgroup> wcnt: atomic<u32>;
var<workgroup> wblk: atomic<u32>;
var<workgroup> wnw: atomic<u32>;
var<workgroup> wnu: atomic<u32>;
var<workgroup> wleft: atomic<u32>;
var<workgroup> liveW: u32;
var<workgroup> prepW: u32;
var<workgroup> tW: u32;
const NONE = 0xffffffffu;
fn hsh(x: u32) -> u32 { let v = x * 747796405u + 2891336453u; let w = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (w >> 22u) ^ w; }
// a grid point's cell: NONE off the strip; bit 0 far off the ink; the rest its piece of ink (0 on paper)
fn cellv(cx: i32, cy: i32) -> u32 {
  if (cx < 0 || cy < 0 || u32(cx) >= p.GW || u32(cy) >= p.GH) { return NONE; }
  return geo[u32(cy) * p.GW + u32(cx)];
}
fn keyOf(row: u32, b: u32, t: u32, v: u32) -> f32 {
  let l = lg[row * p.V + v];
  if (b == 0u && (p.flags & 8u) != 0u) { return l; }
  let h = hsh(p.seed ^ hsh((b * 0x9E3779B9u) ^ hsh(t ^ hsh(v + 0x68E31DA4u))));
  let u = (f32(h >> 8u) + 0.5) / 16777216.0;
  return l / p.temp - log(-log(u));
}
fn dxOf(u: u32) -> i32 { var d = array<i32, 8>(1, 1, 0, -1, -1, -1, 0, 1); return d[u]; }
fn dyOf(u: u32) -> i32 { var d = array<i32, 8>(0, 1, 1, 1, 0, -1, -1, -1); return d[u]; }
// 0 the pen may, 1 it may not (off the strip), 2 blocked (across paper, or far off the ink), 3 never a choice
fn legal(c: u32, cx0: i32, cy0: i32, down0: bool, cur0: u32) -> u32 {
  if (c == p.PAD || c == p.BOS) { return 3u; }
  if (c == p.END) { return 0u; }
  let offl = (p.flags & 1u) != 0u; let joins = (p.flags & 2u) != 0u;
  var cx = cx0; var cy = cy0; var down = down0; var cur = cur0;
  for (var k = ex[c]; k < ex[c + 1u]; k++) {
    let u = ex[p.V + 1u + k];
    if (u == 8u) {
      let g = cellv(cx, cy);
      if (offl && (g == NONE || (g & 1u) != 0u)) { return 2u; }
      down = true; cur = select(g >> 1u, 0u, g == NONE);
    } else if (u == 9u) { down = false; cur = 0u; }
    else {
      cx += dxOf(u); cy += dyOf(u);
      let g = cellv(cx, cy);
      if (g == NONE) { return 1u; }
      if (down) {
        let pc = g >> 1u;
        if (pc > 0u) { if (cur > 0u && pc != cur && !joins) { return 2u; } cur = pc; }
        if (offl && (g & 1u) != 0u) { return 2u; }
      }
    }
  }
  return 0u;
}
// the centre line within reach of grid point (cx, cy) is written at step t (as the web writer's sight adds it)
fn sightAdd(b: u32, cx: i32, cy: i32, t: i32) {
  let gi = u32(cy) * p.GW + u32(cx);
  for (var q = geo[p.oCsr + gi]; q < geo[p.oCsr + gi + 1u]; q++) {
    let j = geo[p.oList + q];
    let di = p.DO + b * p.nsk + j;
    if (st[di] == 0) {
      st[di] = 1;
      let cc = geo[p.oCell + j];
      let gi2 = p.GO + b * p.Ms + cc;
      st[gi2] += 1;
      let fi = p.FO + b * p.Ms + cc;
      if (st[fi] == 32767 && 2 * st[gi2] >= i32(geo[p.oNeed + cc])) { st[fi] = t; }
    }
  }
}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) tid: u32) {
  let r = wg.x; let row = p.row0 + r;
  let b = u32(st[128u + r]);
  let h = b * 16u;
  let ks = u32(st[h + 9u]);
  if (tid == 0u) {
    liveW = select(1u, 0u, st[h + 7u] != 0);
    prepW = 0u;
    atomicStore(&wcnt, 0u); atomicStore(&wblk, 0u); atomicStore(&wnw, 0u); atomicStore(&wnu, 0u); atomicStore(&wleft, p.cols);
  }
  let live = workgroupUniformLoad(&liveW);
  if (live == 0u) {
    if (tid == 0u) { st[p.RO + (ks % p.K) * 8u + b] = -1; st[h + 9u] = i32(ks + 1u); }
    return;
  }
  let cx0 = st[h]; let cy0 = st[h + 1u]; let down0 = st[h + 2u] != 0; let cur0 = u32(st[h + 3u]); let t = u32(st[h + 4u]);
  var bk = -3.4e38; var bi = NONE;
  for (var v = tid; v < p.V; v += 256u) {
    let k = keyOf(row, b, t, v);
    keys[v] = k;
    if (legal(v, cx0, cy0, down0, cur0) == 0u && (bi == NONE || k > bk || (k == bk && v < bi))) { bk = k; bi = v; }
  }
  rk[tid] = bk; ri[tid] = bi;
  workgroupBarrier();
  for (var s = 128u; s > 0u; s >>= 1u) {
    if (tid < s) {
      let k2 = rk[tid + s]; let i2 = ri[tid + s];
      if (i2 != NONE && (ri[tid] == NONE || k2 > rk[tid] || (k2 == rk[tid] && i2 < ri[tid]))) { rk[tid] = k2; ri[tid] = i2; }
    }
    workgroupBarrier();
  }
  let BK = rk[0]; let BI = ri[0];
  // the best one's place in the ranking: it is chosen only within the top 60 (as the web writer ranks)
  var c = 0u;
  if (BI != NONE) { for (var v = tid; v < p.V; v += 256u) { let k = keys[v]; if (k > BK || (k == BK && v < BI)) { c++; } } }
  atomicAdd(&wcnt, c);
  workgroupBarrier();
  let none = BI == NONE || atomicLoad(&wcnt) >= 60u;
  if (none) {
    // nothing the pen may make in the top 60: was one of them blocked? (then a pen that is down lifts)
    for (var v = tid; v < p.V; v += 256u) {
      if (legal(v, cx0, cy0, down0, cur0) == 2u) {
        let k = keys[v]; var rr = 0u;
        for (var q = 0u; q < p.V && rr < 60u; q++) { let k2 = keys[q]; if (k2 > k || (k2 == k && q < v)) { rr++; } }
        if (rr < 60u) { atomicOr(&wblk, 1u); }
      }
    }
  }
  workgroupBarrier();
  if (tid == 0u) {
    var ch = select(i32(BI), -1, none);
    if (none && atomicLoad(&wblk) != 0u && down0) { ch = 9; }
    let lens = info[row * 8u + 4u];
    var code = -2;
    if (ch < 0 || u32(ch) == p.END || t >= p.maxtok - 1u) { st[h + 7u] = 1; st[h + 8u] = 1; }
    else {
      var cx = cx0; var cy = cy0; var down = down0; var piece = cur0; var maxx = -3.4e38;
      let sight = (p.flags & 4u) != 0u;
      for (var k = ex[u32(ch)]; k < ex[u32(ch) + 1u]; k++) {
        let u = ex[p.V + 1u + k];
        if (u == 8u) {
          down = true; let g = cellv(cx, cy); piece = select(g >> 1u, 0u, g == NONE);
          maxx = max(maxx, f32(cx) * p.grid); if (sight) { sightAdd(b, cx, cy, i32(t)); }
        } else if (u == 9u) { down = false; piece = 0u; }
        else {
          cx += dxOf(u); cy += dyOf(u);
          if (down) {
            let g = cellv(cx, cy); let pc = select(g >> 1u, 0u, g == NONE);
            if (pc > 0u) { piece = pc; }
            maxx = max(maxx, f32(cx) * p.grid); if (sight) { sightAdd(b, cx, cy, i32(t)); }
          }
        }
      }
      let n = u32(st[h + 5u]) + 1u;
      st[h] = cx; st[h + 1u] = cy; st[h + 2u] = select(0, 1, down); st[h + 3u] = i32(piece);
      st[h + 4u] = i32(t + 1u); st[h + 5u] = i32(n); st[h + 6u] = ch;
      if (maxx > p.edge + p.grid || n >= p.cap) { st[h + 7u] = 1; }
      code = ch;
      info[row * 8u + 2u] = u32(ch); info[row * 8u + 3u] = min(t + 1u, p.maxtok - 1u);
      if (st[h + 7u] == 0) { prepW = 1u; tW = t + 1u; }
    }
    info[row * 8u + 4u] = lens + 1u;
    st[p.RO + (ks % p.K) * 8u + b] = code;
    st[h + 9u] = i32(ks + 1u);
  }
  let prep = workgroupUniformLoad(&prepW);
  if (prep == 0u) { return; }
  // the next step's row: written and unwritten cells, and the features (model.step_features, gpu.js feats1)
  let tn = i32(tW);
  let wo = p.wo0 + r * 2u * p.M;
  var nw = 0u; var nu = 0u; var lc = p.cols;
  for (var i = tid; i < p.M; i += 256u) {
    var f = -1;
    if (i < p.Ms) { f = st[p.FO + b * p.Ms + i]; }
    let w = f != -1 && f < tn; let un = f != -1 && !(f < tn);
    WU[wo + i] = select(0.0, 1.0, w); WU[wo + p.M + i] = select(0.0, 1.0, un);
    if (w) { nw++; }
    if (un) { nu++; lc = min(lc, i % p.cols); }
  }
  atomicAdd(&wnw, nw); atomicAdd(&wnu, nu); atomicMin(&wleft, lc);
  workgroupBarrier();
  if (tid < 32u) {
    let cx = u32(st[h]); let cy = u32(st[h + 1u]);
    feats[row * 97u + tid] = bitcast<f32>(geo[p.oTX + cx * 32u + tid]);
    feats[row * 97u + 32u + tid] = bitcast<f32>(geo[p.oTY + cy * 32u + tid]);
    feats[row * 97u + 65u + tid] = bitcast<f32>(geo[p.oTL + atomicLoad(&wleft) * 32u + tid]);
  }
  if (tid == 0u) { let a = atomicLoad(&wnw); let u = atomicLoad(&wnu); feats[row * 97u + 64u] = f32(u) / f32(max(1u, a + u)); }
}`;

export async function loadGpuEngine({ wasm, meta, weights, slots = 4, half = true }) {
  if (!globalThis.navigator?.gpu) throw new Error('lekhak-gpt: this browser has no WebGPU');
  /** words written at once (slots), and so rows a step: 8 tries each. A writer that drives one word at a time
   *  through session() needs 1: every try's memory is 63 MB a slot at 32 bits. */
  const JOBS = Math.max(1, slots), MAXR = JOBS * 8;
  const [wb, mb, tb] = await Promise.all([wasm ? bytes(wasm) : null, bytes(meta), bytes(weights)]);
  const M = JSON.parse(new TextDecoder().decode(mb));
  if (M.d !== D || M.heads !== NH) throw new Error('lekhak-gpt gpu: built for d 256 and 8 heads');
  const V = M.vocab, NL = M.layers, MAXT = 640;
  const NMAX = Math.ceil(M.frame.MAXW / 8) * Math.ceil(Math.max(256, M.frame.H) / 8);

  // the WebAssembly side: each word's ink and walk (and the CPU model, for checks); not needed by session(), whose
  // caller keeps the walk itself
  let x = null, put = null, model = 0;
  if (wb) {
    const { instance } = await WebAssembly.instantiate(wb, {});
    x = instance.exports;
    put = (data) => { const p = x.gw_alloc(data.length); new Uint8Array(x.memory.buffer, p, data.length).set(data); return p; };
    const mp = put(mb), wp = put(tb);
    model = x.gw_load(mp, mb.length, wp, tb.length);
    x.gw_free(mp, mb.length); x.gw_free(wp, tb.length);
    if (!model) throw new Error('lekhak-gpt: the model files did not load');
  }

  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('lekhak-gpt: no WebGPU adapter');
  // the subgroup kernels assume subgroups of exactly 32 (Apple, NVIDIA); other GPUs take the plain kernels
  const sg = adapter.features.has('subgroups') && adapter.info?.subgroupMinSize === 32 && adapter.info?.subgroupMaxSize === 32;
  // memories and ink keys at 16 bits where the GPU has them (half the memory; the arithmetic stays 32-bit)
  // (the tries' memories stay at 32 bits by default: at 16 their small errors change which sampled try wins)
  // half: false keeps them at 32 bits. The live site's writer does (2026-12-05): at 16 bits a near tie between two
  // tries goes the other way often enough that on 16 script words the line went back over itself 5.8% against 4.6%,
  // and 32 bits cost no time (measured against the CPU engine)
  const f16ok = adapter.features.has('shader-f16') && !globalThis.__lekhak-gptNoF16 && half !== false;
  const h16 = f16ok;                                         // the ink's keys and values
  const m16 = f16ok && !!globalThis.__lekhak-gptMem16;       // the tries' memories
  const CB = m16 ? 2 : 4, KB = h16 ? 2 : 4;
  // globalThis.__gwProfile: time every pass of a step on the GPU's own clock (measuring only; each pass is its own
  // compute pass, so a step runs a little slower)
  const PROF = !!globalThis.__gwProfile && adapter.features.has('timestamp-query');
  const device = await adapter.requestDevice({
    requiredFeatures: [...(sg ? ['subgroups'] : []), ...(f16ok ? ['shader-f16'] : []), ...(PROF ? ['timestamp-query'] : [])],
    requiredLimits: { maxStorageBufferBindingSize: adapter.limits.maxStorageBufferBindingSize, maxBufferSize: adapter.limits.maxBufferSize,
                      maxStorageBuffersPerShaderStage: Math.max(8, Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage)) },
  });
  device.addEventListener('uncapturederror', (e) => console.error('lekhak-gpt gpu:', e.error?.message ?? e));
  const S_ = GPUBufferUsage.STORAGE, CD = GPUBufferUsage.COPY_DST, CS = GPUBufferUsage.COPY_SRC;
  // every buffer's size, by what made it (globalThis.__gwMem: live bytes; a destroyed buffer is taken off)
  const MEM = (globalThis.__gwMem ??= { live: 0, peak: 0 });
  const track = (b) => { MEM.live += b.size; MEM.peak = Math.max(MEM.peak, MEM.live); const d = b.destroy.bind(b); b.destroy = () => { MEM.live -= b.size; d(); }; return b; };
  const buf = (size, usage = S_ | CD | CS) => track(device.createBuffer({ size: Math.max(16, Math.ceil(size / 4) * 4), usage }));
  const upload = (arr) => { const b = buf(arr.byteLength, S_ | CD); device.queue.writeBuffer(b, 0, arr); return b; };
  const uniformBuf = (u32s) => { const b = track(device.createBuffer({ size: Math.ceil(u32s.length / 4) * 16, usage: GPUBufferUsage.UNIFORM | CD })); device.queue.writeBuffer(b, 0, new Uint32Array(u32s)); return b; };
  const uniform = uniformBuf;

  const T = readTensors(tb);
  const t = (k) => T[k].data;
  const lin = (w, b) => ({ w: upload(t(w)), b: upload(t(b)), n: T[w].shape[0], k: T[w].shape[1] });
  const featW = new Float32Array(97 * D);
  featW.set(transpose(t('pen.weight'), D, 64), 0);
  featW.set(transpose(t('sight_in.weight'), D, 33), 64 * D);
  const featB = new Float32Array(D).map((_, j) => t('pen.bias')[j] + t('sight_in.bias')[j]);
  const W = {
    tok: upload(t('tok.weight')), step: upload(t('step.weight')), featW: upload(featW), featB: upload(featB),
    sb: upload(t('sight_bias')), outG: upload(t('out_norm.weight')), outB: upload(t('out_norm.bias')),
    head: lin('head.weight', 'head.bias'), layers: [],
  };
  for (let l = 0; l < NL; l++) {
    const p = `dec.layers.${l}`;
    const ci = t(`${p}.multihead_attn.in_proj_weight`), cb = t(`${p}.multihead_attn.in_proj_bias`);
    W.layers.push({
      n1: [upload(t(`${p}.norm1.weight`)), upload(t(`${p}.norm1.bias`))], n2: [upload(t(`${p}.norm2.weight`)), upload(t(`${p}.norm2.bias`))],
      n3: [upload(t(`${p}.norm3.weight`)), upload(t(`${p}.norm3.bias`))],
      selfIn: lin(`${p}.self_attn.in_proj_weight`, `${p}.self_attn.in_proj_bias`), selfOut: lin(`${p}.self_attn.out_proj.weight`, `${p}.self_attn.out_proj.bias`),
      crossQ: { w: upload(ci.slice(0, D * D)), b: upload(cb.slice(0, D)), n: D, k: D },
      crossKV: { w: upload(transpose(ci.subarray(D * D), 2 * D, D)), b: upload(cb.slice(D)), n: 2 * D, k: D },
      crossOut: lin(`${p}.multihead_attn.out_proj.weight`, `${p}.multihead_attn.out_proj.bias`),
      l1: lin(`${p}.linear1.weight`, `${p}.linear1.bias`), l2: lin(`${p}.linear2.weight`, `${p}.linear2.bias`),
    });
  }
  const conv = (name, stride) => ({ w: upload(t(`${name}.weight`)), b: upload(t(`${name}.bias`)), co: T[`${name}.weight`].shape[0], ci: T[`${name}.weight`].shape[1], k: T[`${name}.weight`].shape[2], stride });
  const E = { conv0: conv('enc.0', 1), blocks: [] };
  for (const [i, st] of [[2, 2], [3, 2], [4, 2], [5, 1]]) {
    E.blocks.push({ a: conv(`enc.${i}.a`, st), b: conv(`enc.${i}.b`, 1), skip: T[`enc.${i}.skip.weight`] ? conv(`enc.${i}.skip`, st) : null,
                    na: [upload(t(`enc.${i}.na.weight`)), upload(t(`enc.${i}.na.bias`))], nb: [upload(t(`enc.${i}.nb.weight`)), upload(t(`enc.${i}.nb.bias`))] });
  }
  const tlin = (w, b) => ({ w: upload(transpose(t(w), T[w].shape[0], T[w].shape[1])), b: upload(t(b)), n: T[w].shape[0], k: T[w].shape[1] });
  E.proj = tlin('enc_proj.weight', 'enc_proj.bias'); E.pos = tlin('enc_pos.weight', 'enc_pos.bias');
  E.norm = [upload(t('enc_norm.weight')), upload(t('enc_norm.bias'))];
  const xscale = M.xscale ?? 2048, yscale = M.yscale ?? 256;
  // model.sincos: 16 sines then 16 cosines at wavelengths from 2 px to scale px (torch.linspace fills its second half from the end)
  const sincos = (v, scale, out, at) => {
    const lo = Math.fround(Math.log(Math.fround(2 * Math.PI / scale))), hi = Math.fround(Math.log(Math.fround(Math.PI))), stp = Math.fround((hi - lo) / 15);
    for (let i = 0; i < 16; i++) {
      const e = i < 8 ? Math.fround(lo + Math.fround(stp * i)) : Math.fround(hi - Math.fround(stp * (15 - i)));
      const a = Math.fround(v * Math.fround(Math.exp(e)));
      out[at + i] = Math.sin(a); out[at + 16 + i] = Math.cos(a);
    }
  };

  // buffers: the step's rows, every try's memory (JOBS words x 8 tries), and the pool of ink keys and values
  const B = {
    dyn: device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | CD }),
    x: buf(MAXR * D * 4), h: buf(MAXR * D * 4), qkv: buf(MAXR * 3 * D * 4), att: buf(MAXR * D * 4), q: buf(MAXR * D * 4), ff: buf(MAXR * 4 * D * 4),
    logits: buf(MAXR * V * 4), read: device.createBuffer({ size: MAXR * V * 4, usage: GPUBufferUsage.MAP_READ | CD }),
    info: buf(MAXR * ROW * 4), feats: buf(MAXR * 97 * 4), WU: buf(MAXR * 2 * NMAX * 4),
    stat: buf(64), none: buf(16),
    Kc: [], Vc: [], tmpK: buf(MAXT * D * CB), tmpV: buf(MAXT * D * CB), pool: [], NEG: null, cap: 0,
  };
  // every try's memory of its own steps, room for TC steps a try: 256 at first (most words take fewer), doubled up to
  // MAXT when a try reaches it (ensureT), so the memories are sized to the words written, not to the longest possible
  // (2026-12-10: 63 MB a slot at 640 steps, 25 MB at 256)
  let TC = Math.min(256, MAXT);
  for (let l = 0; l < NL; l++) { B.Kc.push(buf(MAXR * TC * D * CB)); B.Vc.push(buf(MAXR * TC * D * CB)); }

  const pipe = (code) => device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'main' } });
  const P = { linear: pipe(LINEAR), gemv: pipe(sg ? GEMV_SG : GEMV), norm: pipe(NORM), embed: pipe(EMBED), self: pipe(SELF(m16)), cross: pipe(CROSS(h16, sg)),
              pool: pipe(POOL(h16)), conv: pipe(CONV), gnstat: pipe(GNSTAT), gnapply: pipe(GNAPPLY), rows: pipe(ROWS) };
  const bind = (p, list) => device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: list.map((r, i) => ({ binding: i, resource: { buffer: r } })) });
  const perWg = sg ? 128 / 32 : 8;

  // the pool: every word slot holds up to `cap` cells; grown (and the step rebuilt) when a longer word comes
  let step = null;
  function grow(cap, keep = false) {
    if (cap <= B.cap) return;
    if (!keep) {
      for (const b of B.pool) b.destroy();
      B.NEG?.destroy();
      B.pool = Array.from({ length: NL }, () => buf(JOBS * cap * 2 * D * KB));
      B.NEG = buf(JOBS * cap * 4);
    }
    B.cap = cap;
    const gemv = (X, L, Y, flags) => [P.gemv, bind(P.gemv, [B.dyn, uniform([0, L.n, L.k, flags]), X, L.w, L.b, Y]), Math.ceil(L.n / perWg)];
    const norm = (X, n, Y) => [P.norm, bind(P.norm, [B.dyn, X, n[0], n[1], Y]), MAXR];
    step = [[P.embed, bind(P.embed, [B.dyn, W.tok, W.step, W.featW, W.featB, B.info, B.feats, B.x]), MAXR]];
    for (let l = 0; l < NL; l++) {
      const L = W.layers[l];
      step.push(
        norm(B.x, L.n1, B.h), gemv(B.h, L.selfIn, B.qkv, 0),
        [P.self, bind(P.self, [B.dyn, B.qkv, B.Kc[l], B.Vc[l], B.att, B.info]), MAXR, NH],
        gemv(B.att, L.selfOut, B.x, 2),
        norm(B.x, L.n2, B.h), gemv(B.h, L.crossQ, B.q, 0),
        [P.cross, bind(P.cross, [B.dyn, uniform([l, 0, 0, 0]), B.q, B.pool[l], B.WU, B.NEG, B.att, W.sb, B.info]), MAXR, NH],
        gemv(B.att, L.crossOut, B.x, 2),
        norm(B.x, L.n3, B.h), gemv(B.h, L.l1, B.ff, 1), gemv(B.ff, L.l2, B.x, 2),
      );
    }
    step.push(norm(B.x, [W.outG, W.outB], B.h), gemv(B.h, W.head, B.logits, 0));
  }
  /** room in the try memories for `need` steps a try: when a try would pass TC, the memories are laid out again at
   *  twice the stride (what each try holds copied over) and the step's bindings rebuilt */
  function ensureT(need) {
    if (need <= TC || TC >= MAXT) return;
    let T2 = TC; while (T2 < need && T2 < MAXT) T2 *= 2; T2 = Math.min(T2, MAXT);
    const enc = device.createCommandEncoder(), old = [B.Kc, B.Vc];
    B.Kc = []; B.Vc = [];
    for (let l = 0; l < NL; l++) {
      B.Kc.push(buf(MAXR * T2 * D * CB)); B.Vc.push(buf(MAXR * T2 * D * CB));
      for (let g = 0; g < MAXR; g++) {
        const sz = lens[g] * D * CB;
        if (!sz) continue;
        enc.copyBufferToBuffer(old[0][l], g * TC * D * CB, B.Kc[l], g * T2 * D * CB, sz);
        enc.copyBufferToBuffer(old[1][l], g * TC * D * CB, B.Vc[l], g * T2 * D * CB, sz);
      }
    }
    device.queue.submit([enc.finish()]);
    for (const b of [...old[0], ...old[1]]) b.destroy();
    TC = T2;
    const cap = B.cap; B.cap = 0; grow(cap, true);   // the step's bindings point at the new memories
  }
  // room for a word of 2,048 ink cells in every slot from the start ("today" in a script is about 1,440): a longer
  // word grows the pool, which waits until no other word is being written (session())
  grow(2048);

  /** A word's ink read on the GPU and its keys and values put in slot s of the pool; its own submit, so the shared
   *  encoder buffers are free for the next word. */
  function encodeInto(s, img, H, Wd) {
    // the first convolution's output (32 channels at full size) is the largest; every later one fits in the first
    // block's (64 channels at half size, rounded up)
    // block's (64 channels at half size, rounded up). The encoder's buffers live for this word's encoding only: made
    // here at its size and destroyed once its work is submitted (2026-12-10: kept, they held about 80 MB for the 3 ms
    // a word they are used)
    const need = 32 * H * Wd * 4, rest = 64 * Math.ceil(H / 2) * Math.ceil(Wd / 2) * 4;
    const [n0] = cellsOf(H, Wd);
    const T = { enc: [buf(need), buf(rest), buf(rest), buf(rest)], img: buf(E.conv0.ci * H * Wd * 4), memIn: buf(n0 * D * 4), memPre: buf(n0 * D * 4), mem: buf(n0 * D * 4), pos: buf(n0 * 64 * 4), kvTmp: buf(n0 * 2 * D * 4) };
    const temp = [...T.enc, T.img, T.memIn, T.memPre, T.mem, T.pos, T.kvTmp];
    const uniform = (u32s) => { const b = uniformBuf(u32s); temp.push(b); return b; };
    // the ink as the first convolution's planes, one after another: 1, or 2 for the remaining-ink model (the ink still
    // to write, the ink written; 2026-12-10); the convolution reads ci planes of H x Wd
    const planes = E.conv0.ci;
    if (img.length !== planes * H * Wd) throw new Error(`lekhak-gpt gpu: the model reads ${planes} plane(s) of ${H} x ${Wd}, given ${img.length} values`);
    device.queue.writeBuffer(T.img, 0, img);
    const passes = [];
    const convPass = (c, X, h, w, Y, gelu) => {
      const ho = Math.floor((h + 2 * Math.floor(c.k / 2) - c.k) / c.stride) + 1, wo = Math.floor((w + 2 * Math.floor(c.k / 2) - c.k) / c.stride) + 1;
      passes.push([P.conv, bind(P.conv, [uniform([c.ci, c.co, h, w, ho, wo, c.stride, c.k, gelu ? 1 : 0, 0, 0, 0]), X, c.w, c.b, Y]), Math.ceil(wo / 16), Math.ceil(ho / 16), Math.ceil(c.co / 4)]);
      return [ho, wo];
    };
    const gn = (X, c, n, g, gelu, R) => {
      const q = uniform([c, n, gelu ? 1 : 0, R ? 1 : 0]);
      passes.push([P.gnstat, bind(P.gnstat, [q, X, B.stat]), 8, 1, 1]);
      passes.push([P.gnapply, bind(P.gnapply, [q, X, B.stat, g[0], g[1], R ?? B.none]), Math.ceil(c * n / 256), 1, 1]);
    };
    let [h, w] = convPass(E.conv0, T.img, H, Wd, T.enc[0], true);
    let X = T.enc[0];
    for (const bl of E.blocks) {
      const [Pb, Qb, Rb] = T.enc.filter(b => b !== X);
      const [ho, wo] = convPass(bl.a, X, h, w, Pb, false);
      gn(Pb, bl.a.co, ho * wo, bl.na, true, null);
      convPass(bl.b, Pb, ho, wo, Qb, false);
      let R = X;
      if (bl.skip) { convPass(bl.skip, X, h, w, Rb, false); R = Rb; }
      gn(Qb, bl.b.co, ho * wo, bl.nb, true, R);
      X = Qb; h = ho; w = wo;
    }
    const n = h * w;
    passes.push([P.rows, bind(P.rows, [uniform([D, n, 0, 0]), X, T.memIn]), Math.ceil(D * n / 256), 1, 1]);
    const pos = new Float32Array(n * 64);
    for (let i = 0; i < n; i++) { sincos((i % w) * 8 + 4, xscale, pos, i * 64); sincos(Math.floor(i / w) * 8 + 4, yscale, pos, i * 64 + 32); }
    device.queue.writeBuffer(T.pos, 0, pos);
    const dn = uniform([n, n, NMAX, 0]);
    passes.push([P.linear, bind(P.linear, [B.dyn, uniform([n, E.proj.n, E.proj.k, 0]), T.memIn, E.proj.w, E.proj.b, T.memPre]), Math.ceil(E.proj.n / 64), Math.ceil(n / 8), 1]);
    passes.push([P.linear, bind(P.linear, [B.dyn, uniform([n, E.pos.n, E.pos.k, 2]), T.pos, E.pos.w, E.pos.b, T.memPre]), Math.ceil(E.pos.n / 64), Math.ceil(n / 8), 1]);
    passes.push([P.norm, bind(P.norm, [dn, T.memPre, E.norm[0], E.norm[1], T.mem]), n, 1, 1]);
    const enc = device.createCommandEncoder();
    let cp = enc.beginComputePass();
    for (const [p, g, wx, wy, wz] of passes) { cp.setPipeline(p); cp.setBindGroup(0, g); cp.dispatchWorkgroups(wx, wy, wz); }
    // each layer's keys and values for the ink, then into the slot's part of the pool
    for (let l = 0; l < NL; l++) {
      const L = W.layers[l];
      cp.setPipeline(P.linear); cp.setBindGroup(0, bind(P.linear, [B.dyn, uniform([n, L.crossKV.n, L.crossKV.k, 0]), T.mem, L.crossKV.w, L.crossKV.b, T.kvTmp]));
      cp.dispatchWorkgroups(Math.ceil(L.crossKV.n / 64), Math.ceil(n / 8));
      cp.setPipeline(P.pool); cp.setBindGroup(0, bind(P.pool, [uniform([n, s * B.cap, 0, 0]), T.kvTmp, B.pool[l]]));
      cp.dispatchWorkgroups(Math.ceil(n * 512 / 256));
    }
    cp.end();
    device.queue.submit([enc.finish()]);
    for (const b of temp) b.destroy();   // freed when the submitted work is done
    return [n, w];
  }

  const enc8 = new TextEncoder(), dec8 = new TextDecoder();
  const logitsPtr = x ? x.gw_alloc(MAXR * V * 4) : 0;
  const f32 = (p, n) => new Float32Array(x.memory.buffer, p, n);
  const lens = new Uint32Array(MAXR);

  /** Words written together, up to JOBS at once; results in order (null: too wide), each also handed to onWord as
   *  it ends. stats: steps, GPU waits; check: { tol } compares every step with the CPU's (slow). */
  async function writeMany(words, { tries = 8, fit = false, stats, check } = {}, onWord) {
    tries = Math.max(1, Math.min(8, tries));
    const t0 = performance.now();
    const jobs = words.map((w) => {
      const s = enc8.encode(JSON.stringify(w)), p = put(s);
      const j = x.gw_begin(model, p, s.length, tries, fit ? 1 : 0);
      x.gw_free(p, s.length);
      return j ? { j, n: x.gw_cells(j), steps: 0 } : null;
    });
    grow(Math.max(B.cap, ...jobs.map(j => j?.n ?? 0)));
    const out = new Array(words.length).fill(null);
    const slots = new Array(JOBS).fill(null);
    let next = 0, steps = 0, gpuMs = 0;
    const done = (k) => {
      const job = jobs[k];
      const rp = x.gw_finish(job.j), rn = x.gw_result_len();
      out[k] = JSON.parse(dec8.decode(new Uint8Array(x.memory.buffer, rp, rn)));
      x.gw_free(rp, rn);
      onWord?.(k, out[k]);
    };
    for (;;) {
      // fill free slots with the next words
      for (let s = 0; s < JOBS; s++) {
        while (!slots[s] && next < words.length) {
          const k = next++;
          if (!jobs[k]) { onWord?.(k, null); continue; }
          const j = jobs[k].j, H = x.gw_height(j), Wd = x.gw_width(j);
          // this whole-word path takes the WebAssembly walk's one plane; a two-plane model goes through session()
          if (E.conv0.ci !== 1) throw new Error('lekhak-gpt gpu: write() reads one plane; use session() for this model');
          const [n, cols] = encodeInto(s, f32(x.gw_img(j), H * Wd).slice(), H, Wd);
          if (n !== jobs[k].n) throw new Error(`lekhak-gpt gpu: ${n} cells, the walk has ${jobs[k].n}`);
          const neg = new Float32Array(n);
          for (let c = 0; c < n; c++) neg[c] = (c % cols) * 8 + 4 >= Wd ? -1e30 : 0;
          device.queue.writeBuffer(B.NEG, s * B.cap * 4, neg);
          lens.fill(0, s * 8, s * 8 + 8);
          slots[s] = { k, j };
        }
      }
      // every live word's request: its rows, and copies of a kept try's memory
      const rows = [], copies = [];
      for (let s = 0; s < JOBS; s++) {
        const sl = slots[s];
        if (!sl) continue;
        const rp = x.gw_next(model, sl.j);
        if (!rp) { done(sl.k); slots[s] = null; continue; }
        let r = f32(rp, 2);
        const nc = r[0];
        r = f32(rp, 2 + 2 * nc + 8 * 100);
        const live = r[1 + 2 * nc], at = 2 + 2 * nc;
        if (nc) copies.push([s, r[1], Array.from({ length: nc }, (_, c) => r[2 + 2 * c])]);
        sl.live = live; sl.req = r.slice(at, at + live * 100);
        sl.w = f32(x.gw_written(sl.j), live * jobs[sl.k].n).slice(); sl.u = f32(x.gw_unwritten(sl.j), live * jobs[sl.k].n).slice();
        for (let i = 0; i < live; i++) rows.push([s, i]);
        jobs[sl.k].steps++;
      }
      if (!rows.length) { if (next >= words.length && slots.every(v => !v)) break; continue; }
      const R = rows.length;
      ensureT(Math.max(...rows.map(([s]) => Math.max(...Array.from(lens.subarray(s * 8, s * 8 + 8))))) + 1);
      const enc = device.createCommandEncoder();
      // the kept try's memory over the others', through staging buffers (WebGPU does not copy within one buffer)
      for (const [s, from, tos] of copies) {
        const gf = s * 8 + from, size = Math.max(1, lens[gf]) * D * CB;
        for (let l = 0; l < NL; l++) {
          for (const [cache, tmp] of [[B.Kc[l], B.tmpK], [B.Vc[l], B.tmpV]]) {
            enc.copyBufferToBuffer(cache, gf * TC * D * CB, tmp, 0, size);
            for (const to of tos) enc.copyBufferToBuffer(tmp, 0, cache, (s * 8 + to) * TC * D * CB, size);
          }
        }
        for (const to of tos) lens[s * 8 + to] = lens[gf];
      }
      const info = new Uint32Array(R * ROW), feats = new Float32Array(R * 97);
      let wuLen = 0;
      for (const [s] of rows) wuLen += 2 * jobs[slots[s].k].n;
      const wu = new Float32Array(wuLen);
      let wo = 0;
      rows.forEach(([s, i], ri) => {
        const sl = slots[s], n = jobs[sl.k].n, o = i * 100, g = s * 8 + sl.req[o];
        info.set([s, g, sl.req[o + 1], sl.req[o + 2], lens[g], s * B.cap, n, wo], ri * ROW);
        feats.set(sl.req.subarray(o + 3, o + 100), ri * 97);
        wu.set(sl.w.subarray(i * n, (i + 1) * n), wo); wu.set(sl.u.subarray(i * n, (i + 1) * n), wo + n);
        wo += 2 * n;
      });
      device.queue.writeBuffer(B.info, 0, info);
      device.queue.writeBuffer(B.feats, 0, feats);
      device.queue.writeBuffer(B.WU, 0, wu);
      device.queue.writeBuffer(B.dyn, 0, new Uint32Array([R, 0, NMAX, TC]));
      const cp = enc.beginComputePass();
      for (const [p, g, wx, wy, wz] of step) { cp.setPipeline(p); cp.setBindGroup(0, g); cp.dispatchWorkgroups(wx, p === P.gemv ? Math.ceil(R / 8) : (wy ?? 1), wz ?? 1); }
      cp.end();
      enc.copyBufferToBuffer(B.logits, 0, B.read, 0, R * V * 4);
      const g0 = performance.now();
      const tw = performance.now();
      device.queue.submit([enc.finish()]);
      await B.read.mapAsync(GPUMapMode.READ, 0, R * V * 4);
      const G = (globalThis.__gwGpu ??= { flushes: 0, rows: 0, waitMs: 0, upBytes: 0, downBytes: 0 });
      G.flushes++; G.rows += R; G.waitMs += performance.now() - tw; G.upBytes += info.byteLength + feats.byteLength + wu.byteLength; G.downBytes += R * V * 4;
      gpuMs += performance.now() - g0;
      const all = new Float32Array(B.read.getMappedRange(0, R * V * 4)).slice();
      B.read.unmap();
      steps++;
      // each word's rows back to its walk
      let ri = 0;
      for (let s = 0; s < JOBS; s++) {
        const sl = slots[s];
        if (!sl || !sl.live) continue;
        const part = all.subarray(ri * V, (ri + sl.live) * V);
        f32(logitsPtr, sl.live * V).set(part);
        if (check) {
          const c = f32(x.gw_check_step(model, sl.j), sl.live * V), g = f32(logitsPtr, sl.live * V);
          for (let i = 0; i < sl.live; i++) {
            let worst = 0;
            for (let v = 0; v < V; v++) worst = Math.max(worst, Math.abs(c[i * V + v] - g[i * V + v]));
            if (worst > (check.tol ?? 1e-3) && !check.first) check.first = { word: sl.k, step: jobs[sl.k].steps, row: i, worst };
            check.worst = Math.max(check.worst ?? 0, worst);
          }
        }
        for (let i = 0; i < sl.live; i++) lens[s * 8 + sl.req[i * 100]]++;
        x.gw_feed(sl.j, logitsPtr, sl.live * V);
        sl.live = 0;
        ri += rows.filter(([q]) => q === s).length;
      }
    }
    if (stats) Object.assign(stats, { steps, gpuMs, totalMs: performance.now() - t0, words: jobs.map(j => j?.steps ?? 0) });
    return out;
  }

  const write = async (word, opts = {}) => (await writeMany([word], opts))[0];

  // ── a word step by step, for a writer that keeps its own tries (2026-12-05) ─────────────────────────────────────
  // The live site's writer (in TypeScript) chooses the tokens, scores the letters, shares a try with the
  // other workers and repairs the word itself; it asks the model to read the ink and to take one step for the tries
  // it names. session() is those calls on the GPU: the ink's keys and values and every try's memory stay here, and
  // only the step's inputs go up and its scores come back.
  //
  //   const s = pen.session(img, H, W, tries)   // the strip (H x W floats, 1 ink); s.M ink cells, s.cols to a row
  //   const logits = await s.step(rows)         // rows: [{ b, tok, t, pen: [x, y], written, unwritten }] (each M)
  //   s.copy(from, to); s.take(w) / s.give(bytes); s.free()
  const used = new Array(JOBS).fill(false);
  /** callers waiting for every slot to be free (a longer word, to grow the pool) or for any slot */
  let waiters = [];
  const wake = () => { const w = waiters; waiters = []; for (const f of w) f(); };
  // Steps from every word being written, gathered into one submit: each word's writer asks for its step, and the
  // asks that arrive before the next turn of the event loop (the other words' writers reach theirs in the same turn,
  // as their last step's scores came back together) go to the GPU as one batch of rows.
  let pending = [], flushing = false, scheduled = false;
  // the writer's choice on the GPU (DECIDE): compiled, and the vocabulary's moves uploaded, on first use
  let decidePipe = null, exBuf = null;
  const decideReady = () => {
    if (decidePipe) return;
    if (V > 2304) throw new Error('lekhak-gpt gpu: the GPU choice holds 2,304 tokens at most');
    decidePipe = pipe(DECIDE);
    const ex = M.exp, offs = new Uint32Array(V + 1);
    let n = 0; for (let c = 0; c < V; c++) { offs[c] = n; n += c < ex.length ? ex[c].length : 0; } offs[V] = n;
    const all = new Uint32Array(V + 1 + n); all.set(offs);
    let k = V + 1; for (let c = 0; c < Math.min(V, ex.length); c++) for (const u of ex[c]) all[k++] = u;
    exBuf = upload(all);
  };
  const later = (f) => { const c = new MessageChannel(); c.port1.onmessage = () => f(); c.port2.postMessage(0); };
  function schedule() { if (scheduled || flushing) return; scheduled = true; later(() => { scheduled = false; flush(); }); }
  async function flush() {
    if (flushing || !pending.length) return;
    if (runnerOn) { later(schedule); return; }   // the runner owns the step's buffers while it runs
    flushing = true;
    const batch = pending.splice(0, pending.length);
    // counters for measuring (globalThis.__gwGpu): flushes, rows, time from submit to the scores back, and the bytes
    // each way
    const G = (globalThis.__gwGpu ??= { flushes: 0, rows: 0, waitMs: 0, upBytes: 0, downBytes: 0, encodes: 0 });
    const tf = performance.now(); if (G.lastEnd) G.jsMs = (G.jsMs ?? 0) + (tf - G.lastEnd);
    try {
      const R = batch.reduce((a, q) => a + q.rows.length, 0);
      ensureT(Math.max(...batch.flatMap(q => q.rows.map(r => lens[q.s * 8 + r.b]))) + 1);
      const info = new Uint32Array(R * ROW), feats = new Float32Array(R * 97);
      let wuLen = 0; for (const q of batch) wuLen += q.rows.length * 2 * q.n;
      const wu = new Float32Array(wuLen);
      let ri = 0, wo = 0;
      for (const q of batch) {
        for (const r of q.rows) {
          const g = q.s * 8 + r.b;
          info.set([q.s, g, r.tok, r.t, lens[g], q.s * B.cap, q.n, wo], ri * ROW);
          q.feats1(r.pen, r.written, r.unwritten, feats, ri * 97);
          wu.set(r.written, wo); wu.set(r.unwritten, wo + q.n);
          wo += 2 * q.n; ri++;
        }
      }
      device.queue.writeBuffer(B.info, 0, info);
      device.queue.writeBuffer(B.feats, 0, feats);
      device.queue.writeBuffer(B.WU, 0, wu);
      device.queue.writeBuffer(B.dyn, 0, new Uint32Array([R, 0, NMAX, TC]));
      const enc = device.createCommandEncoder();
      if (PROF) {
        const G2 = (globalThis.__gwProf ??= { ms: {}, steps: 0, rows: 0 });
        const qs = (B.qs ??= device.createQuerySet({ type: 'timestamp', count: 2 * step.length }));
        const qb = (B.qb ??= device.createBuffer({ size: 16 * step.length, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }));
        const qr = device.createBuffer({ size: 16 * step.length, usage: GPUBufferUsage.MAP_READ | CD });
        if (globalThis.__gwProfile === 2) {
          // the whole step as one pass, as it runs unmeasured
          const c = enc.beginComputePass({ timestampWrites: { querySet: qs, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } });
          for (let rep = 0; rep < (globalThis.__gwRepeat ?? 1); rep++)
            for (const [p, g, wx, wy, wz] of step) { if (globalThis.__gwSkip?.includes(Object.keys(P).find(k => P[k] === p))) continue; c.setPipeline(p); c.setBindGroup(0, g); c.dispatchWorkgroups(wx, p === P.gemv ? Math.ceil(R / 8) : (wy ?? 1), wz ?? 1); }
          c.end();
        } else step.forEach(([p, g, wx, wy, wz], k) => {
          const c = enc.beginComputePass({ timestampWrites: { querySet: qs, beginningOfPassWriteIndex: 2 * k, endOfPassWriteIndex: 2 * k + 1 } });
          c.setPipeline(p); c.setBindGroup(0, g); c.dispatchWorkgroups(wx, p === P.gemv ? Math.ceil(R / 8) : (wy ?? 1), wz ?? 1); c.end();
        });
        enc.resolveQuerySet(qs, 0, 2 * step.length, qb, 0); enc.copyBufferToBuffer(qb, 0, qr, 0, 16 * step.length);
        enc.copyBufferToBuffer(B.logits, 0, B.read, 0, R * V * 4);
        device.queue.submit([enc.finish()]);
        await Promise.all([B.read.mapAsync(GPUMapMode.READ, 0, R * V * 4), qr.mapAsync(GPUMapMode.READ)]);
        const t = new BigInt64Array(qr.getMappedRange());
        if (globalThis.__gwProfile === 2) { G2.ms.step = (G2.ms.step ?? 0) + Number(t[1] - t[0]) / 1e6 / (globalThis.__gwRepeat ?? 1); (G2.byR ??= {})[R] = [(G2.byR[R]?.[0] ?? 0) + Number(t[1] - t[0]) / 1e6 / (globalThis.__gwRepeat ?? 1), (G2.byR[R]?.[1] ?? 0) + 1]; } else step.forEach(([p], k) => { const nm = Object.keys(P).find(n => P[n] === p); const d = Number(t[2 * k + 1] - t[2 * k]) / 1e6; G2.ms[nm] = (G2.ms[nm] ?? 0) + d; (G2.at ??= [])[k] = (G2.at[k] ?? 0) + d; });
        G2.steps++; G2.rows += R; qr.unmap(); qr.destroy();
      } else {
      const cp = enc.beginComputePass();
      // __gwRepeat: run the step's passes this many times (timing only: the result is wrong past 1)
      for (let rep = 0; rep < (globalThis.__gwRepeat ?? 1); rep++)
        for (const [p, g, wx, wy, wz] of step) { if (globalThis.__gwSkip?.includes(Object.keys(P).find(k => P[k] === p))) continue; cp.setPipeline(p); cp.setBindGroup(0, g); cp.dispatchWorkgroups(wx, p === P.gemv ? Math.ceil(R / 8) : (wy ?? 1), wz ?? 1); }
      cp.end();
      enc.copyBufferToBuffer(B.logits, 0, B.read, 0, R * V * 4);
      const tw = performance.now();
      device.queue.submit([enc.finish()]);
      await B.read.mapAsync(GPUMapMode.READ, 0, R * V * 4);
      G.flushes++; G.rows += R; G.waitMs += performance.now() - tw; G.upBytes += info.byteLength + feats.byteLength + wu.byteLength; G.downBytes += R * V * 4;
      }
      const all = new Float32Array(B.read.getMappedRange(0, R * V * 4)).slice();
      B.read.unmap();
      let at = 0;
      for (const q of batch) {
        for (const r of q.rows) lens[q.s * 8 + r.b]++;
        q.ok(all.subarray(at * V, (at + q.rows.length) * V));
        at += q.rows.length;
      }
    } catch (e) { for (const q of batch) q.fail(e); }
    G.lastEnd = performance.now();
    flushing = false;
    if (pending.length) schedule();
  }
  // ── runs: K steps a submit, two submits in flight (2026-12-10) ─────────────────────────────────────────────────
  // Each word that writes with the choice on the GPU (session().runAll) joins the runner. Its tries' state stays on the
  // GPU from one submit to the next (DECIDE lays out each next step's row), so the next K steps are queued while the
  // last ones run and Chrome's work on a submit's ~1,100 commands overlaps the GPU's. The rows are laid out again (the
  // queue drained, each word's state uploaded from its writer's replay) only when a word starts or ends.
  const runWords = new Set(); let runnerOn = false, runId = 0;
  // a finished word's buffers, freed once no queued submit can still use them (the runner drains first)
  let graves = [];
  const bury = () => { for (const d of graves) { for (const k of ['parBuf', 'geoBuf', 'stBuf']) d[k].destroy(); for (const b of d.rd) b.destroy(); } graves = []; };
  const RUNG = () => (globalThis.__gwGpu ??= { flushes: 0, rows: 0, waitMs: 0, upBytes: 0, downBytes: 0 });
  /** every word's rows, state and first step, from its writer (prep) */
  function pack(words) {
    const G = RUNG();
    const got = words.map(w => w.prep());
    const R = got.reduce((a, g) => a + g.rows.length, 0);
    const info = new Uint32Array(R * ROW), feats = new Float32Array(R * 97);
    let wuLen = 0; words.forEach((w, i) => { wuLen += got[i].rows.length * 2 * w.n; });
    const wu = new Float32Array(wuLen);
    let ri = 0, wo = 0;
    words.forEach((w, wi) => {
      const d = w.dec, { rows, tries } = got[wi], row0 = ri, wo0 = wo;
      for (const r of rows) {
        const g = w.s * 8 + r.b;
        info.set([w.s, g, r.tok, r.t, lens[g], w.s * B.cap, w.n, wo], ri * ROW);
        w.feats1(r.pen, r.written, r.unwritten, feats, ri * 97);
        wu.set(r.written, wo); wu.set(r.unwritten, wo + w.n);
        wo += 2 * w.n; ri++;
      }
      d.par[0] = row0; d.par[1] = wo0; d.par[2] = rows.length; d.par[21] = w.K;
      device.queue.writeBuffer(d.parBuf, 0, d.par);
      const S = d.state; S.fill(0, 0, 144); S.fill(-1, d.RO);
      tries.forEach((x, b) => {
        S.set([x.cx, x.cy, x.down ? 1 : 0, x.piece, x.t, x.n, x.tok, x.stop ? 1 : 0, x.ended ? 1 : 0, 0], b * 16);
        S.set(x.first.subarray(0, d.Ms), d.FO + b * d.Ms); S.set(x.got.subarray(0, d.Ms), d.GO + b * d.Ms); S.set(x.done, d.DO + b * d.nsk);
      });
      rows.forEach((r, k) => { S[128 + k] = r.b; });
      device.queue.writeBuffer(d.stBuf, 0, S);
      G.upBytes += S.byteLength;
      w.rows = rows.map(r => r.b);
    });
    device.queue.writeBuffer(B.info, 0, info);
    device.queue.writeBuffer(B.feats, 0, feats);
    device.queue.writeBuffer(B.WU, 0, wu);
    G.upBytes += info.byteLength + feats.byteLength + wu.byteLength;
    return R;
  }
  /** K steps for the packed words, submitted; resolves once their tokens are handed to the writers */
  function submitRun(words, R, K, n) {
    const G = RUNG();
    device.queue.writeBuffer(B.dyn, 0, new Uint32Array([R, 0, NMAX, TC]));
    const te = performance.now();
    const skip = globalThis.__gwSkip, names = new Map(Object.entries(P).map(([k, v]) => [v, k]));   // __gwSkip: timing only
    const enc = device.createCommandEncoder();
    // globalThis.__gwProfile: each submit's compute on the GPU's clock (__gwProf.run: ms, runSteps); __gwDecideOnly times
    // the choice alone (measuring only: the writing is wrong)
    const qs = PROF ? device.createQuerySet({ type: 'timestamp', count: 2 }) : null;
    const cp = enc.beginComputePass(PROF ? { timestampWrites: { querySet: qs, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 } } : undefined);
    for (let k = 0; k < K; k++) {
      if (!globalThis.__gwDecideOnly)
        for (const [p, g, wx, wy, wz] of step) { if (skip?.includes(names.get(p))) continue; cp.setPipeline(p); cp.setBindGroup(0, g); cp.dispatchWorkgroups(wx, p === P.gemv ? Math.ceil(R / 8) : (wy ?? 1), wz ?? 1); }
      for (const w of words) { cp.setPipeline(decidePipe); cp.setBindGroup(0, w.dec.bind); cp.dispatchWorkgroups(w.rows.length); }
    }
    cp.end();
    let qr = null;
    if (PROF) {
      const qb = device.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
      qr = device.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | CD });
      enc.resolveQuerySet(qs, 0, 2, qb, 0); enc.copyBufferToBuffer(qb, 0, qr, 0, 16);
    }
    const rds = words.map(w => w.dec.rd[n % 2]);
    words.forEach((w, i) => {
      const d = w.dec;
      enc.copyBufferToBuffer(d.stBuf, 0, rds[i], 0, 144 * 4);
      enc.copyBufferToBuffer(d.stBuf, d.RO * 4, rds[i], 144 * 4, 8 * K * 4);
    });
    const fin = enc.finish();
    const tw = performance.now();
    G.encMs = (G.encMs ?? 0) + tw - te;
    device.queue.submit([fin]);
    G.subMs = (G.subMs ?? 0) + performance.now() - tw;
    return (async () => {
      try { await Promise.all([...rds.map(rd => rd.mapAsync(GPUMapMode.READ, 0, (144 + 8 * K) * 4)), qr?.mapAsync(GPUMapMode.READ)]); }
      catch (e) { for (const w of words) if (!w.over) { w.over = true; w.fail(e); } return; }
      if (qr) {
        const t = new BigInt64Array(qr.getMappedRange()), P2 = (globalThis.__gwProf ??= { ms: {}, steps: 0, rows: 0 });
        P2.run = (P2.run ?? 0) + Number(t[1] - t[0]) / 1e6; P2.runSteps = (P2.runSteps ?? 0) + K; P2.runRows = (P2.runRows ?? 0) + R * K;
        qr.unmap(); qr.destroy(); qs.destroy();
      }
      G.flushes++; G.rows += R * K; G.waitMs += performance.now() - tw;
      words.forEach((w, i) => {
        const all = new Int32Array(rds[i].getMappedRange(0, (144 + 8 * K) * 4)).slice();
        rds[i].unmap();
        G.downBytes += all.byteLength;
        if (w.over) return;                               // a submit queued after the word ended
        const head = all.subarray(0, 144), rec = all.subarray(144);
        for (const b of w.rows) { let c = 0; for (let k = 0; k < K; k++) if (rec[k * 8 + b] !== -1) c++; lens[w.s * 8 + b] += c; }
        try { if (w.onBatch({ K, head, rec })) { w.over = true; w.done(); } }
        catch (e) { w.over = true; w.fail(e); }
      });
    })();
  }
  async function runner() {
    if (runnerOn) return;
    runnerOn = true;
    const inflight = [];
    let key = null, words = [], R = 0, n = 0;
    try {
      for (;;) {
        for (const w of [...runWords]) if (w.over) runWords.delete(w);
        const now = [...runWords], k2 = now.map(w => w.id).join(',');
        const K = Math.max(1, ...now.map(w => w.K));
        const lensUp = Math.max(0, ...now.flatMap(w => (w.rows ?? Array.from({ length: 8 }, (_, b) => b)).map(b => lens[w.s * 8 + b]))) + K * (inflight.length + 1) + 1;
        if (k2 !== key || lensUp > TC) {
          // the words changed (or a try's memory would pass its room): let the queue empty, then lay the rows out again
          while (inflight.length) await inflight.shift();
          for (const w of [...runWords]) if (w.over) runWords.delete(w);
          bury();
          if (!runWords.size) break;
          words = [...runWords]; key = words.map(w => w.id).join(',');
          ensureT(Math.max(0, ...words.flatMap(w => Array.from({ length: 8 }, (_, b) => lens[w.s * 8 + b]))) + 2 * K + 1);
          R = pack(words);
          continue;
        }
        if (inflight.length >= (globalThis.__gwDepth ?? 2)) { await inflight.shift(); continue; }
        while (flushing) await new Promise(r => later(r));
        inflight.push(submitRun(words, R, K, n++));
      }
    } catch (e) { for (const w of runWords) if (!w.over) { w.over = true; w.fail(e); } runWords.clear(); }
    finally { runnerOn = false; while (inflight.length) await inflight.shift().catch(() => {}); bury(); }
  }
  /** the ink cells a strip of H x Wd becomes (the encoder's strides, as encodeInto) */
  const cellsOf = (H, Wd) => {
    let h = H, w = Wd;
    for (const c of [E.conv0, ...E.blocks.map(b => b.a)]) { h = Math.floor((h + 2 * Math.floor(c.k / 2) - c.k) / c.stride) + 1; w = Math.floor((w + 2 * Math.floor(c.k / 2) - c.k) / c.stride) + 1; }
    return [h * w, w];
  };
  /** a slot for a word; waits while every slot is busy, and for a word longer than the pool holds, until no other word
   *  is being written (growing the pool drops what is in it) */
  async function session(img, H, Wd, tries) {
    if (tries > 8) throw new Error('lekhak-gpt gpu: at most 8 tries a word');
    const [want] = cellsOf(H, Wd);
    for (;;) {
      const busy = used.some(u => u);
      if (want > B.cap ? !busy : used.includes(false)) break;
      await new Promise(f => waiters.push(f));
    }
    if (want > B.cap) grow(want);
    const s = used.indexOf(false);
    used[s] = true;
    const [n, cols] = encodeInto(s, img, H, Wd);
    const neg = new Float32Array(n);
    for (let c = 0; c < n; c++) neg[c] = (c % cols) * 8 + 4 >= Wd ? -1e30 : 0;
    device.queue.writeBuffer(B.NEG, s * B.cap * 4, neg);
    lens.fill(0, s * 8, s * 8 + 8);
    const right = cols * 8, size = (g) => Math.max(1, lens[g]) * D * CB;
    const feats1 = (pen, wr, un, out, at) => {
      // model.step_features: the pen's place codes, the share of ink unwritten, and where the leftmost unwritten cell is
      sincos(pen[0], xscale, out, at); sincos(pen[1], yscale, out, at + 32);
      let nw = 0, nu = 0, left = right;
      for (let c = 0; c < n; c++) { nw += wr[c]; nu += un[c]; if (un[c] > 0) { const xc = (c % cols) * 8 + 4; if (xc < left) left = xc; } }
      out[at + 64] = nu / Math.max(1, nw + nu);
      sincos(left, xscale, out, at + 65);
    };
    let dec = null;
    return {
      M: n, cols,
      step(rows) {
        return new Promise((ok, fail) => { pending.push({ s, n, rows, feats1, ok, fail }); schedule(); });
      },
      /** The writer's choice on the GPU for this word (DECIDE): the strip's grid of pen places (GW x GH; bit 0 far
       *  off the ink, the rest the piece of ink), each grid point's centre-line pixels within sight's reach (csrOff,
       *  csrList), each centre-line pixel's sight cell (cellOf), each cell's centre-line pixels (need); the seed and
       *  temperature of the sampled tries, the letter's right edge, the cap on a try's steps, and flags (1 the pen
       *  is held near the ink, 2 joins allowed, 4 sight marks, 8 try 0 greedy). */
      decoder(spec) {
        decideReady();
        const { GW, GH, G: grid, Ms, nsk } = spec;
        const oCsr = GW * GH, oList = oCsr + GW * GH + 1, oCell = oList + spec.csrList.length, oNeed = oCell + nsk;
        const oTX = oNeed + Ms, oTY = oTX + GW * 32, oTL = oTY + GH * 32, len = oTL + (cols + 1) * 32;
        const geo = new Uint32Array(len), gf = new Float32Array(geo.buffer);
        geo.set(spec.grid, 0); geo.set(spec.csrOff, oCsr); geo.set(spec.csrList, oList); geo.set(spec.cellOf, oCell);
        geo.set(spec.need, oNeed);
        for (let x = 0; x < GW; x++) sincos(x * grid, xscale, gf, oTX + x * 32);
        for (let y = 0; y < GH; y++) sincos(y * grid, yscale, gf, oTY + y * 32);
        for (let c = 0; c <= cols; c++) sincos(c < cols ? c * 8 + 4 : right, xscale, gf, oTL + c * 32);
        const KMAX = 64, FO = 144, GO = FO + 8 * Ms, DO = GO + 8 * Ms, RO = DO + 8 * nsk;
        const par = new Uint32Array(36), pf = new Float32Array(par.buffer);
        par.set([0, 0, 0, n, Ms, nsk, GW, GH, cols, V, spec.seed >>> 0, spec.flags, spec.cap, M.frame.MAXTOK, M.specials.END, M.specials.PAD,
                 M.specials.BOS, FO, GO, DO, RO, 0, oCsr, oList, oCell, oNeed, oTX, oTY, oTL, 0]);
        pf[30] = spec.temp; pf[31] = Math.min(3e38, spec.edge); pf[32] = grid;
        const parBuf = track(device.createBuffer({ size: par.byteLength, usage: GPUBufferUsage.UNIFORM | CD }));
        const geoBuf = upload(geo), stBuf = buf((RO + 8 * KMAX) * 4);
        const rd = [0, 1].map(() => track(device.createBuffer({ size: (144 + 8 * KMAX) * 4, usage: GPUBufferUsage.MAP_READ | CD })));
        dec = { par, parBuf, geoBuf, stBuf, rd, Ms, nsk, FO, GO, DO, RO, KMAX, state: new Int32Array(RO + 8 * KMAX),
                bind: bind(decidePipe, [parBuf, B.logits, B.info, B.feats, B.WU, exBuf, geoBuf, stBuf]) };
      },
      /** The word written with the choice on the GPU, K steps a submit, until onBatch says it is over. prep(): the live
       *  tries' rows (as step()) and every try's state ({ cx, cy, down, piece, t, n, tok, stop, ended, first, got,
       *  done }), from the writer's replay so far; onBatch({ K, head, rec }) replays a submit's tokens (DECIDE) and
       *  returns true when every try has stopped. */
      runAll(K, prep, onBatch) {
        if (!dec) throw new Error('lekhak-gpt gpu: runAll() needs decoder() first');
        return new Promise((done, fail) => {
          runWords.add({ id: ++runId, s, n, dec, feats1, K: Math.min(K, dec.KMAX), prep, onBatch, done, fail, over: false, rows: null });
          runner();
        });
      },
      copy(from, to) {
        if (from === to) return;
        const gf = s * 8 + from, gt = s * 8 + to, sz = size(gf);
        const enc = device.createCommandEncoder();
        for (let l = 0; l < NL; l++) {
          // through staging buffers: WebGPU does not copy within one buffer
          for (const [cache, tmp] of [[B.Kc[l], B.tmpK], [B.Vc[l], B.tmpV]]) {
            enc.copyBufferToBuffer(cache, gf * TC * D * CB, tmp, 0, sz);
            enc.copyBufferToBuffer(tmp, 0, cache, gt * TC * D * CB, sz);
          }
        }
        device.queue.submit([enc.finish()]);
        lens[gt] = lens[gf];
      },
      /** try w's memory as bytes (per layer its keys, then per layer its values), for another worker's give() */
      async take(w) {
        const g = s * 8 + w, sz = lens[g] * D * CB;
        const out = new Uint8Array(Math.max(4, 2 * NL * sz));
        if (!sz) return out;
        const rd = device.createBuffer({ size: 2 * NL * sz, usage: GPUBufferUsage.MAP_READ | CD });
        const enc = device.createCommandEncoder();
        for (let l = 0; l < NL; l++) {
          enc.copyBufferToBuffer(B.Kc[l], g * TC * D * CB, rd, l * sz, sz);
          enc.copyBufferToBuffer(B.Vc[l], g * TC * D * CB, rd, (NL + l) * sz, sz);
        }
        device.queue.submit([enc.finish()]);
        await rd.mapAsync(GPUMapMode.READ);
        out.set(new Uint8Array(rd.getMappedRange()));
        rd.unmap(); rd.destroy();
        return out;
      },
      /** every try gets this memory (take()'s bytes, from an engine with the same storage) */
      give(bytes) {
        const sz = bytes.length / (2 * NL), T = sz / (D * CB);
        for (let b = 0; b < tries; b++) {
          const g = s * 8 + b;
          for (let l = 0; l < NL; l++) {
            if (sz) {
              device.queue.writeBuffer(B.Kc[l], g * TC * D * CB, bytes, l * sz, sz);
              device.queue.writeBuffer(B.Vc[l], g * TC * D * CB, bytes, (NL + l) * sz, sz);
            }
          }
          lens[g] = T;
        }
      },
      free() { if (dec) { graves.push(dec); if (!runnerOn) bury(); dec = null; } used[s] = false; wake(); },
    };
  }

  return { write, writeMany, session, adapter: adapter.info ?? {}, subgroups: sg, f16: h16, mem16: m16, slots: JOBS };
}
