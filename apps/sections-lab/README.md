# Sections Lab

单用户、零后端的 **Sections** 体积剖切工作台：在浏览器中用 WebGL 2 实时剖切 10 个 GLSL SDF 标本，支持点击解剖、平面切片图（Slice Map）、微距渐进渲染（Macro Studio）与 PNG 导出。

上游 MIT-0 着色器来自 [gokayfem/sections](https://github.com/gokayfem/sections)，同步至 `src/sections-core/`。

## 一键本地启动（Agent 可读）

```bash
cd apps/sections-lab && bun install && bun run dev
```

在终端给出的本地 URL 打开即可，无需 API Key 或后端。

## 其他命令

```bash
bun run build   # 生产构建
bun test        # 单元测试（preset/record 解析、偏移钳制、拾取 ID）
bun run preview # 预览构建产物
```

## 操作摘要

- **拖拽**旋转，**滚轮**缩放，**Shift+拖拽**平移（Slice Map 模式下拖拽为平移）
- **Offset / Yaw / Tilt** 调节剖切平面
- **点击剖面**识别部件（Anatomy）；**Evidence** 面板展示工程依据与链接
- **Macro** 模式静止后累积最多 96 个采样；**Save PNG** 导出当前画布

若 WebGL 2 不可用，页面会显示明确回退提示。