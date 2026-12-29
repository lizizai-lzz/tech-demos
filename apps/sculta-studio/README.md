# Sculta Studio

浏览器内的单用户 **Sculta-Pipe** 参数化 3D 建模工作台：使用 [`sculta-3d@0.5.0`](https://www.npmjs.com/package/sculta-3d) WASM 在本地求值脚本，通过 Three.js 预览 GLB，并导出工程 SVG / 棚拍 PNG 与 GLB、STL、OBJ。

## 上游协议（GPL-3.0）

本演示应用依赖开源项目 **[wrong-nebula/sculta](https://github.com/wrong-nebula/sculta)**（npm 包 `sculta-3d`），采用 **GNU General Public License v3.0（GPL-3.0-or-later）**。  
使用、修改或再分发与 Sculta 引擎相关的二进制/WASM 时，请遵守 GPL-3.0 条款；完整许可文本见上游仓库 [`LICENSE`](https://github.com/wrong-nebula/sculta/blob/main/LICENSE)。

## Agent 一键本地启动

```bash
cd apps/sculta-studio && bun install && bun run dev
```

然后在浏览器打开终端输出的本地 URL（通常为 `http://localhost:5173`）。

### 其他命令

| 命令 | 说明 |
| --- | --- |
| `bun run build` | 生产构建 |
| `bun run test` | 预设求值与报错处理单测 |
| `bun run lint` | Oxlint |

### 依赖护栏

安装前已在 `bunfig.toml` 配置 `minimumReleaseAge = 259200`（72 小时），并锁定 `sculta-3d` **0.5.0**（勿升至 0.5.1 以免违反发布年龄策略）。

## 功能概览

- 左侧 `Sculta-Pipe` 编辑器 + 法兰盘 / 抽壳外壳 / 平滑 SDF 支架 / 多部件装配预设
- `Cmd/Ctrl + Enter` 或「运行求值」；展示耗时与 `watertight`、`non_manifold_edges`、`volume`
- Three.js 视口（自动居中、OrbitControls、线框、重置视角）
- 工程图 SVG（`exportSceneSvg`）与棚拍 PNG（`exportScenePngBytes`）标签切换
- 一键下载 GLB / STL / OBJ / SVG

WASM 通过 `sculta-3d/edge` 的 `loadSculta` 加载 `sculta-3d/sculta.wasm`；每次求值在 `finally` 中调用 `session.free()`。