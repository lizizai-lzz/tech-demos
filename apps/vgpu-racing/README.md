# vgpu-racing

自研中文单人赛道演示：**物理在 Worker 固定 1/60s 步进**，画面默认用开源 [vgpu](https://github.com/vercel-labs/vgpu)（WebGPU）绘制；无 WebGPU 时自动切换 Canvas2D 并在 HUD 标明后端。

灵感参考 [Vercel 公开帖](https://x.com/vercel/status/2128920994689454100) 与 [Vercel Racing 文档](https://vracing.vercel.app/docs) 的架构思路。**这不是官方游戏**：未使用官方 bot.wasm、赛道或品牌素材，也未接入 Sandbox / AI Gateway / Workflow 等在线训练（需绑卡且游戏未开源）。

## 一键本地启动

```bash
cd apps/vgpu-racing
bun install
bun run dev
```

浏览器打开终端提示的本地地址（通常 `http://localhost:5173`）。操作：**WASD / 方向键**驾驶，支持常见手柄；点击 **再来一局** 重开。

## 其他命令

```bash
bun test          # 物理可复现 + AI 边界
bun run build     # 生产构建
bun run preview   # 预览构建产物
```

## 架构摘要

| 层级 | 说明 |
|------|------|
| `src/physics/` | 可单测的赛道与车辆逻辑（主线程与 Worker 共用） |
| `src/worker/physics.worker.ts` | 固定 60Hz 物理步进，与绘制解耦 |
| `src/render/vgpu-renderer.ts` | vgpu + WGSL 俯视图 |
| `src/render/canvas2d-renderer.ts` | WebGPU 不可用时的后备 |

依赖锁定：`vgpu@0.6.0`（MIT）。供应护栏见 `bunfig.toml` 中 `minimumReleaseAge = 259200`。