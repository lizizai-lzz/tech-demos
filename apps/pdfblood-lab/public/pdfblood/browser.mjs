// Made by scripts/wasm_files.py from the files of ../lib.
import make from './core.mjs'

export const {
  open, read, merge, rotate, selectPages, split, extractImages, readForm, fillForm, fromHtml, findProgram, setConcurrency,
  PdfbloodError, PasswordError, UsageError, OutputExistsError, PartialError
} = make({ pages: 92, most: 1073741824, compile: async () => {
  const response = await fetch(new URL('./pdfblood.wasm', import.meta.url))
  if (!response.ok) throw new Error(`${response.url} gives ${response.status}`)
  // what some servers give for everything that they do not have
  if (response.headers.get('content-type')?.startsWith('text/html')) throw new Error(`${response.url} is a page: the module has to lie beside the bundle`)
  // a server that does not know the kind of the file
  return response.headers.get('content-type')?.startsWith('application/wasm') ? await WebAssembly.compileStreaming(response) : await WebAssembly.compile(await response.arrayBuffer())
} })
