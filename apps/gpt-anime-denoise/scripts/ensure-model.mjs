import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const modelPath = join(root, 'public/models/esrgan.onnx')
const expectedSha =
  '80b3a3b92d69ab457220925f5deb5b9c8b113cb41b075603139a4234c912344d'
const url =
  'https://github.com/hhxki/GPT-anime-denoise-web/releases/download/models-v1/esrgan.onnx'

async function sha256File(path) {
  const buf = await import('node:fs/promises').then((fs) => fs.readFile(path))
  return createHash('sha256').update(buf).digest('hex')
}

async function main() {
  mkdirSync(dirname(modelPath), { recursive: true })
  if (existsSync(modelPath)) {
    const digest = await sha256File(modelPath)
    if (digest === expectedSha) return
    console.warn('[ensure-model] 本地模型校验失败，将重新下载')
  }
  const res = await fetch(url)
  if (!res.ok) {
    writeFileSync(
      join(root, 'public/models/.model-missing'),
      '模型未下载，界面将使用 Canvas 后备超分。\n'
    )
    console.warn('[ensure-model] 下载失败，将使用 Canvas 后备路径')
    return
  }
  const buf = Buffer.from(await res.arrayBuffer())
  const digest = createHash('sha256').update(buf).digest('hex')
  if (digest !== expectedSha) {
    console.warn('[ensure-model] 远程模型 SHA 不匹配')
    return
  }
  writeFileSync(modelPath, buf)
  console.log('[ensure-model] esrgan.onnx 已就绪')
}

main().catch((err) => {
  console.warn('[ensure-model]', err.message)
})