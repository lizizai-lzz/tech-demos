# live2d-from-image

中文单页「立绘 → Live2D」分层绑定向导台：用 **本应用代码绘制的原创分层角色**，演示拆层、对齐（IoU）、重叠检查、参数绑定与 Canvas 动态预览。

## 一键本地启动

```bash
cd apps/live2d-from-image
bun install
bun run dev
```

浏览器打开终端提示的本地地址（默认 `http://localhost:5173`）。全程本地运行，无需 API 密钥。

## 测试与构建

```bash
bun test
bun run build
```

## 灵感与上游

- 来源帖：[X @shino_ojisan — Live2D From Image v1.0](https://x.com/shino_ojisan/status/2132136174231900539)
- 上游仓库：[shino369/live2d-from-image](https://github.com/shino369/live2d-from-image)（MIT）

上游是一个 Agent Skill：立绘 / 分层图 → PSD2Live 绑定 → 导出 Cubism `.moc3` 等。本 demo **不调用** PSD2Live、See-through、Nano Banana 或 Cubism SDK，**不生成真实 `.moc3`**，仅在浏览器中模拟流水线 UI 与参数预览。

## 版权说明

上游 README 标明 **E-chan 角色、原画、预览图与 demo 模型不在 MIT 许可内**。本应用：

- **不**打包或引用 E-chan 及上游 `assets/` 中的任何素材；
- 示例角色由 SVG/Canvas 代码在本仓库内原创绘制。

## 已知限制

- 不支持上传用户图片自动拆层；
- 无摄像头人脸追踪；
- 形变为简化 2D 位移 / 旋转，非 Cubism 网格变形；
- 九宫格与 IoU 为演示级算法，不代表生产质检精度。