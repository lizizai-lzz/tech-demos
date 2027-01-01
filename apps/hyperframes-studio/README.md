# HyperFrames Studio

极简中文 HyperFrames HTML 视频编排与实时预览工作台（MVP）。在浏览器里编辑合成 HTML、切换内置模板、实时 lint 体检，并通过官方 `<hyperframes-player>` 即改即播。

## 一键本地启动（Agent / 人类通用）

```bash
cd apps/hyperframes-studio
bunfig.toml   # 已包含 minimumReleaseAge = 259200（安装前护栏）
bun install
bun run dev
```

默认开发地址：`http://localhost:5173`

## 其他命令

| 命令 | 说明 |
| --- | --- |
| `bun run build` | 生产构建（`tsc` + `vite build`） |
| `bun test` | 模板 lint 与校验门控单元测试 |
| `bun run preview` | 预览构建产物 |

## 依赖版本（固定）

- `@hyperframes/player@0.10.44`
- `@hyperframes/lint@0.10.44`
- GSAP 以内联脚本写入模板 HTML（无 CDN 外链）

## 功能概览

- **舞台**：`<hyperframes-player>` + `srcdoc` 实时播放；播放/暂停、进度拖拽、倍速、循环、16:9 / 9:16、全屏
- **模板**：3 套离线中文合成（AI 科普开场、数据增长卡片、竖屏金句），均通过 `@hyperframes/lint/browser` 零错误校验
- **体检**：`lintHyperframeHtml` + `shouldBlockRender`，错误阻断预览
- **调参**：标题/副标题/配色/节奏与舞台调色滑块
- **导出**：下载 `index.html`；复制 `npx hyperframes render index.html`

## 目录要点

- `src/lib/templates/` — 三套 HyperFrames HTML 生成器
- `src/lib/lint-workbench.ts` — 浏览器端 lint 封装
- `src/components/HyperframesStage.tsx` — 官方播放器舞台

上游文档：[HyperFrames](https://github.com/heygen-com/hyperframes) · [Player README](https://www.npmjs.com/package/@hyperframes/player)