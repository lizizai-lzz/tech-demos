# PLAN — allweather-city

## Goal
将 AllWeatherJS 天空与天气系统覆盖在 fly-to-city 程序化 3D 城市上，可在城中环顾并切换天气。

## MVP（范围内）
- 单页本地 demo：默认上海陆家嘴烘焙数据，可选切换其它已烘焙城市
- AllWeatherJS（vendor）驱动天空、云、雨、雪、风与风暴锋面
- 程序化城市：建筑体块、街道地面、水系、地标英雄楼、简化树木
- 中文控制台：季节、天气预设、时刻、云/风/降水/雾、风暴锋面、音效开关
- 第三方署名水印默认关闭，可开关；白模贴面切换
- Bun + Vite，`minimumReleaseAge = 259200`

## 明确不做（outs）
- 不加载 Google Photorealistic 3D Tiles / 不用 Cesium ion
- 不改动 `apps/allweatherjs-lab/` 与 `apps/fly-to-city/`
- 无地球飞行动画、无离线渲染管线、无在线 OSM 拉取（仅用 `public/data`）
- 无用户账号与持久化

## Tasks（纵向切片）
1. 脚手架 + vendor AllWeatherJS + `cityStation` 天气循环
2. `buildCity` 从烘焙 JSON 生成 Three.js 城市场景与 `groundAt`
3. 中文 `ControlDeck` + 城市/白模/署名开关
4. README、构建验证、PR 截图与录屏

## Stack
- **Bun / Vite / React 19**：与仓库其它 demo 一致
- **Three.js 0.187.0**：满足 AllWeatherJS `>=0.185.1 <0.188`，城市网格与 vendor 共用一版
- **AllWeatherJS（MIT vendor）**：自 allweatherjs-lab 拷贝，别名 `@allweather`
- **shadcn/ui**：极简控制面板

## Deferred
- 地面卫星贴图烘焙（fly-to-city 的 `bake-ground` 需外网瓦片）
- WebGPU 路径下的城市专用后处理
- 建筑表面动态积水/积雪 shader（山谷 demo 级别）