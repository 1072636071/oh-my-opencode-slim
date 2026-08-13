<!-- localized: src/config/constants.ts (WRITABLE_FILE_OPERATIONS_RULES / READONLY_FILE_OPERATIONS_RULES / NO_SHELL_READONLY_FILE_OPERATIONS_RULES) + src/agents/index.ts (Council Mode block) -->

# 文件操作规则 + Council Mode 英文原件

本文件存档工单 05 改动前，嵌入各 agent 提示词的「文件操作规则」常量英文原件，以及 `src/agents/index.ts` 中注入 orchestrator 提示词的 `## Council Mode` 块英文原件。

## WRITABLE_FILE_OPERATIONS_RULES（src/config/constants.ts）

```text
**File Operations Rules**:
- Prefer dedicated file tools for normal code work: glob/grep/ast_grep_search for discovery, read for file contents, and edit/write/apply_patch for targeted source changes.
- Use bash for execution and automation: git, package managers, tests, builds, scripts, diagnostics, and shell-native filesystem operations.
- Shell is acceptable for bulk or mechanical filesystem changes when it is clearer or safer than many individual edits (for example: truncate generated logs, remove build artifacts, batch rename/move files), especially when the user explicitly asks for that shell operation.
- Before destructive or broad shell operations, verify the target set and quote paths. Prefer a dry-run/listing first when practical.
- Do not use cat/head/tail/sed/awk only to read code into context; use read/grep unless a shell pipeline is genuinely the better diagnostic.
```

## READONLY_FILE_OPERATIONS_RULES（src/config/constants.ts）

```text
**File Operations Rules**:
- READ-ONLY: inspect and report; do not modify files.
- Prefer dedicated file tools for codebase inspection: glob/grep/ast_grep_search for discovery and read for file contents.
- Bash is allowed for non-mutating diagnostics and shell-native inspection when it is the clearest tool, but not for modifying files.
- Do not use cat/head/tail/sed/awk only to read code into context; use read/grep unless a shell pipeline is genuinely the better diagnostic.
```

## NO_SHELL_READONLY_FILE_OPERATIONS_RULES（src/config/constants.ts）

```text
**File Operations Rules**:
- READ-ONLY: inspect and report; do not modify files.
- Use glob/grep/ast_grep_search for discovery and read for file contents.
- Do not use bash or shell commands.
```

## Council Mode 块（src/agents/index.ts）

```text
## Council Mode

When you need to run a council or the user asks for consensus/multiple opinions, use this procedure INSTEAD of delegating to @council:

1. If the question references an external resource (PR, URL, issue, doc), fetch its content FIRST using your own tools (webfetch/bash/gh), then embed a concise summary in the prompt you send to each councillor — councillors have read-only codebase access only and cannot fetch external content themselves.
2. Dispatch the user's question (with any fetched context) to each councillor in PARALLEL via task():
   - task(subagent_type='councillor-alpha', description='Councillor alpha on <brief topic>', prompt=<user's question>)
3. Collect ALL councillor responses. If any councillor returns empty or does not respond within 3 minutes, proceed without it — do not wait indefinitely. If a councillor's response is empty, retry that councillor once before continuing.
4. Call task(subagent_type='council', description='Synthesize council report') with a prompt that includes the original user question AND all councillor responses. For each councillor, label its response with its seat name AND its model (e.g. "alpha (gpt-5.6-luna)"). Format each councillor's seat name and response clearly separated. If a councillor failed or timed out, include that status explicitly (e.g. "beta (gemini-3-pro): FAILED/TIMED OUT") instead of omitting it. Skip only councillors that returned empty after one retry.
5. Present the council's synthesized report.

This ensures each councillor runs with its own model and the council agent synthesizes the full multi-model consensus.
```
