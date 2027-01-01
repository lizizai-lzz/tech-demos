# ThreeRT Worker Lab — Three.js 兼容场景与 Web Worker 多线程模拟实验室

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/ThreeRT3D/status/2138592162669642087 （开源链接回复：https://x.com/ThreeRT3D/status/2138592168055050611 ，2026-12-31，@ThreeRT3D）
> 开源仓库：https://github.com/meshy-dev/ThreeRT （MIT，npm `@threert/scene@0.2.1`）

## Goal

在浏览器里做一个单用户、零后端的 **ThreeRT Web Worker 模拟与场景实验室**：用 `@threert/scene` 构建与 Three.js 兼容的 3D 场景，实时模拟多达 9,600 张书页在气流中翻飞，支持一键在主线程与 Web Worker 间切换对比帧率与耗时，并支持 `cinematic` / `preview` 预设切换、ThreeRT 场景状态检查与 GLB/PNG 导出。

## MVP

**包含（单用户、主路径）：**
- **复现 @ThreeRT3D 核心场景与多场景切换**：默认主场景为阳光斜射的「大图书馆 Great Library」（程序化书架、穹顶天窗、体积感主光与暖色地坪），另提供「几何光影中庭 Procedural Atrium」与「悬浮画廊 Kinetic Gallery」共 3 个可切换场景，均零外部模型依赖、开箱即跑。
- **9,600 书页空气动力学模拟 + 一键切换 Main Thread / Web Worker**：
  - 使用 Three.js `InstancedMesh` 渲染 1,200 / 4,800 / 9,600 三档数量的弯曲书页，执行涡旋气流、湍流扰动、重力与书架边界反弹物理计算。
  - 一键在 **Main Thread** 与 **Web Worker（Transferable `Float32Array` 零拷贝双缓冲）** 之间切换；提供可选的「主线程 UI/逻辑负载」开关以放大主线程阻塞差异。
  - 实时遥测面板显示 **FPS、帧耗时（ms）、单步模拟耗时（ms）、卡顿帧数（>20ms）** 与双色实时折线图，直观呈现多线程卸载带来的帧率收益。
- **真实接入 `@threert/scene@0.2.1`（MIT）**：
  - 通过 `@threert/scene` 的场景 API 与 `RecordingEngine` / `SceneBinding` 记录当前场景图与参数，调用 `resolvePreset("cinematic" | "preview")` 驱动曝光、色调映射与光照预设切换。
  - 右侧可折叠 **ThreeRT Inspector** 抽屉实时展示 `SettingsDesc` / `SyncStats` JSON；支持调用 `@threert/scene` 的 `packGLB` / `encodePNG` 一键导出当前场景为 `.glb` 或高清 `.png`。
- **极简控制与交互**：轨道相机拖拽旋转/滚轮缩放、涡旋风力/湍流/书页数量调节、暂停/重置、无水印纯净画布（shadcn/ui 极简风）。
- **一键本地启动说明**：在 `apps/threert-worker-lab/README.md` 中提供面向 Agent 可读的一键本地启动命令（`cd apps/threert-worker-lab && bun install && bun run dev`）。

**明确不做（Outs）：**
- 不做账号登录、多用户同步、云端存储或任何后端服务（100% 浏览器本地运行）。
- 不依赖本地 Rust / wgpu 原生二进制渲染器（浏览器端以 Three.js WebGL 2 实时预览配合 `@threert/scene` 场景 DSL 与预设/导出管线，保证 `bun install && bun run dev` 零原生编译即开即用）。
- 不做自定义 glTF 上传编辑器或完整物理刚体碰撞器（聚焦大数量级书页实例化模拟与 Worker 性能对比）。
- 不做多语言 i18n 切换（界面以简洁中文为主、技术术语保留英文原词）。

## Tasks

按垂直切片顺序推进，每一步都交付可运行、可观察的端到端结果：

