# Moveset UI 展台

单页展台：本地加载 [finktheartist/moveset-ui](https://github.com/finktheartist/moveset-ui)（MIT）的 14 个自定义元素，切换控件并在主舞台区触发各自的像素必杀技。界面为简体中文；音效默认关闭。

## Agent 一键启动

```bash
cd apps/moveset-ui && bun install && bun run dev
```

浏览器打开终端里打印的本地地址（通常为 `http://localhost:5173`）。

## 目录说明

| 路径 | 说明 |
|------|------|
| `public/vendor/moveset-ui/*.js` | 上游打包好的 14 个控件单文件脚本（勿改） |
| `public/vendor/moveset-ui/LICENSE` | MIT 许可证 |
| `src/data/controls.ts` | 控件列表、中文说明与演示 HTML |
| `PLAN.md` | 本 demo 的范围与任务拆分 |

## 构建

```bash
bun run build
bun run preview
```

## 音效与主题

- `window.Moveset.muted`：展台默认 `true`，用顶栏「音效」开关切换。
- `html[data-theme]`：`light` / `dark`，与 Moveset 控件绘制背景一致；「Dark mode」控件也会改写该属性。