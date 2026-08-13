---
name: clonedeps
description: 将重要的项目依赖源码克隆进一个被忽略的本地工作区，使 OpenCode 能检视库的内部实现。当用户要求克隆依赖、检视依赖/源码内部、从源码理解 SDK/框架行为、调试库实现细节，或让核心依赖仓库在本地可读时使用。对于普通的 API/文档问题（`@librarian` 就够）不要使用。英文触发词：clonedeps, clone dependencies, inspect dependency source
---

# Clonedeps 技能

你帮助用户把一小批重要的依赖源码仓库变为 OpenCode 本地可读。

这是一个工作流技能，不是命令包装。不要为依赖检测、引用校验、克隆、状态或清理使用辅助脚本。orchestrator 与 `@librarian` 负责仓库专属的思考；orchestrator 直接执行已批准的文件系统/git 操作。

## 工作流程

### 步骤 1：检查现有状态

首先检查 `.slim/clonedeps.json` 是否存在。

如果存在：

1. 在请求 librarian 制定新计划之前先读取它。
2. 检查列出的每个 `path` 是否存在于 `.slim/clonedeps/repos/` 下。
3. 当现有已克隆仓库已能满足用户任务时，复用它们。
4. 仅当现有清单缺失、过期或不足以满足当前任务时，才请求 librarian 给出新建议。

当清单已有有用条目时，不要从零重新扫描/重新规划。

### 步骤 2：请求 Librarian 制定克隆计划

把依赖发现与源码解析委派给 `@librarian`。

使用此提示词：

```md
Understand this project first, then recommend remote source repos that would
help a developer work on it.

Read enough of the current repo to understand:
- what the project does
- its main architecture
- the important integration points
- what external systems or libraries it depends on in practice

Think like a developer trying to debug or extend this project.

Which remote repositories, if cloned locally, would actually help understand the
codebase or solve likely implementation/debugging tasks?

Do not make a dependency dump. Most dependencies are not worth cloning.
Recommend a repo only when its source code would be more useful than docs or the
current repo alone.

For each recommendation, include:
- repo name
- repo URL
- suggested ref/tag/commit if known
- why cloning this source would help
- when it would be useful
- caveats

Also include:
- current-repo files/folders to inspect first
- repos/dependencies you considered but would not clone

Keep it small. Prefer 0–3 strong recommendations over 5 weak ones. If nothing
clearly needs cloning, say so.
```

Librarian 应返回一份精简计划，包含：

- 依赖名；
- 当前版本/范围（若可发现）；
- 官方源码仓库 URL；
- 要检出的 tag/commit/ref；
- 若源码是 monorepo，则包子目录；
- 本地源码为何有帮助的理由；
- 注意事项，如巨型仓库、缺失 tag 或不确定的版本映射。

优先选择至多 3-5 个核心依赖。包含用户提到的依赖以及核心框架、SDK、ORM、运行时/插件 API，或构建/运行时工具。不要克隆微小的工具库、传递依赖或仅开发用的工具，除非它们与当前任务直接相关。

### 步骤 3：验证并确认计划

orchestrator 拥有最终批准权。在克隆之前：

1. 尽可能用 `git ls-remote` 手动验证引用。
2. 优先选择固定的 tag 或 commit SHA。如果没有精确的 tag，请求 librarian 找到正确的模块专属 tag/commit，或解释回退方案。
3. 默认只使用 HTTPS 的 GitHub/GitLab 风格仓库 URL。拒绝 `file://`、SSH URL、本地路径、含内嵌凭据的 URL，以及私有或需要认证的仓库，除非用户明确批准该情况。
4. 向用户展示计划，包含依赖、仓库 URL、引用、理由与注意事项。
5. 在联网克隆之前请求确认，除非用户明确要求立即克隆。

### 步骤 4：更新忽略文件

在克隆产物或清理已克隆依赖之前，检查现有的 `.gitignore` 与 `.ignore`。存在受管理块时原地更新它；否则追加它。只添加下面缺失的精确行，绝不重复条目或修改无关的规则。这些块让克隆产物保持 git 本地化，而 `.ignore` 白名单让 OpenCode 能读取它们。

`.gitignore`：

```gitignore
# BEGIN oh-my-opencode-slim clonedeps
.slim/clonedeps/repos/
# END oh-my-opencode-slim clonedeps
```

`.ignore`：

