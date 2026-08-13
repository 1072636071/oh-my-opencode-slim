<!-- localized: src/config/constants.ts (DEFAULT_DISPLAY_NAMES) -->

# 智能体显示名对照存档（英文 → 唐风中文）

本文件登记工单 04「智能体中文显示名 + @-提及兼容」的**英文显示名映射表**，供后续校对中文翻译与英文原件是否语义一致。内部注册名不变，仅显示名（displayName）本地化为唐风中文，并统一加 ASCII 前缀 `a`。

## 映射表

| 内部注册名 (internal name) | 原英文显示名 (English) | 唐风中文显示名 (localized) |
| --- | --- | --- |
| `orchestrator` | orchestrator | `a内阁` |
| `explorer` | explorer | `a司察` |
| `oracle` | oracle | `a博士` |
| `council` | council | `a集议阁` |
| `librarian` | librarian | `a掌书郎` |
| `designer` | designer | `a绘世` |
| `fixer` | fixer | `a天工` |
| `observer` | observer | `a观象司` |

## 说明

- **显示名 vs 注册名**：`a内阁` 是用户界面可见的显示名（displayName），内部注册名仍为 `orchestrator` 等英文，未改动（保上游 merge 能力）。
- **ASCII 前缀 `a`**：规避 `createDisplayNameMentionRewriter` 提及重写正则的 `\b` 单词边界在中文后失效的问题。重写正则用 `(?![\w])` 负向前瞻断言下一个字符非单词字符，对 ASCII 与中文显示名都成立。
- **host-facing 键**：`a内阁` 等作为 host-facing agent 键注册，内部注册名作为隐藏别名保留。opencode fork 的 `Agent.ID` schema 为 `Schema.String`（仅 brand，无 ASCII 限制），可接受非 ASCII agent 键。
