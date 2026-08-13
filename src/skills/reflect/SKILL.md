---
name: reflect
description: 回顾近期工作，发现重复的工作流模式，并建议可复用的技能、agent、命令、配置改动或剧本（playbook）。当用户要求从过去的会话中学习、改进重复出现的工作流，或识别应转化为可复用 agent 指令的内容时使用。英文触发词：reflect, /reflect, recurring workflows
---

# Reflect

Reflect 是一个用于从重复工作中学习的、仅限 orchestrator 的工作流。它回顾近期的会话、项目笔记与现有 agent 资产，然后建议最小而有用的改进：一个技能、自定义 agent、命令、配置改动、提示词规则、文档剧本，或不做任何改动。

目标是识别真正重复出现的摩擦，并基于证据提出切实可行的改进。

## 适用时机

当用户要求以下事项时使用 Reflect：

- 运行 `/reflect` 或 `/reflect <focus>`；
- 运行 `/reflect --sessions` 进行会话考古（session archaeology）；
- 从近期会话或重复的工作流中学习；
- 找到他们一直在手动做的工作；
- 基于实际使用情况、用 omos-jx 技能改进他们的 omos-jx 配置；
- 审查一个重复的流程是否应成为可复用的剧本；
- 把重复出现的工作流摩擦变成一个更安全的未来默认。

不要将 Reflect 用于普通的实现工作、一次性的调试、宽泛的架构评审，或没有工作流证据的投机性 agent 创建。

## 会话模式（Session Mode）

当用户在 reflect 命令中包含 `--sessions` 时，切换到会话考古：跨所有仓库分析历史 OpenCode 会话，以发现重复模式、摩擦与改进机会。

### 会话发现

1. **加载近期会话** —— 直接查询 SQLite 数据库：
   ```bash
   bun -e "import Database from 'bun:sqlite'; const db = new Database(process.env.HOME + '/.local/share/opencode/opencode.db'); console.log(db.query('SELECT id, directory, title, agent, model, time_created, cost, tokens_input, tokens_output FROM session ORDER BY time_created DESC LIMIT 50').all())"
   ```
   如果指定了 `--last N`，把 `LIMIT 50` 调整为 `--last N`。

   **会话表列：** `id, directory, title, agent, model, time_created, cost, tokens_input, tokens_output`

2. **加载会话消息** —— 对每个会话 ID，查询消息表：
   ```bash
   bun -e "import Database from 'bun:sqlite'; const db = new Database(process.env.HOME + '/.local/share/opencode/opencode.db'); console.log(db.query('SELECT data FROM message WHERE session_id = ?').all('<session_id>'))"
   ```

   **消息表列：** `id, session_id, time_created, time_updated, data`（data 是包含 role、agent、model、summary 等的 JSON）

### 逐会话分析

对每个会话，分析并产出一份结构化摘要：

```json
{
  "session": "ses_14de9c68effegtZtlATm42wnz7",
  "project": "/home/user/Projects/omos-jx",
  "timestamp": "2026-06-10T15:08:45.427Z",
  "goal": "Fix CI failure",
  "success": true,
  "frictions": [
    "Repeated grep to find test file",
    "Three failed test runs before passing"
  ],
  "recommendations": [
    "Create /test-ci command"
  ],
  "duration_minutes": 18,
  "models_used": ["opencode/mimo-v2.5-free"],
  "agents_used": ["orchestrator", "fixer", "explorer"],
  "tools_used": ["Read", "Edit", "Bash"],
  "confidence": 0.85
}
```

**置信度评分：**
- 0.9-1.0：明确的成功/失败，模式显而易见
- 0.7-0.9：可能的结果，从工具使用中推断出的模式
- 0.5-0.7：结果不确定，证据有限
- <0.5：跳过，或标记为「需要更多证据（needs more evidence）」

### 存储与缓存

把会话摘要存储在 `~/.config/opencode/omos-jx/reflections/sessions/`。

