// Made by scripts/wasm_files.py from the files of ../lib.
const files = {
  'messages.js' (module, require) {
// What the program says on standard error, as errors and messages; and its names in JSON as JavaScript writes them.
'use strict'

class PdfbloodError extends Error {
  /** @param {string} message @param {ErrorCode} [code] @param {number | null} [page] @param {{ cause?: unknown }} [options] */
  constructor (message, code = 'internal_error', page = null, options) {
    super(page === null ? message : `page ${page}: ${message}`, options)
    this.code = code
    this.page = page
  }
}

class PasswordError extends PdfbloodError {}
class UsageError extends PdfbloodError {}
class OutputExistsError extends PdfbloodError {}

class PartialError extends PdfbloodError {
  /** @param {import('./index').Message[]} messages */
  constructor (messages) {
    super(messages.map((m) => m.text).join('; '), messages[0]?.code ?? 'partial')
    this.messages = messages
  }
}

// on the prototype, as those of the language are: a name among the fields would be printed twice
for (const [name, type] of Object.entries({ PdfbloodError, PasswordError, UsageError, OutputExistsError, PartialError })) {
  Object.defineProperty(type.prototype, 'name', { value: name, configurable: true, writable: true })
}

// the program writes one line for each, and nothing from a file can start one
const LINE = /^pdfblood: (error|warning|note)(?:\[([a-z0-9_]+)\])?: (.*)$/
const ABOUT_PAGES = /^pages? [0-9][^:]*: /

/** @typedef {import('./index').ErrorCode} ErrorCode */
/** @typedef {{ kind: string, code: ErrorCode | null, text: string }} Said one line of the program */

// options of the command, as they are called here; what stands in quotes comes from a file
const OPTION = /"[^"]*"|(?<![^ (])--(crop|max-memory|max-bytes|find|pages|by|keep|drop|every|ranges|bookmarks|links|min-size|font|flatten|paper|margin|base|allow|force)(?![\w-])/g

/** @param {string} text */
const inOurWords = (text) => text.replace('pdfblood form FILE lists them', 'readForm lists them').replace('--allow DIR lets', '`allow` lets').replace(OPTION, (all, name) => name === undefined ? all : name === 'force' ? 'overwrite: true' : camel(name))

/** @param {string} name */
const camel = (name) => name.replace(/[-_]([a-z])/g, (_, letter) => letter.toUpperCase())

/** @param {string} errors @returns {Said[]} */
function parse (errors) {
  const found = []
  if (errors.length > 0) {
    for (const line of errors.split(/\r?\n/)) {
      const match = LINE.exec(line)
      if (match) found.push({ kind: /** @type {string} */ (match[1]), code: /** @type {ErrorCode | undefined} */ (match[2]) ?? null, text: inOurWords(/** @type {string} */ (match[3])) })
    }
  }
  return found
}

/** @param {{ text: string }} said */
const isAboutPages = (said) => ABOUT_PAGES.test(said.text)

/** @param {ErrorCode} code @param {string} text @param {number | null} [page] */
function errorOf (code, text, page = null) {
  if (code === 'encrypted') {
    text = text.replace('the document needs a password (set PDFBLOOD_PASSWORD)', 'the document needs a password')
      .replace('the password in PDFBLOOD_PASSWORD does not open the document', 'the password does not open the document')
    return new PasswordError(text, code, page)
  }
  text = inOurWords(text)
  if (code === 'output_exists') return new OutputExistsError(text, code, page)
  if (code === 'usage' || code === 'bad_page_range' || code === 'bad_crop' || code === 'bad_value') return new UsageError(text, code, page)
  return new PdfbloodError(text, code, page)
}

/** One error for a run that gave nothing, with all its reasons, such as each value of a form that was not accepted.
 * @param {Said[]} said @param {number | null} status @param {string | null} signal */
function errorOfAll (said, status, signal) {
  const errors = said.filter((m) => m.kind === 'error')
  if (errors[0]) return errorOf(errors[0].code ?? 'internal_error', errors.map((m) => m.text).join('; '))
  return new PdfbloodError(`pdfblood ended with ${signal ? `signal ${signal}` : `status ${status}`} and did not say why`)
}

/** What is not whole, or no JSON at all, is a fault of the program and never a result. @param {string} text @returns {any} */
function jsonOf (text) {
  try {
    return JSON.parse(text)
  } catch (cause) {
    throw new PdfbloodError('what pdfblood gave is not whole', 'internal_error', null, { cause })
  }
}

/** `has_text` is `hasText` here. All keys come from the program, none from a file.
 * @param {any} value @returns {any} */
function camelled (value) {
  if (Array.isArray(value)) return value.map(camelled)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([name, one]) => [camel(name), camelled(one)]))
}

/** @param {string} text */
const fromJson = (text) => camelled(jsonOf(text))

/** `512M` as a number of bytes; null for what the command refuses, or takes for no limit. @param {string | number | undefined} text */
function sizeOf (text) {
  const match = /^([0-9]{1,13})([kKmMgG]?)$/.exec(String(text ?? ''))
  if (match === null) return null
  const size = Number(match[1]) * ({ k: 1024, m: 1 << 20, g: 1 << 30 }[(match[2] ?? '').toLowerCase()] ?? 1)
  return size === 0 ? null : size
}

/** Each thing once. `lost` is the kind of line that says that something is missing; and when the status says so and no line does, that is said.
 * @param {Said[]} said @param {number | null} status @param {string} [lost] @returns {import('./index').Message[]} */
function messagesOf (said, status, lost = 'error') {
  const seen = new Map()
  for (const { kind, code, text } of said) seen.set(`${kind} ${text}`, { partial: kind === 'error' || kind === lost, code, text })
  const all = [...seen.values()]
  if (status === 6 && !all.some((m) => m.partial)) all.push({ partial: true, code: null, text: 'something is missing, and pdfblood did not say what' })
  return all
}

/** Bytes that a caller gives, where they are; null for anything else. Also those of another realm, as in tests that run in a sandbox.
 * @param {unknown} source @returns {Uint8Array | null} */
function viewOf (source) {
  if (ArrayBuffer.isView(source)) return new Uint8Array(source.buffer, source.byteOffset, source.byteLength)
  if (Object.prototype.toString.call(source) === '[object ArrayBuffer]') return new Uint8Array(/** @type {ArrayBuffer} */ (source))
  return null
}