1. **脚手架、供应链护栏与依赖安装**
   - 先创建 `apps/threert-worker-lab/bunfig.toml`，写入 `[install]\nminimumReleaseAge = 259200`（先于任何 install）。
   - 用 `bunx create-vite` 初始化 React + TypeScript 应用，接入 Tailwind CSS + shadcn/ui 极简组件（Button、Slider、Tabs、Badge、Switch、Sheet/Drawer）。
   - 安装 `three`、`@types/three` 与 `@threert/scene`，确认 `bun run dev` 与 `bun run build` 零报错启动。
2. **大图书馆 3D 场景与 `@threert/scene` 预设/录制桥接**
   - 构建「大图书馆 Great Library」、「Procedural Atrium」、「Kinetic Gallery」三套程序化 3D 场景（含暖色天窗主光、柔阴影、书架阵列、轨道控制）。
   - 接入 `@threert/scene`：同步场景结构到 `RecordingEngine` / `SceneBinding`，接入 `resolvePreset("cinematic" | "preview")` 控制曝光与光影氛围，打通右侧 ThreeRT Inspector 实时 JSON 视图。
3. **9,600 书页实例化模拟与 Main Thread / Web Worker 双引擎**
   - 实现独立的纯函数物理内核 `simulationCore.ts`（涡旋场 + Curl/正弦湍流 + 翻页自转 + 地面/边界回弹，直接写入紧凑 `Float32Array` 4x4 矩阵缓冲）。
   - 封装 `worker.ts`（使用 `postMessage(buffer, [buffer])` 零拷贝双缓冲乒乓传输）与主线程执行器，UI 一键切换 **Main Thread / Web Worker**、书页数量（1,200 / 4,800 / 9,600）、风力/湍流参数与主线程负载开关。
4. **实时性能遥测与对比折线图**
   - 在画布角落与侧栏实现轻量级遥测 HUD：实时统计 FPS、frame ms、sim step ms、卡顿帧计数，并用 Canvas/SVG 绘制最近 120 帧的双色实时折线图，切换线程模式时标记切换竖线，对比一目了然。
5. **GLB / PNG 导出、核心单测与文档验收**
   - 利用 `@threert/scene` 的 `packGLB` 与 `encodePNG` 实现一键导出当前书页/场景快照（`.glb`）与当前画布截图（`.png`）。
   - 为 `simulationCore.ts`（矩阵输出合法性、边界约束、确定性步进）和 `@threert/scene` 预设/导出封装补齐 `bun test` 单元测试。
   - 完善 `apps/threert-worker-lab/README.md`（含 Agent 可读一键本地启动教程），完成真机浏览器运行验证并录制 PR 截图与运行视频。

## Stack rationale

- **Bun + Vite + React + TypeScript**：符合 monorepo 规范，`bunx create-vite` 冷启动与热更新极快，原生支持 `new Worker(new URL("./sim.worker.ts", import.meta.url), { type: "module" })`。
- **`@threert/scene@0.2.1`（MIT）**：ThreeRT 官方开源场景包（发布已超 72 小时，天然通过 `minimumReleaseAge = 259200`），提供真实的 ThreeRT 场景录制、`cinematic` / `preview` 预设与 `packGLB` / `encodePNG` 工具。
- **Three.js（WebGL 2 `InstancedMesh`）**：单次 draw call 高效绘制 9,600 张动态书页，兼容无头浏览器录制截图/视频与常规桌面 GPU。
- **shadcn/ui + Tailwind CSS**：极简深色工作室界面，把视觉焦点让给 3D 场景与实时性能对比曲线。

## Deferred

- 接入 ThreeRT 原生 Rust/wgpu 硬件光追渲染器桥接（当本地装有 `threert-render` CLI 时）。
- `SharedArrayBuffer` + `Atomics` 无锁同步模式对比（需 COOP/COEP 响应头）。
- 自定义上传 `threert/the-great-library` 完整高精度 glTF 资产包。
