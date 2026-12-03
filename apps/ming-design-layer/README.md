# Ming-Image 图层工作台（空跑）

单页 **图层工作台** dry-run：用预计算 RGBA 图层演示 [Ming-Image-0.2-Design-Layer](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer)（MIT）的三种拆解路径——一般设计拆层、角色绑定拆层、框选提取（0–999 `xyxy`）。**不下载、不加载 6B 权重**（官方验证配置约需 80 GiB 显存）。

## 本地 Agent 一键启动

```bash
cd apps/ming-design-layer
bun install
bun run generate:samples   # 首次或清空 public/samples 后执行
bun run dev
```

浏览器打开终端提示的本地地址即可。

## 脚本

| 命令 | 说明 |
|------|------|
| `bun run dev` | 开发服务器 |
| `bun run build` | 生产构建 |
| `bun test` | 合成与 bbox 换算单测 |
| `bun run generate:samples` | 生成原创样张 PNG 与 manifest |

## 边界说明

- 图层与 manifest 均为 **预计算/手编样张**，浏览器只做 alpha 合成与导出 ZIP。
- 框选模式展示 **归一化坐标协议** 与预置提取层，非现场模型推理。
- 不使用 Hugging Face / ModelScope 在线 Inference API，无需 GPU。

## 灵感与上游

- 模型：[inclusionAI/Ming-Image-0.2-Design-Layer](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer)
- 推理仓：[inclusionAI/Ming-Image](https://github.com/inclusionAI/Ming-Image)
- 本 demo 样张为 **原创几何插画**，未使用官方宣传 GIF 角色。

## Plan

实现范围见 [`PLAN.md`](./PLAN.md)。