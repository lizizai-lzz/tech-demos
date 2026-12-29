# Model card: rem2

The model inside LekhakGPT. Given a picture of a word set in a font, it writes the pen path a hand would take to
write that word: where the pen goes down, which way it moves, where it lifts.

## Architecture

- A transformer of about 10 million weights: an encoder that reads the word's ink once (two planes, the ink still to
  write and the ink already written) and a decoder of 6 layers, 8 heads, width 256, that writes the path as tokens.
- The path is a walk on a 2 px grid in eight directions, with pen down and pen up; frequent runs of moves are merged
  into 2,061 tokens by byte-pair encoding (an idea from PenGPT, see `NOTICE.md`).
- After each move the decoder is told which ink it has covered. When a pass leaves ink unwritten, the word is read
  again with only that ink to write, up to three passes.
- Stored as 16-bit floats in `model-f16.safetensors` (20.1 MB), with its shape and token table in `meta.json`. It runs
  on the CPU in Rust, natively and as WebAssembly.
- SHA-256 of `model-f16.safetensors`: `1e70d03cdd3fe045f9f42d47c7ff717ae42c4d835d630f71e6a4f861ffaf04d9`

## Intended use

Animating text as if written by hand: titles, notes, video, teaching how letters are written. It follows the font you
give it. It does not invent a handwriting of its own and does not imitate a person's hand.

## Training data

- Pictures of words set in open-licensed fonts (mostly from Google Fonts, under the SIL Open Font License), with
  stroke-order labels made by Tegaki, then cleaned and checked.
- Words written by PenGPT's handwriting model, rendered and used as extra examples of handwritten ink. PenGPT's model
  was trained on words traced from scanned handwriting; check PenGPT's own terms if that matters for your use.
- A small share (about 1%) of words the author wrote with a stylus, tracing over font letters.

None of the training data ships with LekhakGPT.

## Evaluation

On 1,296 words in 48 handwriting fonts that were never in its training data (copybook hands, 24 print and 24 joined),
written with one try and without the repair step, an automated judge passed 56% as written in a correct, whole way:
66% of the print hands and 46% of the joined ones. The packages write eight tries a word by default, keep the best
and repair it; that setting was not measured on these fonts.

## Known limits

- Joined (cursive) hands are harder than print: thin joins and tails get left out, and the pen sometimes goes back
  over a stroke it already wrote (t-bars, the middle of an 8).
- Long words come out worse than short ones.
- Latin script only. Other scripts, emoji and symbols beyond the basic set are not written well, or not at all.
- Very decorative fonts (heavy shadows, outlines, hatching) confuse it.
- Every word is written on its own; letter spacing and joins between words come from the font, not the model.
