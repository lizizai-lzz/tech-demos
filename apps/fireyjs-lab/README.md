# FireyJS 焰色实验室

基于 [FireyJS](https://github.com/maxliebscher/FireyJS)（MIT，已 vendor 至 `vendor/fireyjs/`）与 Three.js 的浏览器端实时火焰实验台：六种火源预设、十四种焰色光谱、风场与 Web Audio 环境火声。

## 本地启动（一条命令链）

```bash
cd apps/fireyjs-lab && bun install && bun run dev
```

浏览器打开终端显示的本地地址（默认 `http://127.0.0.1:5173`）。无需任何外部 API 密钥。

## 其他脚本

| 命令 | 说明 |
|------|------|
| `bun run build` | 生产构建 + TypeScript 检查 |
| `bun test` | 关键逻辑单元测试 |
| `bun run lint` | Oxlint |

## 技术说明

- **FireyJS**：通过 Vite `resolve.alias` 将 `fireyjs` / `fireyjs/*` 指向 `vendor/fireyjs/src/`。
- **Three.js**：`0.187.0`（满足 FireyJS peer 范围且通过 `bunfig.toml` 发布年龄护栏）。
- **默认渲染**：WebGL2 + ACES Filmic；可选 WebGPU（需浏览器支持）。