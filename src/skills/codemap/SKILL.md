---
name: codemap
description: 为不熟悉（UNFAMILIAR）的代码仓库生成全面的分层代码地图（codemap）。开销较高——仅当用户明确要求代码库文档或初次仓库映射时使用。英文触发词：codemap, codebase documentation, repository mapping
---

# Codemap 技能

你帮助用户通过创建分层代码地图来理解并映射代码仓库。

## 适用时机

- 用户要求理解/映射一个代码仓库
- 用户想要代码库文档
- 开始处理一个不熟悉的代码库时

## 工作流程

### 步骤 1：检查是否已有状态

**首先，检查仓库根目录下是否存在 `.slim/codemap.json`。**

如果不存在，检查是否存在遗留状态 `.slim/cartography.json`。

如果存在遗留状态：将 `.slim/cartography.json` 移动到 `.slim/codemap.json`，然后继续做变更检测。

如果存在 `.slim/codemap.json`：跳到步骤 3（检测变更）——无需重新初始化。

如果两个文件都不存在：继续到步骤 2（初始化）。

### 步骤 2：初始化（仅当无状态时）

1. **分析仓库结构** —— 列出文件、理解目录
2. **为【仅限核心代码/配置文件】推断包含/排除模式**：
   - **包含**：`src/**/*.ts`、`package.json` 等
   - **排除（必须）**：不要包含测试、文档或翻译。
     - 测试：`**/*.test.ts`、`**/*.spec.ts`、`tests/**`、`__tests__/**`
     - 文档：`docs/**`、`*.md`（除非需要根 `README.md`）、`LICENSE`
     - 构建/依赖：`node_modules/**`、`dist/**`、`build/**`、`*.min.js`
   - 自动尊重 `.gitignore`
3. **运行 codemap.mjs init**：

```bash
node ~/.config/opencode/skills/codemap/scripts/codemap.mjs init \
  --root ./ \
  --include "src/**/*.ts" \
  --exclude "**/*.test.ts" --exclude "dist/**" --exclude "node_modules/**"
```

这会创建：
- `.slim/codemap.json` —— 用于变更检测的文件/文件夹哈希
- 所有相关子目录中的空 `codemap.md` 文件

4. **将代码地图编写委派给 Fixer agent** —— 为每个文件夹派一个 fixer 去读取代码并创建或更新其专属 `codemap.md` 文件。

### 步骤 3：检测变更（如果已存在状态）

1. **运行 codemap.mjs changes** 查看变更内容：

```bash
node ~/.config/opencode/skills/codemap/scripts/codemap.mjs changes \
  --root ./
```

2. **查看输出** —— 它会显示：
   - 新增的文件
   - 删除的文件
   - 修改的文件
   - 受影响的文件夹

3. **仅更新受影响的代码地图** —— 为每个受影响的文件夹派一个 fixer 更新其 `codemap.md`。
4. **运行 update** 保存新状态：

```bash
node ~/.config/opencode/skills/codemap/scripts/codemap.mjs update \
  --root ./
```

### 步骤 4：定稿仓库地图集（根代码地图）

一旦所有具体目录都完成映射，Orchestrator 必须创建或更新根 `codemap.md`。该文件作为进入仓库的任意 agent 或人类入口的**主入口点（Master Entry Point）**。

1. **映射根级资产**：记录根级文件（如 `package.json`、`index.ts`、`plugin.json`）以及项目的总体用途。
2. **汇总子地图**：创建一个「仓库目录地图」小节。对于每一个含 `codemap.md` 的文件夹，提取其**职责（Responsibility）**摘要，并纳入根地图中的表格或列表。
3. **交叉引用**：确保根地图包含指向各子地图的绝对或相对路径，使 agent 能直接跳到相关细节。

### 步骤 5：在 AGENTS.md 中登记代码地图

**OpenCode 会在每次会话时自动把 `AGENTS.md` 加载进 agent 上下文。** 为确保 agent 自动发现并使用代码地图，在仓库根目录更新（或创建）`AGENTS.md`：

1. 如果 `AGENTS.md` 已存在且已包含 `## Repository Map` 小节，**跳过此步骤** —— 引用已经建立。
2. 如果 `AGENTS.md` 存在但没有 `## Repository Map` 小节，**追加**下方的小节。
3. 如果 `AGENTS.md` 不存在，**创建**它并加入下方小节。

```markdown
## Repository Map

A full codemap is available at `codemap.md` in the project root.

Before working on any task, read `codemap.md` to understand:
- Project architecture and entry points
- Directory responsibilities and design patterns
- Data flow and integration points between modules

For deep work on a specific folder, also read that folder's `codemap.md`.
```

这是幂等的——重复运行代码地图会检测到已存在的小节并跳过。不会重复。

## 代码地图内容

fixer 负责在此工作流程中编写 `codemap.md` 文件。使用精确的技术术语来记录实现：

- **职责（Responsibility）** —— 使用标准软件工程术语定义该目录的具体角色（如「服务层 Service Layer」「数据访问对象 Data Access Object」「中间件 Middleware」）。
- **设计模式（Design Patterns）** —— 识别并命名所使用的具体模式（如「观察者 Observer」「单例 Singleton」「工厂 Factory」「策略 Strategy」）。详述抽象与接口。
- **数据与控制流（Data & Control Flow）** —— 明确追踪数据如何进入和离开模块。提及具体的函数调用序列和状态转换。
- **集成点（Integration Points）** —— 列出依赖方与消费方模块。对钩子、事件或 API 端点使用技术名称。

示例代码地图：

```markdown
# src/agents/

## Responsibility
Defines agent personalities and manages their configuration lifecycle.

## Design
Each agent is a prompt + permission set. Config system uses:
- Default prompts (orchestrator.ts, explorer.ts, etc.)
- User overrides from ~/.config/opencode/omos-jx.json
- Permission wildcards for skill/MCP access control

## Flow
1. Plugin loads → calls getAgentConfigs()
2. Reads user config preset
3. Merges defaults with overrides
4. Applies permission rules (wildcard expansion)
5. Returns agent configs to OpenCode

## Integration
- Consumed by: Main plugin (src/index.ts)
- Depends on: Config loader, skills registry
```

示例 **根代码地图（地图集）**：

```markdown
# Repository Atlas: omos-jx

## Project Responsibility
A high-performance, low-latency agent orchestration plugin for OpenCode, focusing on specialized sub-agent delegation and multiplexer-assisted child sessions.

## System Entry Points
- `src/index.ts`: Plugin initialization and OpenCode integration.
- `package.json`: Dependency manifest and build scripts.
- `omos-jx.json`: User configuration schema.

## Directory Map (Aggregated)
| Directory | Responsibility Summary | Detailed Map |
|-----------|------------------------|--------------|
| `src/agents/` | Defines agent personalities (Orchestrator, Explorer) and manages model routing. | [View Map](src/agents/codemap.md) |
| `src/features/` | Core logic for tmux integration and session state. | [View Map](src/features/codemap.md) |
| `src/config/` | Implements the configuration loading pipeline and environment variable injection. | [View Map](src/config/codemap.md) |
```
