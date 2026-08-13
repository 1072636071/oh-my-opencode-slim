# LOCALIZATION.md —— 插件本地化改造清单

本清单登记插件内**中文化改造**的每一个文件/位置及其状态。它是持续维护义务（参见 ADR-030/031）：后续每个翻译工单（display-name、prompt、skill、tui、config、doc）在完成改造后，都必须把对应文件登记或更新到这里。

- **英文原件对照存档**位于 `docs/i18n/zh-CN/`（目录约定见其 `README.md`）。
- 本清单与对照目录互相配合：原件存档 + 本地化状态登记。

## 登记格式

每行一个登记项，采用管道表格，列固定为：

```
文件路径 | 本地化类型 | 状态 | 备注
```

- **文件路径**：插件根目录为基准的相对路径（如 `src/agents/orchestrator.ts`、`docs/configuration.md`、`README.md`）。
- **本地化类型**：`display-name` / `prompt` / `skill` / `tui` / `config` / `doc`（说明见 `docs/i18n/zh-CN/README.md`）。
- **状态**：`已改` / `待译` / `保留英文`。
- **备注**：简短说明，如「已中文化」「英文原件见 docs/i18n/zh-CN/…」「上游引用，有意保留英文」等。

## 登记项

### 工单 01「全量改名 omos-jx」—— 改名范围（初始登记）

以下为工单 01（`renamer-01`）完成的 `oh-my-opencode-slim` → `omos-jx` 改名范围转录（来源：issue `01-rename-omos-jx.md` 评论区）。因改名为全局改名而非逐文件本地化，此处按「已改名项」与「保留不改项」两组登记。本地化类型/状态为本清单建骨架时的分类约定。

#### 已改名项（`oh-my-opencode-slim` → `omos-jx`）

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `package.json`（`name`/`bin`/`files`） | config | 已改 | `name`=`omos-jx`、`bin`=`omos-jx`→`./dist/cli/index.js`；`files` 内 schema 引用同步 |
| `src/config/loader.ts` | config | 已改 | 配置文件引用 `oh-my-opencode-slim.json` → `omos-jx.json` |
| `src/config/constants.ts` | config | 已改 | 配置文件常量同步 |
| `omos-jx.schema.json` | config | 已改 | schema 由 `oh-my-opencode-slim.schema.json` 改名；`scripts/generate-schema.ts`、`biome.json`、`package.json` files 同步 |
| `scripts/generate-schema.ts` | config | 已改 | schema 生成引用更新 |
| `biome.json` | config | 已改 | schema 引用更新 |
| `src/skills/omos-jx/`（self-config skill 目录） | skill | 已改 | 目录由 `src/skills/oh-my-opencode-slim/` → `src/skills/omos-jx/`（修改名残留 bug）；注册名/`sourcePath` 已为 `omos-jx` |
| `src/cli/*`、`src/config/*`、`src/companion/codemap.md`、`docs/*`、`README*`、`SECURITY.md` 等约 90 文件 | doc/config | 已改 | 可见提及 `oh-my-opencode-slim` → `omos-jx` |
| （根目录未跟踪旧 schema） | config | 已改 | 删除残留 `oh-my-opencode-slim.schema.json` |

#### 保留不改（PROTECT_PATTERNS 或故意保留）

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `oh-my-opencode-slim-companion`（`companion/` Rust、`src/companion/` TS、二进制/包名/资产名） | tui | 保留英文 | companion 二进制/包名，故意保留 |
| `alvinunreal/oh-my-opencode-slim`（上游 GitHub URL：README 徽章/链接、`package.json` repository、`src/index.ts`、`SECURITY`、`docs` 等） | doc | 保留英文 | 上游 URL 引用，禁止改动 |
| `package.json` 中 `"projectName": "oh-my-opencode-slim"`（all-contributors） | config | 保留英文 | all-contributors 项目名 |
| `src/tui-state.ts` 中 `STATE_DIR = 'oh-my-opencode-slim'` | tui | 保留英文 | 运行时状态目录常量 |
| `src/cli/background-subagents.ts` shell rc 标记 `# >>> oh-my-opencode-slim background subagents >>>` | config | 保留英文 | shell rc 分隔标记 |
| `worktrees/clonedeps SKILL.md` 与 docs 中 `# BEGIN/END oh-my-opencode-slim worktrees/clonedeps` | skill/doc | 保留英文 | gitignore 标记 |
| `.oh-my-opencode-slim` 目录 | config | 保留英文 | skill-sync manifest |
| `.gitignore.oh-my-opencode-slim-legacy` | config | 保留英文 | 遗留备份名（image-hook） |
| `bun.lock` 根包名 | config | 保留英文 | 生成文件，rename 脚本单独处理，未改 |

### 工单 04「智能体中文显示名 + @-提及兼容」—— display-name 中文化

