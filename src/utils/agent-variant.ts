import {
  AGENT_ALIASES,
  type AgentOverrideConfig,
  ALL_AGENT_NAMES,
  DEFAULT_DISPLAY_NAMES,
} from '../config';
import type { RuntimeConfig } from '../config/runtime';

/**
 * Normalizes an agent name by trimming whitespace and removing the optional @ prefix.
 *
 * @param agentName - The agent name to normalize (e.g., "@oracle" or "oracle")
 * @returns The normalized agent name without @ prefix and trimmed of whitespace
 *
 * @example
 * normalizeAgentName("@oracle") // returns "oracle"
 * normalizeAgentName("  explore  ") // returns "explore"
 */
export function normalizeAgentName(agentName: string): string {
  const trimmed = agentName.trim();
  return trimmed.startsWith('@') ? trimmed.slice(1) : trimmed;
}

function getRuntimeAgentNames(runtime: RuntimeConfig): string[] {
  const unique = new Set<string>([
    ...ALL_AGENT_NAMES,
    ...runtime.customAgentNames,
  ]);
  return [...unique];
}

/** Plugin-layer override for a name, alias-aware (no host merge). */
function getPluginOverride(
  runtime: RuntimeConfig,
  name: string,
): AgentOverrideConfig | undefined {
  const agents = runtime.agents();
  return (
    agents[name] ??
    agents[
      Object.keys(AGENT_ALIASES).find((key) => AGENT_ALIASES[key] === name) ??
        ''
    ]
  );
}

/**
 * Resolve the effective display name for an internal agent: user-configured
 * override first, else the 唐风 default (see DEFAULT_DISPLAY_NAMES). Mirrors
 * the default application in createAgents so mention rewriting and runtime
 * name resolution see the same display names.
 */
function getPluginDisplayName(
  runtime: RuntimeConfig,
  internalName: string,
): string | undefined {
  const override = getPluginOverride(runtime, internalName);
  return override?.displayName ?? DEFAULT_DISPLAY_NAMES[internalName];
}

/**
 * Resolve a runtime-provided agent name to an internal agent name.
 *
 * Supports:
 * - internal names (e.g. "oracle")
 * - @-prefixed names (e.g. "@oracle")
 * - displayName aliases (e.g. "advisor" -> "oracle")
 */
export function resolveRuntimeAgentName(
  runtime: RuntimeConfig,
  agentName: string,
): string {
  const normalized = normalizeAgentName(agentName);
  if (!normalized) {
    return normalized;
  }

  if ((ALL_AGENT_NAMES as readonly string[]).includes(normalized)) {
    return normalized;
  }

  for (const internalName of getRuntimeAgentNames(runtime)) {
    const displayName = getPluginDisplayName(runtime, internalName);
    if (!displayName) {
      continue;
    }

    if (normalizeAgentName(displayName) === normalized) {
      return internalName;
    }
  }

  return normalized;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export type DisplayNameMentionRewriter = (text: string) => string;

export function createDisplayNameMentionRewriter(
  runtime: RuntimeConfig,
): DisplayNameMentionRewriter {
  const replacements: Array<{ regex: RegExp; internalName: string }> = [];

  for (const internalName of getRuntimeAgentNames(runtime)) {
    const displayName = getPluginDisplayName(runtime, internalName);
    if (!displayName) {
      continue;
    }

    const normalizedDisplayName = normalizeAgentName(displayName);
    if (!normalizedDisplayName || normalizedDisplayName === internalName) {
      continue;
    }

    // Trailing boundary uses `(?![\w])` (negative lookahead) instead of `\b`.
    // `\b` fails after a Han char (阁 is non-\w, next space is non-\w, so no
    // boundary). `(?![\w])` asserts the next char is not a word char, which
    // holds for both ASCII (researcher followed by space) and Han (a内阁
    // followed by space) display names.
    replacements.push({
      regex: new RegExp(
        `(^|[^\\w.])@${escapeRegExp(normalizedDisplayName)}(?![\\w])`,
        'g',
      ),
      internalName,
    });
  }

  if (replacements.length === 0) {
    return (text) => text;
  }

  return (text) => {
    if (!text.includes('@')) {
      return text;
    }

    let rewritten = text;
    for (const replacement of replacements) {
      rewritten = rewritten.replace(
        replacement.regex,
        `$1@${replacement.internalName}`,
      );
    }

    return rewritten;
  };
}
