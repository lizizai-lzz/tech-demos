# nano-banana-parallax — 滚动驱动的多层 2.5D 视差叙事站 + 拆层检视台

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[Jack Wotherspoon 发布 nano-banana-parallax skill](https://x.com/JackWoth98/status/2130355135712743776)（@JackWoth98，Google AI Studio DevRel；2026-12-08 17:33 UTC / 北京时间 12-09 01:33；本例行查看时约 2,274 赞、2,124 收藏、147 转发、121,984 展示）
- 上游：[google-gemini/demolab](https://github.com/google-gemini/demolab)（Apache-2.0，约 6.4k 星），技能目录 `skills/nano-banana-parallax/`（SKILL.md、references/prompt-recipes.md、scripts/layer_pipeline.mjs、scripts/qa_capture.mjs）
- 安装命令：`npx skills add google-gemini/demolab --skill nano-banana-parallax`

为什么选它：这是 Google Gemini 团队 12 月 8 日随 Nano Banana 3 一起开源的官方 Agent Skill，利用 Nano Banana 3 的**原生透明背景**逐层生成 4K 前景 / 中景 / 背景图，再用 Node + sharp 做 RGBA 清理，最后搭成滚动驱动的多层 2.5D 视差叙事网站，并用 Playwright 做像素对比度 QA。X 上这两天大量转发和二创（寿司横滚站、电动车落地页等），热度明显。画面感强、适合录视频，而且和已做过的 motion-dictionary（动效描述词典）、ming-design-layer（平面图拆图层工作台）不重复：这里的重点是**滚动叙事舞台**本身。

限制：上游仓库**不带示例图层素材**；生成 4K 图层要调用 Nano Banana 3（需要 GEMINI_API_KEY），云端 agent 拿不到这个密钥。所以上游说明里写明「交付的静态站运行时零 API 调用」，本 demo 也照此做：**图层全部用原创代码绘制**（SVG / Canvas，带真实 alpha 通道），不调用任何图像模型，不打包第三方图片。

## Goal

做一个中文单页「滚动驱动的 2.5D 多层视差叙事站」，旁边配一个拆层检视台，让人滚动时直观看到 z-scene / z-mid / z-near 三个深度平面以不同速度移动、前景压住巨型标题、场景之间单向转场。

## MVP

### In

- Bun + Vite（`bunx create-vite`，vanilla-ts 或 react-ts 均可）；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 中文界面与中文文案。页脚或「关于」对话框写明灵感来自 Google nano-banana-parallax skill，并标明：**这是按该 skill 的舞台规则自研的演示，图层是原创绘制，不是 Nano Banana 3 生成的**
- **5 幕滚动叙事**（主题自定，建议一个有前后景层次的自然或建筑题材，例如「山间茶园的一天」）：
  1. 开场封面：满幅画面，巨型标题夹在 Z 序中间（z-scene 在后，z-mid 或 z-near 前景局部压住大字的底部或外缘，标题仍可读）；`p = 0` 时顶部不显示任何导航，开始滚动后只在左上角出现站名、右上角 1 个按钮（打开原生 `<dialog>`「关于这个演示」）
  2. 至 4. 三个不同构图的中段故事幕，每幕尽量是 3 个真实图像平面（z-scene + z-mid + z-near），构图有变化（左右不对称、底部三分之一、远景地平线等）
  5. 收尾幕：完整多平面场景 + 一个打开 `<dialog>` 的按钮
- **舞台工程（照搬 skill 第 4 节的规则）**：
  - `position: fixed; inset: 0;` 的全屏舞台，底下是滚动高度占位；所有图层放进同一个共享的 16:9 容器，带约 6%–10% 的 overscan，避免视差露出空白边
  - 三层不同滚动速度：z-near 约为 z-scene 的 2–3 倍，z-mid 介于两者之间；桌面精细指针下有轻微反向指针视差，`pointer: coarse` 与 `prefers-reduced-motion: reduce` 时关闭
  - 所有位移、可见性都是滚动进度 `p` 的纯函数、可逆
  - 幕间转场严格单向（例如前景树干 / 门框横向擦过，或对称门合拢再打开），不允许同一边缘进了又退的「溜溜球」；用 `clip-path` 遮住进入幕，避免双重曝光；前景层完全离开视口后才剔除
  - 文案不加大面积文字阴影，靠留白区域保证对比
- **拆层检视台**（本 demo 的教学点，做成右下角可收起的小面板，或 `?inspect=1`）：
  - 开关每一层（z-scene / z-mid / z-near）的显示
  - 「拆开图层」：把三层沿纵深方向错开成爆炸视图，标出层名
  - 显示当前滚动进度 `p`、当前幕名、各层速度倍率
  - 滑杆调各层速度倍率（默认按 skill 建议）
- **确定性 QA 钩子**：支持 `?p=<0..1>` 直接跳到某个进度、`?screenshot=1`（关闭平滑滚动）、`?reducedMotion=1`
- **图层素材**：全部原创，用 SVG 或 Canvas 代码绘制，前景 / 中景层导出或直接使用带透明背景的 SVG/PNG；不下载素材站图片，不用 Nano Banana / 任何图像 API
- 全程本地、免密钥；`cd apps/nano-banana-parallax && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖 (1) 滚动进度 `p` 到各层位移的映射是单调、可逆的，且 z-near 位移幅度大于 z-scene；(2) 转场窗口的计算：进入幕只在擦除窗口内激活
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖、上游仓库与 Apache-2.0 许可、为什么图层是原创绘制（上游不带素材、生成需 Gemini key）、QA 钩子用法

### Outs

- 调用 Nano Banana 3 / Gemini API 生成图层、接入任何图像模型或付费 API
- 打包上游或第三方图片素材、复刻 X 上别人二创的网站
- vendoring 整个 demolab 仓库（只参考 SKILL.md 的舞台与 QA 规则即可；如需引用 layer_pipeline 的 RGBA 清理思路，只借鉴算法，不搬运行时依赖）
- 多页、结账流程、登录、后端存储、移动端精细适配（保证手机能看即可）、改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **脚手架与舞台骨架** — `bunx create-vite`；先写 bunfig.toml 再安装；全屏 fixed 舞台 + 滚动占位 + 共享 16:9 overscan 容器；`p` 计算与 `?p=` 钩子。本 PLAN.md 已在 main。
2. **第一幕封面** — 原创绘制 z-scene / z-mid / z-near 三层；巨型标题 Z 夹心；顶部导航在 `p = 0` 隐藏、滚动后只露左上站名与右上按钮；三层不同速度 + 指针视差。
3. **中段三幕与转场** — 三个构图不同的 3 平面幕；单向擦除 / 对称门转场，`clip-path` 防双重曝光；剔除离开视口的层。
4. **收尾幕与拆层检视台** — 收尾幕 + dialog；检视台：分层开关、爆炸视图、p / 幕名 / 速度倍率显示、速度滑杆；`?reducedMotion=1`。
5. **测试与验收** — 映射与转场窗口单测；build；PR 附至少一张截图和一段运行视频（打开封面、向下滚动经过三幕与转场、打开拆层检视台切换层与爆炸视图、调速度、到收尾幕）。录屏只录页面本身，不要录整个桌面或浏览器弹窗。

## Stack rationale

- **Bun + Vite + TS**：与 AGENTS.md 一致；视差舞台主要是滚动进度驱动的 transform，不需要重框架。
- **原创 SVG / Canvas 图层**：上游没有示例素材，Nano Banana 3 生成需要密钥；原创绘制带 alpha 的分层图既守版权，又能真实展示三平面视差。
- **CSS transform + clip-path**：skill 本身就是用固定舞台 + 图层 transform + clip-path 实现，无需 WebGL。
- **shadcn/ui 风格的极简检视面板**：与仓内 UI 约定一致。

## Deferred

- 接入真实 Nano Banana 3 生成图层（需要用户提供 GEMINI_API_KEY）。
- 像素对比度自动 QA（上游 qa_capture.mjs）与多视口截图对比。
- 选择性光学虚焦（前景 blur 拉焦）。
- 横向滚动叙事。
