# ming-design-layer — Ming-Image Design Layer 图层工作台（空跑）

灵感来源（形态与三种拆解路径，**不加载 6B 权重、不调用任何在线推理 API**）：

- 上游模型：[inclusionAI/Ming-Image-0.2-Design-Layer](https://huggingface.co/inclusionAI/Ming-Image-0.2-Design-Layer)（MIT；6B DiT，把平面图拆成可编辑 RGBA 图层）
- 配套推理仓：[inclusionAI/Ming-Image](https://github.com/inclusionAI/Ming-Image)
- 镜像：[ModelScope](https://www.modelscope.cn/models/inclusionAI/Ming-Image-0.2-Design-Layer)
- 来源帖（公开 X 备选，非书签）：[Ant Ling 宣布开源](https://x.com/AntLingAGI/status/2128099860029259904)（@AntLingAGI，2026-12-02；查看时约 927 赞、1,055 收藏、103 转发）。跟帖给出权重地址：https://x.com/AntLingAGI/status/2128099863154044996

本 demo 用预置样张复现官方三条路径——一般设计拆层、角色绑定拆层、框选提取——做成可点的图层工作台：开关可见性、按遮挡顺序叠回原图、导出 RGBA PNG。全程本地空跑，不下载权重（官方验证配置需要约 80 GiB 显存），主人也没有可绑卡的计费方式。

## Goal

单页图层工作台：对预置样张演示 Ming-Image-0.2-Design-Layer 的三种拆解结果，图层可开关、可叠回、可导出，让「一张图变成可编辑图层」看得见、点得动。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 中文界面
- 至少三套预置样例，分别对应官方三条路径：
  1. **一般设计拆层**：海报/排版类平面图 → 背景、标题、装饰、主体等独立 RGBA 图层
  2. **角色绑定拆层**：角色插画按语义、遮挡顺序拆成头饰、头发、五官、肢体、服装、背景等（官方预览曾拆到 35 层；本 demo 可用更精简但顺序正确的图层树，例如 8–12 层，不必硬凑 35）
  3. **框选提取**：在原图上画出或点选归一化 `0–999` 的 `xyxy` 框，从预置结果里提取对应前景物体（演示协议，不现场跑模型）
- 图层面板：名称、缩略图、可见性开关、锁/顺序（前到后遮挡）；画布实时合成（Canvas 或等价的正确 alpha 合成）
- 一键「叠回对照」：全部打开时应视觉上接近原图；提供原图 / 合成结果并排或淡入对比
- 导出：把当前可见图层打包为 RGBA PNG（zip 即可）
- 样张须为 **本 demo 原创** 的简单插画/排版（几何色块 + 清晰轮廓即可），或仅使用上游仓库中明确 MIT 授权且体积很小的官方 sample。不要抓取官方宣传 GIF 里的角色去当素材。
- 预置「模型输出」是事先切好的图层资源 + 一份 manifest（图层名、顺序、可选 bbox）。页面要标明「空跑 / 预计算拆层，未加载 6B 权重」
- `bun test`：至少覆盖 alpha 合成（全开接近原图，或对已知图断言像素容差）、以及 `0–999` xyxy 到画布像素的换算
- `bun run build` 通过
- README：`bun install && bun run dev` 一键启动（本地 agent 也能一次跑起来）、灵感/上游链接、空跑边界、为何不跑真模型（显存/无绑卡）

### Outs

- 下载或运行 Ming-Image-0.2-Design-Layer 权重、vLLM / GPU 推理、Hugging Face / ModelScope / 任何付费 Inference API、提示词改写（Ling-3.2-flash / Qwen 等）、登录与云同步、多用户、把官方宣传角色图当素材商用、改本仓其他 app。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；README 骨架。本 `PLAN.md` 已在 main。
2. **样张与 manifest** — 制作三套原创输入图 + 预切 RGBA 图层 + manifest（含角色遮挡顺序、框选样例的 xyxy）。
3. **工作台 UI** — 路径切换、图层树、画布合成、框选叠加、原图对照、导出 zip；shadcn/ui 做壳，画布要能看清图层分合。
4. **测试与验收** — 合成与坐标换算单测；build；PR 附至少一张截图和一段运行视频（打开页、切换三种路径、开关图层、框选提取、对照叠回、导出）。

## Stack rationale

- **预计算图层 + 浏览器合成**：这条帖子的核心是「平面图 → 可编辑 RGBA 层」，用本地合成就能把三种官方路径讲清楚；真模型需要约 80 GiB 显存，不适合本仓自包含 MVP。
- **Bun + Vite + React + Canvas**：与 AGENTS.md 一致；纯前端、无后端。
- **原创样张**：避免把宣传图当素材；几何清晰的图层更能展示拆/合，不依赖模型画质。

## Deferred

- 可选：以后若有免绑卡、可在浏览器或小显存上跑的蒸馏模型 / 官方托管 demo，再加「真推理」开关，默认仍走空跑。
- 图层拖拽重排、简单位移/缩放、把拆层结果接到 2D 骨骼预览。