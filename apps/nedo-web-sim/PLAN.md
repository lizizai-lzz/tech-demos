# nedo-web-sim — 浏览器里的神经形变物理：布料与软体

灵感来源（公开 X 备选，**不是**主人书签）：

- 来源帖：[Scott 发布 NeDO Web Sim](https://x.com/scottstts/status/2130085353239261390)（@scottstts，2026-12-07 23:41 UTC / 北京时间 12-08 07:41；本例行查看时约 540 赞、615 收藏、54 转发、25,140 展示）
- 上游：[scottstts/NeDO-Web-Sim](https://github.com/scottstts/NeDO-Web-Sim)（Apache-2.0；npm 包名 nedo-web-sim；钉发布 0.3.0 的提交 444eb5381f）
- 算法与预训练权重来源：[zhojyu/nedo](https://github.com/zhojyu/nedo)（Apache-2.0）；碰撞截断（DAT）着色器改编自 Newton（Apache-2.0）

作者在帖里介绍：NeDO Web Sim 是一个可直接塞进任意 Three.js / WebGL / WebGPU 项目的 3D 形变模拟库，基于预训练的 Neural Deformable Optimizer（NeDO）。模拟内核与渲染器无关、自包含；模型推理和每一步物理求解都用手工编写的 WGSL 计算着色器在 WebGPU 上跑。上游自带两个展示：Atelier Nocturne（布料）和 Gelée（软体甜点），以及布料预设 silk / cotton / denim / canvas、软体预设 jelly / rubber / foam / firmGel，支持鼠标抓取（单顶点、半径 patch、重心加权）。

注意供应护栏：npm 上 nedo-web-sim 的所有版本（0.0.0-stage、0.1.0、0.2.0、0.3.0）都发布于 2026-12-07 至 12-08，**不满三天**，minimumReleaseAge = 259200 会拒绝安装。因此**不要**执行 bun add nedo-web-sim，改为把上游源码 vendoring 进本 app。

## Goal

单页中文形变实验台：一块布披在球上、一个果冻软体落在地面，用户用鼠标抓住拖动，切换材质预设，亲眼看到神经形变模拟在浏览器里实时跑。

## MVP

### In

- Bun + Vite + React + TS；bunfig.toml 含 minimumReleaseAge = 259200（三天供应护栏，**禁止删掉**）
- 中文界面；页眉写明灵感来自 NeDO Web Sim，并标明：**这是自研 playground，不是上游官方展示页的复刻**
- **Vendoring 上游**：把提交 444eb5381f 的 src/、assets/weights/（nedo-2026-12-05 的 fp32 / fp16 .nedw 与 manifest）、LICENSE、NOTICE 复制到 apps/nedo-web-sim/vendor/nedo-web-sim/，保留 Apache-2.0 许可与 NOTICE，用相对路径或 Vite alias 引入；着色器使用 ?raw 导入，Vite 原生支持
- 渲染：Three.js（>= 0.180；three 0.187.0 发布于 2026-10-30，满足护栏），优先 WebGPURenderer，经 nedo-web-sim/three 的 createThreeBinding 做 GPU 到 GPU 拷贝
- 两个场景，可切换：
  1. **布料**：程序生成的布料网格（createClothGrid）披在球体碰撞体上，加地面；材质预设 silk / cotton / denim / canvas 可切换
  2. **软体**：程序生成的四面体软体（createTetSphere 或 createTetBox）落在地面；预设 jelly / rubber / foam / firmGel 可切换
- 交互：鼠标按下抓住（grab，带半径 patch），拖动，松开释放；「重置」按钮恢复初始状态
- 简易遥测：FPS、顶点数、当前后端（WebGPU / CPU 参考）
- **无 WebGPU 时的后备**：上游说明实时模拟需要 navigator.gpu，cpu-ref 只适合小于约 200 顶点的小网格。若检测不到 WebGPU（probeCapabilities），自动切到 cpu-ref 跑一个小网格，并在界面醒目写明「CPU 参考后端（非实时）」，保证云端 agent 仍能截图和录视频；不要用自写的假物理冒充 NeDO
- 所有网格用上游程序生成器，**不打包**上游 assets/ 里的展示截图或第三方素材
- 全程本地、免密钥；cd apps/nedo-web-sim && bun install && bun run dev 即可用
- bun test：至少覆盖 (1) vendored 权重 .nedw 能被解析且 CRC32 校验通过；(2) cpu-ref 后端在小布料上步进若干步后顶点位置无 NaN，且被固定（pinned）的顶点不动
- bun run build 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖、上游仓库与钉住的提交、为何 vendoring 而不装 npm（供应护栏）、许可与 NOTICE、无 WebGPU 时的后备说明

### Outs

- bun add nedo-web-sim 或任何绕过 minimumReleaseAge 的安装方式、trimesh BVH 碰撞体、缝合（stitch）、角色蒙皮服装、移动端适配、多人、登录、后端存储、复制上游展示场景的美术资源、改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **脚手架与 vendoring** — bunx create-vite（react-ts）；先写 bunfig.toml 再安装；复制上游 src/、assets/weights/、LICENSE、NOTICE 到 vendor/；确认权重能加载；README 骨架。本 PLAN.md 已在 main。
2. **布料场景** — Three.js 场景、球体与地面碰撞体、布料网格、披落动画、材质预设切换、鼠标抓取拖动、重置。
3. **软体场景与遥测** — 四面体软体落地与挤压回弹、软体预设切换、场景切换、FPS / 顶点数 / 后端标识；无 WebGPU 时 cpu-ref 小网格后备。
4. **测试与验收** — 权重解析与 cpu-ref 稳定性单测；build；PR 附至少一张截图和一段运行视频（打开页、布料披落、抓住拖动布料、切换材质、切到软体并戳 / 拖、重置；若走了 CPU 后备，视频里要能看见后端标识）。

## Stack rationale

- **Vendored nedo-web-sim（444eb5381f）**：这是来源帖点名的库；npm 版本都不满三天，vendoring 源码既守住供应护栏，又用的是真实库而不是仿制品。
- **Three.js WebGPURenderer**：上游对 Three.js 有一等支持，GPU 到 GPU 拷贝零回读。
- **cpu-ref 仅作标注清楚的后备**：上游自己说明它不是实时交互用的；只为让无 WebGPU 的环境也能出截图和视频。
- **Bun + Vite + React + shadcn/ui**：与 AGENTS.md 一致。

## Deferred

- 风场、缝合做衣服、把布料绑到动画角色上。
- trimesh BVH 碰撞体与更复杂的道具。
- 与上游 Atelier Nocturne / Gelée 展示的画面对比。