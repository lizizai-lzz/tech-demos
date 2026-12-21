# PDD Kit Studio

浏览器内 **Proof-Driven Development（PDD）** 交互演示：三套业务场景下，常规单元测试可全绿，而纯 TypeScript 形式化求解器仍能给出精确边界反例。

## Agent 一键本地启动

```bash
cd apps/pdd-kit-studio && bun install && bun run dev
```

- 无需 API Key、无需外部定理证明器二进制
- 默认地址：`http://localhost:5173`

## 其他命令

```bash
bun test          # 求解器与场景回归测试
bun run build     # 生产构建
bun run preview   # 预览构建产物
```

## 场景

1. **结账满 $50 免运费** — `>` vs `>=` 与优惠券扣减顺序
2. **账户转账** — 非负余额、守恒、负金额注入
3. **API 滑动窗口限流** — 配额 off-by-one 与窗口重置

## 工作流四步

意图澄清 → 证明对比单测 → 对抗式规约审查 → PDD 报告与 `pdd-kit` CI 片段

## 参考

- [GitHub Next × MS Research 公告](https://x.com/GitHubNext/status/2133974958921617738)
- [pdd-kit 开源仓库](https://github.com/githubnext/pdd-kit)（MIT）