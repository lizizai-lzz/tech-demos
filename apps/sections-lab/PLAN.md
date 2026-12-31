# Sections Lab — WebGL 2 / GLSL 3D 体积剖切与内部结构工作台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/gokayfem/status/2137264168567001181 （2026-12-27，@gokayfem）
> 开源仓库：https://github.com/gokayfem/sections （MIT-0 无署名许可，纯 WebGL 2 + GLSL 体积 SDF 光线步进剖切管线）

## Goal

在浏览器里做一个单用户、零后端的 **Sections** GLSL 体积剖切工作台：用 WebGL 2 实时从任意方向剖切 10 个由内而外建模的 3D 标本，点击剖面任意部位查看结构解剖与工程依据，同步切换 2D 平面材质切片图（Slice Map），并支持微距渐进采样渲染（Macro Studio）与 PNG 导出。

## MVP

**包含（单用户、主路径）：**
- **上游 MIT-0 GLSL 体积剖切引擎接入**：直接复用 `gokayfem/sections` 上游 `src/` 中的纯 GLSL 着色器（`common.glsl`、`vertex.glsl`、`light.glsl`、`photo.glsl`、`resolve.glsl` 与 `0.glsl`–`9.glsl`）、`presets.json` 与 `records.json`（保留上游 `LICENSE` / MIT-0 说明），在 React + TypeScript + WebGL 2 Canvas 中实时编译与渲染全部 10 个标本（6205 轴承、棒球、钢芯铝绞线、火花塞、柑橘、原木段、紫水晶晶洞、机油滤清器、动圈扬声器、蜂窝夹芯板）。
- **任意方向剖切与自由视角操控**：支持拖动/输入毫米级 **Offset** 剖切偏移、切换剖切轴向/预设视角（**Detail** 特写剖面与默认总览）、独立拖拽旋转物体、滚轮缩放、Shift+拖拽平移。
- **点击解剖（Anatomy）、平面切片图（Slice Map）与工程依据（Evidence）**：点击 3D 剖面上的任意部件高亮并读取该零件名称与功能说明；一键切换到平视 2D **Slice Map** 模式查看剖切平面上的精确材质边界；侧栏展示该标本的参考来源、建模参数与未建模项（`records.json`）。
- **微距渐进渲染（Macro Studio）与 PNG 导出**：切换 **Macro** 模式后静止画面自动渐进累积采样（最高 96 samples），支持调节焦距（Lens Focus）与一键导出当前画布为 PNG。
- **着色器源码抽屉（Shader Inspector）**：允许在右侧抽屉只读查看当前标本对应的 GLSL SDF 建模源码与管线参数，方便开发者理解如何把任意新物体接入这套剖切管线。
- **一键本地启动说明**：在 `apps/sections-lab/README.md` 中提供面向 Agent 可读的一键本地启动命令（`cd apps/sections-lab && bun install && bun run dev`）。

**明确不做（Outs）：**
- 不做账号登录、多用户协作、云端存储或任何后端 API（100% 浏览器本地 WebGL 2 运行）。
- 不打包上游 Python 离线视频渲染/ElevenLabs 音频管线（仅保留交互式 WebGL 2 浏览器工作台与 MIT-0 资产，不含第三方音频）。
- 不做可视化 3D CAD 建模器或自定义 STL/STEP 上传转换（保持单用户 MVP 聚焦 GLSL 体积剖切体验）。
- 不做多语言 i18n 切换（界面保留简洁中英双语技术标签与上游英文工程依据原文）。

## Tasks

按垂直切片顺序推进，每一步都产出可运行、可观察的端到端结果：

1. **脚手架、供应链护栏与上游 GLSL 资产就位**
   - 先创建 `apps/sections-lab/bunfig.toml`，写入 `[install]\nminimumReleaseAge = 259200`（先于任何 `bun install`）。
   - 用 `bunx create-vite` 初始化 React + TypeScript 项目，配置 Tailwind CSS 与 shadcn/ui（极简暗色/浅色工坊风，以暗色视口突出剖面质感）。
   - 从 `https://github.com/gokayfem/sections` 同步 MIT-0 上游着色器（`common.glsl`、`vertex.glsl`、`light.glsl`、`photo.glsl`、`resolve.glsl`、`0.glsl`–`9.glsl`）、`presets.json`、`records.json` 与 `LICENSE` 到 `apps/sections-lab/src/sections-core/`；打通 WebGL 2 上下文与首个标本（如 7 号机油滤清器或 0 号轴承）的实时剖切渲染。
2. **切片一：10 标本切换、毫米级剖切平面与交互相机**
   - 接入全部 10 个标本选择器与 `presets.json` 的默认/Detail 视角预设。
   - 实现拖拽旋转、滚轮缩放、Shift+拖拽平移，以及剖切平面 **Offset (mm)** 滑块/精确数值输入与剖切方位调节，确保帧率流畅且在无 WebGL 2 环境给出清晰提示。
3. **切片二：点击部位拾取（Anatomy）、Slice Map 与 Evidence 面板**
   - 移植上游材质 ID 拾取逻辑：点击画布任意剖面像素即可识别对应部件，在侧栏高亮并展示功能解释。
   - 实现 **Slice Map** 2D 平面材质分布切换与 **Evidence**（documented / model / unknown / links）折叠面板。
4. **切片三：Macro 渐进采样、焦距控制、Shader Inspector 与 PNG 导出**
   - 实现 **Macro** 渐进采样（静止自动累积至 96 samples 并显示进度）与焦距滑块、一键 **Save PNG** 下载。
   - 增加只读 **GLSL Inspector** 抽屉展示当前标本 SDF 代码；补全关键纯函数单元测试（preset/record 解析、剖切偏移边界、部件 ID 映射）与 `README.md` 一键启动说明。
5. **验收、截图与录屏**
   - 运行 `bun install`、`bun run build`、`bun test` 与 `bun run dev`，实测至少 3 个标本的实时剖切、点击解剖、Slice Map 切换与 Macro 渲染，录制运行截图与演示视频并附入唯一 PR。

## Stack rationale

- **Bun + Vite + React + TypeScript**：满足仓库 `bun install && bun run dev` 自包含要求，Vite 对 `.glsl?raw` 静态导入支持开箱即用，零后端即可运行。
- **原生 WebGL 2 + 上游 MIT-0 GLSL 着色器**：直接运行作者的体积 SDF 光线步进与渐进采样管线，避免重写或失真，同时彻底免除重型 3D 引擎依赖。
- **Tailwind CSS + shadcn/ui**：极简工业仪表盘风格，把视觉焦点留给 3D 剖面画布。

## Deferred

- 允许用户在浏览器内在线编辑并热重编译自定义 GLSL SDF 表达式。
- 双剖切平面（L 型/四分之一剖切）与动画扫切 GIF/WebM 导出。
- 接入自定义 3D 标尺标注与剖面面积估算。