**缓存逻辑：**
1. 检查 reflections 目录中是否存在 `<session-id>.json`
2. 如果存在，加载它（节省 token）
3. 如果不存在，分析会话并保存摘要
4. 汇总所有摘要以生成最终报告

### 汇总

在分析完所有会话之后，汇总发现：

1. **按主题分组** —— 摩擦相似的会话聚集在一起
2. **统计频率** ——「50 个会话中有 42 个在编辑前重复 grep」
3. **按影响排序** —— 优先处理出现最频繁的建议
4. **过滤噪音** —— 跳过一次性问题，聚焦重复模式
5. **交叉引用** —— 看模式是否与特定模型、agent 或仓库相关

**范围类别：**
- **全局（Global）** —— 适用于所有仓库（模式在 >50% 的仓库中出现）
- **跨仓库（Cross-repo）** —— 适用于模式出现的特定仓库
- **项目专属（Project-specific）** —— 仅与一个仓库相关

### 输出格式

返回一份带范围与置信度的精简报告：

```text
Session Reflection Report
Analyzing 50 most recent sessions across 8 repos.

Repos analyzed:
- <repo> (<N> sessions)
- ... (M more)

Findings
- <pattern>: N/50 sessions across M repos.
  - Scope: global | cross-repo (<repos>) | project-specific (<repo>)
  - Confidence: 0.95
  - Impact: High | Medium | Low

Recommended changes
- <asset>: <purpose>
  - Scope: global | cross-repo (<repos>) | project-specific (<repo>)
  - Confidence: 0.97
  - Estimated time saved: High | Medium | Low

Skipped
- <candidate>: why not worth packaging now.
  - Scope: <reason>
  - Confidence: <score>

Needs more evidence
- <candidate>: what would make it actionable.
  - Current scope: <what we've seen>
  - Required scope: <what would confirm>
```

### 错误处理

**日志文件问题：**
- 日志不存在 →「No OpenCode log found at <path>. Run OpenCode in at least one repo first.」
- 日志为空 →「OpenCode log is empty. No sessions to analyze.」

**会话加载问题：**
- 会话 ID 无法加载 → 带警告跳过：「Session <id> could not be loaded, skipping.」
- 会话没有消息 → 跳过：「Session <id> has no messages.」

**恢复模式：**
- 记录失败
- 继续处理剩余会话
- 在末尾报告失败：「3 sessions skipped due to load errors」

## 核心契约

Reflect 必须保守且以证据为驱动。

必须的行为：

- 在建议新资产之前检视现有资产；
- 优先关注近期、重复、用户可见的摩擦，而不是孤立事件；
- 建议最小而有用的形式；
- 当证据薄弱时，把「不创建任何东西」当作成功结果；
- 在改动提示词、技能、命令、agent、MCP 访问或配置之前先询问；
- 避免重复现有资产；
- 说明 OpenCode 配置、提示词、agent、技能、MCP 或插件改动的重启要求。

## 证据来源

按此顺序使用可用的证据：

1. 当前对话与明确的用户指令。
2. 项目本地指引与记忆，如 `AGENTS.md`、`.opencode/`、`.slim/`、笔记、检查点、任务进度文件与代码地图。
3. 现有的技能、命令、agent、提示词覆盖、MCP 权限与 omos-jx 配置。
4. 如果可用且可安全检视，近期的 OpenCode 日志或会话产物。
5. 仅当拟议的工作流依赖于需要确认行为的第三方工具或库时，才使用外部文档。

尊重隐私与安全边界。除非用户明确要求且工作流需要，不要检视无关的个人文件、凭据、私密消息或外部账户。

## 工作流

Reflect 可以直接触发：

```text
/reflect
/reflect release workflow and checks
/reflect --sessions
/reflect --sessions --last 100
```

无参数时，广泛地回顾近期工作。带参数时，把回顾聚焦于该工作流领域，同时仍检查现有资产是否已覆盖它。