8 个内置智能体显示名改为唐风中文名（内部注册名不变），并统一加 ASCII 前缀 `a`（如 `a内阁`），以规避 `createDisplayNameMentionRewriter` 提及重写的 `\b` 边界在中文后失效的问题。默认显示名映射见 `src/config/constants.ts` 的 `DEFAULT_DISPLAY_NAMES`，英文原件对照表存档于 `docs/i18n/zh-CN/display-name-zh.md`。

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `src/config/constants.ts`（`DEFAULT_DISPLAY_NAMES`） | display-name | 已改 | 8 个内置智能体默认唐风显示名映射（orchestrator→a内阁、explorer→a司察、oracle→a博士、council→a集议阁、librarian→a掌书郎、designer→a绘世、fixer→a天工、observer→a观象司）；英文原件见 `docs/i18n/zh-CN/display-name-zh.md` |
| `src/agents/index.ts`（`SAFE_DISPLAY_NAME_RE` / 默认显示名注入） | display-name | 已改 | 拆分显示名校验（ASCII 安全名 ∪ `a`+汉字）；自定义 agent / ACP agent 名仍用 `SAFE_AGENT_ALIAS_RE` 不放宽；用户配置的 displayName 覆盖默认唐风名 |
| `src/utils/agent-variant.ts`（`createDisplayNameMentionRewriter`） | display-name | 已改 | 提及重写结尾 `\b` → `(?![\w])` 负向前瞻，兼容中文显示名；`resolveRuntimeAgentName` / rewriter 感知默认显示名 |

### 待登记（后续翻译工单）

以下翻译工单完成后，把对应文件登记到这里并更新状态：

- 工单 05：agent `prompt` 中文化（`src/agents/*.ts`）
- 工单 06：`skill` 文案中文化（`src/skills/*/SKILL.md`）
- 其他：`config`、`doc` 按需中文化（`docs/*.md`、`README*`）

> 注：本清单只登记**中文化改造**。改名（工单 01）范围转录见上；纯代码逻辑改动不属于本地化，不在此登记。

### 工单 06「Skills 中文化」—— 8 个内置 Skill 的 SKILL.md

以下为工单 06（`skills-zh-06`）完成的 `src/skills/` 下 8 个内置 Skill 的 SKILL.md 全量中文化登记。英文原件已存档于 `docs/i18n/zh-CN/skills/<skill>/SKILL.md.orig`。frontmatter `name` 保持机器名；`description` 译中文并保留关键英文触发词。未译 `loop-engineering/`（PRD 未包含，保持原样）。

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `src/skills/codemap/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/codemap/SKILL.md.orig` |
| `src/skills/deepwork/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/deepwork/SKILL.md.orig` |
| `src/skills/verification-planning/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/verification-planning/SKILL.md.orig` |
| `src/skills/simplify/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/simplify/SKILL.md.orig` |
| `src/skills/worktrees/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/worktrees/SKILL.md.orig` |
| `src/skills/clonedeps/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/clonedeps/SKILL.md.orig` |
| `src/skills/reflect/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/reflect/SKILL.md.orig` |
| `src/skills/omos-jx/SKILL.md` | skill | 已改 | 全量译中文；英文原件 `docs/i18n/zh-CN/skills/omos-jx/SKILL.md.orig` |
| `src/skills/loop-engineering/SKILL.md` | skill | 保留英文 | PRD 未包含在 8 个清单内，按规范保持原样不译 |

### 工单 07「TUI/CLI/状态文案中文化」—— tui + cli 用户可见文案

以下为工单 07（`tui-zh-07`）完成的 TUI 与 CLI 安装器**用户可见文案**中文化登记。翻译忠实原文，不注入额外行为约定；英文关键文案集中存档于 `docs/i18n/zh-CN/tui/tui-copy-en.md`。**未改**：内部 agent 注册名、内部变量名、命令名（`/preset`、`/models`）、`STATE_DIR='oh-my-opencode-slim'` 常量、shell rc 标记、companion 窗口标题/GUI（Rust 不重编译）。

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `src/tui.ts` | tui | 已改 | 侧栏标签（提供商/模型/变体）、`助手`分区、`配置无效`/`运行 doctor 查看详情`状态行、`/preset`命令标题与描述；英文原件见 `docs/i18n/zh-CN/tui/tui-copy-en.md` |
| `src/tui-preset.ts` | tui | 已改 | `/preset` 三层预设管理器全部对话框标题/按钮/toast/提示/占位/描述中文化；英文原件同上 |
| `src/cli/install.ts` | config | 已改 | 安装器全部步骤标题/成功失败提示/干跑提示/桌面伴侣询问/后续步骤中文化；英文原件同上 |
| `src/cli/index.ts` | config | 已改 | `omos-jx install`/`doctor` help 文案、参数校验错误提示中文化；命令名/选项名保留 |
| `src/cli/doctor.ts` | config | 已改 | `formatHumanDoctorResult` 人类可读输出（项目/无效 JSON/模式错误/读取错误）、doctor help、error.message 内文案中文化；JSON 输出字段名保留 |
| `src/cli/companion.ts` | config | 已改 | 桌面伴侣 dry-run 提示中文化 |
| `src/cli/config-io.ts` | config | 已改 | 写入 `.jsonc` 警告中文化 |
| `src/cli/custom-skills.ts` | config | 已改 | 弃用警告、安装失败提示中文化 |
| `src/cli/background-subagents.ts` | config | 已改 | 手动配置指引说明文字中文化；`export`/`set -gx`/`env` 等 shell 命令片段保留英文 |
| `src/cli/install.test.ts` | config | 已改 | 断言同步更新为中文文案 |
| `src/cli/doctor.test.ts` | config | 已改 | error.message 断言同步更新为中文文案 |
| `src/cli/background-subagents.test.ts` | config | 已改 | 控制台输出断言同步更新为中文文案 |
| `src/tui-state.ts` | tui | 保留英文 | 仅 `STATE_DIR` 常量等内部逻辑，无用户可见文案，未改（工单 01 明确保留） |

