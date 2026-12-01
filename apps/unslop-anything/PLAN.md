# unslop-anything — Unslop Anything 诊室（空跑检测台）

灵感来源（形态与规则，**不调用任何 LLM、不自动改真实仓库**）：

- 上游：[erkamyaman/unslop-anything](https://github.com/erkamyaman/unslop-anything)（MIT；`npx unslop-anything detect`，33 条无模型、无网络的检测规则）
- 来源帖（公开 X 备选，非书签）：[Ram Maheshwari 介绍 Unslop Anything](https://x.com/rammcodes/status/2127403800659181964)（@rammcodes，2026-11-30；查看时约 1,276 赞、1,576 收藏）
- 易混项目：同名热门技能 [heydamir/unslop](https://github.com/heydamir/unslop) 是另一套「靠 Agent 改界面」的 skill，**不是**本 demo 的上游。本 demo 选 Unslop Anything，是因为它带可独立运行的确定性检测器，适合做成不接模型的单页诊室。

本 demo 用官方检测器扫描几套预置的「AI slop」样板源码，把命中规则和分数做成可见的诊断台，并提供手写的「治疗后」对照界面。全程本地、无登录、无外部 API。

## Goal

单页诊室：对预置样板跑 Unslop Anything 的官方规则，给出诊断和前后对照，展示「去 AI 味」检测在不接大模型时也能看懂、能点。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 将 `unslop-anything` 钉在**已满足 72 小时护栏**的版本。撰写时 npm 最新是 2026-11-30 的 `3.3.1`（装不上）；`3.3.0`（2026-11-29）同样未满三天。应钉 `3.2.0`（2026-11-25 发布）或当时已满 72 小时的最新版，不要为了追新而关掉 `minimumReleaseAge`
- 至少两套（建议三套）预置样板，例如：紫渐变仪表盘、带 AI 横幅的卡片首页、带「Trusted by 10,000+」的落地页。每套同时提供：可渲染的「治疗前」界面、供检测器扫描的源码片段、手写的「治疗后」对照界面（干净、有产品个性，不是另一套白卡片默认风）
- 用官方 CLI 检测，而不是手写 33 条规则的再实现：在构建或本地脚本里对样板源码执行 `bunx unslop-anything detect --json`（或该版本等价命令），把报告嵌进页面。页面展示分数/命中规则/简短说明，并能来回切换治疗前/治疗后
- 中文界面；规则 id 可保留英文，配一句中文解释
- 无 LLM、无登录、无外部 API、不扫描用户机器上的任意仓库
- `bun test`：对样板源码跑官方检测器，断言关键规则会被命中（如渐变、emoji 图标、假数据 stat、nested cards 等，以 `3.2.0` 实际输出为准）；治疗后对照页的源码应明显更干净或单独注明「对照为手写，不经自动修复」
- `bun run build` 通过
- README：`bun install && bun run dev` 一键启动（给本地 agent 也能一次跑起来）、灵感/上游、空跑边界、版本钉选说明

### Outs

- 调用大模型做自动 `treat` / 重绘、接入 fal/Replicate/OpenAI/Higgsfield 出图、扫描任意远程 URL、改本仓其他 app、把 heydamir/unslop 当成依赖、登录与云同步、多用户、CI 门禁产品化。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；钉住合格的 `unslop-anything@3.2.0`；README 骨架。本 `PLAN.md` 已在 main。
2. **样板与检测** — 写齐治疗前样板源码；用官方 `detect --json` 生成报告并接到页面上的诊断列表。
3. **诊室 UI** — 样板切换、治疗前/治疗后对照、规则命中高亮；shadcn/ui 做壳，样板本身要看得出 slop 和治疗后的差别。
4. **测试与验收** — 检测器单测；build；PR 附至少一张截图和一段运行视频（打开页、切换样板、查看命中规则、拨动治疗前后对照）。

## Stack rationale

- **unslop-anything 官方检测器**：正是本周这条帖子在讲的能力——33 条规则读代码、不靠模型，适合做成可复现的空跑 Demo。
- **预置样板 + 手写对照**：自动 `treat` 依赖 Agent/LLM，本仓惯例是先给可演示的干净形态，且主人没有可绑卡的计费方式，故不做在线模型修复。
- **Bun + Vite + React**：与 AGENTS.md 一致；纯前端、无后端。

## Deferred

- 可选：在浏览器里粘贴一小段 HTML/JSX，用构建时打包的检测逻辑做即时扫描（仍不接模型）。
- 等 `3.3.x` 满 72 小时后，再考虑把 style preset（material-you / monochrome / editorial）做成对照皮肤切换。
- 若以后要演示真实 `treat`，再单独评估本地模型，不在本 MVP 里做。
