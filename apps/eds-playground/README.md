# 组件工坊

基于 [Epic Design System](https://github.com/EpicGames/Epic-Design-System) 的非官方中文体验台，展示 `@epicgames/eds-react` 常用组件，并提供带搜索/筛选的本地「素材目录」小工具。

**灵感来源：** [Unreal Engine 在 X 上宣布开源 Epic Design System 等（2026-12-01）](https://x.com/UnrealEngine/status/2127785589877686720)

**上游仓库：** [EpicGames/Epic-Design-System](https://github.com/EpicGames/Epic-Design-System)（MIT）

## 一键启动

```bash
bun install && bun run dev
```

在 `apps/eds-playground` 目录下执行上述命令即可本地运行（需已安装 [Bun](https://bun.sh)）。

## 版本钉选

| 包 | 版本 | 说明 |
| --- | --- | --- |
| `@epicgames/eds-react` | **3.12.0** | 满足本仓 72 小时 `minimumReleaseAge` 护栏；`3.13.0` 截至搭建日尚未满 72 小时 |
| `@epicgames/epic-typeface-inter` | 1.0.1 | OFL-1.1 |
| `@epicgames/epic-typeface-recursive` | 1.0.1 | OFL-1.1 |
| `react-is` | 与 React 对齐 | `eds-react` peer |

`bunfig.toml` 中的 `minimumReleaseAge = 259200` **请勿删除**。

### 3.12.0 组件对照

本 demo 对照 **3.12.0 实际导出** 选用组件；PLAN 中列出的控件在该版本均可直接导入，**无替代项**（与 3.13.0 源码的差异未在本次范围内核查）。

## 其他命令

```bash
bun test      # 素材目录搜索/筛选逻辑单测
bun run build # 生产构建
```

## 许可与署名

- 应用代码：遵循上游 EDS 相关包的 **MIT** 许可（见各包内 `LICENSE`）。
- 字体：`@epicgames/epic-typeface-*` 为 **OFL-1.1**。
- **商标：** MIT 仅覆盖代码，不授予商标权。本应用名称为「组件工坊」，可如实说明基于 Epic Design System，但**不得**使用 Epic / Epic Games / Unreal / Lore 的 logo 或设计标志，亦不得声称为官方产品或获 Epic 背书。详见上游 [TRADEMARKS.md](https://github.com/EpicGames/Epic-Design-System/blob/main/TRADEMARKS.md)。