# live2d-from-image — 一张立绘到可动 Live2D 的分层绑定向导台（浏览器空跑）

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[@shino_ojisan 发布 Live2D From Image v1.0](https://x.com/shino_ojisan/status/2132136174231900539)（2026-12-13 15:30 UTC / 北京时间 12-13 23:30；本例行查看时约 656 赞、766 收藏、54 转发、20,634 展示，附 30 秒演示视频）
- 上游：[shino369/live2d-from-image](https://github.com/shino369/live2d-from-image)（MIT；一个 Agent Skill：单张角色立绘 / 分层 PNG / 分层 PSD → 图层拆分与对齐 → 补全被遮挡区域 → 用 [PSD2Live](https://github.com/tsunehimatoi/psd2live) 绑定 → 导出 Cubism 5 `.moc3`、VTube Studio 文件夹和 WebGL 预览）
- 同期热度：Live2D / 单图拆层方向本周末在 X 上讨论很多，例如 [LangCore Live2D Studio 头部绑定对比](https://github.com/Misakago/langcore-live2d-studio)（@misakagogogo，约 277 赞）和 Mixel Toolbox（浏览器内 48 层虚拟形象）

为什么选它：主人的 X 书签（共 30 条）已全部在 tracking/seen-bookmarks.json 里，没有新的合格候选，所以走公开 X 兜底。Live2D From Image 是 12 月 13 日发布的开源 Agent Skill，把「一张立绘 → 拆层 → 对齐 → 绑定 → 可动模型」串成一条可由 Agent 用自然语言驱动的流水线，并带浏览器 WebGL 预览：拖参数滑块看头部倾斜、眨眼、头发摆动，身体比头晚半拍跟随。可视化强、适合录屏；和已做过的 nano-banana-parallax（滚动视差）、ai-live-room / vidu-live-avatar（实时数字人）都不重复。

版权注意：上游 README 与线上 demo 的 NOTICE 写明 **E-chan 角色、原画、预览图和 demo 绑定模型不在 MIT 许可内，禁止复用和再分发**。本 demo **不得**打包 E-chan 或上游 assets/ 里的任何插画、模型。示例角色必须由本 app 用代码（SVG / Canvas）原创绘制，或用几何测试角色。

## Goal

做一个中文单页「立绘 → Live2D」分层绑定向导台：用一个原创的分层角色，逐步展示拆层、图层对齐与重叠检查、绑定参数，再在画布上拖动参数滑块（转头、眨眼、张嘴、头发摆动、身体跟随），直观看到一张静态立绘怎样变成会动的 Live2D 模型。

## MVP

### In

- Bun + Vite（react-ts）+ TS；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 中文界面；页眉写明灵感来自 shino369 的 Live2D From Image（MIT），并标明：**这是自研的浏览器演示，不调用 PSD2Live、See-through、Nano Banana 或 Cubism SDK，不生成真实 .moc3**
- **原创示例角色**：用 SVG / Canvas 代码绘制一个简洁的二次元风角色，拆成约 12–20 个独立图层（后发、身体、脖子、脸、左右眼白、左右瞳孔、左右上眼睑、眉毛、嘴（闭合 / 张开）、前发、呆毛、配饰等）。不用任何第三方角色素材
- **流水线步骤条**（对应上游 skill 的阶段）：① 输入立绘 → ② 图层拆分 → ③ 对齐与重叠检查 → ④ 绑定参数 → ⑤ 动态预览。点击步骤切换视图，也可「自动播放」依次走完
- **图层拆分视图**：左侧合成图，右侧图层列表（缩略图、名称、前后顺序），可单独显示 / 隐藏、调整透明度，悬停高亮该图层在合成图中的位置
- **对齐与重叠检查**：模拟拆层后图层有轻微错位，点「自动对齐」后吸附回位；显示「合成轮廓与原图重合度（IoU）」数值（上游 fixture 的验收指标就是 iou）和对齐前后对比；提供「重叠检查」开关，用高亮色标出重复或重叠区域（对应上游用 overlap 图发现重复刘海的做法）
- **补全被遮挡区域**：切换显示某一图层（如脸），展示头发遮住的脸部区域被补全前后的对比
- **动态预览（核心）**：Canvas 或 WebGL 渲染分层角色，按参数做形变：
  - `ParamAngleX` / `ParamAngleY` / `ParamAngleZ`：头部左右转、上下、倾斜，五官按深度做视差位移，脸轮廓轻微变形
  - `ParamEyeLOpen` / `ParamEyeROpen`：眨眼，可单独控制左右眼（wink）
  - `ParamMouthOpenY`：张嘴
  - `ParamBodyAngleZ`：身体跟随头部，带一点延迟（弹簧 / 阻尼），体现「肩膀晚半拍」
  - 头发 / 呆毛物理：头部转动时头发滞后摆动再回弹（简化弹簧物理）
  - 「待机动画」开关：自动呼吸、随机眨眼、轻微摆动
- **参数面板**：每个参数一个滑块，显示实时数值；拖动时暂停对应的自动动画，双击滑块释放回自动（对应上游 demo 的 Parameters 面板交互）；「全部释放」按钮
- **九宫格转头检查**：一个按钮展示 3×3 的头部朝向姿态表（左上 / 上 / 右上 …），对应上游「nine-pose head turn」质检
- **导出说明卡**：列出上游真实流水线会产出的文件（`.moc3`、贴图、`.model3.json`、`.physics3.json`、VTube Studio 设置），标明本 demo 不生成这些文件
- 全程本地、免密钥；`cd apps/live2d-from-image && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖 (1) 图层对齐：给错位的图层施加计算出的偏移后，合成轮廓 IoU 回到 ≈1；(2) 形变 / 物理：头发弹簧在头部转动后会产生滞后位移并最终回到静止；身体角度跟随头部角度但有延迟
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖、上游仓库、MIT 许可以及 E-chan 素材不可复用的说明、本 demo 与真实流水线的差别、已知限制

### Outs

- 打包或引用 E-chan、上游 assets/、线上 demo 的任何角色图、模型或预览图
- 真正运行 PSD2Live / See-through（需 GPU）/ Nano Banana 3（需 API 密钥）/ Cubism SDK，或生成真实 `.moc3`
- 摄像头人脸追踪（MediaPipe）、上传用户图片自动拆层、登录、多用户、后端存储、i18n、移动端精细适配（手机能用即可）
- 改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **脚手架与原创角色** — `bunx create-vite`（react-ts）；先写 bunfig.toml 再安装；用 SVG / Canvas 画出原创分层角色并定义图层顺序与锚点；页面能显示合成后的角色。本 PLAN.md 已在 main。
2. **步骤条 + 拆层与对齐检查** — 五步步骤条与自动播放；图层列表（显示 / 隐藏、透明度、高亮）；错位 → 自动对齐，显示 IoU 前后对比；重叠高亮；遮挡补全前后对比。
3. **动态预览与参数面板** — 头部三轴转动与五官视差、眨眼 / wink、张嘴、身体延迟跟随、头发弹簧摆动、待机动画；参数滑块实时数值、拖动暂停、双击释放、「全部释放」。
4. **质检与导出说明** — 九宫格转头姿态表；导出文件说明卡；来源与许可说明。
5. **测试与验收** — bun test 两项；build；PR 附至少一张截图和一段运行视频（自动播放走完流水线步骤；拖 ParamAngleX / ParamAngleZ 看转头和头发摆动；眨眼与 wink；打开九宫格转头检查）。录屏只录页面本身。

## Stack rationale

- **Bun + Vite + React + TS**：与 AGENTS.md 一致。
- **自绘 SVG / Canvas 分层角色**：避开 E-chan 素材的许可限制，也避免依赖 GPU 模型或付费 API；分层数据完全可控，便于演示对齐、重叠和绑定。
- **Canvas 2D 或 WebGL 自研轻量形变**：只需要按参数对图层做位移、缩放、裁剪和简单网格形变，不必引入 Cubism 运行时。
- **shadcn/ui 风格极简面板**：与仓内 UI 约定一致。

## Deferred

- 摄像头人脸追踪驱动参数（本地 MediaPipe）。
- 上传自己的分层 PNG / PSD 并在浏览器里预览。
- 读取真实 `.moc3` 的开源运行时播放。
