import {
  open,
  extractImages,
  fromHtml,
  merge,
  rotate,
  selectPages,
  PasswordError,
} from './pdfblood/browser.mjs'

const samplePromise = fetch('/pdfblood/print.pdf')
  .then((r) => (r.ok ? r.arrayBuffer() : null))
  .catch(() => null)

async function pageCountOf(bytes) {
  const pdf = await open(bytes, { maxMemory: '256M' })
  try {
    return pdf.pageCount
  } finally {
    await pdf.close()
  }
}

async function firstPagePreview(pdf, bytes) {
  const page = pdf.page(1)
  const { width, height } = await page.size()
  if (!(width > 0 && height > 0)) return null
  const canvas = new OffscreenCanvas(
    640,
    Math.round(Math.max(200, Math.min(1400, (640 * height) / width))),
  )
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / width, canvas.height / height)
  ctx.fillStyle = '#f8f6f1'
  ctx.fillRect(0, 0, width, height)
  const words = await page.extractWords()
  try {
    const images = await extractImages(bytes, { pages: 1, maxMemory: '128M' })
    for (const image of images.slice(0, 16)) {
      if (!image.data || image.width * image.height > 12_000_000) continue
      const bitmap = await createImageBitmap(new Blob([image.data], { type: `image/${image.format}` }))
      for (const { box } of image.places.slice(0, 32)) {
        const [x, y, right, bottom] = box
        ctx.drawImage(bitmap, x, y, right - x, bottom - y)
      }
      bitmap.close()
    }
  } catch {
    /* words only */
  }
  ctx.fillStyle = '#1a1410'
  for (const word of words.slice(0, 2000)) {
    const size = word.bottom - word.top
    ctx.font = `${size > width / 25 ? 'bold ' : ''}${size}px sans-serif`
    ctx.fillText(word.text, word.x0, word.bottom, word.x1 - word.x0)
  }
  return canvas.transferToImageBitmap()
}

async function readBytes(bytes, name, id) {
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes('%PDF-')) {
    return { id, ok: false, error: '文件不像 PDF，请选择 .pdf 文件。' }
  }
  const start = performance.now()
  const pdf = await open(bytes, { maxMemory: '256M' })
  try {
    const markdown = (await pdf.extractMarkdown()).trim()
    const links = await pdf.links()
    const tables = []
    let tableIdx = 0
    for await (const p of pdf) {
      const pageTables = await p.extractTables()
      pageTables.forEach((rows, index) => {
        tables.push({ page: p.pageNumber, index: index || tableIdx++, rows })
      })
    }
    const imagesRaw = await extractImages(bytes, { maxMemory: '128M' })
    const images = imagesRaw
      .filter((img) => img.data)
      .slice(0, 48)
      .map((img) => ({
        page: img.page ?? 1,
        format: img.format ?? 'png',
        width: img.width,
        height: img.height,
        data: img.data.slice().buffer,
      }))
    const preview = await firstPagePreview(pdf, bytes).catch(() => null)
    const ms = performance.now() - start
    const copy = new Uint8Array(bytes)
    return {
      id,
      ok: true,
      kind: 'read',
      ms,
      name,
      pageCount: pdf.pageCount,
      sizeBytes: bytes.byteLength,
      markdown: markdown || '未提取到文本（扫描件可能需要 OCR）。',
      tables,
      links,
      images,
      preview,
      pdfBytes: copy.buffer,
    }
  } finally {
    await pdf.close()
  }
}

async function handleFromHtml(html, id) {
  const start = performance.now()
  const warnings = new Set()
  const bytes = await fromHtml(html, {
    maxMemory: '256M',
    onWarning: ({ text }) => {
      if (warnings.size < 5) warnings.add(text.slice(0, 240))
    },
  })
  const ms = performance.now() - start
  const copy = new Uint8Array(bytes)
  return {
    id,
    ok: true,
    kind: 'fromHtml',
    ms,
    sizeBytes: copy.byteLength,
    warnings: [...warnings],
    pdfBytes: copy.buffer,
  }
}

self.onmessage = async ({ data: req }) => {
  try {
    if (req.type === 'fromHtml') {
      const res = await handleFromHtml(req.html, req.id)
      self.postMessage(res, [res.pdfBytes])
      return
    }

    if (req.type === 'readSample') {
      const sample = await samplePromise
      if (!sample) {
        self.postMessage({ id: req.id, ok: false, error: '示例 print.pdf 未能加载。' })
        return
      }
      const res = await readBytes(new Uint8Array(sample), 'print.pdf', req.id)
      const transfers = []
      if (res.ok && res.kind === 'read') {
        transfers.push(res.pdfBytes)
        if (res.preview) transfers.push(res.preview)
        for (const img of res.images) transfers.push(img.data)
      }
      self.postMessage(res, transfers)
      return
    }

    if (req.type === 'readPdf') {
      const res = await readBytes(new Uint8Array(req.bytes), req.name, req.id)
      const transfers = []
      if (res.ok && res.kind === 'read') {
        transfers.push(res.pdfBytes)
        if (res.preview) transfers.push(res.preview)
        for (const img of res.images) transfers.push(img.data)
      }
      self.postMessage(res, transfers)
      return
    }

    if (req.type === 'rotate') {
      const source = new Uint8Array(req.bytes)
      const start = performance.now()
      const out = await rotate(source, req.by, { maxMemory: '256M' })
      const ms = performance.now() - start
      const copy = new Uint8Array(out)
      const pageCount = await pageCountOf(copy)
      self.postMessage(
        {
          id: req.id,
          ok: true,
          kind: 'rotate',
          ms,
          pageCount,
          sizeBytes: copy.byteLength,
          pdfBytes: copy.buffer,
        },
        [copy.buffer],
      )
      return
    }

    if (req.type === 'selectPages') {
      const source = new Uint8Array(req.bytes)
      const start = performance.now()
      const out = await selectPages(source, { keep: req.keep, maxMemory: '256M' })
      const ms = performance.now() - start
      const copy = new Uint8Array(out)
      const pageCount = await pageCountOf(copy)
      self.postMessage(
        {
          id: req.id,
          ok: true,
          kind: 'selectPages',
          ms,
          pageCount,
          sizeBytes: copy.byteLength,
          pdfBytes: copy.buffer,
        },
        [copy.buffer],
      )
      return
    }

    if (req.type === 'merge') {
      const start = performance.now()
      const sources = req.parts.map((buf) => new Uint8Array(buf))
      const out = await merge(sources, { maxMemory: '256M' })
      const ms = performance.now() - start
      const copy = new Uint8Array(out)
      const pageCount = await pageCountOf(copy)
      self.postMessage(
        {
          id: req.id,
          ok: true,
          kind: 'merge',
          ms,
          pageCount,
          sizeBytes: copy.byteLength,
          pdfBytes: copy.buffer,
        },
        [copy.buffer],
      )
    }
  } catch (error) {
    let message = '处理失败，请重试。'
    if (error instanceof PasswordError) message = 'PDF 已加密，请先解密。'
    else if (error instanceof Error) {
      if (req.type === 'fromHtml') message = `HTML 转 PDF 失败：${error.message}`
      else message = error.message
    }
    self.postMessage({ id: req.id, ok: false, error: message })
  }
}