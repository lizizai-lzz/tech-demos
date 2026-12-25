/** How closely the writing follows the font: as traced, each letter a little different (the default), or more so. */
export type Hand = 'exact' | 'natural' | 'loose';
export interface WriteOptions {
    /** the font to write in, from writer.loadFont */
    font: Font;
    /** page units to the em (default 64) */
    size?: number;
    /** default 'natural' */
    hand?: Hand;
    /** tries written side by side for each word, the best kept (default 8; 1 is fastest; at most 8 on the GPU) */
    tries?: number;
    /** add the ink the model missed, without lifting the pen inside connected ink (default true) */
    repair?: boolean;
    /** distance between baselines, in ems (default 1.6) */
    lineHeight?: number;
    /** another seed writes the same text another way (default 0) */
    seed?: number;
}
/** One stroke: the pen goes down at its first point and lifts after its last. */
export interface Stroke {
    /** [x, y] in page units, y down */
    points: [number, number][];
    /** the pen's width at each point, page units */
    widths: number[];
    /** when the pen is at each point, ms from the start of the text */
    times: number[];
    /** which word of the text (from 0) the stroke belongs to */
    word: number;
}
export interface Page {
    width: number;
    height: number;
    /** ms from the first stroke's start to the last one's end */
    duration: number;
    /** the font's x-height at this size, page units */
    xHeight: number;
    /** in writing order */
    strokes: Stroke[];
    words: {
        text: string;
        line: number;
        x: number;
        advance: number;
        written: boolean;
    }[];
}
/** A file to load: a URL (http, https, file or relative to the page), or its bytes. */
export type Source = string | URL | Uint8Array | ArrayBuffer;
type Exports = Record<string, (...a: number[]) => number> & {
    memory: WebAssembly.Memory;
};
/** The GPU driver (gpu.js): the model's steps as WebGPU compute shaders; every decision stays in the WebAssembly. */
interface GpuRow {
    b: number;
    tok: number;
    t: number;
    pen: [number, number];
    written: Float32Array;
    unwritten: Float32Array;
}
interface GpuSession {
    M: number;
    step(rows: GpuRow[]): Promise<Float32Array>;
    copy(from: number, to: number): void;
    free(): void;
}
interface GpuEngine {
    session(img: Float32Array, H: number, W: number, tries: number): Promise<GpuSession>;
}
/** A font loaded into a writer, usable only with that writer. Free it when done, or let it be collected. */
export declare class Font {
    readonly x: Exports;
    /** @internal */ ptr: number;
    /** @internal */ constructor(/** @internal */ x: Exports, ptr: number);
    /** the font's x-height in its own units */
    get xHeightUnits(): number;
    free(): void;
}
/** The model, loaded once; writes any number of texts in any number of fonts. */
export declare class Writer {
    private x;
    private vocab;
    private gpu;
    private model;
    /** where the model runs: 'gpu' (WebGPU) or 'cpu' (the WebAssembly, one core) */
    readonly engine: 'gpu' | 'cpu';
    private queue;
    /** @internal */ constructor(x: Exports, model: number, vocab: number, gpu: GpuEngine | null);
    private put;
    /** A font from its file's bytes (.ttf or .otf). Throws if they are not a font. */
    loadFont(bytes: Uint8Array | ArrayBuffer): Font;
    /** The text written in the font. Lines split at "\n". On the GPU about 0.5 to 1 s a word; on the CPU 1 to 3 s a
     *  word on one core (in a browser, call it from a Worker). Calls on one writer run one after another. */
    write(text: string, opts: WriteOptions): Promise<Page>;
    /** The same on the CPU, blocking until it is done. */
    writeSync(text: string, opts: WriteOptions): Page;
    /** @internal The page written step by step, each model call on the GPU, or with no GPU on the CPU (the same
     *  machine, for checking the GPU against it). */
    stepwise(text: string, opts: WriteOptions, gpu: GpuEngine | null): Promise<Page>;
    private check;
    private result;
    /** Marks the writer unusable. Its memory (the model, tens of MB) is returned when the writer and its fonts are
     *  no longer referenced and are collected. */
    free(): void;
}
/** The writer with the model this package ships (or other files: a model folder's meta.json and weights, the
 *  engine's .wasm; each a URL or bytes). With `gpu: true` the model runs on WebGPU where the browser has it (Chrome
 *  and Edge 113, Safari 26, Firefox 141 on Windows), else on the CPU; `writer.engine` says which. */
export declare function loadWriter(files?: {
    wasm?: Source;
    meta?: Source;
    weights?: Source;
    gpu?: boolean;
}): Promise<Writer>;
/** The page as an SVG: each stroke a line of the pen's width, round at the ends. */
export declare function toSVG(page: Page, opts?: {
    color?: string;
    background?: string;
    padding?: number;
}): string;
/** The strokes drawn up to time t (ms): whole strokes before it, the stroke being written cut at the pen. For
 *  animating: draw strokesAt(page, t) each frame. */
export declare function strokesAt(page: Page, t: number): Stroke[];
export {};
