# 手绘草图找图标（sketch-svg-match playground）

中文单页演示：在画板上随手画几笔，从 Lucide（可选合并 Tabler）图标集中按形状相似度实时检索结果。匹配引擎为 [Anthony Fu](https://github.com/antfu) 的 [sketch-svg-match](https://github.com/antfu/sketch-svg-match)（MIT），本应用使用 vendored 源码而非 npm 包。

## 一键本地启动

```bash
cd apps/sketch-svg-match
bun install
bun run dev
```

浏览器打开终端显示的本地地址（默认 `http://localhost:5173`）。无需 API Key，数据均在本地。

## 验证

```bash
cd apps/sketch-svg-match
bun test
bun run build
```

## 来源与上游

- 灵感帖：[Anthony Fu 发布 sketch-svg-match](https://x.com/antfu7/status/2130833660001788167)（2026-12-10）
- 上游仓库：<https://github.com/antfu/sketch-svg-match>
- 本 demo 钉住的提交：`9ee6baafed787aeb125bf1a07069d187dfd39c35`
- vendored 路径：`vendor/sketch-svg-match/`（含 `LICENSE.md`）

## 为何 vendoring 而不安装 npm？

仓库要求 `bunfig.toml` 中 `minimumReleaseAge = 259200`（三天）。npm 上的 `sketch-svg-match@0.1.0` 发布于 2026-12-10，不满足护栏，因此**禁止** `bun add sketch-svg-match`，改为复制上游 `src/` 与许可证，通过 `package.json` 的 `imports` 与 Vite alias 引用真实库实现。

## 许可

- **sketch-svg-match**：MIT，见 `vendor/sketch-svg-match/LICENSE.md`
- **@iconify-json/lucide**：ISC
- **@iconify-json/tabler**（可选合并索引）：MIT

## 已知限制

- 只比较 32×32 轮廓形状，不理解图标名称或语义。
- 旋转不变性仅支持 90° 整数倍；可选水平镜像。
- 复杂图形缩到 32×32 会丢失细节；手绘越潦草，排名越依赖 `hybrid` / `distance-grid` 等描述符选择。
- 首次进入页面会在主线程构建 SKM1 索引，图标较多时可能需要短暂等待。

## 功能摘要

- 画板绘制、撤销、清空、示例笔迹（爱心 / 房子 / 箭头 / 加号 / 放大镜）
- 描述符：`hybrid` / `hog` / `distance-grid` / `dhash`
- 镜像 / 90° 旋转开关；查询耗时与图标数量；SKM1 字节数与反序列化耗时
- 结果点击复制图标 id；「找相似」使用 `matchById`
- 原理检视：笔迹与选中图标的 32×32 轮廓对照