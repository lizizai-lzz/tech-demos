// lekhak-gpt: text in a font, written as a hand would write it. The writer runs as WebAssembly (the same Rust core
// the Swift package links), in browsers and in Node 20+; in a browser with WebGPU it can run the model on the GPU.
//
//   const writer = await loadWriter({ gpu: true });    // the GPU where the browser has it, else the CPU
//   const font = writer.loadFont(bytes);               // a .ttf or .otf file's bytes
//   const page = await writer.write('Hello there', { font, hand: 'natural' });
//   document.body.innerHTML = toSVG(page);
import { loadGpuEngine } from './gpu.js';
async function bytesOf(src) {
    if (src instanceof Uint8Array)
        return src;
    if (src instanceof ArrayBuffer)
        return new Uint8Array(src);
    const base = globalThis.location?.href;
    const url = src instanceof URL ? src : new URL(src, base ?? import.meta.url);
    if (url.protocol === 'file:') {
        // Node: fetch does not read files. The module's name is held in a variable, so browser bundlers leave it alone
        const fs = 'node:fs/promises';
        const { readFile } = (await import(/* @vite-ignore */ /* webpackIgnore: true */ fs));
        return new Uint8Array(await readFile(url));
    }
    const res = await fetch(url);
    if (!res.ok)
        throw new Error(`lekhak-gpt: ${url.href}: ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
}
function put(x, b) {
    const p = x.gw_alloc(b.length);
    new Uint8Array(x.memory.buffer, p, b.length).set(b);
    return [p, b.length];
}
const freed = new FinalizationRegistry(free => free());
/** A font loaded into a writer, usable only with that writer. Free it when done, or let it be collected. */
export class Font {
    x;
    /** @internal */ ptr;
    /** @internal */ constructor(/** @internal */ x, ptr) {
        this.x = x;
        this.ptr = ptr;
        freed.register(this, () => x.gw_font_free(ptr), this);
    }
    /** the font's x-height in its own units */
    get xHeightUnits() { return this.x.gw_font_xheight(this.ptr); }
    free() {
        if (!this.ptr)
            return;
        freed.unregister(this);
        this.x.gw_font_free(this.ptr);
        this.ptr = 0;
    }
}
/** The model, loaded once; writes any number of texts in any number of fonts. */
export class Writer {
    x;
    vocab;
    gpu;
    model;
    /** where the model runs: 'gpu' (WebGPU) or 'cpu' (the WebAssembly, one core) */
    engine;
    queue = Promise.resolve();
    /** @internal */ constructor(x, model, vocab, gpu) {
        this.x = x;
        this.vocab = vocab;
        this.gpu = gpu;
        this.model = model;
        this.engine = gpu ? 'gpu' : 'cpu';
        // the model's memory lives in the WebAssembly instance, which is collected with the writer
    }
    put(b) { return put(this.x, b); }
    /** A font from its file's bytes (.ttf or .otf). Throws if they are not a font. */
    loadFont(bytes) {
        const [p, n] = this.put(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
        let f;
        try {
            f = this.x.gw_font_load(p, n);
        }
        finally {
            this.x.gw_free(p, n);
        }
        if (!f)
            throw new Error('lekhak-gpt: not a font file');
        return new Font(this.x, f);
    }
    /** The text written in the font. Lines split at "\n". On the GPU about 0.5 to 1 s a word; on the CPU 1 to 3 s a
     *  word on one core (in a browser, call it from a Worker). Calls on one writer run one after another. */
    write(text, opts) {
        const run = this.queue.then(() => this.gpu ? this.stepwise(text, opts, this.gpu) : this.writeSync(text, opts));
        this.queue = run.catch(() => { });
        return run;
    }
    /** The same on the CPU, blocking until it is done. */
    writeSync(text, opts) {
        const { font, rest } = this.check(opts);
        const enc = new TextEncoder();
        const [tp, tn] = this.put(enc.encode(text)), [op, on] = this.put(enc.encode(JSON.stringify(rest)));
        let r, n;
        try {
            r = this.x.gw_write_page(this.model, font.ptr, tp, tn, op, on);
            n = this.x.gw_result_len();
        }
        finally {
            this.x.gw_free(tp, tn);
            this.x.gw_free(op, on);
        }
        return this.result(r, n);
    }
    /** @internal The page written step by step, each model call on the GPU, or with no GPU on the CPU (the same
     *  machine, for checking the GPU against it). */
    async stepwise(text, opts, gpu) {
        const { font, rest } = this.check(opts);
        if (gpu && (rest.tries ?? 8) > 8)
            throw new Error('lekhak-gpt: at most 8 tries a word on the GPU');
        const x = this.x, m = this.model, V = this.vocab, enc = new TextEncoder();
        const f32 = (p, n) => new Float32Array(x.memory.buffer, p, n);
        const [tp, tn] = this.put(enc.encode(text)), [op, on] = this.put(enc.encode(JSON.stringify(rest)));
        let pj;
        try {
            pj = x.gw_page_begin(m, font.ptr, tp, tn, op, on);
        }
        finally {
            x.gw_free(tp, tn);
            x.gw_free(op, on);
        }
        let s = null, lp = 0, ln = 0;
        try {
            for (;;) {
                const k = x.gw_page_next(m, pj);
                if (k === 0)
                    break;
                if (!gpu) {
                    x.gw_page_cpu(m, pj);
                    continue;
                }
                if (k === 1) {
                    // a word, or a later pass over the ink still to write: its strip read on the GPU
                    s?.free();
                    s = null;
                    const img = f32(x.gw_page_img(pj), x.gw_page_img_len(pj)).slice();
                    s = await gpu.session(img, x.gw_page_h(pj), x.gw_page_w(pj), x.gw_page_tries(pj));
                    if (s.M !== x.gw_page_cells(pj))
                        throw new Error('lekhak-gpt: the GPU read the ink into another grid');
                    continue;
                }
                const rp = x.gw_page_req(pj), copies = f32(rp, 1)[0], live = f32(rp, 2 + 2 * copies)[1 + 2 * copies];
                const req = f32(rp, 2 + 2 * copies + 5 * live).slice(), M = s.M;
                for (let c = 0; c < copies; c++)
                    s.copy(req[1 + 2 * c], req[2 + 2 * c]);
                const wr = f32(x.gw_page_written(pj), live * M).slice(), un = f32(x.gw_page_unwritten(pj), live * M).slice();
                const rows = [];
                for (let i = 0, o = 2 + 2 * copies; i < live; i++, o += 5) {
                    rows.push({ b: req[o], tok: req[o + 1], t: req[o + 2], pen: [req[o + 3], req[o + 4]],
                        written: wr.subarray(i * M, (i + 1) * M), unwritten: un.subarray(i * M, (i + 1) * M) });
                }
                const lg = (await s.step(rows)).subarray(0, live * V);
                if (ln < lg.length * 4) {
                    if (lp)
                        x.gw_free(lp, ln);
                    ln = lg.length * 4;
                    lp = x.gw_alloc(ln);
                }
                f32(lp, lg.length).set(lg);
                x.gw_page_feed(pj, lp, lg.length);
            }
        }
        catch (e) {
            x.gw_page_free(pj);
            throw e;
        }
        finally {
            s?.free();
            if (lp)
                x.gw_free(lp, ln);
        }
        return this.result(x.gw_page_finish(pj), x.gw_result_len());
    }
    check(opts) {
        if (!this.model)
            throw new Error('lekhak-gpt: the writer was freed');
        if (!opts.font?.ptr)
            throw new Error('lekhak-gpt: no font (or it was freed)');
        if (opts.font.x !== this.x)
            throw new Error('lekhak-gpt: the font was loaded by another writer');
        const { font, ...rest } = opts;
        return { font, rest };
    }
    result(r, n) {
        let out;
        try {
            out = JSON.parse(new TextDecoder().decode(new Uint8Array(this.x.memory.buffer, r, n)));
        }
        finally {
            this.x.gw_free(r, n);
        }
        if (out.error !== undefined)
            throw new Error(`lekhak-gpt: ${out.error}`);
        return out;
    }
    /** Marks the writer unusable. Its memory (the model, tens of MB) is returned when the writer and its fonts are
     *  no longer referenced and are collected. */
    free() { this.model = 0; }
}
/** The writer with the model this package ships (or other files: a model folder's meta.json and weights, the
 *  engine's .wasm; each a URL or bytes). With `gpu: true` the model runs on WebGPU where the browser has it (Chrome
 *  and Edge 113, Safari 26, Firefox 141 on Windows), else on the CPU; `writer.engine` says which. */
export async function loadWriter(files = {}) {
    const [wb, mb, tb] = await Promise.all([
        bytesOf(files.wasm ?? new URL('./lekhak-gpt.wasm', import.meta.url)),
        bytesOf(files.meta ?? new URL('../model/meta.json', import.meta.url)),
        bytesOf(files.weights ?? new URL('../model/model-f16.safetensors', import.meta.url)),
    ]);
    const instance = await WebAssembly.instantiate(await WebAssembly.compile(wb), {});
    const x = instance.exports;
    const [mp, mn] = put(x, mb), [wp, wn] = put(x, tb);
    const model = x.gw_load(mp, mn, wp, wn);
    x.gw_free(mp, mn);
    x.gw_free(wp, wn);
    if (!model)
        throw new Error('lekhak-gpt: the model did not load');
    const vocab = JSON.parse(new TextDecoder().decode(mb)).vocab;
    let gpu = null;
    if (files.gpu && globalThis.navigator?.gpu) {
        try {
            // one word at a time, the tries' memories at 32 bits (at 16, near ties between tries go the other way)
            gpu = await loadGpuEngine({ meta: mb, weights: tb, slots: 1, half: false });
        }
        catch (e) {
            console.warn('lekhak-gpt: no GPU, writing on the CPU:', e?.message ?? e);
        }
    }
    return new Writer(x, model, vocab, gpu);
}
/** The page as an SVG: each stroke a line of the pen's width, round at the ends. */
export function toSVG(page, opts = {}) {
    const attr = (v) => v.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const pad = opts.padding ?? page.xHeight, color = attr(opts.color ?? '#1b1b1f');
    const W = Math.ceil(page.width + 2 * pad), H = Math.ceil(page.height + 2 * pad);
    const f = (v) => (Math.round(v * 100) / 100).toString();
    const paths = page.strokes.map(s => {
        const w = [...s.widths].sort((a, b) => a - b)[s.widths.length >> 1] ?? 1;
        const d = s.points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x + pad)} ${f(y + pad)}`).join('');
        return `<path d="${d}" stroke-width="${f(w)}"/>`;
    }).join('');
    const bg = opts.background ? `<rect width="100%" height="100%" fill="${attr(opts.background)}"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg}<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
}
/** The strokes drawn up to time t (ms): whole strokes before it, the stroke being written cut at the pen. For
 *  animating: draw strokesAt(page, t) each frame. */
export function strokesAt(page, t) {
    const out = [];
    for (const s of page.strokes) {
        if (!s.times.length || s.times[0] > t)
            break;
        let n = s.times.length;
        if (s.times[n - 1] > t) {
            n = 0;
            while (n < s.times.length && s.times[n] <= t)
                n++;
        }
        out.push(n === s.times.length ? s : { ...s, points: s.points.slice(0, n), widths: s.widths.slice(0, n), times: s.times.slice(0, n) });
    }
    return out;
}
