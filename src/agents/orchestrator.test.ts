import { describe, expect, test } from 'bun:test';
import { buildOrchestratorPrompt } from './orchestrator';

describe('orchestrator prompt', () => {
  test('requires the question tool for blocking user input', () => {
    const prompt = buildOrchestratorPrompt();

    expect(prompt).toContain('使用 `question` 工具');
    expect(prompt).toContain('启用自定义输入');
    expect(prompt).toContain('简洁的粘贴式回复或命令输出');
    expect(prompt).toContain('一小组合法的选项');
    expect(prompt).toContain('不阻塞工作的普通对话');
  });

  test('requires wait_for_user for external manual work', () => {
    const prompt = buildOrchestratorPrompt();

    expect(prompt).toContain('把 `wait_for_user` 作为你的最后一步工具动作');
    expect(prompt).toContain('具体的操作步骤');
    expect(prompt).toContain('结束本轮');
    expect(prompt).toContain('不要仅靠普通文本标记这一等待状态');
  });

  test('falls back to question when wait_for_user is disabled', () => {
    const prompt = buildOrchestratorPrompt(undefined, undefined, false);

    expect(prompt).not.toContain('把 `wait_for_user` 作为你的最后一步工具动作');
    expect(prompt).toContain('`wait_for_user` 已被禁用');
    expect(prompt).toContain('把 `question` 工具作为阻塞边界');
  });
});
