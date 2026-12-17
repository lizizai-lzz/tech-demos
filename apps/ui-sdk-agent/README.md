# ui-sdk-agent

中文单页「内容项目设置」空跑台：表单控件来自 [@ui-sdk/react](https://ui-sdk.dev)，右侧脚本化 Agent 控制台通过官方 `createAgent()` 逐步 `snapshot()` / `act()`，不接 LLM、不接 WebMCP。

## 运行

```bash
cd apps/ui-sdk-agent
bun install
bun run dev
```

其他命令：`bun test`（剧本与快照字段单测）、`bun run build`。

## 灵感与上游

- 上游：[vercel-labs/ui](https://github.com/vercel-labs/ui)（Apache-2.0，beta）— 文档 https://ui-sdk.dev
- 形态参考：[shadcn 谈 UI SDK](https://x.com/shadcn/status/2126032449582813307)、[Vercel 发布 UI SDK](https://x.com/vercel/status/2120950020249895314)

## 空跑边界

- 无大模型 API、无登录、无付费接口。
- Agent 侧为预置剧本，仅演示 Bridge 读写组件状态。
- 表单必须使用 UI SDK 的 Input / Select / Switch / DateInput；侧栏按钮外壳使用少量 shadcn 风格样式，**未**用 shadcn 输入控件替代 SDK 表单件。
- 本 demo 代码以 monorepo 许可证为准；`@ui-sdk/*` 包本身为 Apache-2.0。

## 依赖版本（供应护栏）

`bunfig.toml` 设置 `minimumReleaseAge = 259200`（72 小时）。UI SDK 发布频繁，本应用**钉选**满足护栏的版本（安装时请勿升级到未满 72 小时的 beta）：

| 包 | 版本 |
| --- | --- |
| `@ui-sdk/react` | `0.1.0-beta.18` |
| `@ui-sdk/core` | `0.1.0-beta.18` |

浏览器控制台也可访问 `window.agent` 手动调用 `snapshot()` / `act()`。