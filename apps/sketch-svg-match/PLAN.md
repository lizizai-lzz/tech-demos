# sketch-svg-match — 手绘草图找图标 playground

灵感来源（公开 X 兜底，**不是**主人书签）：

- 来源帖：[Anthony Fu 发布 sketch-svg-match](https://x.com/antfu7/status/2130833660001788167)（@antfu7，Vue / Vite 核心团队成员；2026-12-10 01:15 UTC / 北京时间 12-10 09:15；本例行查看时约 582 赞、325 收藏、48 转发、73,392 展示）
- 扩散帖：[Atinux「Damn this is so fast」](https://x.com/Atinux/status/2130962691275792505)（约 1,214 赞、917 收藏、109 转发、55,239 展示，附演示视频）；中文解读 [dotey](https://x.com/dotey/status/2131158240939422088)（约 95 赞、114 收藏）
- 上游：[antfu/sketch-svg-match](https://github.com/antfu/sketch-svg-match)（MIT，钉 main 提交 `9ee6baafed787aeb125bf1a07069d187dfd39c35`）；npm 包名 `sketch-svg-match`，最新 0.1.0；从 [Icônes](https://icones.js.org/) 拆出来的库

为什么选它：主人的 X 书签（共 30 条）已全部在 tracking/seen-bookmarks.json 里，没有新的合格候选，所以走公开 X 兜底。sketch-svg-match 是 12 月 10 日开源的零依赖 TypeScript 库：在网页上随手画几笔，或丢进一个 SVG，它就从一万多个图标里找出形状最像的几个，**全程不用任何 AI 模型**。做法是把笔迹和图标都栅格化到 32×32，只留轮廓，再用 HOG 方向直方图 + 距离场合成 164 维「指纹」，量化成每图标约 164–170 字节的 SKM1 二进制索引，搜 1.6 万个图标约 2 毫秒。交互直观、结果即时，非常适合录屏；和已做过的 word-atlas、motion-dictionary 等都不重复。

注意供应护栏：npm 上 sketch-svg-match 的全部版本（0.0.0-stage、0.0.0、0.1.0）都发布于 2026-12-10 00:39–00:47 UTC，**不满三天**，minimumReleaseAge = 259200 会拒绝安装。因此**不要**执行 bun add sketch-svg-match，改为把上游源码 vendoring 进本 app。

## Goal

做一个中文单页「手绘草图找图标」playground：用户在画板上画几笔，右侧实时列出最像的 SVG 图标，并能切换匹配算法、查看 32×32 轮廓与指纹，直观看到 sketch-svg-match 为什么快、为什么能跨描边/填充风格匹配。

## MVP

### In

- Bun + Vite（react-ts）+ TS；**任何安装之前**先写 `bunfig.toml`：
  ```toml
  [install]
  minimumReleaseAge = 259200
  ```
- 中文界面；页眉写明灵感来自 Anthony Fu 的 sketch-svg-match，并标明：**这是自研 playground，基于该库的 vendored 源码**
- **Vendoring 上游**：把提交 `9ee6baafed787aeb125bf1a07069d187dfd39c35` 的 `src/`（index.ts、binary.ts、descriptors.ts、matcher.ts、preprocess.ts、svg-path.ts、svg-rasterizer.ts、types.ts、worker.ts）和 `LICENSE.md` 复制到 `apps/sketch-svg-match/vendor/sketch-svg-match/`，保留 MIT 许可与版权声明，用相对路径或 Vite alias / package.json `imports` 引入（包括 `sketch-svg-match/worker` 子路径，如果用到）
- **图标集**：用 `@iconify-json/lucide`（ISC，最新 1.2.165 发布于 2026-12-07，满足三天护栏；若安装时被护栏拒绝，就退到更早的版本，**禁止**关闭护栏）作为主图标集；可选再加一个描边风格不同的集合（如 `@iconify-json/tabler`，同样检查发布时间）做「多索引合并」演示。图标数据放在本 app 内，运行时不请求远程接口
- **画板**：鼠标 / 触控 / 触笔绘制多笔画；撤销一笔、清空；笔迹坐标直接传给 `match`
- **实时结果**：每一笔结束后（或绘制过程中节流）调用 `match`，按相似度排序展示前 24–48 个图标，显示 id 与分数；点击结果可复制图标名
- **算法与选项**：描述符切换 `hybrid`（默认）/ `hog` / `distance-grid` / `dhash`；开关水平镜像不变、90° 旋转不变；显示本次查询耗时（ms）与索引图标数量
- **原理检视面板**（教学点）：把当前笔迹和选中的某个结果图标各自显示为库内部使用的 32×32 栅格 / 轮廓图（若公开 API 不直接暴露中间结果，可用 vendored 的 preprocess / rasterizer 函数），并说明「只认形状，不懂意思」
- **以图标找相似图标**：在结果里点「找相似」，用 `matchById` 列出与该图标形状相近的图标
- **SKM1 二进制索引**：构建时或首次加载时用 `serializeIndex` 生成索引，用 `deserializeIndex` 加载，显示索引字节数与反序列化耗时；可选演示 Web Worker 索引（不强制）
- **示例笔迹**：提供几个一键示例（爱心、房子、箭头、加号、放大镜），方便录屏和截图，不必依赖手绘精度
- 全程本地、免密钥；`cd apps/sketch-svg-match && bun install && bun run dev` 即可运行
- `bun test`：至少覆盖 (1) vendored 库能从 lucide 图标集建索引，对「加号」「圆」这类程序生成的笔迹，前 10 个结果里包含对应语义的图标（如 plus / circle）；(2) `serializeIndex` → `deserializeIndex` 往返后，同一查询的前若干结果 id 与分数一致
- `bun run build` 通过
- README：一键启动（本地 agent 也能一次跑起来）、来源帖、上游仓库与钉住的提交、为何 vendoring 而不装 npm（供应护栏）、MIT 许可、图标集许可、已知限制（只认形状、旋转只支持 90° 倍数、复杂图形缩到 32×32 会丢细节）

### Outs

- bun add sketch-svg-match 或任何绕过 minimumReleaseAge 的安装方式
- 接入任何 AI / 图像模型或远程图标搜索 API、登录、多用户、后端存储、i18n、移动端精细适配（手机能用即可）
- 打包上游 assets/ 里的 og 图或其他第三方图片
- 改本仓其他 app、改 tracking/

## Tasks（垂直切片）

1. **脚手架与 vendoring** — `bunx create-vite`（react-ts）；先写 bunfig.toml 再安装；复制上游 src/ 与 LICENSE.md 到 vendor/；装 @iconify-json/lucide；确认 createIndex + match 能在浏览器里跑通并在控制台输出结果。本 PLAN.md 已在 main。
2. **画板与实时结果** — 画板（多笔画、撤销、清空、触控）、示例笔迹按钮、结果网格（图标 + 名称 + 分数）、查询耗时。
3. **算法选项与相似图标** — 描述符切换、镜像 / 旋转开关、点击结果「找相似」（matchById）、复制图标名。
4. **原理检视与二进制索引** — 32×32 栅格 / 轮廓对照面板；SKM1 序列化与加载，显示字节数和加载耗时；（可选）多图标集合并搜索。
5. **测试与验收** — bun test 两项；build；PR 附至少一张截图和一段运行视频（点示例笔迹或手绘爱心 / 房子，看结果实时变化；切换描述符；打开原理检视；点「找相似」）。录屏只录页面本身。

## Stack rationale

- **Bun + Vite + React + TS**：与 AGENTS.md 一致；库本身零依赖、纯 ESM，浏览器直接可用。
- **Vendored sketch-svg-match（9ee6baa）**：这是来源帖点名的库；npm 版本都不满三天，vendoring 源码既守住供应护栏，又用的是真实库而不是仿制品。
- **@iconify-json/lucide**：上游 README 的示例就是 Iconify JSON；ISC 许可，版本满足护栏。
- **shadcn/ui 风格极简面板**：与仓内 UI 约定一致。

## Deferred

- Web Worker 索引与渐进式多索引搜索的完整演示。
- 上传自己的 SVG 文件做「以图找相似」。
- 白板场景：把手绘图形一键替换成标准矢量图标。
