# ThreeRT Worker Lab

浏览器端 **ThreeRT + Web Worker** 性能对比实验室：使用 `three` 的 `InstancedMesh` 实时绘制多达 9,600 张程序化书页，并与 `@threert/scene` 的 `RecordingEngine` / `SceneBinding` / `resolvePreset` / `packGLB` / `encodePNG` 打通导出与 Inspector。

## 一键本地启动（Agent 可读）

```bash
cd apps/threert-worker-lab && bun install && bun run dev
```

在浏览器打开终端提示的本地 URL（默认 `http://localhost:5173`）。

## 其他命令

| 命令 | 说明 |
|------|------|
| `bun run build` | 生产构建 |
| `bun run test` | `simulationCore` 与 ThreeRT 预设/导出单测 |
| `bun run lint` | Oxlint |

## 功能摘要

- 三个零外部资产的程序化场景：Great Library、Procedural Atrium、Kinetic Gallery
- `simulationCore.ts` 涡旋风 + 湍流 + 边界反弹，主线程或 Web Worker（Transferable `Float32Array` 双缓冲）
- 实时遥测 HUD + 双色折线图（帧耗时 / 模拟步耗时，标记线程切换）
- ThreeRT Inspector JSON、`cinematic` / `preview` 预设、GLB / PNG 导出

## 依赖护栏

安装前已配置 `bunfig.toml`：`minimumReleaseAge = 259200`（72 小时）。