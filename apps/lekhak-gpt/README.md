# lekhak-GPT 手写书写台

在浏览器里用 [lekhak-GPT](https://github.com/vijayksingh/lekhak-gpt)（MIT）把拉丁文字写成带笔宽与时间的钢笔笔画，并逐笔动画播放。

灵感来源：[@dprophecyguy 的推文](https://x.com/dprophecyguy/status/2132136167844028432)。

## 一键本地启动

```bash
cd apps/lekhak-gpt
bun install
bun run dev
```

浏览器打开终端里显示的本地地址即可。本目录已包含从上游 **预构建** 的 WASM 与约 20 MB 模型权重（`vendor/lekhak-gpt/` 与 `public/lekhak-gpt/`），**无需安装 Rust**。

```bash
bun test      # 单元测试
bun run build # 生产构建
```

### 若需自行重新构建上游产物

仅在你要升级 lekhak-GPT 版本时需要：

1. 安装 Rust，并执行 `rustup target add wasm32-unknown-unknown`（上游 `core/rust-toolchain.toml` 可能要求特定工具链）。
2. 克隆 https://github.com/vijayksingh/lekhak-gpt ，在仓库根目录运行 `scripts/build-npm.sh`。
3. 将生成的 `npm/dist/` 与 `npm/model/` 同步到本 app 的 `vendor/lekhak-gpt/` 与 `public/lekhak-gpt/`。

## 许可

- **lekhak-GPT 代码与模型权重**：[MIT](https://github.com/vijayksingh/lekhak-gpt/blob/main/LICENSE) / [LICENSE-MODEL.md](https://github.com/vijayksingh/lekhak-gpt/blob/main/LICENSE-MODEL.md)（见 `vendor/lekhak-gpt/`）。
- **内置字体**：Caveat、Dancing Script，[SIL Open Font License 1.1](public/fonts/caveat/OFL.txt)（各字体目录下的 `OFL.txt`）。

## 已知限制

- **仅拉丁字母**书写效果较好；中文、emoji 等请在界面注意提示，模型通常无法正确书写。
- **连笔/花体**等复杂字体可能较弱。
- 首次加载约 20 MB 权重；推理在 Worker 中执行。支持 WebGPU 时引擎显示为 `gpu`，否则为 `cpu`（WASM）。
- 权重超过常见 CDN 单文件 20 MB 限制，故必须由本应用静态服务，并在 `loadWriter` 中显式传入 wasm / meta / weights URL。