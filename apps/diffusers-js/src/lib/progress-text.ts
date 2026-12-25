import type { LoadProgressEvent } from '@huggingface/diffusers'
import { formatBytes } from './generation-params'

export function formatLoadProgress(event: LoadProgressEvent): string {
  const component = event.component ?? '组件'
  switch (event.phase) {
    case 'support-check':
      return '正在检查设备与 WebGPU 支持…'
    case 'tokenizer':
      return `正在加载分词器${event.wallMs ? `（${event.wallMs} ms）` : ''}`
    case 'init':
      return `正在初始化 ${component}…`
    case 'open':
      return `正在打开 ${component} 权重文件…`
    case 'download': {
      if (event.loaded !== undefined && event.total) {
        const pct = Math.round((100 * event.loaded) / event.total)
        const cache = event.fromCache ? '（缓存）' : ''
        return `下载 ${component}：${pct}% · ${formatBytes(event.loaded)} / ${formatBytes(event.total)}${cache}`
      }
      return `正在下载 ${component}…`
    }
    case 'loaded':
      return `${component} 已就绪${event.wallMs ? `（${(event.wallMs / 1000).toFixed(1)} s）` : ''}`
    default:
      return `加载中：${event.phase}`
  }
}

export function formatPipelineProgress(
  stage: string,
  step?: number,
  total?: number,
): string {
  if (stage === 'denoise' && step !== undefined && total !== undefined) {
    return `去噪步骤 ${step} / ${total}`
  }
  if (stage === 'vae') return 'VAE 解码中…'
  if (stage === 'encode') return '编码提示词…'
  return `阶段：${stage}`
}