### 1. 清点现有资产

在建议任何东西之前，识别已存在什么：

- 内置与用户安装的技能；
- 自定义 agent 及其 `orchestratorPrompt` 指引；
- 自定义命令；
- 提示词覆盖与追加文件；
- 激活中的 omos-jx 预设、模型路由、技能与 MCP 权限；
- 项目剧本、文档、代码地图与本地工作流笔记。

如果现有资产已覆盖该候选，建议扩展现有资产或使用它，而不是创建近似重复。

### 2. 发现重复的工作流模式

寻找如下重复信号：

- 相同的命令序列在多个会话中出现；
- 用户反复要求相同的评审、设置、发布或调试流程；
- 相同的手动研究或上下文收集步骤持续重复；
- 反复需要相同的专家路由决策；
- 相同的项目专属规则被反复重新解释；
- 由于某个 agent 缺少稳定的指令、工具或权限边界而反复发生失败。

强候选通常至少出现两次、有稳定的输入、清晰的输出与清晰的停止条件。

### 3. 为候选评分

对每个候选，决定：

- **频率：** 它多久发生一次？
- **成本：** 它是否浪费有意义的时间、上下文、金钱或注意力？
- **风险：** 不一致的执行是否会导致 bug、回归、错误决策或不安全的改动？
- **稳定性：** 输入与期望输出是否可预测？
- **覆盖率：** 是否已有资产能很好地处理它？

只有当置信度较高时才建议创建或改动资产。

### 4. 选择最小而有用的形式

挑选解决该重复问题的最轻量形式：

- **提示词/配置规则：** 对现有 agent 的一个小的行为改动。
- **技能：** 针对某种任务形态的可复用工作流指引。
- **命令：** 一个输入稳定、可重复的手动触发。
- **自定义 agent：** 一个有清晰委派规则的独立专家轨道。
- **MCP/工具权限改动：** 对现有 agent 的一次安全访问调整。
- **项目剧本/文档：** 当自动化过于笨重时的人类可读流程指引。
- **跳过：** 薄弱、一次性、含糊、敏感或已被覆盖的工作。

当一条提示词规则或技能就够用时，避免创建自定义 agent。当一份简短的项目剧本就够用时，避免创建技能。当收益不明确时，避免配置改动。

### 5. 先提议，再改动

除非用户明确要求某一特定编辑，否则在写文件或改配置之前先展示一份精简提议：

```text
Found 2 strong repeated workflows and 1 weak candidate.

Recommended:
- Add a small orchestrator prompt rule for <workflow> because <evidence>.
- Extend existing <skill> instead of creating a new one because <overlap>.

Skip:
- <candidate> because it only appeared once.

Proceed with the proposed edits?
```

应用改动时，保留现有的用户设置，并优先采用狭窄、仅追加（append-only）的编辑。

## 输出格式

返回一份精简报告：

```text
Findings
- <workflow>: evidence, frequency/confidence, recommended form.

Recommended changes
- <asset/config/doc>: one-line purpose and why this is the smallest useful form.

Skipped
- <candidate>: why not worth packaging now.

Needs more evidence
- <candidate>: what would make it actionable.
```

如果没有任何符合条件的，就说：

```text
No strong repeated workflow found. I would not add or change any reusable assets
yet.
```

## 护栏

- 不要制造资产来为工作流辩护。
- 不要创建重叠的技能或 agent。
- 不要静默地改动全局配置、提示词或权限。
- 不要添加让 agent 更急切、更昂贵或更具侵入性的宽泛指令，除非有清晰的好处。
- 除非用户明确要求某个确切的可用工作流，不要过度拟合单个会话。
- 不要使用私密或敏感材料作为生成资产中的示例。
- 当配置、提示词、agent、技能、MCP 或插件文件发生变化时，告诉用户：「This should apply on the next OpenCode run; restart OpenCode if you need it immediately.」
