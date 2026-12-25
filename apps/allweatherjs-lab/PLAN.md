# AllWeatherJS Lab — 浏览器里的程序化天气站

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/maxliebscher/status/2134678162604720137 （2026-12-20，@maxliebscher）
> 开源仓库：https://github.com/maxliebscher/AllWeatherJS （MIT，v0.3.0）
> 官方演示：https://maxliebscher.github.io/AllWeatherJS/

## Goal
在浏览器里做一个单用户的 **AllWeatherJS** 天气站：用 Three.js 跑同一套程序化天空、风雨雪和闪电，让人拖动时间、切换季节和天气预设，亲眼看到同一阵风同时带动云、雨和树。

## MVP

**包含（单用户、主路径）：**
- 主舞台是一个可拖动环视的 Three.js 山谷场景，接入 AllWeatherJS 的天空、降水和风。
- 控件：时间滑杆（日出到黄昏）、季节或场景预设（至少夏、秋、冬、雨后）、天气预设（晴、多云、雨、雪），以及云量、风力、降水强度。
- 一个「风暴锋面」按钮：启动一段从起风到斜雨、闪电的过程，再按一次停止。
- 声音默认关闭，提供开关；用户点击后再解锁音频。闪电画面避免无预警的强闪，首次进入给一句提示。
- 将 MIT 的 `maxliebscher/AllWeatherJS` 源码 vendor 到本应用，保留 `LICENSE`。Three.js 版本落在上游 peer 范围 `>=0.185.1 <0.188`。不依赖外网 CDN，也不把官方演示站 iframe 进来。
- `README.md` 写清 Agent 可读的一键本地启动：`cd apps/allweatherjs-lab && bun install && bun run dev`。

**明确不做（Outs）：**
- 不做账号、云端保存、多用户或分享链接。
- 不重写上游天气模拟，不追求和官方演示逐像素一致。
- 不做龙卷风、定向落雷等独立示例页，除非主路径已经稳定且仍在本目录内。
- 不做游戏编辑器、地形雕刻或资产市场。
- 不做多语言切换（界面用简体中文）。

## Tasks（垂直切片，按序交付）

1. **脚手架与护栏**：在 `apps/allweatherjs-lab/` 先写 `bunfig.toml`（`minimumReleaseAge = 259200`），再用官方 `bunx create-vite` 初始化，接入 shadcn/ui。把上游 `src/` 与 `LICENSE` vendor 进来，锁定兼容的 Three.js。
2. **第一眼能看见的天空**：主舞台加载山谷和 AllWeatherJS 天空，默认一个有云的下午。确认 `bun install && bun run dev` 一次跑通，画面不是空白。
3. **天气与时间控制**：接上时间滑杆、季节/天气预设和云量、风力、降水。切换雨和雪时，降水形态和风向要跟着变。
4. **风暴锋面与声音开关**：加上风暴锋面播放/停止；声音默认关。补齐窄屏布局，控件不挡住主画面。
5. **验收素材**：补 `README.md`。在真实运行的页面录至少 1 张截图和 1 段视频（至少切换两种天气，并触发一次风暴或闪电过程），附到唯一的 PR。

## Stack rationale
- **Bun + Vite**：符合仓库规范；上游本身就是 Vite + Three.js 的 ES module。
- **Vendor MIT 源码**：保留原作者实现和许可证，避免 npm 72 小时发布年龄拦截，也避免运行时依赖外网。
- **shadcn/ui 极简外壳**：滑杆和预设保持克制，让天空和风雨成为画面主角。

## Deferred
- 林间小径和叶面近景两个机位，以及叶面雨滴、干燥过程。
- 龙卷风与定向落雷示例。
- 把天气参数写进地址栏，方便停在某一瞬间。