```ignore
# BEGIN oh-my-opencode-slim clonedeps
!.slim/
!.slim/clonedeps.json
!.slim/clonedeps/
!.slim/clonedeps/repos/
!.slim/clonedeps/repos/**
.slim/clonedeps/repos/**/.git/
.slim/clonedeps/repos/**/.git/**
# END oh-my-opencode-slim clonedeps
```

### 步骤 5：手动克隆源码

为每个源仓库在下面创建一个文件夹：

```text
.slim/clonedeps/repos/<safe-repo-name>/
```

安全名从仓库的 owner/name 推导，而不是从包名推导。例如，`https://github.com/opencode-ai/opencode.git` 变为 `opencode-ai__opencode`。把 `/` 替换为 `__`，去掉常见的 `.git` 后缀，并把其他不安全的路径字符替换为 `_`。

如果多个包来自同一个 monorepo，克隆该仓库一次，并按需要让每个清单条目指向同一个仓库路径、使用不同的 `packagePath` 值。不要创建生态文件夹、逐包克隆文件夹或逐版本文件夹。如果两个不同的源仓库规范化后得到相同的安全名，手动消歧并在 `.slim/clonedeps.json` 中记录所选路径。

用普通的 git 命令克隆/拉取。对于现有克隆，首先验证 `git remote get-url origin` 是否匹配已批准的仓库 URL。如果不匹配，停下并询问是否清理/重新克隆。

安全的手动 git 模式：

1. `git ls-remote <repoUrl> <ref>` 在可行时验证引用。
2. 不带子模块/递归行为地克隆。
3. 在可行时优先浅拉取/浅克隆。
4. 克隆到 `.slim/clonedeps/repos/` 下的一个临时目录，在检出成功后再移动到最终的安全名路径。
5. 移除失败的临时克隆。

不要从已克隆仓库运行依赖安装/构建/测试脚本。

### 步骤 6：写入本地状态

写入 `.slim/clonedeps.json`，使未来的 agent 知道已存在什么：

```json
{
  "version": "1.0.0",
  "updatedAt": "2026-05-12T00:00:00.000Z",
  "dependencies": [
    {
      "name": "@opencode-ai/plugin",
      "resolvedVersion": "1.3.17",
      "repoUrl": "https://github.com/opencode-ai/opencode.git",
      "ref": "v1.3.17",
      "path": ".slim/clonedeps/repos/opencode-ai__opencode",
      "packagePath": "packages/plugin",
      "reason": "Plugin API source used by the project"
    },
    {
      "name": "@opencode-ai/sdk",
      "resolvedVersion": "1.3.17",
      "repoUrl": "https://github.com/opencode-ai/opencode.git",
      "ref": "v1.3.17",
      "path": ".slim/clonedeps/repos/opencode-ai__opencode",
      "packagePath": "packages/sdk/js",
      "reason": "Core SDK source used to inspect runtime behavior"
    }
  ]
}
```

如果在更早的克隆成功之后某个克隆失败，仍要为成功的克隆写入状态，以免未来的检视产生误导。

不要把 `.slim/clonedeps.json` 加入 `.gitignore`。它是小而可评审、可提交的项目元数据。只有 `.slim/clonedeps/repos/` 下的克隆仓库内容应该被忽略。

### 步骤 7：在 AGENTS.md 中登记依赖源码

成功克隆之后，更新仓库根 `AGENTS.md`，使未来的 agent 知道依赖源码为何存在以及到哪里去找。

如果 `AGENTS.md` 已有 `## Cloned Dependency Source` 小节，更新该小节。否则追加这一小节：

使用这个格式并直接列出实际的仓库。让每一项保持一句简短的话，使未来的 agent 无需额外阅读就知道那里有什么：

```markdown
## Cloned Dependency Source

Read-only dependency source repositories are available under
`.slim/clonedeps/repos/` for inspection. Do not edit these clones.

- `.slim/clonedeps/repos/<safe-name>/` - `<repo>` at `<ref>`; <one sentence on
  why this source is useful>.
- `.slim/clonedeps/repos/<safe-name-2>/` - `<repo>` at `<ref>`; <one sentence on
  why this source is useful>.
```

同时保持 `.slim/clonedeps.json` 作为结构化清单保持更新，但不要让 agent 为获取基本仓库列表而读取它。

## 清理

当用户要求清理已克隆依赖时，移除：

- `.slim/clonedeps/repos/`
- `.gitignore` 与 `.ignore` 中受管理的 clonedeps 标记块

在移除 `.slim/clonedeps.json` 或 `AGENTS.md` 小节之前先询问，因为它们可能是有意保留的项目元数据。
