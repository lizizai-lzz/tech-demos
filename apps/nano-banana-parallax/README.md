# nano-banana-parallax 演示

中文单页滚动驱动的多层 2.5D 视差叙事站，附带右下角「拆层检视台」。舞台规则参考 Google 开源技能 [nano-banana-parallax](https://github.com/google-gemini/demolab/tree/main/skills/nano-banana-parallax)（Apache-2.0）。灵感公开帖：[Jack Wotherspoon on X](https://x.com/JackWoth98/status/2130355135712743776)。

**图层说明：** 上游 `demolab` 仓库不带示例图层；用 Nano Banana 3 生成 4K 分层图需要 `GEMINI_API_KEY`。本演示所有 z-scene / z-mid / z-near 均为原创 SVG 绘制，运行时零 API 调用，不是 Nano Banana 3 输出。

## 一键本地启动

```bash
cd apps/nano-banana-parallax
bun install
bun run dev
```

浏览器打开终端里显示的本地地址（一般为 `http://localhost:5173`）。无需任何环境变量或密钥。

## 其他命令

```bash
bun test        # 视差映射与转场窗口单测
bun run build   # 生产构建
bun run preview # 预览 dist
```

## QA 查询参数

| 参数 | 作用 |
|------|------|
| `?p=0.42` | 将滚动进度固定到 0 到 1 之间的某一值（用于截图或调试） |
| `?screenshot=1` | 关闭平滑滚动，并打上 `screenshot-ready` 标记便于自动化截图 |
| `?reducedMotion=1` | 强制减少动效（并尊重系统 `prefers-reduced-motion`） |
| `?inspect=1` | 默认展开拆层检视台 |

示例：`http://localhost:5173/?p=0&inspect=1`

## 拆层检视台

点击右下角图层按钮，可：

- 开关 z-scene / z-mid / z-near 可见性
- 「拆开图层」爆炸视图
- 查看当前 `p`、幕名与各层速度倍率
- 用滑杆实时调整速度倍率

## 许可与归属

- 本 `apps/nano-banana-parallax` 目录代码：随 `tech-demos` 仓库一并发布。
- 舞台与流程参考：Google [demolab](https://github.com/google-gemini/demolab) 中 `skills/nano-banana-parallax`（Apache-2.0）。