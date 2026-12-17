# Caramel-2 本地语音工作台

中文单页 UI，在本机运行 [naklecha/caramel-2](https://github.com/naklecha/caramel-2)（Apache-2.0，© Cloudy https://cloudy.so）英文拟人 TTS。

灵感来源帖：[@naklecha 发布 Caramel-2](https://x.com/naklecha/status/2133038098212684116)

## 一键启动

```bash
cd apps/caramel-2
bun install
bun run dev
```

浏览器打开终端里显示的 `http://127.0.0.1:5173`（端口以 Vite 为准）。

`bun run dev` 会依次：

1. 创建 `apps/caramel-2/.venv` 并安装 Python 依赖  
2. 若缺少权重，从 Hugging Face 下载 **约 2.4 GB** 到 `engine/weights/`  
3. 在 `127.0.0.1:7860` 启动 Python 引擎  
4. 启动 Vite，并将 `/api`、`/generations` 代理到引擎  

### 环境要求

- **Bun**（包管理与 dev 脚本）
- **Python ≥ 3.11**（建议 3.12）与 `venv`
- 可选：**uv**（`pip` 的更快替代，脚本会自动检测）
- 可选：**ffmpeg**（上游部分工具链会用到；本 demo 播放/拼接在浏览器内完成）
- **磁盘**：除权重外再预留数 GB 给 venv 与生成缓存

### Linux x86 / 无 GPU（mlx[cpu]）

上游主要在 Apple Silicon 上测试。在 **Linux x86** 上需使用 MLX 的 CPU 构建：

1. 先按 `engine/requirements.txt` 安装依赖  
2. 再安装 `mlx[cpu]==0.32.5`（`requirements.txt` 中的 `mlx==0.32.5` 在 Linux 上无对应 wheel）

`scripts/setup-python.mjs` 在 Linux 上会自动执行上述步骤。`tokenizers` 必须为 **0.22.2**（脚本会校验）。

### CPU 实测耗时（本仓库 scout / 8 核 / 无 GPU）

- 参数：`--best-of 1 --steps 10`  
- 台词：`Hey, um... I'm Caramel. This is actually my voice.`（约 4.16 秒音频）  
- **生成约 495 秒（约 8 分钟）**；Whisper 转写与原文一致  

界面默认 `best_of=1`、`steps=10`，并提示 CPU 下每句可能需要数分钟。

## 其他命令

```bash
bun test          # 台词校验、参数归一化、对话剧本解析
bun run build     # 生产构建
bun run setup-python
bun run download-weights
```

## 引擎文件与许可

- `engine/caramel.py`、`engine/web.py`、`engine/LICENSE`、`engine/NOTICE` 来自上游，保留 Apache-2.0 与 Cloudy 署名。  
- API 服务入口：`engine/server.py`（供本 UI 使用，仅监听 `127.0.0.1`）。  
- 权重目录：`engine/weights/`（已 gitignore，勿提交）。

## 已知限制

- **仅英文**合成  
- **CPU 极慢**；适合演示短句，不适合批量或实时  
- 停顿标记 `<p:200>` / `<p:500>` / `<p:900>` 仅为提示，时长不精确  
- 无流式播放（上游 Python 支持，见 PLAN Deferred）  
- 无登录、无云端存储；生成文件在 `engine/generations/` 与浏览器会话历史中  

## 结构

```
apps/caramel-2/
  engine/          # MLX 引擎（上游 + server.py）
  scripts/         # dev / venv / 权重下载
  src/             # React + Vite 前端
```