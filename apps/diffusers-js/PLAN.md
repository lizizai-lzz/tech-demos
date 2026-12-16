# diffusers-js — 浏览器本地文生图 / 超分工作台（🤗 Diffusers.js + WebGPU）

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[@xenovacom 发布 🤗 Diffusers.js](https://x.com/xenovacom/status/2132896217134682610)（2026-12-15 17:51 UTC / 北京时间 12-16 01:51；本例行查看时约 396 赞、355 收藏、69 转发、27,704 展示；被 Hugging Face CEO @ClementDelangue 转发）
- 上游：[huggingface/diffusers.js](https://github.com/huggingface/diffusers.js)，npm [`@huggingface/diffusers`](https://www.npmjs.com/package/@huggingface/diffusers)（Apache-2.0，预览版 `0.0.1-preview.1`，2026-12-15 发布）；介绍博客 [Introducing Diffusers.js](https://huggingface.co/blog/diffusersjs)
- 能力：在浏览器里用自研 WebGPU 内核（`@huggingface/kernels`）本地跑扩散模型，支持文生图、图像编辑、超分、短视频（Wan 2.1）和音乐（ACE-Step 1.5）；直接从 Hugging Face Hub 按原始格式（safetensors / GGUF / MLX / bitsandbytes NF4）加载，无需转换；API 与 Python Diffusers 对齐（`from_pretrained`、LoRA、scheduler、CPU offload、可复现 seed）

为什么选它：主人的 X 书签（共 30 条）已全部记录在 tracking/seen-bookmarks.json，没有新的合格候选，所以走公开 X 兜底。Diffusers.js 是 Hugging Face 12-15 刚发布的浏览器端扩散库，是 Transformers.js 之后的「下一个」：提示词不出本机、免密钥、免服务器，出图过程直观、适合录屏。和已做过的 gpt-anime-denoise（二次元鳞纹去噪）、ming-design-layer（图层拆分）、nano-banana-parallax（视差叙事）都不重复。

注意（给实现者）：

- **供应护栏与新包冲突**：`@huggingface/diffusers@0.0.1-preview.1` 与依赖 `@huggingface/kernels@0.0.1-preview.5` 发布于 2026-12-15，距今不足 3 天，`bunfig.toml` 的 `minimumReleaseAge = 259200` 会拒绝安装。**不要**关闭或调低护栏。做法：用 `npm pack` 下载这两个包（及其同样过新的传递依赖，如有）的 tarball，放进 `apps/diffusers-js/vendor/`，在 `package.json` 里用 `file:vendor/xxx.tgz` 以本地依赖引用并固定版本；在 README 写明这样做的原因和以后换回 registry 版本的方法。
- 需要支持 WebGPU 的浏览器（推荐 Chrome / Edge）。启动时用 `DiffusionPipeline.checkAvailability(model_id)` 检查，不支持时给出清晰的中文提示，而不是白屏。
- 首次运行要下载模型权重（通常数 GB）并缓存。默认用 **Bonsai Image**（`prism-ml/bonsai-image-ternary-4B-mlx-2bit`，MLX 2-bit，约 3.9 GB，Apache 2.0，4 步出图），超分用 **Kandinsky ImageSR 2.0**（`kandinskylab/Kandinsky-ImageSR-2.0-GGUF`，约 4.4 GB，MIT）。避免默认使用非商用 / gated 模型（Ideogram 4.6 非商用且 gated，DreamLite CC BY-NC，Qwen-Image 2.1 为研究许可）；如提供切换，须在界面标明许可。
- 每个 pipeline 一次只跑一个生成，必须逐个 `await`；用完 `await pipe.dispose()` 释放显存。
- 云端环境可能没有可用 GPU / WebGPU。若确实无法在云端生成，不要用占位图冒充模型输出；在 PR 里如实说明，并保证页面、加载进度、参数面板和不支持提示都能正常展示。

## Goal

做一个中文单页「本地生成工作台」：输入提示词，用 Diffusers.js 在浏览器里通过 WebGPU 本地生成图片，可固定 seed、调尺寸与步数，并能把结果用 Kandinsky ImageSR 放大，全程不经过服务器。

## MVP

### In

- Bun + Vite（react-ts 或 vanilla-ts 均可）+ TS；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 中文界面；页眉写明基于 huggingface/diffusers.js（Apache-2.0），并标明「在你的浏览器本地运行，提示词不离开设备」
- WebGPU 可用性检测（`checkAvailability`），不支持时显示说明
- 模型加载：显示下载 / 加载进度（`from_pretrained` 的进度回调，如有）、已用时间；加载完成后显示就绪状态
- 文生图：提示词输入（含 3–4 个中文界面下的示例提示词按钮，提示词本身可用英文）、宽高（如 512 / 768 / 1024）、步数（Bonsai 默认 4）、seed（可随机 / 固定，用 `new Generator().manual_seed(n)`）
- 生成结果画廊：本次会话内的多张结果，显示参数（模型、尺寸、步数、seed、耗时），可下载 PNG（`image.save` 或 `toBlob`）
- 超分：选中一张结果，用 Kandinsky ImageSR 2× 放大，左右对照原图与超分图
- 生成中状态与进度（逐步回调，如 API 提供），防止重复点击
- 全程本地、免密钥；`cd apps/diffusers-js && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖参数校验 / 归一化（尺寸、步数范围、seed 解析）与画廊条目的参数摘要格式化等纯函数
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来，包含 vendor tarball 的说明）、浏览器与 WebGPU 要求、首次下载体积、来源帖、上游仓库与许可以及所用模型的许可、已知限制

### Outs

- 视频（Wan 2.1）、音乐（ACE-Step 1.5）、LoRA、图像编辑（放 Deferred）
- 登录、多用户、后端存储、i18n
- 改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **脚手架与依赖** — `bunx create-vite`；先写 bunfig.toml；把过新的包以 vendor tarball 本地依赖引入；页面能检测 WebGPU 并 import `@huggingface/diffusers`。本 PLAN.md 已在 main。
2. **加载与文生图** — 加载 Bonsai Image 并显示进度；提示词 → 生成 → 显示图片；生成耗时。
3. **参数与画廊** — 尺寸、步数、seed；示例提示词；会话画廊与下载 PNG。
4. **超分对照** — Kandinsky ImageSR 2× 放大选中图片，原图 / 超分左右对照。
5. **测试与验收** — bun test；build；PR 附至少一张截图和一段运行视频（输入提示词 → 生成 → 改 seed 再生成 → 超分对照 → 下载）。录屏只录页面本身，要等生成完成、结果真正显示出来再结束。

## Stack rationale

- **Bun + Vite + TS**：与 AGENTS.md 一致；上游 npm 包面向打包器使用。
- **@huggingface/diffusers（WebGPU）**：真实运行上游库，本地免密钥。
- **Bonsai Image + Kandinsky ImageSR**：体积相对小、许可宽松（Apache 2.0 / MIT）。
- **shadcn/ui 风格极简面板**：与仓内 UI 约定一致。

## Deferred

- Wan 2.1 文生视频短片与导出 MP4。
- ACE-Step 1.5 本地作曲。
- LoRA 加载与切换。
- 图像编辑（Qwen-Image 编辑，注意许可）。
