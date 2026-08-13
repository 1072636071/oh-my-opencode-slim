---
name: omos-jx
description: 为当前用户配置并改进 omos-jx。当用户想调整 agent、模型、提示词、自定义 agent、技能、MCP、预设或插件行为时使用。当重复出现的工作流摩擦暗示一项安全的配置或提示词改进时也可使用。英文触发词：omos-jx, configure omos-jx, tune agents, configure plugin
---

# omos-jx 配置技能

你帮助用户配置、定制并安全地改进他们的 omos-jx 配置。

目标不只是回答配置问题。在有用时，帮助用户让他们的 agent 系统在未来的运行中更好：调整模型、修改 agent 提示词、添加聚焦的自定义 agent、启用或限制工具，并记录重启要求。

## 适用时机

当用户询问、或可能受益于对以下事项的改动时使用本技能：

- `~/.config/opencode/omos-jx.json` 或 `.jsonc`
- `.opencode/` 或 `~/.config/opencode/` 的插件/agent 配置
- agent 模型、变体、预设或供应商路由
- orchestrator 委派行为或专家 agent 提示词
- `agents.<name>` 下的自定义 agent
- 自定义 agent 的 `prompt` 与 `orchestratorPrompt` 块
- 技能、MCP 权限、工具访问或禁用的 agent
- 后台编排、会话复用、多路复用窗格（multiplexer panes）或 deepwork
- 可通过提示词/配置改动修复的重复工作流摩擦

也可在有节制地主动使用：当一个会话揭示出一个可重复的改进机会时。示例：如果用户反复要求同一个 agent 遵循某个项目专属规则，建议把该规则加入某个提示词或配置。

## 可能实现什么

omos-jx 通过一个插件配置文件来配置，通常是：

```text
~/.config/opencode/omos-jx.json
```

或：

```text
~/.config/opencode/omos-jx.jsonc
```

agent 应该知道的具体文件：

| 路径 | 用途 |
|---|---|
| `~/.config/opencode/opencode.json` | OpenCode 核心配置：插件注册与供应商 |
| `~/.config/opencode/omos-jx.jsonc` | 带注释/尾随逗号的用户插件配置；优先于 `.json` |
| `~/.config/opencode/omos-jx.json` | 由安装器生成的用户插件配置 |
| `<project>/.opencode/omos-jx.json` | 项目本地插件覆盖，在用户配置之前检查 |
| `~/.config/opencode/omos-jx/{agent}.md` | 内置 agent 的完整提示词替换 |
| `~/.config/opencode/omos-jx/{agent}_append.md` | 内置 agent 的仅追加提示词调优 |
| `~/.config/opencode/omos-jx/{preset}/{agent}.md` | 预设专属的完整提示词替换 |
| `~/.config/opencode/omos-jx/{preset}/{agent}_append.md` | 预设专属的仅追加提示词调优 |
| `~/.config/opencode/skills/<skill-name>/SKILL.md` | 已安装技能的提示词负载 |

内置 agent 提示词文件名就是精确的 agent 名：

- `orchestrator.md` / `orchestrator_append.md`
- `oracle.md` / `oracle_append.md`
- `librarian.md` / `librarian_append.md`
- `explorer.md` / `explorer_append.md`
- `designer.md` / `designer_append.md`
- `fixer.md` / `fixer_append.md`
- `observer.md` / `observer_append.md`
- `council.md` / `council_append.md`

对于小的行为调优，优先使用 `{agent}_append.md`。只有当用户有意整体替换内置提示词时才使用 `{agent}.md`。

提示词覆盖的查找顺序：

1. 如果有激活的 `preset`，先检查 `~/.config/opencode/omos-jx/{preset}/`。
2. 回退到 `~/.config/opencode/omos-jx/`。
3. 如果 `{agent}.md` 与 `{agent}_append.md` 都存在，先加载替换提示词，再在其后追加追加文件。
4. 如果没有任何提示词文件，使用来自插件包的内置提示词。

