/** 默认文生图：Bonsai Image（Apache 2.0，约 3.9 GB） */
export const BONSAI_MODEL_ID = 'prism-ml/bonsai-image-ternary-4B-mlx-2bit' as const

/** 超分：Kandinsky ImageSR 2.0（MIT，约 4.4 GB） */
export const KANDINSKY_SR_MODEL_ID = 'kandinskylab/Kandinsky-ImageSR-2.0-GGUF' as const

export const SIZE_PRESETS = [512, 768, 1024] as const
export type SizePreset = (typeof SIZE_PRESETS)[number]

export const DEFAULT_STEPS = 4
export const MIN_STEPS = 1
export const MAX_STEPS = 20

export const EXAMPLE_PROMPTS = [
  'An icy Bonsai tree in a rainy forest with snowy mountains in the background, photo realistic',
  'A quiet street in Kyoto in autumn, red maple leaves, wooden houses, soft evening light, film photo',
  'A lighthouse on a cliff at dusk, oil painting, dramatic clouds',
  'Steampunk airship floating above Victorian London at golden hour, detailed illustration',
] as const