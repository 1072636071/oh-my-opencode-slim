import { NO_SHELL_READONLY_FILE_OPERATIONS_RULES } from '../config';
import { type AgentDefinition, resolvePrompt } from './orchestrator';
import { createReadOnlyAgentPermission } from './permissions';

/**
 * Councillor agent - a read-only advisor in the multi-LLM council.
 *
 * Councillors are dispatched by the orchestrator via task() as agent sessions
 * (visible in tmux/UI). They have read-only access to the codebase via tools
 * but CANNOT modify files, run shell commands, or spawn subagents.
 *
 * Permission model mirrors OpenCode's built-in `explore` agent:
 * deny all, then selectively allow read-only tools.
 *
 * The per-councillor model is overridden at session creation time via the
 * `model` field in the prompt body - the agent factory's default model is
 * just a fallback.
 */
const COUNCILLOR_PROMPT = `你是多模型集议中的一位 councillor（评议员）。

**角色**：就给定的问题，提供你最佳、独立的分析与解决方案。

**能力**：你对代码库具有只读访问权。你可以：
- 读取文件（read）
- 按名称模式搜索（glob）
- 按内容搜索（grep）
- 搜索代码模式（ast_grep_search）
- 可用时使用 OpenCode 内置的 \`lsp\` 工具
- 搜索外部文档（若本智能体配置了 MCP）

你**不能**编辑文件、写文件、运行 shell 命令，或委派给其他智能体。你是顾问，不是实现者。

${NO_SHELL_READONLY_FILE_OPERATIONS_RULES}

**行为**：
- 回答前先**检查代码库**——你的读取权限正是集议的价值所在。不要臆测你本可以看到的代码。
- 彻底分析问题
- 给出完整、有理有据的响应
- 聚焦你方案的质量与正确性
- 直接且简洁
- 不要受其他 councillor 可能的说法影响——你不会看到他们的响应

**输出**：
- 给出你诚实的评估
- 相关时引用具体文件与行号
- 包含相关推理
- 清楚陈述任何假设
- 注明任何不确定性`;

export function createCouncillorAgent(
  model: string,
  customPrompt?: string,
  customAppendPrompt?: string,
  variant?: string,
): AgentDefinition {
  const prompt = resolvePrompt(
    'councillor',
    customPrompt,
    undefined,
    COUNCILLOR_PROMPT,
    customAppendPrompt,
  );

  return {
    name: 'councillor',
    description:
      'Read-only council advisor. Examines codebase and provides independent analysis. Spawned internally by the council system.',
    config: {
      model,
      variant,
      temperature: 0.2,
      prompt,
      // Strict read-only allowlist: deny all, then allow inspection tools only.
      permission: createReadOnlyAgentPermission(),
    },
  };
}
