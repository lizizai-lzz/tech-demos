# pdfblood Lab — 零后端浏览器端 PDF 引擎工作台（WASM）

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/ohernandezdev/status/2137619961623330889 （2026-12-28，@ohernandezdev）
> 开源仓库：https://github.com/ohernandezdev/pdfblood （MIT，由 Blood 语言从零编写并编译为 WASM）

## Goal

在浏览器里做一个单用户、零后端的 **pdfblood** 本地工作台：用 `pdfblood.wasm` 在 Web Worker 中毫秒级把 PDF 解析为干净 Markdown、结构化表格（Markdown/CSV/JSON）与内嵌图片，无需浏览器引擎直接把 HTML 实时编译为 PDF，并支持旋转、选页与合并导出。

## MVP

**包含（单用户、主路径）：**
- **PDF 阅读、表格与图片提取（`open` / `read` / `extractImages`）**：开箱即加载内置真实示例 PDF（`print.pdf`），同时支持拖拽或选择本地 `.pdf`；Web Worker 内执行真实 WASM 解析并展示耗时（ms）、页数与文档元信息；左侧用 Canvas 绘制首页实时校样（文字坐标 + 内嵌图片），右侧切换查看 **Clean Markdown**、**结构化表格（Markdown / CSV / JSON 切换与复制/下载）**、**链接清单** 与 **提取图片画廊**。
- **无浏览器 HTML → PDF 实时编译（`fromHtml`）**：内置 3 个实用 HTML/CSS 预设（商业发票 Invoice、技术简报 Report、单页清单 Spec Sheet），支持左侧在线编辑代码、一键或防抖调用 `fromHtml()` 毫秒级生成真实 PDF 二进制（显示耗时 ms 与体积 KB），支持一键下载 `.pdf` 或直接「送入 Read 面板解析检验」。
- **页面编排与合并工具（`rotate` / `selectPages` / `merge`）**：对当前已加载的 PDF（或将示例 PDF 与刚生成的 HTML PDF 组合）执行真实旋转、页码筛选与多文档合并，实时反馈耗时（ms）与新页数，支持下载产物或送回 Read 面板验证。
- **一键本地启动说明**：在 `apps/pdfblood-lab/README.md` 中提供面向 Agent 可读的一键本地启动命令（`cd apps/pdfblood-lab && bun install && bun run dev`）。

**明确不做（Outs）：**
- 不做账号登录、多用户协作、云端存储或后端 API（所有 PDF 处理 100% 在本地浏览器 Web Worker 内完成）。
- 不做 OCR、扫描件识别或调用任何外部 LLM API。
- 不做复杂可视化 PDF 排版编辑器或自定义字体上传（保持单用户 MVP 聚焦引擎能力验证）。
- 不做多语言 i18n 切换（界面统一简洁中文/英文技术术语）。

## Tasks

按垂直切片顺序推进，每一步都产出可运行、可观察的端到端结果：

1. **脚手架、供应链护栏与 WASM 运行时就位**
   - 在 `apps/pdfblood-lab/bunfig.toml` 写入 `[install]\nminimumReleaseAge = 259200`（先于任何 `bun install`）。
   - 用 `bunx create-vite` 初始化 React + TypeScript 项目，配置 Tailwind CSS 与 shadcn/ui（极简轻盈风格）。
   - 因 `pdfblood` npm 包发布不足 72 小时，直接将上游 MIT 开源的浏览器 WASM 运行时（`browser.mjs`、`core.mjs`、`pdfblood.wasm`、`LICENSE`、`THIRD_PARTY.md`）与示例文件 `print.pdf` 放进 `apps/pdfblood-lab/public/pdfblood/`，搭建 Web Worker 桥接层并在页面上跑通示例 PDF 的 `open()` 与耗时读数。
2. **切片一：PDF 阅读、首页校样与多格式提取（Read & Tables）**
   - 接入拖拽/文件选择上传与「加载示例 PDF」按钮；在 Worker 中提取 Markdown、表格（Markdown / CSV / JSON）、链接、首页词框与 `extractImages` 内嵌图片。
   - 完成左右分栏 UI：左侧首页 Canvas 校样与指标条（耗时 ms / 页数 / 体积），右侧 Tab 切换 Markdown / 表格 / 链接 / 图片，附一键复制与导出。
3. **切片二：无浏览器 HTML → PDF 实时编译（`fromHtml`）**
   - 提供 3 套预设 HTML 模板与代码编辑器；在 Worker 中调用 `fromHtml()` 生成真实 PDF `Uint8Array`，展示生成耗时（ms）与体积。
   - 提供首页预览、一键下载 `.pdf` 以及「送入 Read 面板检验」闭环按钮。
4. **切片三：页面操作工具台（`rotate` / `selectPages` / `merge`）**
   - 支持选择旋转角度（90°/180°/270°）、页码范围筛选，以及将当前 PDF 与示例/HTML 生成 PDF 合并为新文档。
   - 展示操作耗时（ms）与结果页数，支持直接下载或一键回载至 Read 面板验收。
5. **收尾、关键逻辑测试与 PR 验收素材**
   - 为页码范围解析、表格 CSV/JSON 序列化与 Worker 消息封装补充精简单元测试（`bun test`）。
   - 编写 `apps/pdfblood-lab/README.md`（含 Agent 可读一键本地启动教程），执行 `bun run build` 校验零报错，录制运行截图与演示视频并附入 PR。

## Stack rationale

- **Bun + Vite + React + TypeScript**：符合仓库规范，`bun install && bun run dev` 秒级启动，无后端依赖。
- **shadcn/ui + Tailwind CSS**：极简克制的工具台视觉，组件现成，避免手写冗余样式。
- **静态托管 `pdfblood.wasm` + Web Worker**：绕开 72 小时 npm 新包 `minimumReleaseAge` 限制，同时保证 6 MB WASM 编译与大 PDF 解析不阻塞主线程 UI。

## Deferred

- 交互式 PDF 表单读取与 JSON 填表（`readForm` / `fillForm`）完整可视化表单编辑器。
- 密码保护 PDF 解密与加密导出（`PasswordError` 交互解锁流程）。
- 多文件批量抽取与基准测速对比模式。