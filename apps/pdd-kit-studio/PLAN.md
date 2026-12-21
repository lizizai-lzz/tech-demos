# PDD Kit Studio — Proof-Driven Development 交互式形式化验证工作台

> 来源：公开 X 兜底拣选（非本人书签）
> 原始帖子：https://x.com/GitHubNext/status/2133974958921617738 （2026-12-18，GitHub Next × Microsoft Research）
> 开源仓库：https://github.com/githubnext/pdd-kit （MIT）

## Goal
在浏览器里以零依赖、可交互的方式还原 GitHub Next 开源的 **PDD Kit（Proof-Driven Development Kit）** 核心工作流，让开发者亲手体验「意图澄清 → 形式化规约与数学证明（抓出单元测试漏掉的边界反例）→ 对抗式规约审查 → 生成 PDD 证明报告与 CI 门禁」完整闭环。

## MVP

**包含（单用户、主路径）：**
- **3 套真实可编辑 TypeScript 业务场景**（均存在常规单元测试全绿、但形式化证明能秒抓反例的经典边界漏洞）：
  1. **结账满 $50 免运费（官方经典案例）**：涵盖边界算子 `>` vs `>=`（正好 $50.00 误收 $5 运费）以及优惠券在免邮门槛前/后扣减的规约盲区。
  2. **账户转账守恒与防透支**：验证余额非负、转账前后双账户总额守恒，捕捉负金额注入与边界余额溢出。
  3. **API 滑动窗口限流器**：验证窗口内放行请求数不超过配额上限，捕捉 `<=` vs `<` 差一错误与时间窗重置边界。
- **四步交互式 PDD 工作台**（顶部步骤条 + 左右分栏）：
  1. **意图澄清（Intent）**：展示业务需求与 2–3 个可切换的边界澄清问题（如「正好 $50 是否免邮？」「优惠券扣减后再算门槛吗？」），实时生成对应的形式化前置/后置条件（Spec）预览。
  2. **证明对比单元测试（Prove vs Tests）**：允许用户直接切换实现逻辑（比较符、折扣顺序、输入校验开关等），右侧并排展示「常规单元测试（全绿 PASS）」与「浏览器端确定性形式化求解器（Pure-TS 区间/约束证明引擎）」结果——一旦违背规约，立刻标红并给出**精确最小反例输入与执行轨迹**，支持一键按反例修复并重新验证至 `PROVEN`。
  3. **对抗式规约审查（Adversarial Spec Audit）**：模拟 PDD Kit 的双独立审查机制，自动对当前 Spec 发起边界/变异攻击（如构造「代码通过了证明，但业务仍算错运费」的优惠券绕过场景），展示发现的规约漏洞，支持一键收紧 Spec 并重跑证明。
  4. **PDD 报告与 CI 门禁（Report & Ship）**：生成对标 PDD Kit `plans/` 规范的四类可信度矩阵（**Proven 已证明 / Tested 仅测试 / Trusted 受信假设 / Not applicable 规约外**），支持一键复制/下载 Markdown 报告及 `pdd-kit` 安装与 CI 门禁配置片段。
- **中文极简工程风 UI**：基于 shadcn/ui，无登录、无外网 API Key，打开即玩，交互响应迅速。

**明确不包含（Outs）：**
- 不在服务端运行重型原生定理证明器（Lean / Verus / Z3 二进制）；所有数学证明与反例搜索均由纯 TypeScript 符号区间与约束求解器在浏览器本地确定性完成。
- 不接入付费 LLM API Key（所有意图澄清、对抗审查与修复均基于确定性求解与规则引擎驱动）。
- 不做用户登录、多用户协作、云端工程存储、GitHub OAuth 或多语言 i18n（界面默认简体中文）。

## Tasks（垂直切片）

1. **脚手架与供应链防护**
   - 在 `apps/pdd-kit-studio/` 下先写入 `bunfig.toml`（`minimumReleaseAge = 259200`），使用官方 `bunx create-vite` 初始化 React + TypeScript 项目，配置 Tailwind CSS 与 shadcn/ui 基础组件。
2. **核心形式化求解器与 3 套场景引擎（+ 单元测试）**
   - 实现 `src/lib/pdd-solver.ts`：对 3 套业务场景实现确定性区间/离散域穷举与符号边界求解器，输出 `PROVEN` / `COUNTEREXAMPLE`、精确最小反例、约束覆盖空间大小与执行轨迹；同时实现对抗式规约审计器 `runAdversarialAudit()`。
   - 使用 `bun test` 为求解器与 3 套场景编写核心正确性测试（验证漏洞必出反例、修复后必得 `PROVEN`、对抗审查必抓规约盲区）。
3. **四步工作台 UI 与「单测全绿 vs 证明抓反例」主舞台**
   - 实现顶部场景切换器、四步向导（Intent → Prove → Audit → Report）、可编辑实现开关与带高亮的 TypeScript 代码预览面板、单元测试 vs 形式化证明对比卡片、反例执行轨迹可视化与一键修复闭环。
4. **对抗审查交互、四色可信度报告与导出**
   - 实现对抗审查动画与漏洞卡片、一键收紧 Spec、对标 `plans/` 的四色可信度报告表（Proven / Tested / Trusted / Not applicable）、以及 Markdown 报告与 `pdd-kit` CLI / CI YAML 一键复制下载。
5. **本地一键启动文档与视觉验收**
   - 完善 `apps/pdd-kit-studio/README.md`（含 Agent 可读的一键本地启动命令 `cd apps/pdd-kit-studio && bun install && bun run dev`），确保 `bun test`、`bun run build` 全通过，并录制至少 1 张运行截图和 1 段运行视频附在 PR 中。

## Stack rationale
- **Bun + Vite + React + TypeScript**：符合仓库 `AGENTS.md` 约定，启动快、零后端、单目录完全自包含。
- **shadcn/ui + Tailwind CSS**：极简清晰的工程工具视觉，表格、Badge、Tabs、Switch、Alert 等组件开箱即用。
- **Pure-TS 确定性约束求解器**：无需 WASM 大体积加载或外部二进制依赖，毫秒级给出真实可验证的数学反例与覆盖证明，并在 `bun test` 下可严格回归。

## Deferred
- 接入浏览器端 Z3-WASM 支持用户自由手写任意 SMT-LIB2 / LemmaScript 断言。
- 导出真实可运行的 GitHub Actions workflow 文件包与 `.agents/skills/` 目录压缩包。
- 支持直接导入本地 TypeScript 文件做 AST 级规约提取。
