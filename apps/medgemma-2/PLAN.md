# medgemma-2 — MedGemma 2 临床工具台（空跑）

灵感来源（形态与三条官方工具调用路径，**不加载权重、不调用任何在线推理 API**）：

- 上游模型：[MedGemma 2](https://developers.google.com/health-ai-developer-foundations/medgemma)（Google Health AI Developer Foundations；基于 Gemma 4 的开源多模态健康 AI 模型）
- 技术博客：[Introducing MedGemma 2](https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/)（2026-12-03）
- 产品说明：[News from Google](https://blog.google/innovation-and-ai/technology/health/medgemma-2/)
- 权重入口（本 demo **不下载**）：[google/medgemma-2-E4B-it](https://huggingface.co/google/medgemma-2-E4B-it) 等
- 来源帖（公开 X 备选，非书签）：[Google DeepMind 宣布 MedGemma 2](https://x.com/GoogleDeepMind/status/2128536778009108496)（@GoogleDeepMind，2026-12-03；查看时约 2,007 赞、513 收藏）

官方把 MedGemma 2 从「问答」推进到可编排的临床工具工作流：原生函数调用（查病历的 FHIR/SQL）、为临床评分生成可在沙箱执行的 Python、以及把回答锚定在提供的指南/文献并给出可核对引用。本 demo 用预计算轨迹把这三条路径做成可点的单页工作台。E4B 官方也需约 24 GB 显存，26B MoE 需单卡 80 GB+，主人没有可绑卡的计费方式，故全程本地空跑。

本页是开发者演示，**不是医疗器械，不能用于诊疗或患者决策**。所有病例均为合成示意数据，影像必须明确标注「示意 / 非真实患者影像」。

## Goal

单页中文工作台：用预计算轨迹演示 MedGemma 2 的三条官方工具路径——病历检索、临床计算、依据引用——让「思考 → 调用工具 → 核对出处 → 作答」看得见、点得动。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 中文界面；页眉固定标注：**空跑 / 预计算轨迹，未加载权重**；另有不可关闭的声明：本页不是医疗器械，不能用于诊疗
- 至少三套合成病例，分别对应官方三条路径：
  1. **病历检索**：示意影像或主诉 → 预计算的 FHIR 和/或 SQL 查询 → 在本地模拟 EHR 中执行（真实跑查询，结果来自 fixture，不是现场推理）→ 综合病史作答
  2. **临床计算**：从病例抽取输入 → 展示模型「生成」的 Python 公式代码 → 用演示用解释器或预置 runner 执行（对教科书级、无争议的常见评分/公式即可，例如明确写在 fixture 里的 BMI、eGFR 这类公开公式）→ 展示代码、输入与数值结果
  3. **依据引用**：针对用户可见的指南/文献摘录做带引用的回答；点击引用须高亮或滚动到原文对应段落，让「可核对」看得见
- 型号切换：**E4B** / **26B MoE**。两套都走预计算轨迹，允许在步数、引用完整度或计算代码风格上有可见差异，用来说明规格取舍；不要假装实时推理
- 工作区：左侧病例与（如有）示意影像；中部工具调用时间线（思考 → 工具名/参数 → 工具结果 → 最终回答）；右侧或底部展示 EHR 记录、代码沙箱输出、或可点引用的文献面板
- 示意素材须为 **本 demo 原创** 的简洁医学示意图（标注、几何示意、非写真），或官方文档中明确允许再分发且体积很小的 sample。禁止使用真实患者影像或从网上下载的临床照片
- 所有「患者」均为虚构（例如「演示患者 A」），页面醒目标注合成数据
- 预计算输出放在本地 manifest（病例、轨迹步骤、查询、代码、引用偏移）。页面不得暗含这些文字出自正在运行的 MedGemma
- `bun test`：至少覆盖 (1) 模拟 EHR 上 FHIR/SQL fixture 查询能跑出期望记录；(2) 引用偏移能对应到摘录中的正确段落；(3) 至少一条临床计算公式用 fixture 输入得到确定数值
- `bun run build` 通过
- README：`bun install && bun run dev` 一键启动（本地 agent 也能一次跑起来）、灵感/上游链接、空跑边界、非诊疗声明、为何不跑真模型（显存/无绑卡）

### Outs

- 下载或运行 MedGemma 2 / Gemma 4 权重、Ollama、llama.cpp、LiteRT-LM、Hugging Face / Vertex / 任何付费或免费在线推理 API、真实电子病历或 PHI、把本页当诊疗工具、开具医嘱、药物相互作用「真库」联网查询、登录与云同步、多用户、改本仓其他 app。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；README 骨架。本 `PLAN.md` 已在 main。
2. **病例与轨迹 fixture** — 三套合成病例 + E4B/26B 预计算时间线 + 模拟 EHR + 指南摘录（含引用偏移）+ 一条可单测的计算公式。
3. **工作台 UI** — 病例切换、型号切换、时间线回放（可逐步/全部播放）、查询结果、代码与数值、引用高亮；shadcn/ui 做壳，声明与「空跑」标注必须始终可见。
4. **测试与验收** — 查询、引用、公式单测；build；PR 附至少一张截图和一段运行视频（打开页、切换三病例、切换型号、逐步播放工具调用、点击引用跳到原文）。

## Stack rationale

- **预计算轨迹 + 真实跑 fixture**：这条发布的核心是「工具调用工作流」，用本地 EHR 查询、代码执行和引用跳转就能把三条路径讲清楚；真模型对 E4B 也要约 24 GB 显存，26B MoE 要约 80 GB+，不适合本仓自包含 MVP。
- **Bun + Vite + React**：与 AGENTS.md 一致；纯前端、无后端。
- **合成示意素材**：避免真实患者数据与临床误用；示意图只为说明工作流，不追求「像一张片子」。

## Deferred

- 可选：以后若有免绑卡、可在本机小显存或浏览器里跑的官方量化端侧构建，再加「真推理」开关，默认仍走空跑。
- 多轮追问、可编辑工具参数后重放、把沙箱 Python 做成用户可改输入再重算。
