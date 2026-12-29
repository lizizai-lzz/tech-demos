# gpt-anime-denoise 浏览器对照台

单页中文 demo：在浏览器本地对二次元图执行「预缩 → Real-ESRGAN anime 超分 → L0 平滑」，用拖拽滑杆对比去噪前后。

灵感帖：[CXP1080 开源 gpt-anime-denoise](https://x.com/CXP1080/status/2129905884272689284)  
上游 CLI：[CXP-2024/gpt-anime-denoise](https://github.com/CXP-2024/gpt-anime-denoise)（MIT；`examples/` 图**不在** MIT 内，本仓库未使用）  
浏览器移植：[hhxki/GPT-anime-denoise-web](https://github.com/hhxki/GPT-anime-denoise-web)（MIT）

> 这是自研 playground，不是上游官方界面的逐像素复刻。

## 一键本地启动

```bash
cd apps/gpt-anime-denoise
bun install    # 会自动尝试下载 public/models/esrgan.onnx
bun run dev
```

浏览器打开终端里显示的地址（默认 `http://127.0.0.1:5173`）。建议载入「程序生成样张」或上传本地图 → **运行去噪** → 拖动对比滑杆 → **导出 PNG**。

## 模型与许可

- 模型：`public/models/esrgan.onnx`（[models-v1 release](https://github.com/hhxki/GPT-anime-denoise-web/releases/tag/models-v1)）
- 许可：`public/models/REALESRGAN-LICENSE.txt`（BSD 3-Clause）
- 若模型缺失或校验失败，界面会标明 **Canvas 后备**（仅缩小再放大 + L0，**不**假装运行 ESRGAN）

## 推理后端

优先 **WebGPU**（onnxruntime-web），不可用时回退 **WASM**。页眉会显示当前后端与模型是否加载成功。

## 测试与构建

```bash
bun test
bun run build
```

## 示例图说明

样张由 `src/lib/sample-image.ts` 程序生成，未复制上游 `examples/` 或任何角色立绘素材。