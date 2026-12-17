# Notices

LekhakGPT builds on other people's work. Thank you to them.

## PenGPT

Sam Greydanus, PenGPT, https://github.com/greydanus/pengpt (Apache License 2.0).

LekhakGPT's pen model takes these ideas from PenGPT: the pen as a walk on a grid (eight directions, pen down and pen
up), those moves merged into tokens by byte-pair encoding, and a small transformer that writes the tokens. Some of the
words LekhakGPT's model was trained on were written by PenGPT's handwriting model (see `MODEL_CARD.md`).

Two parts are derived from PenGPT and are used under the Apache License 2.0 (the full text is in
`licenses/Apache-2.0.txt`):

- the token table in `meta.json` (`exp`), PenGPT's byte-pair merges of pen moves;
- the path smoothing in `core/src/fit.rs` (`smooth`), ported from PenGPT's decoder from Python to Rust.

## Tegaki

Gokhan Kurt, Tegaki, https://github.com/gkurt/tegaki (MIT License, Copyright (c) 2026 Gokhan Kurt).

Tegaki's stroke animations of open fonts were the first stroke-order labels LekhakGPT's model learned from. No Tegaki
code is included here.

## Fonts

`fonts/` and the Swift test's fixtures hold Dancing Script (Copyright 2016 The Dancing Script Project Authors) and
Caveat (Copyright 2014 The Caveat Project Authors), each under the SIL Open Font License 1.1 in the `OFL.txt` beside
it. The model was trained on pictures of letters drawn from open fonts; the packages ship no font.

## Rust crates

The core uses these crates, each under its own licence (MIT, Apache-2.0 or both): `serde`, `serde_json`, `libm`,
`matrixmultiply`, `rustybuzz` and `rayon`, and what they depend on, listed in `core/Cargo.lock`.
