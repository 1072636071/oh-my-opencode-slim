import { describe, expect, test } from 'bun:test';
import type { PluginConfig } from '../config';
import { RuntimeConfig } from '../config/runtime';
import {
  createDisplayNameMentionRewriter,
  normalizeAgentName,
  resolveRuntimeAgentName,
} from './agent-variant';

const TEST_DIRECTORY = 'runtime-test-agent-variant';

function runtimeFor(config: PluginConfig | undefined = {}) {
  RuntimeConfig.reset(TEST_DIRECTORY);
  RuntimeConfig.init(TEST_DIRECTORY, config ?? {});
  return RuntimeConfig.get(TEST_DIRECTORY);
}

describe('normalizeAgentName', () => {
  test('returns name unchanged if no @ prefix', () => {
    expect(normalizeAgentName('oracle')).toBe('oracle');
  });

  test('strips @ prefix from agent name', () => {
    expect(normalizeAgentName('@oracle')).toBe('oracle');
  });

  test('trims whitespace', () => {
    expect(normalizeAgentName('  oracle  ')).toBe('oracle');
  });

  test('handles @ prefix with whitespace', () => {
    expect(normalizeAgentName('  @explore  ')).toBe('explore');
  });

  test('handles empty string', () => {
    expect(normalizeAgentName('')).toBe('');
  });
});

describe('resolveRuntimeAgentName', () => {
  test('keeps internal agent names unchanged', () => {
    const config = {
      agents: {
        oracle: { displayName: 'advisor' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), 'oracle')).toBe(
      'oracle',
    );
  });

  test('resolves displayName to internal name', () => {
    const config = {
      agents: {
        oracle: { displayName: 'advisor' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), 'advisor')).toBe(
      'oracle',
    );
  });

  test('resolves displayName with @ prefix and whitespace', () => {
    const config = {
      agents: {
        oracle: { displayName: 'advisor' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), '  @advisor  ')).toBe(
      'oracle',
    );
  });

  test('resolves displayName configured via legacy alias key', () => {
    const config = {
      agents: {
        explore: { displayName: 'researcher' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), 'researcher')).toBe(
      'explorer',
    );
  });

  test('returns normalized name when no displayName match exists', () => {
    const config = {
      agents: {
        oracle: { displayName: 'advisor' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), '  @unknown  ')).toBe(
      'unknown',
    );
  });

  test('resolves default 唐风 display name to internal name', () => {
    expect(resolveRuntimeAgentName(runtimeFor(undefined), 'a司察')).toBe(
      'explorer',
    );
    expect(resolveRuntimeAgentName(runtimeFor(undefined), 'a内阁')).toBe(
      'orchestrator',
    );
  });

  test('resolves user display name overriding the 唐风 default', () => {
    const config = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    } as PluginConfig;

    expect(resolveRuntimeAgentName(runtimeFor(config), 'researcher')).toBe(
      'explorer',
    );
    // The overridden default is no longer resolvable under the default name.
    expect(resolveRuntimeAgentName(runtimeFor(config), 'a司察')).toBe(
      'a司察',
    );
  });
});

describe('createDisplayNameMentionRewriter', () => {
  test('rewrites default 唐风 mention @a司察 to internal @explorer', () => {
    const rewrite = createDisplayNameMentionRewriter(runtimeFor(undefined));
    expect(rewrite('Delegate to @a司察 for the task.')).toBe(
      'Delegate to @explorer for the task.',
    );
  });

  test('rewrites ASCII display name mention', () => {
    const config = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    } as PluginConfig;
    const rewrite = createDisplayNameMentionRewriter(runtimeFor(config));
    expect(rewrite('Ask @researcher to look it up.')).toBe(
      'Ask @explorer to look it up.',
    );
  });

  test('does not rewrite a longer token that merely starts with the display name', () => {
    const config = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    } as PluginConfig;
    const rewrite = createDisplayNameMentionRewriter(runtimeFor(config));
    // `researchers` is a distinct token; the (?![\w]) guard must keep it.
    expect(rewrite('Ask @researchers about it.')).toBe(
      'Ask @researchers about it.',
    );
  });
});
