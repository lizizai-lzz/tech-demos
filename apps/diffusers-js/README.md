# diffusers-js — 浏览器本地文生图 / 超分工作台

基于 [@huggingface/diffusers](https://www.npmjs.com/package/@huggingface/diffusers)（预览版）与 WebGPU，在浏览器中本地运行 **Bonsai Image** 文生图与 **Kandinsky ImageSR 2.0** 2× 超分。提示词与生成结果不经过本演示后端。

## 一键本地启动

```bash
cd apps/diffusers-js
bun install
bun run dev
```

浏览器打开终端里显示的本地地址（须为 `localhost` 或 HTTPS）。推荐 **Chrome / Edge** 并启用 WebGPU；首次生成前点击「加载 Bonsai 文生图」，从 Hugging Face Hub 拉取权重（约 3.9 GB，会缓存）。

## 常用命令

| 命令 | 说明 |
|------|------|
| `bun run dev` | 开发服务器 |
| `bun run build` | 生产构建 |
| `bun test` | 单元测试（参数校验与画廊摘要） |

## vendor 本地依赖说明

本仓库根目录要求 `bunfig.toml` 中 `minimumReleaseAge = 259200`（3 天），而 `@huggingface/diffusers@0.0.1-preview.1` 与 `@huggingface/kernels@0.0.1-preview.5` 发布未满 3 天，**不能**从 registry 直接安装。

做法（已实现）：

1. 使用 `npm pack @huggingface/diffusers@0.0.1-preview.1` 与 `npm pack @huggingface/kernels@0.0.1-preview.5` 下载 tarball 至 `vendor/`。
2. `package.json` 中 `@huggingface/diffusers` 使用 `file:./vendor/...tgz`，`overrides` 将传递依赖 `@huggingface/kernels` 指向同一 vendor 包。

待上述包在 registry 上满 3 天后，可改为：

```json
"@huggingface/diffusers": "0.0.1-preview.1"
```

并删除 `vendor/` 与 `overrides`（若不再需要）。

## 浏览器与 WebGPU

- 需要支持 **WebGPU** 的 Chromium 系浏览器（Chrome / Edge 为主）。
- 启动时用 `DiffusionPipeline.checkAvailability` 检测；不可用会显示中文原因。
- 可选：在 `chrome://flags/#enable-unsafe-webgpu` 开启实验特性以提升内核性能（见 [Diffusers.js 介绍](https://huggingface.co/blog/diffusersjs)）。

## 首次下载体积（约）

| 模型 | Hub ID | 许可 |
|------|--------|------|
| Bonsai Image（文生图） | `prism-ml/bonsai-image-ternary-4B-mlx-2bit` | Apache 2.0 · ~3.9 GB |
| Kandinsky ImageSR 2.0（2× 超分） | `kandinskylab/Kandinsky-ImageSR-2.0-GGUF` | MIT · ~4.4 GB |

## 来源与许可

- 灵感帖：[@xenovacom 发布 Diffusers.js](https://x.com/xenovacom/status/2132896217134682610)
- 上游库：[huggingface/diffusers.js](https://github.com/huggingface/diffusers.js)（Apache-2.0）
- 介绍：[Introducing Diffusers.js](https://huggingface.co/blog/diffusersjs)

## 已知限制

- 预览版 API 可能变更；已固定 vendor 版本。
- 同一时刻每个 pipeline 仅跑一个生成任务；超分前会卸载文生图模型以节省显存（约 4 GB 级权重）。
- 无后端持久化；画廊仅存在于当前标签页会话。
- 云端 CI / 无 GPU 环境通常无法完成真实 WebGPU 推理，但 UI、检测与进度逻辑仍可构建与预览。

实现计划见同目录 [`PLAN.md`](./PLAN.md)。