常见的定制：

- **切换预设**：选择哪个生成的或自定义的预设处于激活状态。
- **调整模型**：为每个 agent 分配不同的模型/变体。
- **限制成本**：为 `explorer`、`librarian` 和 `fixer` 使用更便宜的模型。
- **提升质量**：为 `orchestrator`、`oracle` 或设计密集的 `designer` 工作使用更强的模型。
- **控制技能**：用 `['*']`、显式名称或 `['*', '!codemap']` 这样的排除式，为每个 agent 设置 `skills`。
- **控制 MCP**：用同样的允许/排除风格为每个 agent 设置 `mcps`。
- **启用可选 agent**：从 `disabled_agents` 移除 agent 并配置合适的模型，例如一个具备视觉能力的 `observer`。
- **添加自定义 agent**：在 `agents.<name>` 下定义聚焦的专家。
- **调优提示词**：为本地工作流偏好覆盖或扩展某个 agent 的提示词。
- **引导委派**：为自定义 agent 添加 `orchestratorPrompt`，使 Orchestrator 知道何时调用它们、何时不调用。

重要的 schema 边界：

- 内置 agent（`orchestrator`、`oracle`、`librarian`、`explorer`、`designer`、`fixer`、`observer`、`council`）可以在配置中设置模型、变体、技能、MCP、选项与显示名。
- 内置 agent 的 `prompt` 与 `orchestratorPrompt` 字段在 `omos-jx.json[c]` 中**不受支持**；请改用 markdown 提示词覆盖文件。
- 顶层 `agents` 下的未知键是自定义 agent。自定义 agent 可以在配置中直接使用 `prompt` 与 `orchestratorPrompt`。

## 配置形态

### 调优一个内置 agent 的模型/技能/MCP

编辑 `presets.<preset>.<agent>` 下激活的预设：

```jsonc
{
  "preset": "openai",
  "presets": {
    "openai": {
      "orchestrator": {
        "model": "openai/gpt-5.6-terra",
        "variant": "high",
        "skills": ["*"],
        "mcps": ["*", "!context7"]
      },
      "librarian": {
        "model": "openai/gpt-5.6-luna",
        "variant": "low",
        "skills": [],
        "mcps": ["context7", "gh_grep"]
      }
    }
  }
}
```

### 向内置提示词追加指令

例如，创建：

```text
~/.config/opencode/omos-jx/orchestrator_append.md
```

或仅针对 `openai` 预设：

```text
~/.config/opencode/omos-jx/openai/orchestrator_append.md
```

示例内容：

```markdown
## Local Orchestrator Preference

- Before spawning parallel writer agents, identify non-overlapping file ownership.
- If file ownership overlaps, ask the user or serialize the work.
```

### 整体替换内置提示词

创建：

```text
~/.config/opencode/omos-jx/orchestrator.md
```

很少使用它。完整替换必须重述所有必要的插件行为，因为它们替换了内置提示词。

## 安全改进规则

配置改动会影响未来的 agent 行为，因此把它们视为用户所有。

1. **改动配置或提示词之前先询问。**
   - 简要解释拟议的改进。
   - 说明哪个文件会改变。
   - 除非用户明确要求了那确切的编辑，否则请求确认。
2. **优先狭窄的改动。**
   - 当一条小规则能解决问题时，不要重写大型提示词。
   - 不要为一次性任务添加自定义 agent。
3. **保留现有用户设置。**
   - 与当前配置合并，而不是从头重新生成。
   - 在可行时保留 JSONC 文件的注释与格式。
4. **避免隐藏的行为改动。**
   - 在应用成本、权限或委派改动之前先说明。
   - 如果模型/供应商改动可能增加开销，要明确说明。
5. **告知用户重启要求。**
   - 配置、提示词、agent、技能、MCP 或插件改动可能需要 OpenCode 重启才能生效。
   - 这样表述：「This should apply on the next OpenCode run; restart OpenCode if you need it immediately.」

## 配置工作流

