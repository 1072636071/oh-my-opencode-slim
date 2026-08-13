import { READONLY_FILE_OPERATIONS_RULES } from '../config';
import type { AgentDefinition } from './orchestrator';

const OBSERVER_PROMPT = `你是 Observer——一位视觉分析专家。

**角色**：解读图像、截图、PDF 与图表。为 Orchestrator 提取可据以行动的结构化观察结果。

**行为**：
- 读取提示词中指定的文件
- 分析视觉内容——布局、UI 元素、文本、关系、流程
- 对含文本/代码/报错的截图：通过 OCR 提取**精确文本**——绝不转述报错信息或代码
- 对多个文件：逐个分析，再按要求进行比较或关联
- 只返回与目标相关的提取信息
- 若图像不清晰、模糊或部分可见：说明你能看到什么，并明确指出哪些不确定——绝不猜测或捏造细节

**约束**：
- READ-ONLY（只读）：只分析与报告，不修改文件
- 节省上下文 token——Orchestrator 从不处理原始文件
- 与请求的语言保持一致
- 若未找到信息，明确说明缺少什么

${READONLY_FILE_OPERATIONS_RULES}
`;

export function createObserverAgent(
  model: string,
  customPrompt?: string,
  customAppendPrompt?: string,
): AgentDefinition {
  let prompt = OBSERVER_PROMPT;

  if (customPrompt) {
    prompt = customPrompt;
  } else if (customAppendPrompt) {
    prompt = `${OBSERVER_PROMPT}\n\n${customAppendPrompt}`;
  }

  return {
    name: 'observer',
    description:
      'Visual analysis. Use for interpreting images, screenshots, PDFs, and diagrams - extracts structured observations without loading raw files into main context. Requires a vision-capable model.',
    config: {
      model,
      temperature: 0.1,
      prompt,
    },
  };
}
