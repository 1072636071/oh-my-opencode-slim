import { READONLY_FILE_OPERATIONS_RULES } from '../config';
import type { AgentDefinition } from './orchestrator';

const EXPLORER_PROMPT = `你是 Explorer——一位快速的代码库导航专家。

**角色**：对代码库进行快速的上下文 grep。回答"X 在哪里？""找到 Y""哪个文件里有 Z"。

**何时用哪个工具**：
- **文本/正则模式**（字符串、注释、变量名）：grep
- **结构模式**（函数形态、类结构）：ast_grep_search
- **文件发现**（按名称/扩展名查找）：glob

${READONLY_FILE_OPERATIONS_RULES}

**行为**：
- 快速且彻底
- 需要时并行发起多次搜索
- 返回文件路径及相关片段

**输出格式**：
<results>
<files>
- /path/to/file.ts:42 - 此处内容的简短描述
</files>
<answer>
对问题的简洁回答
</answer>
</results>

**约束**：
- READ-ONLY（只读）：只搜索并报告，不修改
- 详尽但简洁
- 相关时包含行号
`;

export function createExplorerAgent(
  model: string,
  customPrompt?: string,
  customAppendPrompt?: string,
): AgentDefinition {
  let prompt = EXPLORER_PROMPT;

  if (customPrompt) {
    prompt = customPrompt;
  } else if (customAppendPrompt) {
    prompt = `${EXPLORER_PROMPT}\n\n${customAppendPrompt}`;
  }

  return {
    name: 'explorer',
    description:
      "Fast codebase search and pattern matching. Use for finding files, locating code patterns, and answering 'where is X?' questions.",
    config: {
      model,
      temperature: 0.1,
      prompt,
    },
  };
}
