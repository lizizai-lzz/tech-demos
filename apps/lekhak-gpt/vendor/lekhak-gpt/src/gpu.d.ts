// The GPU driver (gpu.js, plain JavaScript beside index.js in dist/): the model's steps as WebGPU compute shaders.
// Imported statically, not on demand, so that bundlers building a Worker need no code-splitting.
export function loadGpuEngine(files: { meta: Uint8Array; weights: Uint8Array; slots?: number; half?: boolean }): Promise<unknown>;
