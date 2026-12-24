# Moveset UI — 像素风必杀技控件展台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/crtvTeknologist/status/2135508618380505518 （2026-12-22，@crtvTeknologist）
> 开源仓库：https://github.com/finktheartist/moveset-ui （MIT）
> 官方演示：https://moveset-ui.vercel.app

## Goal
在浏览器里做一个单用户的 **Moveset UI** 展台：把 14 个普通表单控件各自的像素风必杀技跑起来，让人点一下就能看到删除发射光束、音量掀起海浪、密码从纸变钢等效果。

## MVP

**包含（单用户、主路径）：**
- 主区域展示当前选中的 Moveset 控件，可直接交互（点击、拖动、长按、输入）。
- 侧栏或顶栏列出全部 14 个控件：Delete、Toggle、Refresh、Publish、Email、Save、Volume、Submit、Expire、Password、Sort、Transfer、Snooze、Dark mode。点选即切换主舞台。
- 每个控件旁用一句简体中文说明它的必杀技（例如「Delete：对选中行发射光束，行碎成像素」）。
- 声音默认关闭，提供开关；用户点击后再解锁音频。
- 将 MIT 的 `finktheartist/moveset-ui` 自定义元素 vendor 到本应用，保留 `LICENSE`，不依赖外网 CDN。
- `README.md` 写清 Agent 可读的一键本地启动：`cd apps/moveset-ui && bun install && bun run dev`。

**明确不做（Outs）：**
- 不做账号、云端保存、多用户或分享链接。
- 不重画 14 套像素动画，也不改上游控件的行为。
- 不做控件编辑器、主题市场或 npm 发布。
- 不做多语言切换（界面用简体中文，保留元素原名）。
- 不把第三方演示站整站 iframe 进来冒充实现；必须本地加载真实控件。

## Tasks（垂直切片，按序交付）

1. **脚手架与护栏**：在 `apps/moveset-ui/` 先写 `bunfig.toml`（`minimumReleaseAge = 259200`），再用官方 `bunx create-vite` 初始化，接入 shadcn/ui。把上游 14 个控件脚本、字体和 `LICENSE` vendor 进应用。
2. **第一个能玩的控件**：主舞台加载 `<moveset-delete>`（或等价脚本），点删除能看到光束和像素碎裂。确认 `bun install && bun run dev` 一次跑通。
3. **14 控件切换台**：做出控件列表，切换时卸载/挂载对应自定义元素，并显示中文说明。覆盖全部 14 个，不只做两三个样例。
4. **声音开关与打磨**：声音默认关；补齐空状态、窄屏布局，保证特效不被 `overflow: hidden` 裁掉。
5. **验收素材**：补 `README.md`。在真实运行的页面录至少 1 张截图和 1 段视频（至少切换 3 个控件并实际触发动画），附到唯一的 PR。

## Stack rationale
- **Bun + Vite**：符合仓库规范；控件本身是无依赖的自定义元素，用普通 `<script>` 加载即可，不必上框架插件。
- **Vendor MIT 源码**：保留原作者实现和许可证，避免 npm 72 小时发布年龄拦截，也避免运行时依赖外网。
- **shadcn/ui 极简外壳**：列表和说明保持克制，让像素必杀技成为画面主角。

## Deferred
- 把控件嵌进一个真实的小表单流程（保存、提交、转账连用）。
- 逐帧慢放或分镜查看器。
- 深色模式与控件自身 Dark mode 开关的联动说明页。
