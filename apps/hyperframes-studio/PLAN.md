# hyperframes-studio — HyperFrames HTML 视频编排与实时预览工作台

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[@HyperFrames_ 宣布突破 100k GitHub Stars](https://x.com/HyperFrames_/status/2133271225682260006)（2026-12-16；617 赞、453 转发）；同期公开 X 讨论极热，[@trending_repos](https://x.com/trending_repos/status/2132500965899350168) 登上 GitHub Trending #1（103k+ Stars，日增 2,700+），[@m4lkxx](https://x.com/m4lkxx/status/2133097689139060839) 相关帖子 2,396 赞 / 5,039 收藏
- 上游：[heygen-com/hyperframes](https://github.com/heygen-com/hyperframes)（Apache-2.0，HeyGen 开源的「Write HTML, render MP4」AI 视频编排框架）
- 核心包：
  - `@hyperframes/player`：零依赖嵌入式 Web Component（`<hyperframes-player>`），支持通过 `srcdoc` / `src` 直接在浏览器沙箱 iframe 中播放 HyperFrames HTML 合成工程，支持 `play()` / `pause()` / `seek(t)`、倍速、循环、`scenes` 场景跳转、`setRuntimeData()` 运行时参数注入与 `setColorGrading()` 调色
  - `@hyperframes/lint/browser`：零 Node 依赖的浏览器端规则引擎（`lintHyperframeHtml` / `shouldBlockRender`），可实时校验 HTML 合成文件是否存在渲染阻断错误或告警

为什么选它：主人的 30 条 X 书签已全部记录在 `tracking/seen-bookmarks.json`，没有新的未见书签，因此走公开 X 兜底。HyperFrames 是本周 GitHub 与 X 上讨论度最高的开源 AI 视频工具之一（刚破 10 万星），它把视频时间轴做成纯 HTML/CSS/JS 文件，天然适配 AI 编程代理，而且用 `@hyperframes/player` + `@hyperframes/lint/browser` 就能在浏览器里做出**即改即播、实时体检、可拖拽时间轴与调参**的单人工作台 MVP，零后端、纯前端即可跑通，和已有的 `apps/*` 完全不重复。

## Goal

构建一个极简中文浏览器工作台，让单人用户可以在线编辑 HyperFrames HTML 视频合成代码、切换内置科普/数据/动效模板、实时校验语法与可渲染性，并通过官方 `<hyperframes-player>` 即时预览、拖拽进度条、调色并导出可渲染的 `index.html`。

## MVP

**包含（In）：**
- **官方 `<hyperframes-player>` 实时舞台**：使用 `@hyperframes/player` 的 `<hyperframes-player>` 播放当前 HTML 合成（通过 `srcdoc` 注入），支持播放/暂停、时间轴拖拽、当前时间/总时长显示、0.5x/1x/1.5x/2x 倍速、循环播放、横屏 16:9 / 竖屏 9:16 画幅切换与全屏。
- **内置 3 套高质量中文可编辑 HyperFrames 模板**：
  1. 「AI 科普标题开场」（横屏 16:9，几何动效 + 逐字标题 + 章节卡片）
  2. 「数据增长动态卡片」（横屏 16:9，关键指标计数动画 + 柱状对比 + 字幕条）
  3. 「竖屏知识金句卡」（竖屏 9:16，适配 Reels / Shorts / 视频号，带进度条与关键词高亮）
  所有模板均遵循 HyperFrames 规范（`data-composition-id`、`data-start`、`data-duration`、`data-track-index`、可 seek 的 CSS/JS 动画），并能通过 `@hyperframes/lint/browser` 零报错校验。
- **运行时快捷调参面板**：无需手改代码即可调整主标题、副标题、主色调/强调色、动画节奏或调色参数（亮度/对比度/饱和度，优先复用 `setRuntimeData` / `setColorGrading` 或实时重编译模板），改动后立即同步到舞台。
- **代码编辑器 + 官方 `@hyperframes/lint/browser` 实时体检**：左侧/底部可切换查看和直接编辑完整 HTML 源码，每次改动自动调用 `lintHyperframeHtml(html)` 和 `shouldBlockRender(result)`，清晰展示错误/警告列表、规则名与是否可安全渲染状态。
- **一键导出**：支持下载当前 `index.html` 合成文件，并附带复制 `npx hyperframes render index.html` 本地渲染 MP4 命令。

**明确不包含（Outs）：**
- 不做服务端无头浏览器（Puppeteer + FFmpeg）在线渲染 MP4，避免重型后端依赖；本地渲染命令留给用户本机 CLI。
- 不做用户登录、多用户协作、云端工程存储或付费 AI 生成视频接口。
- 不做素材上传、音轨混音台、多轨剪辑拖拽（保持单页轻量）。
- 不做多语言 i18n（界面默认简体中文）。

## Tasks（垂直切片，按顺序交付）

1. **脚手架与依赖护栏**：在 `apps/hyperframes-studio/` 下先建 `bunfig.toml`（`minimumReleaseAge = 259200`），用 `bunx create-vite` 初始化 React + TypeScript + Tailwind + shadcn/ui，安装 `@hyperframes/player@0.10.44` 与 `@hyperframes/lint@0.10.44`（均发布于 2026-12-14，已满足 72 小时发布年龄护栏；避免拉取未满 72 小时的 `0.10.45+`）。确认 `bun install && bun run dev` 正常启动。
2. **模板库与官方播放器舞台切片**：编写 3 套符合 HyperFrames 规范的中文 HTML 合成模板（纯离线可播，不依赖外链字体/外链图），封装 `HyperframesStage` 组件接入 `<hyperframes-player>`，实现模板切换、播放/暂停、进度拖拽、倍速、循环与播放状态同步。
3. **实时校验切片（`@hyperframes/lint/browser`）**：接入 `lintHyperframeHtml` 与 `shouldBlockRender`，实现代码编辑区与实时体检面板（展示通过/告警/阻断状态及逐条问题），并为模板解析与 lint 适配逻辑补齐核心单元测试（`bun test`）。
4. **快捷调参 + 调色 + 导出切片**：实现可视化参数面板（标题/副标题/配色即时更新）和播放器调色滑块，补齐一键下载 `index.html`、一键重置模板、复制本地 `npx hyperframes render` 命令，并打磨极简中文界面与响应式布局。
5. **README 与录屏/截图验收**：编写 Agent 可读的一键本地启动 `README.md`，运行 `bun run build` 与 `bun test`，截取清晰的非空运行状态截图（至少 1 张，只截应用视口）与完整演示操作录屏（至少 1 段，展示模板切换、实时播放、修改标题/代码触发校验并更新画面，只录应用视口、勿录整块桌面），附到 PR 描述中。

## Stack rationale

- **Bun + Vite + React + TypeScript**：符合仓库约定，启动快、纯前端单目录自包含（`cd apps/hyperframes-studio && bun install && bun run dev`）。
- **`@hyperframes/player@0.10.44` & `@hyperframes/lint@0.10.44`**：直接使用 HyperFrames 官方浏览器运行时与浏览器规则引擎，展示原汁原味的「HTML 即视频时间轴」能力，且 `0.10.44` 已满 72 小时满足 `minimumReleaseAge = 259200`。
- **shadcn/ui + Tailwind CSS**：极简克制的深/浅工作室风格，聚焦视频舞台、时间轴与校验反馈。

## Deferred

- 接入本地 `hyperframes` CLI 桥接服务，实现浏览器内一键触发本地 MP4 导出。
- 接入 AI 助手侧栏，用自然语言按句修改当前 HTML 合成中的某一段动效或字幕。
- 场景列表（`scenes`）可视化时间轴与多章节缩略图预览。
