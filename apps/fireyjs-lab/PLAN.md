# FireyJS Lab — Three.js 实时火焰、熔岩与焰色实验台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/maxliebscher/status/2135092911377363241 （2026-12-21，@maxliebscher）
> 开源仓库：https://github.com/maxliebscher/FireyJS （MIT，v0.2.0）

## Goal
在浏览器里用 **FireyJS + Three.js** 搭一座零外部 API 依赖、可实时调参与听声的 3D 火焰实验室，让用户直观切换多种真实火源预设、14 种化学焰色光谱（钠黄/铜绿/锂红/甲烷蓝等）、点燃/熄灭与风场强度，并实时感受 Web Audio 立体声火焰合成音。

## MVP

**包含（单用户、主路径）：**
- **3D 实时火焰主视口（占主屏，支持轨道拖拽与缩放）**：
  - 使用 MIT 开源的 **FireyJS**（vendor 至 `vendor/fireyjs/` 并保留原 `LICENSE`）与 `three`（`WebGLRenderer` 默认渲染，支持在支持 WebGPU 的浏览器一键切换 WebGPU/WebGL2 状态展示）。
  - 暗色实验台氛围（ACES Filmic 色调映射 + 地面受光反射 + 动态火光照明），开箱即燃，无需任何 API Key。
- **精选多场景预设切换**（至少 6 个风格迥异的 FireyJS 真实预设，如篝火 `campfire`、火把 `torch`、蜡烛 `candle`、燃气灶/喷焰 `gas`、火箭尾焰/推进 `propulsion` 或熔融热表面 `thermal` / 火山熔岩 `volcanic`）：
  - 点击即平滑重建或切换火源，同时自动适配最佳观察机位与地面比例。
- **14 种化学焰色光谱调色板（Flame-Test Palettes）**：
  - 直接暴露 FireyJS 内置的 14 种辐射光谱（`flame`、`gas`、`copper`、`sodium`、`lithium`、`potassium`、`strontium`、`boron`、`jet`、`methane`、`vacuum`、`xenon`、`arc`、`wisp`），附简短中文化学/物理标签（如「铜盐绿焰」「钠盐金黄」「甲烷蓝焰」「电弧白蓝」），点击实时变色并同步改变场景点光源色调。
- **实时物理与播放控制面板（右侧极简 shadcn/ui 控件）**：
  - **点燃 / 熄灭（Ignite / Extinguish）** 一键切换，观察火势渐起与余烬熄灭过程。
  - **播放速度（0.25× 慢动作 – 2× 加速）** 与 **暂停/继续**，方便细看火焰涡流与火星轨迹。
  - **风向 / 风力滑块** 与 **画质档位切换**（`preview` / `balanced` / `high`），底部显示实时 FPS、当前渲染后端（WebGL2 / WebGPU）与粒子/切片状态。
- **Web Audio 立体声火焰合成音开关**：
  - 接入 FireyJS 内置 `sound` 模块（默认静音，点击「开启环境火声」后由用户手势解锁 AudioContext，随火势强弱与预设类型实时变化）。
- **一键本地启动文档（`README.md`）**：
  - 包含 Agent 可读的一键本地启动说明（`cd apps/fireyjs-lab && bun install && bun run dev`）。

**明确不做（Outs）：**
- 不做账号登录、云端保存、多用户协作或社区分享。
- 不做复杂 3D 场景编辑器、模型上传或自定义 GLSL/WGSL 代码编辑器。
- 不做后端服务、数据库或任何需要密钥的云端推理。
- 不做多语言切换（界面统一简体中文，保留专业术语与预设原名）。

## Tasks（垂直切片，按序交付）

1. **脚手架与护栏初始化**：
   - 在 `apps/fireyjs-lab/` 创建 `bunfig.toml`（`minimumReleaseAge = 259200`），使用官方 `bunx create-vite` 初始化 React + TypeScript 模板，集成 Tailwind CSS 与 shadcn/ui 基础组件（Button、Slider、Select、Badge、Switch、Card）。
   - 将 `maxliebscher/FireyJS`（MIT）的 `src/` 与 `LICENSE` vendor 到 `apps/fireyjs-lab/vendor/fireyjs/`，配置 Vite alias（`fireyjs/*`），确保 `bun install && bun run dev` 一次跑通。
2. **第一缕 3D 火焰主视口（端到端可见）**：
   - 搭建全屏/主栏 Three.js 画布（默认 `THREE.WebGLRenderer` + ACESFilmicToneMapping + 简单阻尼轨道相机），调用 `createFire({ renderer, preset: 'campfire', quality: 'balanced' })` 点燃第一堆篝火，验证 30–60 FPS 渲染、窗口 resize 自适应与无报错清理销毁。
3. **火源预设 + 14 种化学焰色光谱联动**：
   - 接入 FireyJS 预设与 `palettes`，做出顶部/侧边极简预设卡片与焰色色卡网格；切换预设时自动调整相机距离与地面尺度，切换焰色时实时更新火焰辐射色与火光照明，并显示当前预设参数摘要。
4. **物理控制、慢动作、点燃/熄灭与立体声合成**：
   - 接入点燃/熄灭切换、时间倍率（0.25× 慢放观察火焰细节）、风力/风向扰动、画质档位与 Web Audio 立体声火声开关；补充实时 FPS 与渲染器状态胶囊。
5. **关键逻辑单元测试 + 视觉打磨 + 验收素材**：
   - 为预设配置解析、焰色元信息映射与安全参数裁剪写轻量 `bun test` 单元测试，并配轻量 lint/typecheck 检查。
   - 补充 `README.md` 一键本地启动说明，并在真实运行的浏览器中录制至少 **1 张高清截图** 与 **1 段流畅运行视频**（展示切预设、换焰色、慢动作与点燃/熄灭交互）附于 PR。

## Stack rationale
- **Bun + Vite (React + TypeScript)**：符合仓库规范，冷启动快，`bunfig.toml` 72 小时发布护栏开箱生效；`three` 选用满足 FireyJS `peerDependencies` 且发布满 72 小时的稳定版本。
- **Vendor MIT 版 FireyJS**：上游刚发布于 2026-12-21，直接 vendor 其 MIT `src/` 至 `vendor/fireyjs/` 既完整保留真实官方引擎，又不触发 npm 72 小时发布年龄拦截，确保 `bun install` 稳定可复现。
- **shadcn/ui 极简暗色面板**：让 3D 火焰本身成为绝对视觉主角，控件克制、对比度清晰，截图与演示视频质感更好。

## Deferred
- 完整覆盖 FireyJS 全部 32 个实验室场景（如森林火蔓延、打铁火星、火山碎屑流）的画廊浏览器。
- WebGPU 与 WebGL2 同屏对比基准面板。
- 预设参数 URL 分享链接与自定义焰色 RGB 辐射曲线调节器。
