# vgpu-racing — 用 vgpu 在浏览器里跑 AI 车手

灵感来源（官方公开技术：vgpu 渲染 + 浏览器内 WASM 车手；**不复刻闭源游戏，不接付费训练环**）：

- 来源帖（公开 X 备选，非书签）：[Vercel 宣布 Vercel Racing](https://x.com/vercel/status/2128920994689454100)（@vercel，2026-12-04 18:34 UTC / 北京时间 12-05 02:34；本例行查看时约 1,776 赞、107 转发、82 引用、130 回复、992 收藏、204,388 展示）
- 游戏说明（只作架构参考，禁止搬运其资源与 bot）：[How VRC works](https://vracing.vercel.app/docs)、[Racing a rival](https://vracing.vercel.app/docs/racing-a-rival)
- 要演示的开源库：[vercel-labs/vgpu](https://github.com/vercel-labs/vgpu)（MIT；npm `vgpu`，钉 `0.6.0`，发布于 2026-10-12，满足 `minimumReleaseAge = 259200`；文档 [vgpu.sh](https://vgpu.sh)）

Vercel 官方把这场浏览器赛车拆成两段：模型在 Sandbox 里用 fx / Workflow / AI Gateway 写 Rust 车手并编成 WASM；真正开跑时，车手程序在玩家浏览器里执行，画面用 WebGPU 经 vgpu 画出来。游戏本身未开源，训练环还依赖主账号没有绑卡条件的付费基础设施。本 demo 只做**本地可玩的单人赛道**：用开源 vgpu 渲染，配上仓库内置的启发式或自备 WASM 车手，让「物理在 Worker 里固定步长跑、画面用 vgpu 画」看得见、玩得动。

## Goal

单页中文赛道：玩家开一辆车，与 1–2 名内置 AI 车手比完几圈；画面默认走 Vercel Labs 的开源库 vgpu（WebGPU），并一眼能看出物理模拟与渲染是分开的。

## MVP

### In

- Bun + Vite + React + TS；`bunfig.toml` 含 `minimumReleaseAge = 259200`（三天供应护栏，**禁止删掉**）
- 中文界面；页眉标明灵感来自 Vercel Racing / vgpu，并写清：**这是自研 playground，不是官方游戏**
- 至少一条原创简易赛道（不要抄 vracing.vercel.app 的赛道、车辆、UI、音效或品牌素材）
- 玩家车：键盘方向/WASD，有手柄更佳；与 **1–2 名仓库内置车手**对跑（启发式即可，或本仓自己编译/手写的小型 WASM 司机；禁止下载或镜像官方 bot.wasm）
- 物理在 Worker 里以固定 `1/60 s` 步进，与绘制解耦（官方文档的核心架构，可用 JS 实现，不必上 Rust 工具链）
- 渲染默认走 **vgpu@0.6.0**（WebGPU）。若当前环境没有 WebGPU：醒目提示，并自动落到 Canvas2D 或 WebGL 后备，保证云端 agent 仍能截图和录视频；界面须标明当前渲染后端是 vgpu 还是后备
- 简易遥测：圈速、速度、与对手的差距；可再赛一局
- 全程本地、免密钥、免 Vercel 账号；`bun install && bun run dev` 即可玩
- `bun test`：至少覆盖 (1) 固定时间步进下物理可复现（同一输入序列得到同一终点/圈速）；(2) 内置车手不会冲出赛道包围盒或卡死
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖与 vgpu 链接、与官方游戏的边界、为何不做在线训练（无绑卡 / 官方游戏未开源）

### Outs

- Vercel Sandboxes、AI Gateway、Workflow、fx 训练环、任何付费或需绑卡的 Vercel/模型 API、下载或赛官方 Vercel Racing 的 bot、复刻官方关卡与视觉、多人联网、登录与云同步、持久化（localStorage 记圈速可以有，但不要后端）、改本仓其他 app。

## Tasks（垂直切片）

1. **脚手架** — `bunx create-vite`（react-ts）；先写 `bunfig.toml` 再安装；钉 `vgpu@0.6.0`；README 骨架。本 `PLAN.md` 已在 main。
2. **赛道与物理** — 一条原创赛道、玩家输入、1–2 名内置车手、Worker 固定步进；先用可测试的纯逻辑跑通「再来一局」。
3. **vgpu 画面与工作台** — 用 vgpu 画赛道和车辆（WebGPU）；无 WebGPU 时走标注清楚的后备渲染；中文 HUD（圈速/速度/后端标识）。
4. **测试与验收** — 物理复现与车手边界单测；build；PR 附至少一张截图和一段运行视频（打开页、发车、与 AI 对跑至少一圈、再赛一局；若走了后备渲染，视频里要能看见后端标识）。

## Stack rationale

- **vgpu@0.6.0**：这是官方帖里点名、且真正开源可引用的库；0.6.0 已发布超过三天，能过供应护栏。
- **内置启发式/自备 WASM 车手，而不是在线训练**：训练环要 Sandbox + AI Gateway + Workflow，主人没有可绑卡的计费方式；官方游戏也未开源。本地车手就足够演示「程序在开车、vgpu 在画」。
- **物理与渲染分离 + WebGPU 后备**：对齐官方架构，又避免无 WebGPU 的云端/无头环境交不出截图和视频。
- **Bun + Vite + React**：与 AGENTS.md 一致。

## Deferred

- 可选：以后增加「加载用户自己的 WASM 车手」入口（须校验体积与指令，不加载来路不明的官方 bot）。
- 更多原创赛道、回放幽灵车、更精细的 vgpu 光照或粒子。