module.exports = { PdfbloodError, PasswordError, UsageError, OutputExistsError, PartialError, parse, isAboutPages, errorOf, errorOfAll, messagesOf, jsonOf, camelled, fromJson, sizeOf, viewOf }

  },
  'scripts.js' (module, require) {
// Whether a page of HTML waits for its scripts to put something into it. They do not run, so its PDF would be blank.
'use strict'

/** So much text is what stands there until the scripts have run, such as "Loading, please wait...". */
const LITTLE = 40
/** A page that has more tags than this before that much text holds something, if only boxes. */
const MOST_TAGS = 5000

/** What is not seen, or is there for those without scripts: `<noscript>` often only says that they are needed. */
const UNSEEN = new Set(['script', 'style', 'template', 'noscript', 'title', 'textarea'])
const PICTURE = new Set(['img', 'svg', 'picture', 'object', 'embed', 'math', 'hr', 'meter', 'progress'])
const NAME = /^[a-z][a-z0-9-]*/

/** Where the element ends that begins before `from`, or -1. @param {string} html @param {string} name @param {number} from */
function closing (html, name, from) {
  for (let at = html.indexOf('</', from); at >= 0; at = html.indexOf('</', at + 2)) {
    if (html.slice(at + 2, at + 2 + name.length).toLowerCase() === name) return html.indexOf('>', at)
  }
  return -1
}

// Small letters are made of short pieces only. A copy of the whole page in small letters, made once before the loop, is made again
// in every round by the optimizer of Node.js 18 to 22: that took minutes for a page of a megabyte.
/** Goes over the page once, and only until it has seen enough. @param {string} html */
function waitsForScripts (html) {
  let scripts = false
  let seen = 0
  let at = 0
  for (let tags = 0; at < html.length; tags++) {
    if (tags === MOST_TAGS) return false
    const open = html.indexOf('<', at)
    const text = html.slice(at, open < 0 ? undefined : Math.min(open, at + 10 * LITTLE)).replace(/&nbsp;|\s+/g, '')
    seen += text.length
    if (seen >= LITTLE) return false
    if (open < 0) break
    if (html.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open + 4)
      if (end < 0) break
      at = end + 3
      continue
    }
    const name = NAME.exec(html.slice(open + 1, open + 20).toLowerCase())?.[0] ?? ''
    if (PICTURE.has(name)) return false
    let end = html.indexOf('>', open)
    if (end < 0) break
    if (UNSEEN.has(name)) {
      // data, such as that for search engines, is no program
      if (name === 'script' && !/\stype\s*=\s*["']?(?!module|text\/javascript|application\/javascript)[a-z]/.test(html.slice(open, Math.min(end, open + 2000)).toLowerCase())) scripts = true
      end = closing(html, name, end)
      if (end < 0) break
    }
    at = end + 1
  }
  return scripts
}

module.exports = { waitsForScripts }

  },
  'document.js' (module, require) {
// An open PDF and its pages.
'use strict'
const { PdfbloodError, PasswordError, UsageError, isAboutPages, errorOf, errorOfAll, messagesOf, jsonOf, camelled, fromJson, viewOf } = require('./messages.js')

/** @typedef {import('./index').Message} Message */
/** @typedef {import('./index').Box} Box */
/** @typedef {import('./index').Page} PageShape */
/** @typedef {import('./index').PDF} PDFShape */
/** @typedef {InstanceType<ReturnType<typeof import('./run.js')>['Run']>} Run */
/** @typedef {{ page: number | null, result: any, error: import('./index').Problem | null, continues_page?: number }} Line */

// A program that reads on ahead of the caller is stopped by its full pipe after some pages, and holds some 10 MB. Text,
// tables, words and one more side by side are usual; more are not worth keeping.
const MOST_STREAMS = 4
const MOST_KEPT = 16
// Windows allows 32767 characters for all arguments, and a range takes at most 16: two numbers up to 2000000 and two marks.
const MOST_RANGES = 1500

// Node.js 18 has it from 18.18 on
/** @type {typeof Symbol.asyncDispose} */
const asyncDispose = Symbol.asyncDispose ?? Symbol.for('nodejs.asyncDispose')

/** What the program gave for one page. `afterPrevious`: the page before was read in the same run, so that a table that goes on
 * from there was noticed; `trouble`: what was missing from that page.
 * @typedef {{ number: number, line: string, value: Line | null, afterPrevious: boolean, problems: Message[], trouble: Message[] }} Entry */

/** The program going through pages in order. @typedef {{ run: Run, pending: number[], at: number, before: number, trouble: Message[] }} Stream */

/** The last page asked for with one command and its options, and the program that reads on from there.
 * @typedef {{ last: number, entry: Entry | null, stream: Stream | null, asked: number, turn: Promise<unknown> }} Slot */

/** `1-3,7` and how many numbers it holds: all of them, or as many as fit in one argument.
 * @param {Iterable<number>} numbers */
function specOf (numbers) {
  /** @type {[number, number][]} */
  const ranges = []
  let count = 0
  let last
  for (const n of numbers) {
    if (last && last[1] === n - 1) last[1] = n
    else if (ranges.length === MOST_RANGES) break
    else {
      last = /** @type {[number, number]} */ ([n, n])
      ranges.push(last)
    }
    count++
  }
  return { spec: ranges.map(([a, b]) => a === b ? `${a}` : `${a}-${b}`).join(','), count }
}

/** @param {import('./index').PageSpec} pages */
function pagesOf (pages) {
  if (typeof pages === 'string') return pages
  const numbers = typeof pages === 'number' ? [pages] : [...pages]
  if (numbers.length === 0) throw new UsageError('pages takes the numbers of one or more pages, from 1', 'bad_page_range')
  const { spec, count } = specOf(numbers)
  if (count !== numbers.length) throw new UsageError(`more than ${MOST_RANGES} separate ranges of pages in one call`, 'bad_page_range')
  return spec
}

/** `{ xTolerance: 3 }` as `--set x_tolerance=3`. @param {object | undefined} settings */
function settingsOf (settings) {
  const out = []
  for (const [name, value] of Object.entries(settings ?? {})) {
    if (value !== undefined && value !== null) out.push('--set', `${name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)}=${value}`)
  }
  return out
}

/** The options of Markdown. @param {import('./index').MarkdownOptions} [options] */
function markdownOf ({ links, ...settings } = {}) {
  return ['markdown', ...(links === undefined ? [] : ['--links', links]), ...settingsOf(settings)]
}

/** @param {ReturnType<typeof import('./run.js')>} runs */
module.exports = (runs) => {
  const { Run, onAbort, take, readSource, sameFile, memory, tell, textOf, atOnce } = runs

  /** Runs the program on one file, and keeps what is needed to do that seldom. */
  class File {
    /** @param {import('./core').Read} source @param {import('./index').OpenOptions} options */
    constructor (source, options) {
      this.source = source
      this.options = options
      this.args = [...(options.compat === undefined ? [] : ['--compat', options.compat]), ...memory(options)]
      /** @type {number[] | null} the pages that were asked for; null for all of them */
      this.numbers = null
      this.count = 0
      this.closed = false
      /** how many go through the pages in order right now */
      this.going = 0
      /** @type {Message[]} */
      this.messages = []
      this.known = new Set()
      /** @type {Map<string, Slot>} the last used at the end */
      this.slots = new Map()
      /** @type {Set<Run>} */
      this.live = new Set()
      /** @type {import('./core').Owner} */
      this.owner = { waiting: new Set() }
      const { live } = this
      // these must not know this object: it could never be forgotten
      const stop = () => { for (const run of live) run.stop() }
      this.forget = onAbort(options.signal, stop)
      forgotten.register(this, { stop, forget: this.forget }, this)
    }

    check () {
      this.options.signal?.throwIfAborted()
      if (this.closed) throw new PdfbloodError('the PDF is closed', 'closed')
    }

    /** What to throw when something went wrong: that the caller gave up explains the rest, or that there is another file now. @param {unknown} error */
    async why (error) {
      if (this.options.signal?.aborted) return this.options.signal.reason
      if (this.closed) return new PdfbloodError('the PDF was closed', 'closed')
      return await sameFile(this.source).then(() => error, (changed) => changed)
    }

    /** @param {string[]} command */
    async start (command) {
      this.check()
      const release = await take(this.options.signal, this.owner)
      try {
        this.check()
      } catch (error) {
        release()
        throw error
      }
      return new Run([...command, ...this.args, '--', this.source.path ?? '-'], {
        input: this.source.data, password: this.options.password, most: this.options.maxMemory, release, owner: this.owner, among: this.live
      })
    }

    /** Passes on what is new; but with `strict` nobody gets what is not whole, however often it is asked for.
     * @param {Message[]} messages */
    tell (messages) {
      const fresh = messages.filter((message) => {
        const key = `${message.partial} ${message.text}`
        if (this.known.has(key)) return false
        this.known.add(key)
        this.messages.push(message)
        return true
      })
      tell(fresh, messages, this.options)
    }

    /** The output for the pages of this file in one piece. @param {string[]} command */
    async whole (command) {
      try {
        const run = await this.start(command)
        const { out, said, status, signal } = await run.finish()
        // 6: something is missing, and the messages say what. Every command writes something, if only a line end
        if ((status !== 0 && status !== 6) || out.length === 0) throw errorOfAll(said, status, signal)
        await sameFile(this.source)
        const text = textOf(out)
        // who has given up meanwhile gets the same answer as a moment earlier
        this.check()
        this.tell(messagesOf(said, status))
        return text
      } catch (error) {
        throw await this.why(error)
      }
    }

    /** What the program gave for one page. With `afterPrevious`, by one that knows how the page before ended.
     * @param {string[]} command @param {number} number @returns {Promise<Line>} */
    async page (command, number, afterPrevious = false) {
      this.check()
      const key = command.join('\0')
      const slot = this.slots.get(key) ?? { last: 0, entry: null, stream: null, asked: 0, turn: Promise.resolve() }
      this.slots.delete(key)
      this.slots.set(key, slot)
      slot.asked++
      // one after another, in the order they were asked for
      const mine = slot.turn.then(async () => {
        const { entry } = slot
        if (entry !== null && entry.number === number && (entry.afterPrevious || !afterPrevious)) return entry
        try {
          slot.entry = await this.read(slot, command, number, afterPrevious)
          slot.last = number
          this.check()
          return slot.entry
        } catch (error) {
          await this.drop(slot)
          throw await this.why(error)
        }
      }).finally(() => {
        slot.asked--
        this.trim()
      })
      slot.turn = mine.catch(() => {})
      const entry = await mine
      this.tell(afterPrevious ? [...entry.trouble, ...entry.problems] : entry.problems)
      // a new one each time: callers may change what they get
      const value = entry.value ?? JSON.parse(entry.line)
      entry.value = null
      return value
    }

    /** @param {Slot} slot @param {string[]} command @param {number} number @param {boolean} afterPrevious @returns {Promise<Entry>} */
    async read (slot, command, number, afterPrevious) {
      // again when the program has given way to others: each time it gives at least the page that it was asked for
      for (;;) {
        this.check()
        let { stream } = slot
        let back = false
        if (stream === null || stream.pending[stream.at] !== number || (afterPrevious && stream.before !== number - 1)) {
          await this.drop(slot)
          // One page is read by itself. Whoever asks for the next one too gets a program that reads on; so does everyone
          // for Markdown, which looks over the whole file for its headings before the first page.
          const on = command[0] === 'markdown' || this.going > 0 || slot.asked > 1 || (slot.last > 0 && this.follows(slot.last, number))
          // a table that goes on from the page before is only noticed by who has read that one
          back = number > 1 && (afterPrevious || (command[0] === 'tables' && on && this.follows(number - 1, number)))
          stream = slot.stream = await this.stream(command, number, on, back)
        }
        const { run } = stream
        run.ask(true)
        try {
          // what is wrong with that page was said when it was asked for, or will be
          if (back) await this.next(slot, stream)
          const entry = await this.next(slot, stream)
          if (entry !== null) return entry
        } finally {
          run.ask(false)
        }
      }
    }

    /** Starts the program on a page and, with `on`, those after it; with `back` also on the one before.
     * @param {string[]} command @param {number} number @param {boolean} on @param {boolean} back @returns {Promise<Stream>} */
    async stream (command, number, on, back) {
      /** @type {number[]} */
      const wanted = back ? [number - 1] : []
      if (on) {
        // Markdown looks over the whole file each time, so it is not asked for in parts
        const most = command[0] === 'markdown' ? Infinity : wanted.length + atOnce
        for (const n of this.from(number)) {
          if (wanted.length === most) break
          wanted.push(n)
        }
      } else wanted.push(number)
      const { spec, count } = specOf(wanted)
      wanted.length = count
      const [name, ...options] = /** @type {[string, ...string[]]} */ (command)
      return { run: await this.start([name, '--jsonl', ...options, '--pages', spec]), pending: wanted, at: 0, before: 0, trouble: [] }
    }

    /** The next page of a program; null when it had to give way before that. @param {Slot} slot @param {Stream} stream @returns {Promise<Entry | null>} */
    async next (slot, stream) {
      const { run } = stream
      const number = /** @type {number} */ (stream.pending[stream.at])
      const last = stream.at === stream.pending.length - 1
      const line = await run.line()
      // with the last page comes what there is to say about the file, and that was not said
      if (run.gaveWay && (line === null || last)) {
        slot.stream = null
        return null
      }
      /** @type {Line | null} */
      const value = line === null ? null : jsonOf(line)
      if (line === null || value === null || value.page !== number) {
        slot.stream = null
        const { said, status, signal } = await run.finish()
        throw value?.error ? errorOf(value.error.code, value.error.message) : errorOfAll(said, status, signal)
      }
      if (stream.at === 0) await sameFile(this.source)
      /** @type {Message[]} */
      const problems = []
      const problem = value.error && { partial: true, code: value.error.code, text: `page ${number}: ${value.error.message}` }
      // without a result there is an error to say it
      if (problem && value.result !== null) problems.push(problem)
      const entry = { number, line, value, afterPrevious: number === 1 || stream.before === number - 1, problems, trouble: stream.trouble }
      stream.before = number
      stream.trouble = problem ? [problem] : []
      stream.at++
      if (last) {
        slot.stream = null
        const { said, status, signal } = await run.finish()
        if (status !== 0 && status !== 6 && value.result !== null) throw errorOfAll(said, status, signal)
        // the troubles of single pages came with their lines
        problems.push(...messagesOf(said, status).filter((m) => !m.partial || !isAboutPages(m)))
      }
      return entry
    }

    /** Where a number stands among the pages that were asked for, or where it would. @param {number} number */
    place (number) {
      if (this.numbers === null) return number - 1
      let low = 0
      let high = this.numbers.length
      while (low < high) {
        const middle = (low + high) >> 1
        if (/** @type {number} */ (this.numbers[middle]) < number) low = middle + 1
        else high = middle
      }
      return low
    }

    /** The number at a place. @param {number} index @returns {number | undefined} */
    at (index) {
      if (this.numbers !== null) return this.numbers[index]
      return index >= 0 && index < this.count ? index + 1 : undefined
    }

    get length () {
      return this.numbers?.length ?? this.count
    }

    /** Whether `b` comes right after `a` among the pages. @param {number} a @param {number} b */
    follows (a, b) {
      const index = this.place(a)
      return this.at(index) === a && this.at(index + 1) === b
    }

    /** @param {number} number */
    * from (number) {
      for (let i = this.place(number); i < this.length; i++) yield /** @type {number} */ (this.at(i))
    }

    /** @param {Slot} slot */
    async drop (slot) {
      if (slot.stream === null) return
      const { run } = slot.stream
      slot.stream = null
      await run.stop()
    }

    /** Lets go of what is not in use. */
    trim () {
      let reading = 0
      for (const slot of this.slots.values()) if (slot.stream !== null) reading++
      for (const [key, slot] of this.slots) {
        if (reading <= MOST_STREAMS && this.slots.size <= MOST_KEPT) return
        if (slot.asked > 0) continue
        if (slot.stream !== null) {
          this.drop(slot)
          reading--
        }
        if (this.slots.size > MOST_KEPT) this.slots.delete(key)
      }
    }

    /** Stops what reads ahead. */
    async rest () {
      await Promise.all([...this.slots.values()].map((slot) => slot.asked > 0 ? undefined : this.drop(slot)))
    }

    async close () {
      this.closed = true
      forgotten.unregister(this)
      this.forget()
      for (const one of [...this.owner.waiting]) one.fail(new PdfbloodError('the PDF was closed', 'closed'))
      await Promise.all([...this.live].map((run) => run.stop()))
      this.slots.clear()
      this.source = { path: null, data: new Uint8Array(0), mark: null }
    }
  }

  /** @type {FinalizationRegistry<{ stop: () => void, forget: () => void }>} for those that nobody closed */
  const forgotten = new FinalizationRegistry(({ stop, forget }) => {
    forget()
    stop()
  })

  /** @implements {PageShape} */
  class Page {
    /** @type {File} */
    #file
    /** @type {Box | null} */
    #box

    /** @param {File} file @param {number} number @param {Box | null} box */
    constructor (file, number, box) {
      this.#file = file
      this.#box = box
      this.pageNumber = number
    }

    /** @param {string[]} command */
    async #get (...command) {
      return this.#result(await this.#file.page(this.#box === null ? command : [...command, '--crop', String(this.#box)], this.pageNumber))
    }

    /** @param {Line} line */
    #result (line) {
      if (line.result === null) throw errorOf(line.error?.code ?? 'internal_error', line.error?.message ?? 'nothing was read', this.pageNumber)
      return line.result
    }

    /** @param {Box} box */
    crop (box) {
      const [x0, top, x1, bottom] = box
      if (![x0, top, x1, bottom].every(Number.isFinite) || x0 >= x1 || top >= bottom) throw new UsageError('a box is [x0, top, x1, bottom], from its left upper corner to its right lower one', 'bad_crop')
      return new Page(this.#file, this.pageNumber, [x0, top, x1, bottom])
    }

    async size () {
      const { width, height, rotation } = this.#result(await this.#file.page(['info'], this.pageNumber))
      const box = this.#box
      return box === null ? { width, height, rotation } : { width: box[2] - box[0], height: box[3] - box[1], rotation }
    }

    /** @param {import('./index').TextOptions} [options] */
    async extractText ({ layout, ...settings } = {}) {
      return await this.#get('text', ...(layout ? ['--layout'] : []), ...settingsOf(settings))
    }

    /** @param {import('./index').WordOptions} [options] */
    async extractWords (options) {
      return await this.#get('words', ...settingsOf(options))
    }

    async extractChars () {
      return await this.#get('chars')
    }

    /** @param {import('./index').TableSettings} [settings] @returns {Promise<import('./index').Table[]>} */
    async extractTables (settings) {
      return await this.#get('tables', ...settingsOf(settings))
    }

    /** @param {import('./index').TableSettings} [settings] */
    async extractTable (settings) {
      let best = null
      let most = -1
      for (const table of await this.extractTables(settings)) {
        const cells = table.reduce((sum, row) => sum + row.filter((cell) => cell !== null).length, 0)
        if (cells > most) [best, most] = [table, cells]
      }
      return best
    }

    async continuesPage () {
      const line = await this.#file.page(['tables'], this.pageNumber, true)
      // when its tables cannot be read, nobody knows
      this.#result(line)
      return line.continues_page ?? null
    }

    /** @param {import('./index').MarkdownOptions} [options] */
    async extractMarkdown (options) {
      return await this.#get(...markdownOf(options))
    }

    /** @returns {Promise<import('./index').Link[]>} */
    async links () {
      return camelled(await this.#get('links'))
    }

    /** @param {{ look?: boolean | undefined }} [options] */
    async inspect ({ look = false } = {}) {
      const line = await this.#file.page(look ? ['inspect', '--look'] : ['inspect'], this.pageNumber)
      return camelled({ page: this.pageNumber, ...this.#result(line), ...(line.error ? { error: line.error } : {}) })
    }
  }

  /** @implements {PDFShape} */
  class PDF {
    /** @type {File} */
    #file
    /** @type {Page[] | null} */
    #pages = null

    /** @param {File} file @param {boolean} encrypted */
    constructor (file, encrypted) {
      this.#file = file
      this.pageCount = file.count
      this.encrypted = encrypted
    }

    get pages () {
      this.#pages ??= Array.from({ length: this.#file.length }, (_, i) => this.#at(i))
      return this.#pages
    }

    /** @param {number} index */
    #at (index) {
      return new Page(this.#file, /** @type {number} */ (this.#file.at(index)), null)
    }

    /** @param {number} number */
    page (number) {
      const file = this.#file
      if (!Number.isInteger(number) || file.at(file.place(number)) !== number) throw new UsageError(`there is no page ${number}: ${file.numbers === null ? `the document has ${file.count} pages` : 'it is not one of those the PDF was opened with'}`, 'bad_page_range')
      return new Page(file, number, null)
    }

    async * [Symbol.asyncIterator] () {
      const file = this.#file
      file.going++
      try {
        for (let i = 0; i < file.length; i++) {
          file.check()
          yield this.#at(i)
        }
      } finally {
        // also when the caller leaves the loop halfway
        if (--file.going === 0) await file.rest()
      }
    }

    get messages () {
      return [...this.#file.messages]
    }

    /** @param {string[]} command */
    async #command (...command) {
      const file = this.#file
      if (file.numbers !== null) command.push('--pages', pagesOf(file.numbers))
      return await file.whole(command)
    }

    async info () {
      return fromJson(await this.#command('info', '--json'))
    }

    /** @param {{ look?: boolean | undefined }} [options] */
    async inspect ({ look = false } = {}) {
      return fromJson(await this.#command('inspect', '--json', ...(look ? ['--look'] : [])))
    }

    /** @param {import('./index').MarkdownOptions} [options] */
    async extractMarkdown (options) {
      return await this.#command(...markdownOf(options))
    }

    async links () {
      return fromJson(await this.#command('links', '--json'))
    }

    async close () {
      await this.#file.close()
    }

    async [asyncDispose] () {
      await this.close()
    }
  }

  /** @param {import('./index').Source} source @param {import('./index').OpenOptions} [options] */
  async function open (source, options = {}) {
    options = { ...options }
    options.signal?.throwIfAborted()
    // A copy, for these bytes are read again with every run of the program, and the caller may have other plans for the memory: as soon as
    // the call returns, so nothing may wait before this
    const view = viewOf(source)
    if (view !== null) source = new Uint8Array(view)
    /** @type {number[] | null} */
    let wanted = null
    if (options.pages !== undefined) {
      wanted = [...new Set(options.pages)].sort((a, b) => a - b)
      if (wanted.length === 0 || !wanted.every((n) => Number.isInteger(n) && n > 0)) throw new UsageError('pages takes the numbers of one or more pages, from 1', 'bad_page_range')
    }
    const file = new File(await readSource(source, options), options)
    try {
      const first = wanted?.[0] ?? 1
      const info = jsonOf(await file.whole(['info', '--json', '--pages', String(first)]))
      if (info.page_count === null) {
        // `info` only says that it is encrypted; the others say why they cannot open it
        await file.page(['text'], first)
        throw new PasswordError('the document cannot be opened', 'encrypted')
      }
      if (info.pages.length === 0) throw info.error ? errorOf(info.error.code, info.error.message) : new PdfbloodError('no page could be read')
      const last = wanted?.at(-1) ?? 1
      if (last > info.page_count) throw new UsageError(`there is no page ${last}: the document has ${info.page_count} pages`, 'bad_page_range')
      file.count = info.page_count
      file.numbers = wanted
      // the first page is known now
      const { page, error = null, ...result } = info.pages[0]
      const line = JSON.stringify({ page, result: Object.keys(result).length > 0 ? result : null, error })
      file.slots.set('info', { last: first, entry: { number: first, line, value: null, afterPrevious: false, problems: [], trouble: [] }, stream: null, asked: 0, turn: Promise.resolve() })
      return new PDF(file, info.encrypted)
    } catch (error) {
      await file.close()
      throw error
    }
  }

  return { open, pagesOf }
}

  },
  'edit.js' (module, require) {
// New files from old ones: merge, split, rotate, select pages, take out images, read and fill forms; from HTML; and `read`.
// Each function is one run of the program. A source is never changed.
'use strict'
const { UsageError, errorOfAll, messagesOf, fromJson } = require('./messages.js')
const { waitsForScripts } = require('./scripts.js')

const FINISH_FIRST = 'the page has scripts and almost nothing else, and scripts are not run: what they would show is missing. Finish the HTML first, ' +
  'as in https://github.com/ohernandezdev/pdfblood/blob/main/docs/node.md#pages-that-need-javascript'

/** @typedef {import('./index').Source} Source */
/** @typedef {import('./index').RunOptions} RunOptions */
/** @typedef {import('./index').PageSpec} PageSpec */
/** @typedef {{ output?: string | URL | undefined, overwrite?: boolean | undefined }} Output */

/**
 * @param {import('./core').Builtins} node
 * @param {ReturnType<typeof import('./run.js')>} runs
 * @param {(pages: PageSpec) => string} pagesOf
 */
module.exports = ({ fs, os, path }, { Run, onAbort, take, keep, letGo, folders, pathOf, readSource, memory, tell, textOf, bytesFrom, nowhere }, pagesOf) => {
  /** One call: its sources as arguments, and a private folder, made when needed and gone afterwards. */
  class Call {
    /** @param {RunOptions} options @param {import('./core').Read[]} sources @param {() => void} release gives back its place among the programs */
    constructor (options, sources, release) {
      this.options = options
      this.sources = sources
      this.release = release
      /** @type {Uint8Array | null} */
      this.input = null
      /** @type {string | null} */
      this.folder = null
      /** @type {string | null} the folder with the fonts that the caller gave */
      this.fonts = null
      /** @type {((text: string) => string) | null} puts a message into the words of this library */
      this.explain = null
      /** Whether the warnings of a run that gave nothing are its reasons. */
      this.reasons = false
    }

    /** A path in the folder, which nobody else can look into. @param {string} name */
    async place (name) {
      if (this.folder === null) {
        this.folder = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'pdfblood-'))
        keep(folders, this.folder)
      }
      return path.join(this.folder, name)
    }

    async over () {
      this.release()
      if (this.folder === null) return
      await fs.promises.rm(this.folder, { recursive: true, force: true, maxRetries: 3 })
      letGo(folders, this.folder)
    }

    /** @param {Uint8Array} data @param {string} name */
    async hold (data, name) {
      const file = await this.place(name)
      await fs.promises.mkdir(path.dirname(file), { recursive: true })
      await fs.promises.writeFile(file, data)
      return file
    }

    /** Files that the caller gives as bytes, in a folder of their own; its path.
     * @param {string} folder @param {Iterable<[string, unknown]>} files @param {string} what */
    async holdAll (folder, files, what) {
      for (const [name, data] of files) {
        const parts = name.split('/')
        if (name.includes('\0') || name.includes('\\') || parts.some((part) => part === '' || part === '.' || part === '..' || part.includes(':'))) {
          throw new UsageError(`${what}: '${name}' is no name inside a folder, such as 'images/logo.png'`, 'usage')
        }
        try {
          await this.hold(bytesOf(data, `${what}: '${name}'`), path.join(folder, ...parts))
        } catch (error) {
          const { code } = /** @type {{ code?: string }} */ (error)
          if (!['ENAMETOOLONG', 'EEXIST', 'ENOTDIR', 'EISDIR', 'EINVAL', 'ENOENT'].includes(code ?? '')) throw error
          // such as `a` beside `a/b`; the error of the system names a folder that the caller does not know
          throw new UsageError(`${what}: '${name.length > 100 ? `${name.slice(0, 100)}...` : name}' cannot be a file here, beside the others (${code})`, 'usage')
        }
      }
      return await this.place(folder)
    }

    /** A source as an argument. @param {number} [number] */
    async source (number = 0) {
      const { path: file, data } = /** @type {import('./core').Read} */ (this.sources[number])
      if (data === null) return file
      // standard input can be named once; what comes after goes through a file
      if (this.input === null) {
        this.input = data
        return '-'
      }
      return await this.hold(data, `bytes-${number + 1}.pdf`)
    }

    /** Runs it once. `lost` is the kind of line with which the program says that something is missing; `into`: the folder for what it makes.
     * @param {string[]} args @param {{ lost?: string | undefined, writes?: boolean, into?: string }} [how] */
    async run (args, { lost, writes = false, into } = {}) {
      const { signal, password, maxMemory } = this.options
      signal?.throwIfAborted()
      const run = new Run([...args, ...memory(this.options)], { input: this.input, password, writes, fonts: this.fonts, into: into ?? null, most: maxMemory, release: this.release })
      const forget = onAbort(signal, () => { run.stop() })
      let done
      try {
        done = await run.finish()
      } catch (error) {
        signal?.throwIfAborted()
        throw error
      } finally {
        forget()
      }
      signal?.throwIfAborted()
      if (this.folder !== null) {
        const inside = this.folder + path.sep
        for (const one of done.said) one.text = one.text.replaceAll(inside, '')
      }
      if (this.explain !== null) for (const one of done.said) one.text = this.explain(one.text)
      // 6: something is missing, and the messages say what
      if ((done.status !== 0 && done.status !== 6) || done.out.length === 0) throw errorOfAll(this.reasons ? withReasons(done.said) : done.said, done.status, done.signal)
      return { out: done.out, messages: messagesOf(done.said, done.status, lost) }
    }
  }

  /** Why a page was refused, inside the error and not beside it. @param {import('./messages').Said[]} said */
  function withReasons (said) {
    const reasons = said.filter((m) => m.kind === 'warning').map((m) => m.text).join('; ')
    return said.map((m) => m.kind === 'error' && reasons !== '' ? { ...m, text: m.text.replace('; nothing was written', (all) => `: ${reasons}${all}`).replace("'--tagged'", "'tagged'") } : m)
  }

  /** What a file holds, given as bytes or as text. @param {unknown} data @param {string} what @returns {Uint8Array} */
  function bytesOf (data, what) {
    if (typeof data === 'string') return bytesFrom(data)
    if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    if (Object.prototype.toString.call(data) === '[object ArrayBuffer]') return new Uint8Array(/** @type {ArrayBuffer} */ (data))
    throw new TypeError(`${what} is given as bytes, or as text`)
  }

  /** @param {unknown} value */
  const isPath = (value) => typeof value === 'string' || value instanceof URL

  /** @template T @param {RunOptions} options @param {unknown[]} sources @param {(call: Call) => Promise<{ value: T, messages: import('./index').Message[] }>} work */
  async function calling (options, sources, work) {
    const { signal } = options
    signal?.throwIfAborted()
    // before it has a place: a pipe may keep it waiting for another call
    const read = []
    for (const source of sources) read.push(await readSource(source, options))
    const call = new Call(options, read, await take(signal))
    let done
    try {
      done = await work(call)
    } finally {
      await call.over()
    }
    signal?.throwIfAborted()
    tell(done.messages, done.messages, options)
    return done.value
  }

  /** A command that makes one PDF: as bytes, or as a file whose path comes back.
   * @param {RunOptions & Output} options @param {unknown[]} sources @param {(call: Call) => Promise<string[]>} args @param {string} [lost]
   * @param {import('./index').Message[]} [more] what this library has to say itself @returns {Promise<any>} */
  async function write (options, sources, args, lost, more = []) {
    const { output, overwrite } = options
    const file = output === undefined ? null : pathOf(output, 'output')
    const to = file === null ? ['-o', '-'] : ['-o', path.resolve(file), '--json', ...(overwrite ? ['--force'] : [])]
    return await calling(options, sources, async (call) => {
      const { out, messages } = await call.run([...await args(call), ...to], { lost, writes: file !== null })
      return { value: file ?? out, messages: [...more, ...messages] }
    })
  }

  /** A command that makes several files: in a folder, or as bytes. @param {RunOptions & { directory?: string | URL | undefined, overwrite?: boolean | undefined }} options
   * @param {string} command @param {Source} source @param {string[]} args @param {string} list the name of the list in the JSON @param {string} key and of the path in it */
  async function several (options, command, source, args, list, key) {
    const { directory, overwrite } = options
    const folder = directory === undefined ? null : pathOf(directory, 'directory')
    const full = folder === null ? null : path.resolve(folder)
    return await calling(options, [source], async (call) => {
      const file = await call.source()
      const into = full ?? await call.place('new')
      const { out, messages } = await call.run([command, file, ...args, '-o', into, '--json', ...(overwrite ? ['--force'] : [])], { writes: full !== null, into })
      const value = fromJson(textOf(out))[list]
      for (const one of value) {
        // in the JSON, odd characters of the caller's own folder are written as escapes; the name of a file has none
        const name = one[key] === null ? null : path.basename(one[key])
        delete one[key]
        if (folder === null) one.data = name === null ? null : await fs.promises.readFile(path.join(into, name))
        else one.path = name === null ? null : path.join(folder, name)
      }
      return { value, messages }
    })
  }

  /** @param {Iterable<Source | { source: Source, pages?: PageSpec }>} sources @param {RunOptions & Output} [options] */
  async function merge (sources, options = {}) {
    if (typeof sources === 'string' || sources instanceof Uint8Array || typeof sources?.[Symbol.iterator] !== 'function') throw new TypeError('merge takes a list of files')
    const list = [...sources].map((one) => typeof one === 'object' && one !== null && 'source' in one ? one : { source: one, pages: undefined })
    return await write(options, list.map(({ source }) => source), async (call) => {
      const args = ['merge']
      for (const [i, { pages }] of list.entries()) {
        args.push(await call.source(i))
        if (pages !== undefined) args.push('--pages', pagesOf(pages))
      }
      return args
    })
  }

  /** @param {Source} source @param {number} by @param {RunOptions & Output & { pages?: PageSpec }} [options] */
  async function rotate (source, by, options = {}) {
    const chosen = options.pages === undefined ? [] : ['--pages', pagesOf(options.pages)]
    return await write(options, [source], async (call) => ['rotate', await call.source(), '--by', String(by), ...chosen])
  }

  /** @param {Source} source @param {RunOptions & Output & { keep?: PageSpec, drop?: PageSpec }} options */
  async function selectPages (source, options) {
    const { keep, drop } = options ?? {}
    if ((keep === undefined) === (drop === undefined)) throw new UsageError('selectPages takes one of keep and drop', 'usage')
    const chosen = keep !== undefined ? ['--keep', pagesOf(keep)] : ['--drop', pagesOf(/** @type {PageSpec} */ (drop))]
    return await write(options, [source], async (call) => ['pages', await call.source(), ...chosen])
  }

  /** @param {Source} source @param {any} [options] */
  async function split (source, options = {}) {
    const { every, ranges, bookmarks, pages } = options
    /** @type {string[]} */
    const args = []
    if (every !== undefined) args.push('--every', String(every))
    if (ranges !== undefined) {
      const items = typeof ranges === 'string' ? [ranges] : [...ranges]
      args.push('--ranges', items.map((one) => typeof one === 'string' ? one : `${one[0]}-${one[1]}`).join(','))
    }
    if (bookmarks) args.push('--bookmarks')
    if (pages !== undefined) args.push('--pages', pagesOf(pages))
    return await several(options, 'split', source, args, 'files', 'output')
  }

  /** @param {Source} source @param {any} [options] */
  async function extractImages (source, options = {}) {
    const { pages, minSize } = options
    /** @type {string[]} */
    const args = []
    if (pages !== undefined) args.push('--pages', pagesOf(pages))
    if (minSize !== undefined) args.push('--min-size', typeof minSize === 'number' ? String(minSize) : `${minSize[0]}x${minSize[1]}`)
    return await several(options, 'images', source, args, 'images', 'path')
  }

  /** @param {Source} source @param {RunOptions} [options] */
  async function readForm (source, options = {}) {
    return await calling(options, [source], async (call) => {
      const { out, messages } = await call.run(['form', await call.source(), '--json'])
      return { value: fromJson(textOf(out)), messages }
    })
  }

  /** @param {Source} source @param {object | null | undefined} values @param {RunOptions & Output & { font?: string | URL | Uint8Array | ArrayBuffer | undefined, flatten?: boolean | undefined }} [options] */
  async function fillForm (source, values, options = {}) {
    const args = options.flatten ? ['--flatten'] : []
    const { font } = options
    if (isPath(font)) args.push('--font', path.resolve(pathOf(font, 'font')))
    // not as arguments, which every user of the computer can read
    const data = values === undefined || values === null ? null : bytesFrom(JSON.stringify(values))
    return await write(options, [source], async (call) => {
      const file = await call.source()
      if (font !== undefined && !isPath(font)) args.push('--font', await call.hold(bytesOf(font, 'font'), 'font.ttf'))
      if (data === null) return ['form', file, ...args]
      if (call.input === null) {
        call.input = data
        return ['form', file, ...args, '--fill', '-']
      }
      return ['form', file, ...args, '--fill', await call.hold(data, 'values.json')]
    })
  }

  /** A collection of fonts is known by its first letters, and looked for by the ending of its name. @param {unknown} font */
  function fontEnding (font) {
    return textOf(bytesOf(font, 'fonts').subarray(0, 4)) === 'ttcf' ? 'ttc' : 'ttf'
  }

  /** @param {string | Uint8Array | { file: string | URL }} page @param {RunOptions & Output & import('./index').HtmlOptions} [options] */
  async function fromHtml (page, options = {}) {
    if (typeof page === 'string' && !page.includes('<')) throw new TypeError("fromHtml takes the page itself, and this has no tag in it; a file is given as { file: 'page.html' }")
    const { paper, landscape, margin, tagged, pdfUa, base, allow, files, fonts } = options
    /** @type {Source} */
    const source = typeof page === 'string' ? bytesFrom(page) : 'file' in page ? page.file : page
    if (files !== undefined && base !== undefined) throw new UsageError('fromHtml takes one of base and files', 'usage')
    /** @type {string[]} */
    const args = []
    if (paper !== undefined) args.push('--paper', paper)
    if (landscape) args.push('--landscape')
    if (margin !== undefined) args.push('--margin', margin)
    if (tagged) args.push('--tagged')
    if (pdfUa) args.push('--pdf-ua')
    // A page that is not a file has no folder. Without one that the caller names it gets none, not the one this process
    // happens to be in.
    const lost = base === undefined && files === undefined && !(typeof page === 'object' && 'file' in page)
    if (base !== undefined) args.push('--base', path.resolve(pathOf(base, 'base')))
    else if (lost) args.push('--base', nowhere)
    for (const folder of allow === undefined ? [] : typeof allow === 'string' || allow instanceof URL ? [allow] : allow) args.push('--allow', path.resolve(pathOf(folder, 'allow')))
    /** @type {import('./index').Message[]} */
    const more = []
    return await write(options, [source], async (call) => {
      const file = await call.source()
      call.reasons = Boolean(pdfUa)
      // a page is a hundred times smaller than what it takes to print it, so to look at it costs nothing
      const text = call.input ?? await fs.promises.readFile(file)
      if (waitsForScripts(textOf(text))) more.push({ partial: true, code: null, text: FINISH_FIRST })
      if (files !== undefined) args.push('--base', await call.holdAll('page', Object.entries(files), 'files'))
      if (fonts !== undefined) call.fonts = await call.holdAll('fonts', [...fonts].map((font, i) => [`${i}.${fontEnding(font)}`, font]), 'fonts')
      if (lost) call.explain = (text) => text.replace(/ was not loaded: no such file/, '$&: the page has no folder; `base` names one')
      return ['from-html', file, ...args]
    }, 'warning', more)
  }

  /** @param {Source} source @param {import('./index').ReadOptions} [options] */
  async function read (source, options = {}) {
    const { pages, find, maxBytes, links } = options
    /** @type {string[]} */
    const args = []
    if (pages !== undefined) args.push('--pages', pagesOf(pages))
    if (find !== undefined) args.push('--find', find)
    if (maxBytes !== undefined) args.push('--max-bytes', String(maxBytes))
    if (links !== undefined) args.push('--links', links)
    return await calling(options, [source], async (call) => {
      const { out, messages } = await call.run(['read', await call.source(), ...args])
      return { value: textOf(out), messages }
    })
  }

  return { merge, rotate, selectPages, split, extractImages, readForm, fillForm, fromHtml, read }
}

  },
  'wasm/run.js' (module, require) {
// Runs pdfblood inside this process, as WebAssembly: where no program can be started, such as in a browser or an edge runtime. It takes
// the place of `../run.js`; a run is a call of one function here, over at once, and there are no files but those in memory.
'use strict'
const { PdfbloodError, UsageError, PartialError, parse, errorOf, sizeOf, viewOf } = require('../messages.js')

/** @typedef {import('../messages').Said} Said */
/** @typedef {import('../index').Message} Message */
/** @typedef {import('../index').RunOptions} RunOptions */
/** @typedef {{ memory: WebAssembly.Memory, blood_alloc: (size: number, align: number) => number, blood_free: (at: number, size: number) => void,
 *   pdfblood_run: (at: number, size: number) => number, __blood_last_trap_ptr?: () => number, __wasm_call_ctors?: () => void }} Engine */
/** @typedef {{ compile: () => Promise<WebAssembly.Module> | WebAssembly.Module, pages: number, most: number }} Place `pages`: what the module begins
 *   with, of 64 KiB; `most`: how many bytes it may grow to when the caller does not say */

const PAGE = 65536
/** An instance that has grown beyond this is let go: memory of WebAssembly never gets smaller. */
const LARGE = 64 << 20

/** How long, in milliseconds, calls may follow one another before others in this thread get their turn: three pictures of a screen. */
const BUSY = 50
/** How many pages are read ahead at most. A run is over at once here, and what it gives is held until it is asked for. */
const AHEAD = 32

/** The number with which Blood says that there was no more memory. */
const OUT_OF_MEMORY = 7
class NoMemory extends Error {}

const encoder = new TextEncoder()
// a byte order mark stays, as it does with the Buffer of Node.js
const decoder = new TextDecoder('utf-8', { ignoreBOM: true })

/** Files that a call has put together. They are here from `writeFile` until `rm`. */
class Files {
  constructor () {
    /** @type {Map<string, Uint8Array>} */
    this.held = new Map()
    this.folders = 0
    this.promises = {
      mkdtemp: async (/** @type {string} */ start) => `${start}${++this.folders}`,
      mkdir: async () => {},
      writeFile: async (/** @type {string} */ name, /** @type {Uint8Array} */ data) => { this.held.set(name, data) },
      readFile: async (/** @type {string} */ name) => {
        const data = this.held.get(name)
        if (data === undefined) throw new PdfbloodError(`no such file "${name}"`, 'io_error')
        return data
      },
      rm: async (/** @type {string} */ folder) => { for (const name of [...this.held.keys()]) if (name.startsWith(`${folder}/`)) this.held.delete(name) }
    }
  }

  /** Those that the arguments name, or that lie in a folder which they name. @param {string[]} args @returns {[string, Uint8Array][]} */
  of (args) {
    return [...this.held].filter(([name]) => args.some((arg) => name === arg || name.startsWith(`${arg}/`)))
  }
}

/** As much of `node:path` as the library uses, for names that begin with a slash. */
const path = {
  sep: '/',
  join: (/** @type {string[]} */ ...parts) => parts.join('/'),
  resolve: (/** @type {string} */ name) => name,
  dirname: (/** @type {string} */ name) => name.slice(0, name.lastIndexOf('/')),
  basename: (/** @type {string} */ name) => name.slice(name.lastIndexOf('/') + 1)
}

/** What a list of byte strings takes, each behind its length. */
class Writer {
  constructor () {
    /** @type {Uint8Array[]} */
    this.parts = []
    this.size = 0
  }

  /** @param {number} value */
  number (value) {
    const four = new Uint8Array(4)
    new DataView(four.buffer).setUint32(0, value, true)
    this.parts.push(four)
    this.size += 4
  }

  /** @param {string | Uint8Array} value */
  bytes (value) {
    const data = typeof value === 'string' ? encoder.encode(value) : value
    this.number(data.length)
    this.parts.push(data)
    this.size += data.length
  }
}

/** The command refuses less. */
const LEAST = 64 << 20

/** @param {Place} place */
module.exports = (place) => {
  const files = new Files()
  /** @type {Promise<WebAssembly.Module> | null} */
  let compiling = null
  /** how long the engine has worked since others had their turn */
  let busy = 0
  /** @type {{ engine: Engine, most: number } | null} */
  let ready = null

  /** One for all calls; when it could not be had, the next call tries again. */
  function compiled () {
    compiling ??= (async () => await place.compile())().catch((error) => {
      compiling = null
      throw new PdfbloodError(`pdfblood.wasm cannot be loaded: ${error instanceof Error ? error.message : error}`, 'missing_program', null, { cause: error })
    })
    return compiling
  }

  /** The instance for a call that may take so many bytes. @param {WebAssembly.Module} module @param {number} bytes */
  function engineFor (module, bytes) {
    // four gigabytes are the most that there can be
    const most = Math.min(65536, Math.max(place.pages, Math.floor(bytes / PAGE)))
    if (ready === null || ready.most !== most) {
      const memory = new WebAssembly.Memory({ initial: place.pages, maximum: most })
      const { exports } = new WebAssembly.Instance(module, { env: { memory } })
      const engine = /** @type {Engine} */ (/** @type {unknown} */ ({ ...exports, memory }))
      engine.__wasm_call_ctors?.()
      ready = { engine, most }
    }
    return ready.engine
  }

  /** Why the engine has stopped: the number that it leaves behind, or 0. @param {Engine} engine */
  function lastFault (engine) {
    const at = (engine.__blood_last_trap_ptr?.() ?? 0) >>> 0
    return at === 0 ? 0 : new DataView(engine.memory.buffer).getUint8(at) & 127
  }

  /** One command over files in memory.
   * @param {WebAssembly.Module} module @param {string[]} args @param {string} password @param {[string, Uint8Array][]} given @param {string | number | undefined} most */
  function command (module, args, password, given, most) {
    const wanted = sizeOf(most)
    const limit = wanted === null || wanted < LEAST ? place.most : wanted
    const request = new Writer()
    request.number(args.length)
    for (const arg of args) request.bytes(arg)
    request.bytes(password)
    request.number(given.length)
    for (const [name, data] of given) {
      request.bytes(name)
      request.bytes(data)
    }
    /** @type {Uint8Array[]} */
    const answers = []
    /** @type {Engine | null} */
    let engine = null
    try {
      engine = engineFor(module, limit)
      const start = engine.blood_alloc(request.size, 16) >>> 0
      if (start === 0) throw new NoMemory()
      let end = start
      const memory = new Uint8Array(engine.memory.buffer)
      for (const part of request.parts) {
        memory.set(part, end)
        end += part.length
      }
      const answer = engine.pdfblood_run(start, request.size) >>> 0
      if (answer === 0) throw new NoMemory()
      const view = new DataView(engine.memory.buffer)
      const size = view.getUint32(answer, true)
      for (let from = answer + 4; from < answer + 4 + size;) {
        const length = view.getUint32(from, true)
        // a piece of memory of its own: that of the engine goes on to the next call
        answers.push(new Uint8Array(engine.memory.buffer, from + 4, length).slice())
        from += 4 + length
      }
      engine.blood_free(answer, size + 4)
      engine.blood_free(start, request.size)
    } catch (cause) {
      // Whatever went wrong inside, this instance is not used again: the next call gets one that is as new.
      ready = null
      const fault = engine === null ? OUT_OF_MEMORY : lastFault(engine)
      if (cause instanceof NoMemory || (fault === OUT_OF_MEMORY && (cause instanceof WebAssembly.RuntimeError || cause instanceof RangeError))) {
        throw new PdfbloodError(`this takes more than ${Math.floor(limit / 1048576)} MB of memory (maxMemory allows more)`, 'limit_exceeded', null, { cause })
      }
      // Every place has a stack of its own beside that of the module, and nobody can widen it. Firefox has a name of its own for this.
      if (cause instanceof RangeError || (cause instanceof Error && cause.name === 'InternalError')) {
        throw new PdfbloodError('this is nested too deeply for the stack that there is here', 'limit_exceeded', null, { cause })
      }
      if (cause instanceof WebAssembly.RuntimeError) {
        throw new PdfbloodError(`pdfblood itself failed on this. Please report it (${cause.message}, ${fault})`, 'internal_error', null, { cause })
      }
      throw cause
    }
    if (engine.memory.buffer.byteLength > LARGE) ready = null
    return answers
  }

  class Run {
    /** `into`: the folder for new files, which stands behind the last `-o`; `most`: the most memory that the caller allows.
     * @param {string[]} args @param {{ input?: Uint8Array | null, password?: string | undefined, writes?: boolean, fonts?: string | null, release?: () => void, owner?: any,
     *   among?: Set<any>, into?: string | null, most?: string | number | undefined }} [options] */
    constructor (args, { input = null, password = '', fonts = null, among = new Set(), into = null, most } = {}) {
      if (password.includes('\0')) throw errorOf('encrypted', 'the password does not open the document')
      if (args.some((one) => one.includes('\0'))) throw errorOf('usage', 'an option or a name holds a character with the code 0')
      this.args = args
      this.password = password
      this.input = input
      this.fonts = fonts
      this.into = into
      this.most = most
      this.among = among
      among.add(this)
      this.gaveWay = false
      this.stopped = false
      /** @type {{ out: Uint8Array, said: Said[], status: number } | null} */
      this.done = null
      this.at = 0
    }

    async work () {
      if (this.stopped) throw new PdfbloodError('stopped', 'closed')
      if (this.done !== null) return this.done
      const module = await compiled()
      if (this.stopped) throw new PdfbloodError('stopped', 'closed')
      // the folder for new files has one name inside
      const args = [...this.args]
      const folder = this.into
      if (folder !== null) args[args.lastIndexOf('-o') + 1] = '/out'
      const given = files.of(args)
      if (this.input !== null) given.push(['-', this.input])
      if (this.fonts !== null) {
        const inside = `${this.fonts}/`
        for (const [name, data] of files.held) if (name.startsWith(inside)) given.push([`/fonts/${name.slice(inside.length)}`, data])
      }
      const start = performance.now()
      let answers
      try {
        answers = command(module, args, this.password, given, this.most)
      } finally {
        busy += performance.now() - start
      }
      const [status, out, errors, ...made] = answers
      for (let i = 0; i + 1 < made.length; i += 2) files.held.set(`${folder}/${decoder.decode(made[i])}`, /** @type {Uint8Array} */ (made[i + 1]))
      this.done = { out: /** @type {Uint8Array} */ (out), said: parse(decoder.decode(errors)), status: /** @type {Uint8Array} */ (status)[0] ?? 1 }
      return this.done
    }

    /** One line without its end, or null when there is no whole one. @returns {Promise<string | null>} */
    async line () {
      const { out } = await this.work()
      const end = out.indexOf(10, this.at)
      if (end < 0) return null
      const line = decoder.decode(out.subarray(this.at, end))
      this.at = end + 1
      return line
    }

    /** The rest of the output. */
    async finish () {
      const { out, said, status } = await this.work()
      this.among.delete(this)
      return { out: this.at === 0 ? out : out.slice(this.at), said, status, signal: null }
    }

    ask () {}

    async stop () {
      this.stopped = true
      this.among.delete(this)
      this.done = null
      this.input = null
    }
  }

  /** @param {AbortSignal | undefined} signal @param {() => void} stop */
  function onAbort (signal, stop) {
    signal?.addEventListener('abort', stop, { once: true })
    return () => { signal?.removeEventListener('abort', stop) }
  }

  /** One after another, for each has the whole of this thread. Others get their turn when that has lasted, such as the timer of a signal.
   * @param {AbortSignal | undefined} signal */
  async function take (signal) {
    if (busy > BUSY) {
      busy = 0
      await new Promise((resolve) => { setTimeout(resolve, 0) })
    }
    signal?.throwIfAborted()
    return () => {}
  }

  /** @param {number} count */
  function setConcurrency (count) {
    if (!Number.isInteger(count) || count < 1) throw new UsageError('setConcurrency takes a whole number from 1', 'usage')
  }

  /** @returns {string} */
  function findProgram () {
    throw new PdfbloodError('there is no program here: pdfblood runs as WebAssembly', 'cannot_start')
  }

  /** @param {unknown} _ @param {string} what @returns {never} */
  function pathOf (_, what) {
    throw new UsageError(`${what} is a path, and there are no files here: give bytes, and take the bytes that come back`, 'usage')
  }

  /** @param {unknown} source @returns {Promise<{ path: null, data: Uint8Array, mark: null }>} */
  async function readSource (source) {
    const data = viewOf(source)
    if (data !== null) return { path: null, data, mark: null }
    if (typeof source === 'string' || source instanceof URL) return pathOf(source, 'the source')
    throw new TypeError('a PDF is given as a Uint8Array or an ArrayBuffer')
  }

  /** @param {{ maxMemory?: string | number | undefined }} options */
  const memory = ({ maxMemory }) => maxMemory === undefined ? [] : ['--max-memory', String(maxMemory)]

  /** Passes messages on; what is missing is never passed over in silence.
   * @param {Message[]} fresh those that were not said yet @param {Message[]} all @param {Pick<RunOptions, 'strict' | 'onWarning'>} options */
  function tell (fresh, all, { strict, onWarning }) {
    for (const message of fresh) {
      if (onWarning) onWarning(message)
      else if (message.partial && !strict) console.warn(`pdfblood: ${message.text}`)
    }
    const missing = all.filter((m) => m.partial)
    if (strict && missing.length > 0) throw new PartialError(missing)
  }

  const runs = { Run, findProgram, setConcurrency, onAbort, take, keep () {}, letGo () {}, folders: new Set(), pathOf, readSource, async sameFile () {}, memory, tell, textOf: (/** @type {Uint8Array} */ bytes) => decoder.decode(bytes), bytesFrom: (/** @type {string} */ text) => encoder.encode(text), nowhere: '/none', atOnce: AHEAD }
  return { runs, node: { fs: files, os: { tmpdir: () => '' }, path } }
}

  },
  'wasm/core.js' (module, require) {
// The library as in `../core.js`, over the engine inside this process.
'use strict'
const { PdfbloodError, PasswordError, UsageError, OutputExistsError, PartialError } = require('../messages.js')

/** @param {import('./run').Place} place */
module.exports = (place) => {
  const { runs, node } = require('./run.js')(place)
  const { open, pagesOf } = require('../document.js')(/** @type {any} */ (runs))
  const { merge, rotate, selectPages, split, extractImages, readForm, fillForm, fromHtml, read } = require('../edit.js')(/** @type {any} */ (node), /** @type {any} */ (runs), pagesOf)
  return {
    open, read, merge, rotate, selectPages, split, extractImages, readForm, fillForm, fromHtml, findProgram: runs.findProgram, setConcurrency: runs.setConcurrency,
    PdfbloodError, PasswordError, UsageError, OutputExistsError, PartialError
  }
}

  },
}
const made = {}
const load = (name) => {
  if (!(name in made)) {
    const module = { exports: {} }
    made[name] = module
    const folder = name.slice(0, name.lastIndexOf('/') + 1)
    files[name](module, (wanted) => load(wanted.startsWith('../') ? wanted.slice(3) : folder + wanted.slice(2)))
  }
  return made[name].exports
}
export default load('wasm/core.js')
