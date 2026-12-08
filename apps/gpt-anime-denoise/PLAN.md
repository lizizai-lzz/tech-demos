# gpt-anime-denoise — 浏览器里去掉 GPT 二次元生图的鱼鳞纹

灵感来源（公开 X 备选，**不是**主人书签）：

- 来源帖：[CXP1080 开源 gpt-anime-denoise](https://x.com/CXP1080/status/2129905884272689284)（@CXP1080，2026-12-07 11:48 UTC / 北京时间 12-07 19:48；本例行查看时约 535 赞、711 收藏）
- 作者补充的仓库与在线版：[开源地址与演示入口](https://x.com/CXP1080/status/2129913860098244985)
- 上游：[CXP-2024/gpt-anime-denoise](https://github.com/CXP-2024/gpt-anime-denoise)（LICENSE 为 MIT；`examples/` 示例图不在 MIT 范围内，**禁止打包进本 demo**）
- 浏览器移植：[hhxki/GPT-anime-denoise-web](https://github.com/hhxki/GPT-anime-denoise-web)（MIT，沿用上游版权声明；在线版 https://hhxki.github.io/GPT-anime-denoise-web/ ）
- 模型：Real-ESRGAN anime（BSD 3-Clause）。普通去噪首次约 18 MB。人物分割模型约 176 MB，本 MVP **不下载**。

作者在 12 月 7 日这条帖里把工具讲清楚了：GPT 生图会在二次元 / 番剧画风里留下鱼鳞状纹理、碎片化细节和脏阴影。默认方案是先缩到 60%，用动漫超分 Real-ESRGAN 放回原尺寸，再做一次轻度 L0 梯度平滑（λ = 0.001）。缩小吃掉细密鳞纹，超分按干净动漫图补细节，L0 把色块内部的小起伏压平，大跳变的线条保留。社区已有 WebGPU 浏览器版，图片不上传。

本 demo 做一页中文对照台：用户丢进一张图，本地跑这条默认流水线，用拖拽对比滑杆看去噪前后。不调用 GPT 生图，不重画人物。

## Goal

单页中文对照台：上传一张二次元图，在浏览器本地按「缩 60% + Real-ESRGAN anime + L0 λ=0.001」去噪，并用前后对比滑杆看出鱼鳞纹被压掉、线条没有被重画。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 中文界面；页眉写明灵感来自 gpt-anime-denoise，并标明：**这是自研 playground，不是上游官方界面的逐像素复刻**
- 上传本地图片（拖拽或选择）；处理全程在浏览器，不上传到任何服务器
- 默认流水线对齐上游：预缩 60% → Real-ESRGAN anime 超分回原尺寸 → L0 平滑 λ=0.001
- 可调：预缩比例（默认 60）、L0 λ（默认 0.001）；提供「再跑一轮」：把输出再送进流水线，第二轮预缩 50%、λ=0.002（上游对细节密集图的做法）
- 前后对比：左右拖拽分割滑杆；可切换只看原图 / 只看结果
- 导出结果 PNG
- 推理优先 WebGPU（onnxruntime-web）。无 WebGPU 时自动落到 WASM，并在界面标明当前后端，保证云端 agent 仍能截图和录视频
- 模型：从 [models-v1 release](https://github.com/hhxki/GPT-anime-denoise-web/releases/tag/models-v1) 取 `esrgan.onnx`，放到本 app 的 `public/models/`，并附带 `REALESRGAN-LICENSE.txt`。若下载失败，用同一套「缩小再放大 + L0」的纯 canvas 近似作为标注清楚的后备，不能假装跑了 ESRGAN
- 示例图必须是本仓库原创或程序生成的「带鳞纹的二次元风」样张，**不要**复制上游 `examples/`（含角色立绘，许可证明确排除）
- 全程本地、免密钥；`bun install && bun run dev` 即可用
- `bun test`：至少覆盖 (1) 预缩 60% 的尺寸计算可复现；(2) L0 在一块平坦色加细噪声的合成图上降低高频起伏，同时保留一条高对比边缘不被抹掉
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖、上游与浏览器移植链接、模型许可、示例图边界、无 WebGPU 时的后备

### Outs

- 人物分割 / 磁性套索 / 自动抠人物（约 176 MB 实验模型）、上色修补画笔、安卓 APK、CLI、Claude Code / Codex skill 安装、调用任何生图 API、复制上游示例图与角色素材、多人、登录、后端存储、改本仓其他 app、改 `tracking/`

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；放入 `esrgan.onnx` 与许可文件（或准备好后备路径）；README 骨架。本 `PLAN.md` 已在 main。
2. **对照台与流水线** — 上传、预缩、ESRGAN（WebGPU，失败则 WASM）、L0、前后滑杆、导出 PNG；页眉标明后端。
3. **参数与第二轮** — 预缩比例、λ、再跑一轮；合成样张可一键载入。
4. **测试与验收** — 尺寸与 L0 边缘保留单测；build；PR 附至少一张截图和一段运行视频（载入样张或上传、跑默认去噪、拖动对比滑杆、导出；若走了后备，视频里要能看见后端标识）。

## Stack rationale

- **onnxruntime-web + Real-ESRGAN anime ONNX**：浏览器移植已经证明这条默认流水线能在本机跑，模型 BSD 3-Clause，约 18 MB，适合单页 demo。
- **L0 用 JS/TS 实现**：上游说明它是纯数学优化，不依赖大模型；自己实现便于单测「平坦噪声下降、边缘保留」。
- **WASM / 标明后备**：云端录屏环境不一定有 WebGPU。
- **Bun + Vite + React + shadcn/ui**：与 AGENTS.md 一致。
- **不搬示例图**：上游写明 `examples/` 不在 MIT 内。

## Deferred

- 局部保护笔刷、磁性套索、一键人物分割（需另下约 176 MB 模型）。
- 上色修补（画笔 / 吸管）。
- 与上游 Python 本地版的逐像素对齐（浏览器移植自己也说明结果可能略有差异）。
