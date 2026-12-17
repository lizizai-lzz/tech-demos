# caramel-2 — Caramel-2 本地拟人语音合成工作台（MLX，CPU 也能跑）

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[@naklecha 发布 Caramel-2](https://x.com/naklecha/status/2133038098212684116)（2026-12-16 03:14 UTC / 北京时间 12-16 11:14；本例行查看时约 8,255 赞、7,697 收藏、450 转发、411 回复、416,044 展示，附 94 秒试听视频）
- 上游：[naklecha/caramel-2](https://github.com/naklecha/caramel-2)（Apache-2.0，© 2026 Cloudy Softwares Inc.，NOTICE 要求保留署名 Cloudy https://cloudy.so；由 OpenBMB 的 VoxCPM2 蒸馏而来）
- 权重：[Hugging Face naklecha/caramel-2](https://huggingface.co/naklecha/caramel-2)，约 2.4 GB（model.safetensors 约 2.2 GB、vocoder.safetensors 约 183 MB、voices / tokenizer / config）
- 能力：11 亿参数英文 TTS；两个声音（caramel-2-female / caramel-2-male）；六种语气（normal、thinking、happy、excited、serious、shout）；停顿提示 `<p:200>` `<p:500>` `<p:900>`（只是提示，长度不完全精确）；直接写 "um," 或 "I... I think so" 就会有犹豫和结巴；笑声和呼吸由模型按语境自然产生；`--seed` 换一版；默认生成 4 版取最干净的一版，`--best-of 1` 只生成一版、约快一倍；输出 48 kHz WAV；上游自带本地网页 `web.py`（标准库 http.server，POST `/api/generate`）

为什么选它：主人的 X 书签（共 30 条）已全部记录在 tracking/seen-bookmarks.json，没有新的合格候选，所以走公开 X 兜底。Caramel-2 是 12 月 16 日开源的本地拟人语音模型，发布一天内就有八千多赞、七千多收藏，是这两天公开 X 上讨论度最高的开源 AI 技术之一。它免费、可商用、离线运行，能笑、能犹豫、能换语气，两个声音可以演一段对话，适合做成「输入台词 → 选声音和语气 → 听到人声」的可录屏 demo。和已做过的 ai-live-room、diffusers-js、lekhak-gpt 等都不重复。

注意（给实现者，已在 scout 的 Linux 无 GPU 机器上实测）：

- 上游只在 Apple Silicon 上测试，依赖 `mlx==0.32.5`。**Linux x86 上可以装 CPU 版 MLX**：按上游 requirements.txt 安装后，再执行 `uv pip install --python .venv/bin/python "mlx[cpu]==0.32.5"`（requirements 里的 `mlx==0.32.5` 在 Linux 上没有对应 wheel）。scout 实测 `mx.default_device()` 为 CPU，模型能加载并正常出声。
- 实测耗时（8 核 CPU、无 GPU、`--best-of 1 --steps 10`）：一句 4.16 秒的英文 "Hey, um... I'm Caramel. This is actually my voice." 用了约 495 秒（约 8 分钟）；Whisper 转写结果与原文一致（"Hey, um, I'm caramel. This is actually my voice."）。所以 CPU 上很慢：默认用 `best_of=1`，步数默认 10，台词控制在一两句；界面必须显示已用时间和「CPU 上每句可能需要数分钟」的提示，并防止重复提交。Apple Silicon 上按上游默认即可。
- tokenizers 版本必须是 requirements 里的 `0.22.2`；若装成 1.x，会报 `'tokenizers.Tokenizer' object has no attribute 'encode'`。
- 权重目录：`caramel.py` 在仓库根目录有 `model.safetensors` 时用根目录，否则用 `weights/`。把上游 `caramel.py`、`web.py`、`LICENSE`、`NOTICE` 复制进 `apps/caramel-2/engine/`（保留 Apache-2.0 LICENSE 和 NOTICE 署名），权重下载到 `apps/caramel-2/engine/weights/` 并加入 .gitignore。
- 本仓 app 用 Bun 启动：`bun run dev` 需要同时拉起 Python 引擎服务和前端（Vite）。可以写一个 Bun 脚本作为 `dev`：检查 / 创建 `.venv`、按平台装依赖、缺权重时下载权重、启动引擎，再启动 Vite 并把 `/api` 代理到引擎。`bun install && bun run dev` 必须一次跑通，README 写清 Python 3.12、uv、ffmpeg（可选）的要求。
- 不要用预录音频冒充模型输出。如果某环境确实无法生成，在 PR 里如实说明。

## Goal

做一个中文单页「Caramel-2 本地语音工作台」：输入英文台词，选声音、语气、停顿和 seed，由本机运行的 Caramel-2 合成 48 kHz 人声，可试听、看波形、下载，并能把男女两个声音的多句台词拼成一段对话。

## MVP

### In

- 前端 Bun + Vite（react-ts 或 vanilla-ts 均可）+ TS；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 本地 Python 引擎：复用上游 `caramel.py` 的 `CaramelEngine`（可基于上游 `web.py` 改），只监听 127.0.0.1；提供健康检查（模型是否已加载、当前设备 CPU / GPU）、生成接口（text、voice、tone、seed、steps、best_of）
- 中文界面；页眉写明基于 naklecha/caramel-2（Apache-2.0，Cloudy），标明「在你的电脑本地运行，台词不离开设备」
- 引擎状态：加载中 / 就绪 / 失败原因；显示运行设备
- 单句合成：台词输入（含 3–4 个示例台词按钮，展示 um、"I... I think"、`<p:500>`）；声音二选一；六种语气；seed（可随机 / 固定）；步数（默认 10）；best-of（默认 1）
- 生成中：显示已用时间和慢速提示，禁止重复点击；失败时显示中文错误
- 结果：音频播放器、简单波形（Web Audio 解码后绘制）、时长、生成耗时、参数摘要，可下载 WAV
- 会话历史：本次会话生成的多条结果，可回放、下载
- 双人对话：按行写剧本，每行选声音和语气；逐行生成后在浏览器里按顺序拼接（可在行间加停顿），播放整段并导出合并后的 WAV
- `cd apps/caramel-2 && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖台词校验（空文本、长度上限、停顿标记解析）、参数归一化（steps、best_of、seed 范围）和对话剧本按行解析
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来，含 Linux CPU 的 mlx[cpu] 说明）、权重约 2.4 GB、CPU 上的实测耗时、来源帖、上游仓库、Apache-2.0 许可与 NOTICE 署名、已知限制（仅英文、CPU 慢、停顿长度不精确）

### Outs

- 声音克隆、上传参考音频
- 中文或其他语言合成
- 流式播放（上游 Python 支持，放 Deferred）
- 登录、多用户、后端存储、i18n
- 改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **引擎与脚手架** — 复制上游引擎文件与许可；写按平台安装的脚本（Linux 加 mlx[cpu]，固定 tokenizers 0.22.2）；下载权重；引擎起服务并通过健康检查；`bunx create-vite`，先写 bunfig.toml；`bun run dev` 同时起引擎和前端，页面显示引擎状态和设备。本 PLAN.md 已在 main。
2. **单句合成与播放** — 台词、声音、语气、seed、步数、best-of；生成中计时；结果播放、波形、下载。
3. **示例与历史** — 示例台词按钮；会话历史回放与下载；参数摘要。
4. **双人对话** — 多行剧本，每行声音和语气；逐行生成、顺序拼接、整段播放和导出。
5. **测试与验收** — bun test；build；PR 附至少一张截图和一段运行视频（输入台词 → 生成 → 播放出声 → 换声音或语气再生成一次 → 双人对话拼接播放 → 下载）。录屏只录页面本身，要等音频真正生成并播放出来再结束；视频里保留声音。

## Stack rationale

- **Bun + Vite + TS 前端**：与 AGENTS.md 一致，界面轻、启动快。
- **上游 Python + MLX 引擎**：真实运行 Caramel-2，本地免密钥；MLX 在 Apple Silicon 上最快，Linux 上用官方 CPU 后端也能出声。
- **Vite 代理 /api**：前端和引擎同源，避开跨域，也符合上游本地页面的同源限制思路。
- **Web Audio**：解码 WAV 画波形、拼接对话，不需要额外服务。
- **shadcn/ui 风格极简面板**：与仓内 UI 约定一致。

## Deferred

- 流式播放：边生成边出声。
- 对话导出为带字幕的视频。
- 语气对比：同一句台词用六种语气各生成一版并排试听。
