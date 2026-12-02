# eds-playground — Epic Design System 体验台

灵感来源（形态与组件库，**不调用任何 LLM、不接入 Epic 账号**）：

- 上游：[EpicGames/Epic-Design-System](https://github.com/EpicGames/Epic-Design-System)（MIT；Web 包 `@epicgames/eds-react`、tokens、icons；字体包为 OFL-1.1）
- 来源帖（公开 X 备选，非书签）：[Unreal Engine 宣布开源 Lore Desktop、Epic Design System（EDS）以及 Lore 的 VS Code 插件](https://x.com/UnrealEngine/status/2127785589877686720)（@UnrealEngine，2026-12-01 15:23 UTC；查看时约 547 赞、271 收藏）
- npm：`@epicgames/eds-react@3.13.0` 与开源宣布同一天发布（2026-12-01 14:34 UTC），当时未满 72 小时供应护栏。本 demo 钉 `3.12.0`（2026-11-14 发布）。字体包 `@epicgames/epic-typeface-inter@1.0.1`、`@epicgames/epic-typeface-recursive@1.0.1` 同日已满三天。

本 demo 用官方 React 组件库搭一个可切换密度的中文体验台，并放进一个小型「素材目录」工作台，让人能直接点、能对比疏密，看出刚开源的 EDS 在浏览器里长什么样。全程本地、无登录、无外部 API。

**商标边界（必须遵守）：** MIT 只覆盖代码，不授予 Epic / Epic Games / Epic Design System / Lore 等商标或 logo 使用权。本 app 使用自有名称「组件工坊」，文案里可以如实写「基于 Epic Design System」，但**不得**使用 Epic / Unreal / Lore 的 logo 或设计标志，也不得写成官方产品、官方文档站或得到 Epic 背书。详见上游 [TRADEMARKS.md](https://github.com/EpicGames/Epic-Design-System/blob/main/TRADEMARKS.md)。

## Goal

单页体验台：用官方 `@epicgames/eds-react` 展示密度主题和一套常用组件，并做成可搜索、可筛选的素材目录工作台，证明这套刚开源的设计系统能在本地前端里直接跑起来。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 将 `@epicgames/eds-react` 钉在**已满足 72 小时护栏**的 `3.12.0`。不要为了追 `3.13.0` 而关掉 `minimumReleaseAge`。安装前先写 `bunfig.toml`。同时安装 `react-is`（peer）以及官方字体包 `@epicgames/epic-typeface-inter@1.0.1`、`@epicgames/epic-typeface-recursive@1.0.1`，并在入口各 import 一次
- 根节点必须挂 EDS 的密度主题 class（`lowDensityThemeClass` / `highDensityThemeClass`）。页面提供可点的疏/密切换，切换后整页组件一起变
- 先对照钉死版本的实际导出写组件，不要假设 `3.13.0` 源码里的组件在 `3.12.0` 都有。建议至少用到：Button、IconButton、TextField、SearchInput、Select、Checkbox、Switch、RadioGroup、Slider、Tabs、Table、Tag 或 Chip、Tooltip、Snackbar 或 AlertBanner、Card、SegmentedControl。若某组件在 `3.12.0` 不存在，用同版本里最接近的替代，并在 README 注明
- 两个可见区域：① 组件展台（分组展示上述控件的常见状态：默认/禁用/不同尺寸或变体）；② 「素材目录」工作台——预置一份本地假数据（名称、类型、状态、更新时间），支持搜索、筛选、表格或列表、点选详情、一次写操作（例如标记收藏或归档）并用 Snackbar/Toast 反馈。工作台要像真的小工具，而不是纯 Storybook 墙
- 中文界面。自定义面板若要贴合 EDS 色板，优先用主题已经挂上的 CSS 变量；只有在确需 `themeVars` 时才加 `@vanilla-extract/vite-plugin`，不要为了用 VE 而用 VE
- 无 LLM、无登录、无 Epic/Unreal 账号、无外部 API
- `bun test`：覆盖目录搜索/筛选等关键逻辑（输入样例，断言过滤结果）
- `bun run build` 通过
- README：`bun install && bun run dev` 一键启动（给本地 agent 也能一次跑起来）、灵感/上游、版本钉选说明、商标与署名（MIT + OFL 字体）

### Outs

- Lore Desktop、Lore VS Code 插件、fork EDS 源码、使用 Epic/Unreal/Lore 的 logo 或官方品牌壳、改本仓其他 app、登录与云同步、多用户、设计稿编辑器、把 `3.13.0` 提前装上。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；钉住 `@epicgames/eds-react@3.12.0` 与字体包、`react-is`；README 骨架。本 `PLAN.md` 已在 main。
2. **主题壳** — 入口引入官方字体；根节点挂密度 class；疏/密切换生效；中文标题与出处说明（非官方）。
3. **展台 + 工作台** — 组件展台与素材目录（搜索、筛选、详情、Snackbar 反馈）全部用官方 EDS 组件搭起来。
4. **测试与验收** — 搜索/筛选单测；build；PR 附至少一张截图和一段运行视频（打开页、切换密度、浏览展台、在目录里搜索/筛选/点选并看到反馈）。

## Stack rationale

- **@epicgames/eds-react**：正是这条官方宣布开源的 Web 组件库，适合做成能点、能看密度变化的空跑 Demo。
- **钉 3.12.0**：遵守本仓 72 小时供应护栏；3.13.0 与宣布同日发布，等满三天再考虑升级。
- **Bun + Vite + React**：与 AGENTS.md 一致；纯前端、无后端。本页 UI 用 EDS，不必再套一层 shadcn。

## Deferred

- 等 `3.13.0` 满 72 小时后，对照变更日志考虑升级，并补上该版本新导出的组件（若有）。
- 可选：增加一套「用 / 不用官方字体」的对照，强调 Inter + Recursive Mono 对气质的影响。
