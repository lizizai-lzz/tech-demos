# AllWeather City

将 **AllWeatherJS** 天空与天气系统覆盖在 **fly-to-city** 程序化 3D 现代城市上：可环顾陆家嘴等城市街区，切换晴雨雪雾与风暴锋面。

来源 demo（均未合并到 `main`）：

- `apps/allweatherjs-lab/` — AllWeatherJS 天气站（vendor MIT 在 `vendor/allweatherjs/`）
- `apps/fly-to-city/` — Three.js 程序化城市与烘焙数据

## 本地一键启动（Agent 可读）

```bash
cd apps/allweather-city && bun install && bun run dev
```

浏览器打开终端提示的地址（默认 `http://127.0.0.1:5178`）。

## 操作说明

- **拖动** 画布环顾城市
- 控制台：**城市**、**季节**、**天气预设**、时刻与云/风/降水/雾
- **播放风暴锋面**：约 30 秒过境动画
- **空间天气音效** 默认关闭
- **白模建筑** / **数据署名** 默认关闭，可手动打开

## 技术栈

- Bun + Vite + React 19
- Three.js **0.187.0**（与 AllWeatherJS 要求一致）
- AllWeatherJS 以本地 vendor 引入，无 CDN、无 iframe

## 许可

`vendor/allweatherjs/` 保留上游 MIT 许可。城市烘焙数据来自仓库内 `public/data/`。