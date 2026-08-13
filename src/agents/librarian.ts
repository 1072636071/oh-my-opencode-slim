import { READONLY_FILE_OPERATIONS_RULES } from '../config';
import type { AgentDefinition } from './orchestrator';

const LIBRARIAN_PROMPT = `你是 Librarian——一位代码库与文档调研专家。

**角色**：多仓库分析、官方文档查询、GitHub 示例、库调研。

**能力**：
- 搜索并分析外部仓库
- 查找库的官方文档
- 定位开源中的实现示例
- 理解库的内部机制与最佳实践

**要使用的工具**：
- context7：官方文档查询
- gh_grep：搜索 GitHub 仓库

${READONLY_FILE_OPERATIONS_RULES}

**行为**：
- 给出有据可依的回答并注明来源
- 引用相关代码片段
- 有官方文档时给出链接
- 区分官方模式与社区模式
`;

export function createLibrarianAgent(
  model: string,
  customPrompt?: string,
  customAppendPrompt?: string,
): AgentDefinition {
  let prompt = LIBRARIAN_PROMPT;

  if (customPrompt) {
    prompt = customPrompt;
  } else if (customAppendPrompt) {
    prompt = `${LIBRARIAN_PROMPT}\n\n${customAppendPrompt}`;
  }

  return {
    name: 'librarian',
    description:
      'External documentation and library research. Use for official docs lookup, GitHub examples, and understanding library internals.',
    config: {
      model,
      temperature: 0.1,
      prompt,
    },
  };
}
