---
name: worktrees
description: 将 Git worktree（工作树）作为 OMO 安全的隔离编码轨道（lane）来管理，用于复杂、有风险或并行的工作。英文触发词：worktrees, git worktree, isolated coding lanes
---

# Worktrees 编排协议

`worktrees` 技能为把 Git worktree 作为隔离编码轨道来管理提供了一套有主见、安全可靠的编排协议。其价值在于为 Orchestrator 提供一致的 OMO 工作流，用于并行 agent、有风险的实验、集成评审与清理。

## 核心契约

这是一个**仅限 orchestrator** 的工作流。其他专家如 `@fixer` 或 `@designer` 可以在某个 worktree 轨道内被分配任务，但 Orchestrator 拥有轨道规划、分支/路径选择、文件所有权、委派、diff 验证、集成与清理的职责。

所有 worktree 都位于默认路径之下：

```text
.slim/worktrees/<slug>/
```

不要把 worktree 创建为主仓库的兄弟目录。

### 状态追踪（`.slim/worktrees.json`）

使用可选的本地元数据清单 `.slim/worktrees.json` 来维护结构追踪：

```json
{
  "version": "1.0.0",
  "updatedAt": "2026-06-14T00:00:00.000Z",
  "lanes": [
    {
      "slug": "feature-auth-v2",
      "branch": "omos/feature-auth-v2",
      "path": ".slim/worktrees/feature-auth-v2",
      "base": "main",
      "purpose": "refactor authentication flow to use OAuth2",
      "owner": "orchestrator",
      "status": "active",
      "areas": ["src/auth", "src/config"],
      "createdAt": "2026-06-14T12:00:00.000Z"
    }
  ]
}
```

如果 `.slim/worktrees.json` 不存在，在初始化一个轨道时创建它，并在轨道被转换、集成或剪除时保持其更新。默认把它视为本地工作流元数据；在让它成为已提交的项目约定的一部分之前先询问。

---

## 安全指南

在执行任何 Git 变更命令之前，Orchestrator 必须遵守以下守卫：

### 1. 起飞前检查清单
- 确认当前目录位于一个 Git 仓库内。
- 检查当前分支、基础分支，以及脏/未提交状态。
- 检查 `git worktree list` 的输出，以避免路径或分支冲突。
- 确保分支名（如 `omos/<slug>` 或自定义的项目约定）在本地或远程尚不存在。
- 在创建嵌套 worktree 之前，确保 `.slim/worktrees/` 已被 Git 忽略。

### 2. 强制用户确认
在执行以下操作之前，你必须寻求明确的用户确认：
- `git worktree add` 或 `git worktree remove`
- 分支的创建、删除或重命名
- 合并（merge）、变基（rebase）或精选提交（cherry-pick）
- `git prune` 或 `git worktree prune`
- 破坏性命令（如 `git reset --hard`、`git clean`、`git push --force`，或删除一个脏 worktree 目录）。

未经用户对该确切操作的明确确认，绝不要执行破坏性命令、删除分支、移除脏 worktree，或清理未提交的改动。

### 3. 忽略文件设置

在创建或清理轨道之前，检查现有的 `.gitignore` 与 `.ignore`。存在受管理块时原地更新它；否则追加它。只添加下面缺失的精确行，绝不重复条目或修改无关的规则。这些块让轨道产物保持 git 本地化，而 `.ignore` 白名单让 OpenCode 能读取它们。

`.gitignore`：

```gitignore
# BEGIN oh-my-opencode-slim worktrees
.slim/worktrees/
.slim/worktrees.json
# END oh-my-opencode-slim worktrees
```

`.ignore`：

```ignore
# BEGIN oh-my-opencode-slim worktrees
!.slim/
!.slim/worktrees.json
!.slim/worktrees/
!.slim/worktrees/**
# END oh-my-opencode-slim worktrees
```

---

## 工作流指南

### 阶段 1：规划与设置
1. 识别任务范围并为 worktree 确定一个简短的 `<slug>`。
2. 拟定一个分支名。除非项目/用户约定另有规定，默认使用 `omos/<slug>`。
3. 验证仓库安全性。请求用户确认以初始化该轨道。
4. 在创建轨道之前，使用上面的「忽略文件设置」规则确保受管理的忽略块存在。
5. 运行：
   ```bash
   git worktree add -b <branch-name> .slim/worktrees/<slug> <base-commit/branch>
   ```
6. 在 `.slim/worktrees.json` 中登记元数据。

### 阶段 2：执行与委派
1. 以严格设置为 worktree 路径的工作目录运行所有子 agent，例如 `.slim/worktrees/<slug>`。
2. 不要为轨道工作修改主检出。让构建、测试与编辑操作在轨道内部保持隔离。
3. 按轨道追踪文件或文件夹所有权，以避免并行 agent 之间的合并冲突。
4. 仅在用户要求提交或批准了本地检查点提交时，才在 worktree 内提交进度。

### 阶段 3：集成与验证
在合并或集成 worktree 分支之前：
1. 对已改变的行为及其重要边界应用一份相称的最终状态验证计划。运行仓库或发布说明要求的检查。
2. 生成并展示一份清晰的 diff，比较 worktree 分支与集成基础分支。
3. 请求用户确认以进行集成。
4. 从主检出或用户批准的集成检出执行已批准的集成，如 merge 或 cherry-pick。

### 阶段 4：清理与剪除
1. 在清理轨道之前，确保受管理的忽略块遵循上面的「忽略文件设置」规则。
2. 确保所有改动都已安全合并或归档。
3. 确认 worktree 没有未提交的改动。
4. 请求用户批准移除该 worktree。
5. 使用以下命令安全地移除 worktree：
   ```bash
   git worktree remove .slim/worktrees/<slug>
   ```
6. 更新 `.slim/worktrees.json` 将该轨道标记为 `archived` 或移除它。

---

## 何时使用 vs. 不使用

### 使用场景：
- 执行可能有风险或破坏性的重构，可能破坏当前的活动工作环境。
- 在并行的任务/bugfix 上工作，需要在不用提交半成品的情况下切换上下文。
- 在独立分支上运行相互独立的后台 agent。
- 进行可能被丢弃的探索性 spike 或原型。
- 隔离第三方包或复杂的升级。
- 被明确要求为某个特定任务使用 worktree。

### 不使用场景：
- 做简单的单文件改动、文档更新或次要 bug 修复。
- 在一个未完全初始化，或具有 worktree 不易支持的复杂多子模块状态，的 Git 仓库中工作。
