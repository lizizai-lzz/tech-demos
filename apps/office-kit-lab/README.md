# Office Kit Lab

浏览器内的 **Extend Office Kit** 演示：用 Rust 编译的 WASM 在本地解析 Word / PowerPoint、导出 Agent 友好的 Block JSON、对 Word 做段落级双向回写，并实时将 Office Chart XML 渲染为矢量 SVG。

上游项目：[extend-hq/office-kit](https://github.com/extend-hq/office-kit)（**MIT** 许可证）。本 Demo 使用 npm 包 `@extend-ai/pages@0.6.7`、`@extend-ai/slides@0.6.4`、`@extend-ai/office-charts@0.4.0`。

## Agent 一键本地启动

```bash
cd apps/office-kit-lab
bun install
bun run dev
```

浏览器打开终端提示的本地地址（默认 `http://localhost:5173`）。无需 API Key，解析与渲染均在浏览器内完成。

## 功能概览

| 模块 | 包 | 能力 |
| --- | --- | --- |
| Word 工作台 | `@extend-ai/pages` | 内置/拖拽 `.docx`、`.odt`；解析耗时、HTML 预览、Block JSON；段落编辑 + `serialize_docx_wasm` 导出 |
| 幻灯片透视 | `@extend-ai/slides` | 内置/拖拽 `.pptx`、`.odp`；页码导航、HTML 预览、`parse_presentation_bundle_wasm` |
| 图表实验室 | `@extend-ai/office-charts/full` | 4 种 2D/3D 预设；滑块调参 / XML 编辑；`renderChart` SVG 下载 |

## 脚本

- `bun run dev` — 开发服务器
- `bun run build` — 生产构建
- `bun test src` — 关键解析 / 回写 / 图表渲染单测
- `python3 scripts/generate-samples.py` — 重新生成 `public/samples/` 示例文档（可选）

## 依赖护栏

`bunfig.toml` 中 `minimumReleaseAge = 259200`（72 小时）限制过于崭新的 npm 版本进入安装。