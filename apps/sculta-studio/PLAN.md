# Sculta Studio — 浏览器里的 AI 级参数化 3D 建模工作台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/bebuu_ai/status/2135744599734010044 （2026-12-23，@bebuu_ai）
> 开源仓库：https://github.com/wrong-nebula/sculta （GPL-3.0，npm `sculta-3d@0.5.0`）

## Goal
在浏览器里做一个单用户的 **Sculta** 参数化 3D 建模工作台：用 `sculta-3d` WASM 引擎本地运行 `Sculta-Pipe` 声明式脚本，在 Three.js 视口中毫秒级渲染可交互 3D 模型、查看水密流形体检指标，并一键预览工程线稿与导出 GLB / STL / OBJ / SVG。

## MVP

**包含（单用户、主路径）：**
- **脚本与预设**：左侧极简 `Sculta-Pipe` 代码编辑器，内置 4–5 个可一键切换的预设模型（如：带倒角与通孔的法兰盘 `flange`、抽壳外壳 `enclosure`、C¹ 平滑 SDF 融合支架 `smooth_bracket`、多部件装配体 `assembly`），支持点击运行和 `Cmd/Ctrl + Enter` 快捷键求值。
- **浏览器内 WASM 求值与体检**：通过 `sculta-3d@0.5.0`（`sculta-3d/edge` + `sculta-3d/sculta.wasm`）纯本地求值，展示本次求值耗时（ms）和几何体检指标（`watertight`、`non_manifold_edges`、`volume` 等）；语法或几何报错友好展示、不崩溃，且每次会话都在 `finally` 中 `session.free()` 释放 WASM 内存。
- **Three.js 实时 3D 视口**：加载 Sculta 导出的 GLB 字节流并自动居中对焦，支持拖拽旋转/缩放、线框模式切换、重置视角。
- **无头产物预览与导出**：提供标签页切换查看 Sculta 内置的 **2D 技术工程图（`drawSvg`）** 与 **零 GPU 棚拍图（`renderPng`）**，并支持一键下载 GLB、STL、OBJ、SVG 文件。
- **依赖与协议护栏**：`apps/sculta-studio/bunfig.toml` 写明 `minimumReleaseAge = 259200`；锁定 `"sculta-3d": "0.5.0"`（2026-12-24 发布，满足 72 小时发布年龄护栏）。在 `README.md` 注明上游 GPL-3.0 协议与 Agent 可读的一键启动命令：`cd apps/sculta-studio && bun install && bun run dev`。

**明确不做（Outs）：**
- 不做账号、云端存储、多用户协作或分享链接。
- 不接外部 LLM API（不内置在线对话生成脚本，保持 100% 离线本地可跑）。
- 不做完整 CAD 鼠标草图绘制器或节点连线编辑器。
- 不做多语言切换（界面用简体中文）。

## Tasks（垂直切片，按序交付）

1. **脚手架与护栏**：在 `apps/sculta-studio/` 先建 `bunfig.toml`（`minimumReleaseAge = 259200`），用 `bunx create-vite` 初始化 React + TypeScript 项目，接入 shadcn/ui，安装 `sculta-3d@0.5.0` 与 `three` / `@types/three`，确认 Vite 开发与构建都能正确加载 `sculta-3d/sculta.wasm`。
2. **首次渲染闭环**：默认加载「法兰盘」`Sculta-Pipe` 预设 → WASM 求值生成 GLB → Three.js `GLTFLoader` 渲染到主视口并自动居中，同时展示求值耗时与 `invariants` 几何体检。
3. **预设、实时编辑与视口交互**：补齐 4–5 个展示 Sculta 特色能力（语义选择器 `vertical`/`top_rim`、CSG 布尔、`smooth_add`/`smooth_cut`、多部件装配）的预设，支持编辑运行、报错提示、线框开关与视角重置。
4. **工程图/棚拍预览与多格式导出**：接上 `drawSvg` 与 `renderPng` 预览切换，以及 GLB / STL / OBJ / SVG 一键下载；补齐窄屏布局与关键逻辑单测（预设脚本求值与报错恢复）。
5. **验收素材**：补全 `README.md`（含 GPL-3.0 说明和一键本地启动）；在真实运行的页面录制至少 1 张截图和 1 段视频（切换预设、修改脚本参数重新求值，并展示 3D 旋转与工程图 SVG 预览），附到唯一 PR。

## Stack rationale
- **Bun + Vite + React + TypeScript**：符合仓库规范，对 `sculta-3d/sculta.wasm` 静态资源加载友好。
- **`sculta-3d@0.5.0`（官方 WASM）**：零运行时依赖，纯浏览器内毫秒级运行，直接体验官方 `Sculta-Pipe`、`invariants`、`drawSvg` 与 `renderPng`。
- **Three.js + shadcn/ui**：Three.js `GLTFLoader` 直接渲染 Sculta 输出的 GLB 场景图，shadcn/ui 保持极简工具栏外壳。

## Deferred
- 接入本地 Ollama / MCP 协议，用自然语言实时生成并迭代 `Sculta-Pipe` 脚本。
- 支持 `session.tx("checkpoint" / "rollback")` 事务时间轴回退。
- STEP / 3MF 格式与多视角三视图尺寸标注导出。
