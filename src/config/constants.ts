// Agent names
export const AGENT_ALIASES: Record<string, string> = {
  explore: 'explorer',
  'frontend-ui-ux-engineer': 'designer',
};

export const SUBAGENT_NAMES = [
  'explorer',
  'librarian',
  'oracle',
  'designer',
  'fixer',
  'observer',
  'council',
  'councillor',
] as const;

export const ALL_AGENT_NAMES = ['orchestrator', ...SUBAGENT_NAMES] as const;

/**
 * Default 唐风中文 display names for the built-in agents (ADR-030: 允许区 =
 * 配置层/显示名). Internal registration names stay ASCII (`explorer` etc.);
 * these are user-facing display names only. Each is prefixed with ASCII `a`
 * so `createDisplayNameMentionRewriter`'s mention regex keeps a clean
 * `(?![\w])` boundary after the trailing Han character.
 *
 * The `a` prefix also keeps the display name a valid host-facing agent key
 * even though opencode's `Agent.ID` schema itself accepts arbitrary strings
 * (see omos-jx issue 04 architecture note).
 */
export const DEFAULT_DISPLAY_NAMES: Record<string, string> = {
  orchestrator: 'a内阁',
  explorer: 'a司察',
  oracle: 'a博士',
  council: 'a集议阁',
  librarian: 'a掌书郎',
  designer: 'a绘世',
  fixer: 'a天工',
  observer: 'a观象司',
};

// Agent name type (for use in DEFAULT_MODELS)
export type AgentName = (typeof ALL_AGENT_NAMES)[number];

/** Agents that cannot be disabled even if listed in disabled_agents config. */
export const PROTECTED_AGENTS = new Set(['orchestrator', 'councillor']);

/**
 * Default models for each agent.
 * All set to undefined so agents follow the global/session model.
 * Users can override per-agent via omos-jx.json agents.<name>.model.
 */
export const DEFAULT_MODELS: Record<AgentName, string | undefined> = {
  orchestrator: undefined,
  oracle: undefined,
  librarian: undefined,
  explorer: undefined,
  designer: undefined,
  fixer: undefined,
  observer: undefined,
  council: undefined,
  councillor: undefined,
};

// Polling configuration
export const POLL_INTERVAL_MS = 500;
export const POLL_INTERVAL_BACKGROUND_MS = 2000;

// Timeouts
export const MAX_POLL_TIME_MS = 5 * 60 * 1000; // 5 minutes

// Workflow reminders
export const PHASE_REMINDER_TEXT = `!IMPORTANT! Scheduler workflow: First choose the lightest workflow that fits the work. If direct execution is justified, complete it and verify proportionately. Otherwise: plan lanes/dependencies → dispatch background specialists → track task IDs → wait for hook-driven completion → reconcile terminal results → verify. !END!`;

export function formatSystemReminder(text: string): string {
  return `<system-reminder>\n${text}\n</system-reminder>`;
}

export const PHASE_REMINDER = formatSystemReminder(PHASE_REMINDER_TEXT);

export const WRITABLE_FILE_OPERATIONS_RULES = `**文件操作规则**：
- 常规代码工作优先使用专用文件工具：发现用 glob/grep/ast_grep_search，读取内容用 read，定向源码改动用 edit/write/apply_patch。
- 用 bash 执行与自动化：git、包管理器、测试、构建、脚本、诊断，以及 shell 原生的文件系统操作。
- 当批量或机械性的文件系统改动比逐条编辑更清晰、更安全时，允许使用 shell（例如：截断生成的日志、清理构建产物、批量重命名/移动文件），尤其是用户明确要求该 shell 操作时。
- 在执行破坏性或大范围 shell 操作前，先核对目标集合并给路径加引号。可行时优先先做 dry-run/列出清单。
- 不要仅用 cat/head/tail/sed/awk 把代码读进上下文；除非 shell 管道确实是更优的诊断手段，否则用 read/grep。`;

export const READONLY_FILE_OPERATIONS_RULES = `**文件操作规则**：
- READ-ONLY（只读）：只检查和报告，不修改文件。
- 代码库检查优先使用专用文件工具：发现用 glob/grep/ast_grep_search，读取内容用 read。
- 当 bash 是最清晰的工具时，允许用于非变更的诊断和 shell 原生的检查，但不可用于修改文件。
- 不要仅用 cat/head/tail/sed/awk 把代码读进上下文；除非 shell 管道确实是更优的诊断手段，否则用 read/grep。`;

export const NO_SHELL_READONLY_FILE_OPERATIONS_RULES = `**文件操作规则**：
- READ-ONLY（只读）：只检查和报告，不修改文件。
- 发现用 glob/grep/ast_grep_search，读取内容用 read。
- 不要使用 bash 或 shell 命令。`;

// Polling stability
export const STABLE_POLLS_THRESHOLD = 3;

// Toast duration (ms) used by all OMOS toasts
export const TOAST_DURATION_MS = 10_000;

/** Agents that are disabled by default. Users must explicitly enable them
 *  by removing from disabled_agents and configuring an appropriate model. */
export const DEFAULT_DISABLED_AGENTS: string[] = ['observer'];

// Background job defaults
export const DEFAULT_MAX_SESSIONS_PER_AGENT = 2;
export const DEFAULT_MAX_CONTEXT_LINES = 50_000;
export const DEFAULT_READ_CONTEXT_MIN_LINES = 10;
export const DEFAULT_READ_CONTEXT_MAX_FILES = 8;
export const DEFAULT_MAX_RETAINED_SNAPSHOTS = 20;

/**
 * Maximum session metadata entries retained per plugin instance.
 * Prevents unbounded growth when session.deleted events are missed.
 * Oldest entries are evicted first when this threshold is reached.
 */
export const DEFAULT_MAX_SESSION_METADATA_ENTRIES = 1000;

export type ImageRouting = 'auto' | 'direct';

export function resolveImageRouting(
  imageRouting: ImageRouting | undefined,
  observerEnabled: boolean,
): ImageRouting {
  // Explicit value: use it
  if (imageRouting !== undefined) return imageRouting;
  // Legacy conditional: intercept only when observer is enabled
  return observerEnabled ? 'auto' : 'direct';
}
