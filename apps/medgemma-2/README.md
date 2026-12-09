# MedGemma 2 临床工具台（空跑）

单页中文工作台：用**预计算轨迹**演示 [MedGemma 2](https://developers.google.com/health-ai-developer-foundations/medgemma) 的三条官方工具路径——**病历检索（FHIR/SQL）**、**临床公式沙箱**、**可核对文献引用**。不下载权重、不调用 Ollama / Hugging Face / Vertex 或任何在线推理 API。

> **空跑 / 预计算轨迹，未加载权重。本页不是医疗器械，不能用于诊疗。** 全部为合成示意病例与原创示意图。

## Agent 一键本地启动

```bash
cd apps/medgemma-2
bun install
bun run dev
```

浏览器打开终端提示的本地地址（通常为 `http://localhost:5173`）。

## 其他命令

```bash
bun test          # FHIR/SQL fixture、引用偏移、CKD-EPI 公式
bun run build     # 生产构建
bun run preview   # 预览 dist
```

## 灵感与上游

- [Introducing MedGemma 2](https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/)（2026-12-03）
- 权重入口（本 demo **不下载**）：[google/medgemma-2-E4B-it](https://huggingface.co/google/medgemma-2-E4B-it)

## 为何不跑真模型？

- E4B 官方约需 24 GB 显存，26B MoE 约需单卡 80 GB+。
- 本仓库要求自包含 MVP，且不对接计费推理服务。
- 工作流演示通过「预计算时间线 + 本地 fixture 真实执行查询/公式」完成。

## 操作提示

1. 左侧切换三条合成病例（病历 / 计算 / 引用）。
2. 顶栏切换 **E4B** 与 **26B MoE** 预计算轨迹（步数与文案略有差异）。
3. 中部时间线：**下一步** / **播放全部** 查看思考 → 工具 → 结果 → 回答。
4. 引用路径：点击回答中的「引用 c*」在右侧摘录中高亮对应段落。