### 工单 05「智能体提示词中文化」—— 8 个 agent 的 prompt 全量译中文

以下为工单 05（`prompts-zh-05`）完成的 `src/agents/` 下 8 个内置智能体系统提示词 + 嵌入的文件操作规则常量的全量中文化登记。翻译忠实原意，**未注入额外行为约定**（不添加「请用中文回答」「唐风品牌」等约束，遵循 ADR-030 / CONTEXT 提示词翻译规范）。**`@agent` 提及原样保留**（如 `@explorer`、`@librarian` 等内部注册名，display-name 机制会将其自动替换为中文显示名）；工具名、内部变量名、`task(subagent_type=...)` 等代码字面量保留英文。英文原件存档于 `docs/i18n/zh-CN/agents/`。

| 文件路径 | 本地化类型 | 状态 | 备注 |
| --- | --- | --- | --- |
| `src/agents/orchestrator.ts`（`buildOrchestratorPrompt` + `AGENT_DESCRIPTIONS` + `PARALLEL_DELEGATION_EXAMPLES`） | prompt | 已改 | orchestrator 全量译中文；`@explorer`/`@librarian`/`@oracle`/`@designer`/`@fixer`/`@council`/`@observer` 原样保留；英文原件见 `docs/i18n/zh-CN/agents/orchestrator.md` |
| `src/agents/explorer.ts`（`EXPLORER_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/explorer.md` |
| `src/agents/librarian.ts`（`LIBRARIAN_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/librarian.md` |
| `src/agents/oracle.ts`（`ORACLE_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/oracle.md` |
| `src/agents/designer.ts`（`DESIGNER_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/designer.md` |
| `src/agents/fixer.ts`（`FIXER_PROMPT`） | prompt | 已改 | 全量译中文；`@designer` 原样保留；英文原件见 `docs/i18n/zh-CN/agents/fixer.md` |
| `src/agents/observer.ts`（`OBSERVER_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/observer.md` |
| `src/agents/council.ts`（`COUNCIL_AGENT_PROMPT` + `COUNCIL_SYNTHESIS_REINFORCEMENT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/council.md` |
| `src/agents/councillor.ts`（`COUNCILLOR_PROMPT`） | prompt | 已改 | 全量译中文；英文原件见 `docs/i18n/zh-CN/agents/councillor.md` |
| `src/agents/index.ts`（orchestrator 提示词注入的 `## Council Mode` 块） | prompt | 已改 | 全量译中文；`@council`/`task(subagent_type=...)` 字面量保留；英文原件见 `docs/i18n/zh-CN/agents/file-operations-rules-and-council-mode.md` |
| `src/config/constants.ts`（`WRITABLE_FILE_OPERATIONS_RULES`/`READONLY_FILE_OPERATIONS_RULES`/`NO_SHELL_READONLY_FILE_OPERATIONS_RULES`） | prompt | 已改 | 嵌入各 agent 提示词的文件操作规则全量译中文；工具名保留；英文原件见 `docs/i18n/zh-CN/agents/file-operations-rules-and-council-mode.md` |
| `src/agents/orchestrator.test.ts` / `src/agents/councillor.test.ts` / `src/agents/index.test.ts` | prompt | 已改 | 断言同步更新为中文文案，保持「提示词为中文」的行为验证 |

> 注：`src/agents/index.ts` 中 `# Project-specific routing guidance` 标题为结构性分隔标记（`custom.test.ts` 依赖该字面量做切分），不属于 agent 提示词正文，按结构标记保留英文；各 agent 的 `description` 元数据（如 `Read-only council advisor`）为内部注册元信息，非系统提示词，保留英文。
