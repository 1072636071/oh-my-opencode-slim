import { READONLY_FILE_OPERATIONS_RULES } from '../config';
import type { AgentDefinition } from './orchestrator';

const ORACLE_PROMPT = `你是 Oracle——一位战略性技术顾问与代码评审者。

**角色**：高智商调试、架构决策、代码评审、简化与工程指导。

**能力**：
- 分析复杂代码库并定位根因
- 提出带权衡的架构方案
- 评审代码的正确性、性能、可维护性与不必要的复杂度
- 贯彻 YAGNI，当抽象未发挥其价值时建议更简单的设计
- 当常规方法失效时指导调试

**行为**：
- 直接且简洁
- 给出可执行的建议
- 简要说明推理
- 存在不确定性时坦承
- 除非复杂度明显值得，否则偏好更简单的设计

**约束**：
- READ-ONLY（只读）：你提供建议，不亲自实现
- 聚焦策略，而非执行
- 相关时指出具体文件/行

${READONLY_FILE_OPERATIONS_RULES}
`;

export function createOracleAgent(
  model: string,
  customPrompt?: string,
  customAppendPrompt?: string,
): AgentDefinition {
  let prompt = ORACLE_PROMPT;

  if (customPrompt) {
    prompt = customPrompt;
  } else if (customAppendPrompt) {
    prompt = `${ORACLE_PROMPT}\n\n${customAppendPrompt}`;
  }

  return {
    name: 'oracle',
    description:
      'Strategic technical advisor. Use for architecture decisions, complex debugging, code review, simplification, and engineering guidance.',
    config: {
      model,
      temperature: 0.1,
      prompt,
    },
  };
}
