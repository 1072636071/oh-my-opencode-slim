import { describe, expect, test } from 'bun:test';
import type { PluginConfig } from '../config';
import { CouncilConfigSchema } from '../config/council-schema';
import { RuntimeConfig } from '../config/runtime';
import { createAgents, getAgentConfigs } from './index';

const TEST_DIRECTORY = 'runtime-test-agents-display-name';
function runtimeFor(config: PluginConfig | undefined = {}) {
  RuntimeConfig.reset(TEST_DIRECTORY);
  RuntimeConfig.init(TEST_DIRECTORY, config ?? {});
  return RuntimeConfig.get(TEST_DIRECTORY);
}

describe('displayName', () => {
  test('stores displayName on agent when configured', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    };

    const agents = createAgents(runtimeFor(config));
    const explorer = agents.find((a) => a.name === 'explorer');
    expect(explorer?.displayName).toBe('researcher');

    const sdkConfigs = getAgentConfigs(runtimeFor(config));
    expect((sdkConfigs.explorer as { displayName?: string }).displayName).toBe(
      'researcher',
    );
  });

  test('injects configured displayName into orchestrator prompt mentions', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    };

    const agents = createAgents(runtimeFor(config));
    const orchestrator = agents.find((a) => a.name === 'orchestrator');
    const prompt = orchestrator?.config.prompt ?? '';

    expect(prompt).toContain('@researcher');
    expect(prompt).not.toMatch(/@explorer\b/);
  });

  test('normalizes @-prefixed displayName in prompt injection', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: '@researcher' },
      },
    };

    const agents = createAgents(runtimeFor(config));
    const orchestrator = agents.find((a) => a.name === 'orchestrator');
    const prompt = orchestrator?.config.prompt ?? '';

    expect(prompt).toContain('@researcher');
    expect(prompt).not.toContain('@@researcher');
    expect(prompt).not.toMatch(/@explorer\b/);
  });

  test('normalizes whitespace-padded displayName in prompt injection', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: '  researcher  ' },
      },
    };

    const agents = createAgents(runtimeFor(config));
    const orchestrator = agents.find((a) => a.name === 'orchestrator');
    const prompt = orchestrator?.config.prompt ?? '';

    expect(prompt).toContain('@researcher');
    expect(prompt).not.toContain('@ researcher ');
    expect(prompt).not.toMatch(/@explorer\b/);
  });

  test('throws when duplicate displayName is assigned', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'helper' },
        librarian: { displayName: 'helper' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      "Duplicate displayName 'helper' assigned to multiple agents",
    );
  });

  test('throws when normalized duplicate displayName is assigned', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'advisor' },
        librarian: { displayName: ' @advisor ' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      "Duplicate displayName 'advisor' assigned to multiple agents",
    );
  });

  test('throws when displayName conflicts with internal agent name', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'oracle' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      "displayName 'oracle' conflicts with an agent name",
    );
  });

  test('throws when normalized displayName conflicts with internal agent name', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: ' @oracle ' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      "displayName 'oracle' conflicts with an agent name",
    );
  });

  test('throws when orchestrator displayName conflicts with internal agent name', () => {
    const config: PluginConfig = {
      agents: {
        orchestrator: { displayName: 'oracle' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      /displayName.*conflicts with an agent name/,
    );
  });

  test('throws when displayName is not a safe agent alias', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'senior reviewer' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      /displayName 'senior reviewer' must be a safe ASCII agent alias/,
    );
  });

  test('resolves legacy alias for explorer displayName override', () => {
    const config: PluginConfig = {
      agents: {
        explore: { displayName: 'researcher' },
      },
    };

    const agents = createAgents(runtimeFor(config));
    const explorer = agents.find((a) => a.name === 'explorer');

    expect(explorer?.displayName).toBe('researcher');
  });

  test('uses displayName as host-facing registry key with hidden internal alias', () => {
    const config: PluginConfig = {
      agents: {
        oracle: { displayName: 'advisor' },
      },
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config)) as Record<
      string,
      { hidden?: boolean; mode?: string }
    >;

    expect(sdkConfigs.advisor).toBeDefined();
    expect(sdkConfigs.advisor.mode).toBe('subagent');
    expect(sdkConfigs.advisor.hidden).toBeUndefined();

    expect(sdkConfigs.oracle).toBeDefined();
    expect(sdkConfigs.oracle.mode).toBe('subagent');
    expect(sdkConfigs.oracle.hidden).toBe(true);
  });

  test('uses orchestrator displayName as host-facing key with hidden internal alias', () => {
    const config: PluginConfig = {
      agents: {
        orchestrator: { displayName: 'engineer' },
      },
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config)) as Record<
      string,
      { hidden?: boolean; mode?: string }
    >;

    expect(sdkConfigs.engineer).toBeDefined();
    expect(sdkConfigs.engineer.mode).toBe('primary');
    expect(sdkConfigs.engineer.hidden).toBeUndefined();

    expect(sdkConfigs.orchestrator).toBeDefined();
    expect(sdkConfigs.orchestrator.mode).toBe('primary');
    expect(sdkConfigs.orchestrator.hidden).toBe(true);
  });

  test('keeps internal-only council agents hidden even with displayName configured', () => {
    const config: PluginConfig = {
      disabled_agents: [],
      agents: {
        councillor: { displayName: 'reviewer' },
      },
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config));

    expect(sdkConfigs.reviewer).toBeUndefined();
    expect(sdkConfigs.councillor?.hidden).toBe(true);
  });

  test('keeps dynamic councillor-<seat> agents hidden from @ autocomplete', () => {
    const config: PluginConfig = {
      disabled_agents: [],
      council: CouncilConfigSchema.parse({
        presets: { default: { alpha: { model: 'test/councillor' } } },
      }),
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config));

    expect(sdkConfigs['councillor-alpha']?.hidden).toBe(true);
    expect(sdkConfigs['councillor-alpha']?.mode).toBe('subagent');
  });

  test('applies default 唐风 display names when none configured', () => {
    const sdkConfigs = getAgentConfigs(runtimeFor(undefined));

    // Host-facing keys are the `a`+Han display names. Bracket notation is
    // intentional: dot notation with Han identifiers is less readable.
    // biome-ignore lint/complexity/useLiteralKeys: non-ASCII `a`+Han keys
    expect(sdkConfigs['a内阁']?.mode).toBe('primary');
    // biome-ignore lint/complexity/useLiteralKeys: non-ASCII `a`+Han keys
    expect(sdkConfigs['a司察']?.mode).toBe('subagent');
    // biome-ignore lint/complexity/useLiteralKeys: non-ASCII `a`+Han keys
    expect(sdkConfigs['a博士']?.mode).toBe('subagent');

    // Internal names remain registered as hidden aliases.
    expect(sdkConfigs.orchestrator?.hidden).toBe(true);
    expect(sdkConfigs.explorer?.hidden).toBe(true);
  });

  test('user displayName override wins over 唐风 default', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'researcher' },
      },
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config));

    expect(sdkConfigs.researcher).toBeDefined();
    // biome-ignore lint/complexity/useLiteralKeys: non-ASCII `a`+Han keys
    expect(sdkConfigs['a司察']).toBeUndefined();
  });

  test('accepts 唐风 `a`+Han display name configured via config', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'a司察' },
      },
    };

    const sdkConfigs = getAgentConfigs(runtimeFor(config));
    // biome-ignore lint/complexity/useLiteralKeys: non-ASCII `a`+Han keys
    expect((sdkConfigs['a司察'] as { displayName?: string }).displayName).toBe(
      'a司察',
    );
  });

  test('rejects 唐风 name without ASCII `a` prefix', () => {
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: '司察' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      /displayName '司察' must be a safe ASCII agent alias/,
    );
  });

  test('rejects 唐风 display name colliding with another agent name', () => {
    // `a内阁` is a valid Han display name but must not collide across agents.
    const config: PluginConfig = {
      agents: {
        explorer: { displayName: 'a内阁' },
        librarian: { displayName: 'a内阁' },
      },
    };

    expect(() => createAgents(runtimeFor(config))).toThrow(
      "Duplicate displayName 'a内阁' assigned to multiple agents",
    );
  });
});