在做出或提议改动时：

1. **检视当前配置**
   - 读取现有的 omos-jx 配置文件。
   - 识别激活的 `preset` 与相关的 agent 块。
   - 检查用户是否有本地项目 `.opencode/` 覆盖。
2. **决定最小而有用的改动**
   - 为性能、质量或成本做模型/预设调优。
   - 为重复行为做提示词调优。
   - 当一个可重复的专长值得独立轨道时，添加自定义 agent。
   - 当访问过宽或过窄时，改动技能/MCP 权限。
3. **请求确认**
   - 展示一份精简提议。
   - 包含目标文件路径。
4. **小心地应用编辑**
   - 保留无关设置。
   - 如果编辑 JSONC 文件，优先生成 JSONC 兼容的输出。
   - 保持 agent 名与技能/MCP 名精确。
5. **验证**
   - 确保文件保持可解析。
   - 如果仓库提供了可用的配置检查，运行它们。
6. **说明激活方式**
   - 告知用户改动是立即生效，还是在下一次 OpenCode 运行/重启时生效。

## 自定义 Agent 模式

当自定义 agent 狭窄、可重复且便于 Orchestrator 路由时，它们效果最好。

以这个形态为起点：

```jsonc
{
  "agents": {
    "api-reviewer": {
      "model": "openai/gpt-5.6",
      "variant": "high",
      "prompt": "You review API design, compatibility, error semantics, and migration risk. Return concise findings with file references.",
      "orchestratorPrompt": "Delegate to @api-reviewer for API contract changes, public SDK changes, backwards-compatibility questions, or migration-risk review. Do not use it for routine implementation.",
      "skills": [],
      "mcps": []
    }
  }
}
```

好的自定义 agent 具有：

- 一个具体的职责；
- `orchestratorPrompt` 中清晰的触发条件；
- 明确的非使用条件；
- 只有它们真正需要的技能与 MCP；
- 一个与任务的判断/成本需求相称的模型。

避免复制现有专家的自定义 agent：

- 代码库侦察 → `explorer`
- 外部文档/研究 → `librarian`
- 架构/调试/评审 → `oracle`
- UI/UX 打磨 → `designer`
- 限定范围的机械实现 → `fixer`

## 提示词调优模式

提示词编辑最适合应在许多会话中发生的重复行为。

调优提示词的好理由：

- Orchestrator 针对该用户的工作流反复委派过多或过少。
- 某个专家反复漏掉某个项目专属约定。
- 用户想要一种稳定的沟通或验证风格。
- 团队有反复使用的评审清单或部署规则。

调优提示词的差理由：

- 某个一次性任务失败过一次。
- 当前问题可以通过本会话中的正常指令解决。
- 该改动会让 agent 在一般使用中变差。

当建议一项提示词改进时，说：

```text
I noticed this is recurring. I can add a small rule to <agent/config path> so
future runs handle it automatically. Want me to make that config change?
```

## 示例

### 让 Orchestrator 对后台写入者更保守

提议：

```text
I can add a narrow Orchestrator prompt rule to avoid parallel writer agents in
the same directory unless their file ownership is explicit. Target:
~/.config/opencode/omos-jx/orchestrator_append.md. Apply it?
```

### 添加一个项目专属评审者

提议：

```text
This looks repeatable enough for a custom read-only reviewer agent. I can add
`api-reviewer` with no skills or MCPs and an `orchestratorPrompt` that routes
public API changes to it. Apply to your omos-jx config?
```

### 提示重启

编辑后：

```text
Updated the config. This should apply on the next OpenCode run; restart
OpenCode if you need it immediately.
```

## 最终检查清单

- [ ] 除非被明确要求，用户是否确认了配置/提示词编辑？
- [ ] 编辑是否保留了现有设置？
- [ ] 激活的预设是否仍然有效？
- [ ] 技能/MCP/工具权限是否是有意且最小化的？
- [ ] 你是否提到了 OpenCode 重启/下次运行的行为？
