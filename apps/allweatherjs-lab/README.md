# AllWeatherJS Lab

在浏览器中体验 [AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS) 的程序化天空、降水、风与空间音效。山谷 Three.js 场景由本仓库 vendored 的上游 MIT 源码驱动，UI 为极简 shadcn 控制面板。

## 本地启动（Agent 一键命令）

```bash
cd apps/allweatherjs-lab && bun install && bun run dev
```

默认监听 `http://127.0.0.1:5173/`。拖动画面环顾；控制台可切换季节、天气预设、时间、云量/风力/降水，以及播放或停止 **风暴锋面**。音效默认关闭，需手动开启。

## 许可

- 应用代码：与 monorepo 相同
- `vendor/allweatherjs/`：上游 [AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS) MIT，见 `vendor/allweatherjs/LICENSE`