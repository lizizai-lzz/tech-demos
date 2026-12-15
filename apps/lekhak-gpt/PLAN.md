# lekhak-gpt — 任意字体文字 → 像手写一样逐笔写出的动画书写台

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[@dprophecyguy 发布 lekhak-GPT](https://x.com/dprophecyguy/status/2132136167844028432)（2026-12-13 15:30 UTC / 北京时间 12-13 23:30；本例行查看时约 31 赞、13 收藏、5 转发、1,358 展示，附 26 秒演示视频）
- 上游：[vijayksingh/lekhak-gpt](https://github.com/vijayksingh/lekhak-gpt)（代码与模型权重均为 MIT；约 1000 万参数的小 transformer「rem2」，输入一个字体文件和一段文字，输出钢笔笔画：落笔位置、路径、沿途笔宽和时间。Rust 核心编译成 WebAssembly，浏览器里可选 WebGPU 加速；另有 Swift 包）
- 上游自带示例字体：`fonts/caveat/Caveat.ttf`、`fonts/dancingscript/DancingScript.ttf`（均为 SIL Open Font License）

为什么选它：主人的 X 书签（共 30 条）已全部记录在 tracking/seen-bookmarks.json，没有新的合格候选，所以走公开 X 兜底。lekhak-GPT 是 12 月开源的浏览器端小模型：给它任意 TTF/OTF 字体和文字，它自己决定笔画顺序、在哪里抬笔、字母 o 往哪个方向绕，然后按时间把字「写」出来。画面直观、非常适合录屏（文字一笔一笔被写出来），全程本地、免密钥；和已做过的 sketch-svg-match（手绘找图标）、motion-dictionary（动效词典）、live2d-from-image（立绘绑定）都不重复。

注意（给实现者）：

- npm 上**没有**发布 `lekhak-gpt` 包，仓库里也没有预编译的 `npm/dist/` 和 `npm/model/`。需要从源码构建：安装 Rust（含 `wasm32-unknown-unknown` target），在仓库根目录运行 `scripts/build-npm.sh`，产物是 `npm/dist/`（index.js、lekhak-gpt.wasm、gpu.js）和 `npm/model/`（meta.json、model-f16.safetensors，约 20 MB，来自 `Sources/LekhakGPT/Resources/model/`）。把构建产物（或用 `npm pack` 得到的 tarball）放进本 app 目录并作为本地依赖引用，保证 `bun install && bun run dev` 一次成功，不要求使用者自己装 Rust。若构建 wasm 确实失败，退路：用上游已有逻辑无法替代时，在 README 写清楚失败原因，不要用假数据冒充模型输出。
- 权重文件约 20 MB，超过 jsDelivr 单文件 20 MB 限制，必须由本 app 自己 serve（放在 public/ 或作为静态资源打包），并在 `loadWriter({ wasm, meta, weights })` 里显式传入 URL。
- 上游建议在 Worker 里调用 `write`，避免卡住页面（参考 `examples/browser/worker.js`）。
- 仅支持拉丁字母；中文、emoji 和多数符号写不好或写不出来。界面可以是中文，但默认示例文字和输入校验要面向拉丁字母，对非拉丁字符给出提示。

## Goal

做一个中文单页「手写书写台」：输入一段拉丁文字、选一个字体（内置两款或上传自己的 TTF/OTF），由 lekhak-GPT 在浏览器里算出钢笔笔画，然后像真人一样逐笔把文字写出来，可调书写风格、速度，并可导出 SVG。

## MVP

### In

- Bun + Vite（react-ts 或 vanilla-ts 均可）+ TS；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 中文界面；页眉写明灵感来自 vijayksingh/lekhak-gpt（MIT），并标明本 demo 在浏览器本地运行真实的 lekhak-GPT 模型（WASM / WebGPU）
- 文本输入（多行，按 `\n` 分行；拉丁字母），默认示例文字如 `Hello there\nHave a nice day`
- 字体选择：内置 Caveat、Dancing Script（从上游复制，保留 OFL 许可文件）；支持上传自己的 .ttf / .otf
- 「书写」按钮：在 Worker 中加载模型并调用 `writer.write(text, { font, size, hand, tries, seed })`；显示加载 / 书写状态、耗时、当前引擎（`writer.engine`：webgpu 或 wasm）、笔画数
- 画布动画：用 `strokesAt(page, ms)` 按时间逐笔绘制，按每段的笔宽画线，单个点画圆点；播放 / 暂停 / 重播；进度条可拖动；速度倍率（如 0.5× / 1× / 2× / 4×）
- 参数：`hand`（exact / natural / loose）、`seed`（换一种写法）、`tries`（1 或 8）、字号
- 可选对照：旁边用同一字体直接渲染原文字（普通文本排版），与手写结果并排对比
- 导出：下载 SVG（`toSVG(page)`）
- 笔顺可视化（加分项）：按笔画顺序给笔画编号或着色，帮助看出模型决定的笔画顺序和抬笔
- 全程本地、免密钥；`cd apps/lekhak-gpt && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖 (1) 输入校验：拉丁文字通过，含中文 / emoji 时给出提示；(2) `strokesAt` 相关的时间切片或进度计算（若直接用上游函数，则测试本 app 对进度 / 速度换算的纯函数）
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来，包含预构建产物的说明）、来源帖、上游仓库、MIT 许可以及字体 OFL 许可、已知限制（仅拉丁字母、连笔字体较弱等）

### Outs

- 中文 / 日文等非拉丁文字书写、手写识别、登录、多用户、后端存储、i18n
- Swift / iOS 端
- 改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **构建上游与脚手架** — 克隆上游，装 Rust + wasm32 target，运行 `scripts/build-npm.sh`，把 `npm/dist` 与 `npm/model` 收进 `apps/lekhak-gpt/`（本地依赖或静态资源）；`bunx create-vite`；先写 bunfig.toml 再安装；页面能加载模型并在控制台 / 页面显示 `writer.engine`。本 PLAN.md 已在 main。
2. **书写与动画** — 文本输入、字体选择（内置两款 + 上传）、Worker 调用 write；画布按时间逐笔绘制，播放 / 暂停 / 重播 / 进度拖动 / 速度倍率。
3. **参数与对照** — hand / seed / tries / 字号；状态栏（耗时、引擎、笔画数）；原字体排版与手写结果并排对照；非拉丁字符提示。
4. **导出与笔顺** — 下载 SVG；笔顺编号 / 着色（加分项）。
5. **测试与验收** — bun test；build；PR 附至少一张截图和一段运行视频（输入文字 → 点击书写 → 文字逐笔写出 → 切换字体或 seed 再写一次 → 导出 SVG）。录屏只录页面本身。

## Stack rationale

- **Bun + Vite + TS**：与 AGENTS.md 一致；上游说明 loadWriter 在 Vite 下可用，本 demo 仍显式传入 wasm / meta / weights 的 URL 更稳。
- **lekhak-GPT（WASM + 可选 WebGPU）**：真实运行上游模型，本地免密钥，约 20 MB 权重一次加载。
- **Canvas 2D**：上游浏览器示例即用 Canvas 按笔宽逐段描线，直接复用这一思路。
- **Web Worker**：上游建议，避免书写时卡住页面。
- **shadcn/ui 风格极简面板**：与仓内 UI 约定一致。

## Deferred

- 把书写动画导出为视频 / GIF。
- 多字体对比：同一句话用不同字体书写并排播放。
- 信纸 / 黑板等背景样式。
