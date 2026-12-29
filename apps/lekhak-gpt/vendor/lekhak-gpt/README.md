# LekhakGPT

*Lekhak* (लेखक) is Hindi for a writer: the one who writes.

Text in any font, written as a hand would write it. Give LekhakGPT a font file and some text; it gives back the pen
strokes: where the pen goes down, the path it takes, the pen's width along the way and when it gets there. Draw them
over time and the text writes itself.

A small model (about 10 million weights, 20 MB) reads each word's letters and decides how a pen would write them:
the order of the strokes, where it lifts, which way it goes round an o. It runs from one Rust core, on the CPU or,
in browsers with WebGPU, on the GPU, in two packages:

- **npm** (`lekhak-gpt`): browsers and Node 20+, as WebAssembly, with an optional WebGPU path.
- **Swift** (`LekhakGPT`): iOS 15+ and macOS 12+, through SwiftPM, linked as an XCFramework.

## npm

```sh
npm install lekhak-gpt
```

```js
import { loadWriter, toSVG, strokesAt } from 'lekhak-gpt';

const writer = await loadWriter({ gpu: true });        // the model this package ships, on the GPU if there is one
const font = writer.loadFont(fontBytes);               // a .ttf or .otf file's bytes
const page = await writer.write('Hello there', { font, size: 96 });

document.body.innerHTML = toSVG(page);                 // the finished writing
// or animate it: draw strokesAt(page, ms) each frame, from 0 to page.duration
```

**GPU or CPU.** With `gpu: true`, the model runs on WebGPU where the browser has it (Chrome and Edge 113, Safari 26,
Firefox 141 on Windows), and on the CPU everywhere else, Node included; `writer.engine` says which. Only the model's
arithmetic moves to the GPU: every choice is made in the same WebAssembly, so the GPU writes the same strokes as the
CPU, about two and a half times as fast. On the GPU a word has at most 8 tries. Without `gpu: true` the writer stays
on the CPU, and `writer.writeSync(...)` writes on the CPU without a promise.

In a browser, call `write` from a Worker so the page stays responsive (`examples/browser` does). `loadWriter()`
finds the package's files by itself in Node and with Vite (tested on a fresh Vite 6 app, no config). With another
bundler, or to serve the files from your own server or CDN, pass them: `loadWriter({ wasm, meta, weights })`, each a
URL or bytes; they are `lekhak-gpt/lekhak-gpt.wasm`, `lekhak-gpt/model/meta.json` and
`lekhak-gpt/model/model-f16.safetensors`. The WebAssembly needs SIMD: Chrome 91, Firefox 89, Safari 16.4, Node 20 or
later.

### Size and speed

| | |
|---|---|
| install (`node_modules/lekhak-gpt`) | 21 MB: the weights 20.1 MB, the WebAssembly 1.36 MB, the code 96 KB (80 KB of it the GPU driver) |
| download in a browser | about 20 MB, once; the weights hardly compress (18.5 MB gzipped), the WebAssembly gzips to 0.5 MB. Serve them with a long cache time |
| loading the model | 0.15 s once the files are there |
| memory | about 110 MB for a loaded writer (Node: 47 MB at start, 170 MB writing) |
| writing on the GPU, eight tries (default) | about 0.6 to 0.9 s a word |
| writing on the CPU, eight tries | 1 to 3 s a word on one core |
| writing, `tries: 1` | about half that (one attempt per word, no best-of-eight) |
| Swift (native, every core) | under a second a word |

Measured on a server CPU in Node, and in Chrome on an Apple-silicon laptop for the browser and the GPU. A word is written whole before anything is drawn, so for
a long text write it a line at a time and start animating the first line while the next is written.

The weights file is just over jsDelivr's 20 MB limit for one file, so loading from jsDelivr does not work; serve the
package's files yourself or from a CDN without that limit.

## Swift

```swift
.package(url: "https://github.com/vijayksingh/lekhak-gpt", from: "0.1.0")
```

```swift
import LekhakGPT

let writer = try Writer()                              // loads the model the package ships
let font = try Font(data: fontData)
let page = try await writer.write("Hello there", font: font, options: WriteOptions(size: 96))
for stroke in page.strokes { /* stroke.points, stroke.widths, stroke.times */ }
```

## Options

| | default | |
|---|---|---|
| `size` | 64 | page units to the em |
| `hand` | `natural` | `exact` follows the font as written; `natural` lets each word vary a little (baseline, slant, size); `loose` more so |
| `tries` | 8 | paths written for each word, the best kept; `1` is faster, more tries write better |
| `repair` | `true` | after writing, add any ink the model missed, without lifting the pen inside connected ink |
| `lineHeight` | 1.6 | distance between baselines, in ems; lines split at `\n` |
| `seed` | 0 | another seed writes the same text another way |

A page has `width`, `height`, `duration` (ms), `xHeight`, `strokes` in writing order, and `words` (each word's text,
line and position, and whether it was written). Each stroke has `points` ([x, y], y down), `widths`, `times` (ms
from the start) and `word`.

## Limits

- Latin script. Other scripts and most symbols are not written well, or not at all.
- Joined (cursive) fonts are harder than print ones: thin joins and tails are sometimes left out.
- Each word is written on its own; spacing between letters and words comes from the font.
- The web version runs on one core, on the CPU.
- No word wrapping: lines break only at `\n`.

The model card, `MODEL_CARD.md`, says more about each of these.

## Building from source

You need Rust (the version in `core/rust-toolchain.toml`), and for each package:

```sh
rustup target add wasm32-unknown-unknown
scripts/build-npm.sh              # npm/dist and npm/model, then: cd npm && npm pack
```

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin aarch64-apple-ios aarch64-apple-ios-sim
scripts/build-xcframework.sh      # LekhakGPTCore.xcframework (needs Xcode), then: swift test
SLICES=mac scripts/build-xcframework.sh   # macOS only, enough for swift test
```

The examples: `node examples/node/write.mjs "Hello there"` writes `examples/node/hello.svg`; for `examples/browser`, serve the
repository's folder (`python3 -m http.server`) and open `/examples/browser/`.

## Licence

The code is MIT (`LICENSE`). The model's terms are in `LICENSE-MODEL.md`, and what it was trained on is in
`MODEL_CARD.md`. The fonts in `fonts/` are under the SIL Open Font License. Credits are in `NOTICE.md`.
