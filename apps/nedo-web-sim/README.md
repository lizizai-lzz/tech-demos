# NeDO 形变物理实验台（nedo-web-sim demo）

浏览器中的神经可变形优化器（NeDO）playground：布料披在球上、软体果冻落地，支持鼠标抓取、材质预设与实时遥测。

## 一键本地启动

```bash
cd apps/nedo-web-sim
bun install
bun run dev
```

浏览器打开终端提示的本地地址（默认 `http://localhost:5173`）。需要 **WebGPU**（Chrome / Edge / Safari 新版本）才能获得实时模拟；若无 `navigator.gpu`，应用会自动改用上游 **cpu-ref** 小网格，并在界面标注「CPU 参考后端（非实时）」。

## 来源与 vendoring

- 灵感帖：[Scott — NeDO Web Sim](https://x.com/scottstts/status/2130085353239261390)
- 上游仓库：[scottstts/NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim)（Apache-2.0）
- 钉住提交：`444eb5381f`（发布 0.3.0）

npm 包 `nedo-web-sim` 全部版本发布于 2026-12-07～12-08，不满本仓库 `bunfig.toml` 的 `minimumReleaseAge = 259200`（三天）护栏，因此**未** `bun add nedo-web-sim`，而是将上游 `src/`、`assets/weights/`、`LICENSE`、`NOTICE` vendoring 到 `vendor/nedo-web-sim/`。

许可与第三方声明见 `vendor/nedo-web-sim/LICENSE` 与 `vendor/nedo-web-sim/NOTICE`。

## 脚本

| 命令 | 说明 |
|------|------|
| `bun run dev` | 开发服务器 |
| `bun run build` | 生产构建 |
| `bun test` | 权重 CRC 与 cpu-ref 稳定性单测 |

## 操作说明

- **场景**：布料披球 / 软体果冻
- **材质**：布料 silk / cotton / denim / canvas；软体 jelly / rubber / foam / firmGel
- **鼠标**：左键拖动抓取；右键（或配合修饰键）旋转视角
- **重置**：恢复初始网格状态

本页面为自研 UI，不是上游 Atelier / Gelée 官方展示页的复刻；网格均由上游程序生成器创建，未打包上游展示截图或第三方美术素材。