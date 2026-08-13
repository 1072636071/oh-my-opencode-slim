/**
 * Three-level `/preset` manager for the TUI.
 *
 * Level 1 — preset list (Apply / Edit / Create / Delete)
 * Level 2 — agents in a preset (Add / Edit / Remove / Save)
 * Level 3 — edit one agent's model, variant, temperature, options
 *
 * Pure TUI: uses `api.ui.*` dialog primitives and `api.client.providers()`
 * for the model list. Never sends a message to the server's `command()` flow,
 * so it triggers no LLM turn — same channel as the built-in `/models`.
 *
 * All preset mutations are written to the user-level config file
 * (`omos-jx.json[c]`). Applying a preset persists the preset
 * name only — the sidebar is NOT refreshed mid-session, because the agent
 * registry is unchanged and showing new models against running agents
 * would be misleading. The new preset takes effect on the next
 * conversation/reload, when `loadPluginConfig` re-reads the config and
 * merges the preset into `config.agents`. This is deliberate: hot-swapping
 * the agent tree during an active conversation could truncate context (a
 * new model may have a smaller window), drift prior assistant turns under a
 * changed system prompt, leave running subagents referencing stale agent
 * definitions, or shift tool/skill availability underfoot. A future path
 * to true in-session switching without reset requires upgrading
 * `@opencode-ai/plugin` (tracked in #799).
 */
import type {
  TuiDialogSelectOption,
  TuiPluginApi,
} from '@opencode-ai/plugin/tui';
import type { JSX } from '@opentui/solid';
import { createElement, insert } from '@opentui/solid';
import type { AgentOverrideConfig, Preset } from './config';
import { ALL_AGENT_NAMES } from './config/constants';
import { loadPluginConfig } from './config/loader';
import {
  deletePreset,
  removeAgentFromPreset,
  setAgentOverride,
  switchPresetOnDisk,
  writePreset,
} from './tools/preset-switch';
import type { TuiSnapshot } from './tui-state';

/** Build a `<text>` JSX element — required for DialogPrompt.description(). */
function desc(text: string): JSX.Element {
  const node = createElement('text');
  insert(node, text);
  return node as unknown as JSX.Element;
}

/** Sentinel option values used to embed actions in `DialogSelect` lists. */
const ACTION_NEW_PRESET = '__omo_new_preset__';
const ACTION_ADD_AGENT = '__omo_add_agent__';
const ACTION_BACK = '__omo_back__';

interface ManagerState {
  api: TuiPluginApi;
  directory: string;
  snapshotRef: { snapshot: TuiSnapshot };
}

/**
 * Entry point: open the preset manager at Level 1. Re-reads the config each
 * time it is opened so newly-edited files are reflected.
 */
export function openPresetManager(
  api: TuiPluginApi,
  directory: string,
  snapshotRef: { snapshot: TuiSnapshot },
): void {
  showPresetList({ api, directory, snapshotRef });
}

function showPresetList(state: ManagerState): void {
  const config = loadPluginConfig(state.directory, { silent: true });
  const presets = config.presets ?? {};
  const names = Object.keys(presets);
  const activePreset = config.preset ?? null;

  if (names.length === 0 && !activePreset) {
    // No presets at all: jump straight to "create" prompt.
    promptAndCreatePreset(state, () => showPresetList(state));
    return;
  }

  const options: TuiDialogSelectOption<string>[] = names.map((name) => ({
    title: name === activePreset ? `${name}（当前）` : name,
    value: name,
    description: describePreset(presets[name]),
  }));
  options.push({
    title: '+ 新建预设',
    value: ACTION_NEW_PRESET,
  });

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: '预设',
        placeholder: '选择要应用或编辑的预设',
        options,
        onSelect: (option) => {
          if (option.value === ACTION_NEW_PRESET) {
            promptAndCreatePreset(state, () => showPresetList(state));
            return;
          }
          showPresetActions(state, option.value);
        },
      }),
    }),
  );
}

function showPresetActions(state: ManagerState, presetName: string): void {
  const options: TuiDialogSelectOption<string>[] = [
    { title: '应用预设（重新加载后生效）', value: 'apply' },
    { title: '编辑助手', value: 'edit' },
    { title: '删除预设', value: 'delete' },
    { title: '← 返回', value: ACTION_BACK },
  ];

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: `预设：${presetName}`,
        options,
        onSelect: (option) => {
          switch (option.value) {
            case 'apply':
              applyPreset(state, presetName);
              break;
            case 'edit':
              editPreset(state, presetName);
              break;
            case 'delete':
              confirmDeletePreset(state, presetName);
              break;
            default:
              showPresetList(state);
          }
        },
      }),
    }),
  );
}

function applyPreset(state: ManagerState, presetName: string): void {
  applyPresetWithMessage(state, presetName, '预设已保存');
}

/**
 * Apply a preset and show a combined toast. `title` lets Save & Apply show
 * a single distinct message instead of two separate toasts.
 *
 * The new preset takes effect on the next conversation/reload — the
 * sidebar is NOT refreshed mid-session, because the agent registry is
 * unchanged and showing new models against running agents would be
 * misleading.
 */
function applyPresetWithMessage(
  state: ManagerState,
  presetName: string,
  title: string,
): void {
  const config = loadPluginConfig(state.directory, { silent: true });
  const result = switchPresetOnDisk(state.directory, presetName, config);
  state.api.ui.dialog.clear();
  state.api.ui.toast({
    variant: result.ok ? 'success' : 'warning',
    title: result.ok ? title : '预设切换失败',
    message: result.ok
      ? `已保存预设"${presetName}"。开启新对话（或重新加载 OpenCode）以生效。${result.summary.join('; ')}`
      : result.message,
  });
}

function confirmDeletePreset(state: ManagerState, presetName: string): void {
  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogConfirm({
        title: '删除预设',
        message: `删除预设"${presetName}"？此操作无法撤销。`,
        onConfirm: () => {
          const ok = deletePreset(state.directory, presetName);
          state.api.ui.dialog.clear();
          state.api.ui.toast({
            variant: ok ? 'success' : 'warning',
            title: ok ? '预设已删除' : '删除失败',
            message: ok
              ? `已删除预设"${presetName}"。`
              : `无法删除"${presetName}"（它可能不存在于用户配置文件中）。`,
          });
          showPresetList(state);
        },
        onCancel: () => showPresetActions(state, presetName),
      }),
    }),
  );
}

function promptAndCreatePreset(
  state: ManagerState,
  onCancel: () => void,
): void {
  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogPrompt({
        title: '新建预设',
        placeholder: '预设名称',
        onConfirm: (value) => {
          const name = value.trim();
          if (!name) {
            onCancel();
            return;
          }
          if (/\s/.test(name)) {
            state.api.ui.toast({
              variant: 'warning',
              title: '名称无效',
              message: '预设名称不能包含空格。',
            });
            promptAndCreatePreset(state, onCancel);
            return;
          }
          // Check for name collision before opening an empty working copy,
          // to avoid silently overwriting an existing preset on save.
          const config = loadPluginConfig(state.directory, {
            silent: true,
          });
          if (config.presets?.[name]) {
            confirmOverwritePreset(state, name, onCancel);
            return;
          }
          editPresetWorkingCopy(state, name, {});
        },
        onCancel,
      }),
    }),
  );
}

/**
 * Confirm overwriting an existing preset when the user enters a name that
 * already exists in the Create new preset prompt.
 */
function confirmOverwritePreset(
  state: ManagerState,
  name: string,
  onCancel: () => void,
): void {
  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogConfirm({
        title: '预设已存在',
        message: `名为"${name}"的预设已存在。要用一个新的空预设覆盖它吗？`,
        onConfirm: () => {
          editPresetWorkingCopy(state, name, {});
        },
        onCancel: () => promptAndCreatePreset(state, onCancel),
      }),
    }),
  );
}

function editPreset(state: ManagerState, presetName: string): void {
  const config = loadPluginConfig(state.directory, { silent: true });
  const preset = config.presets?.[presetName] ?? {};
  // Work on a shallow copy so in-memory edits don't mutate the loaded config.
  editPresetWorkingCopy(state, presetName, { ...preset });
}

function editPresetWorkingCopy(
  state: ManagerState,
  presetName: string,
  working: Preset,
): void {
  const agentNames = Object.keys(working);
  const options: TuiDialogSelectOption<string>[] = agentNames.map((name) => ({
    title: name,
    value: name,
    description: describeOverride(working[name]),
  }));
  options.push({ title: '+ 添加助手', value: ACTION_ADD_AGENT });
  options.push({ title: '− 移除助手', value: '__omo_remove_agent__' });
  options.push({ title: '💾 保存', value: '__omo_save__' });
  options.push({
    title: '💾 保存并应用',
    value: '__omo_save_apply__',
  });
  options.push({ title: '← 返回', value: ACTION_BACK });

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: `编辑预设：${presetName}`,
        options,
        onSelect: (option) => {
          switch (option.value) {
            case ACTION_ADD_AGENT:
              promptAddAgent(state, presetName, working);
              break;
            case '__omo_remove_agent__':
              promptRemoveAgent(state, presetName, working);
              break;
            case '__omo_save__':
              savePreset(state, presetName, working, false);
              break;
            case '__omo_save_apply__': {
              const saved = savePreset(state, presetName, working, false, true);
              if (saved) {
                applyPresetWithMessage(
                  state,
                  presetName,
                  '预设已保存并应用',
                );
              } else {
                // savePreset is called silent=true to avoid a double toast on
                // the happy path, but that also suppresses the failure toast.
                // Restore explicit feedback so a failed write doesn't leave the
                // user staring at an unchanged Level 2 dialog with no message.
                state.api.ui.toast({
                  variant: 'warning',
                  title: '保存失败',
                  message: `无法将预设"${presetName}"写入配置文件。`,
                });
              }
              break;
            }
            case ACTION_BACK:
              showPresetList(state);
              break;
            default:
              // An agent was selected → edit it.
              editAgent(state, presetName, working, option.value);
          }
        },
      }),
    }),
  );
}

function promptAddAgent(
  state: ManagerState,
  presetName: string,
  working: Preset,
): void {
  const present = new Set(Object.keys(working));
  const available = ALL_AGENT_NAMES.filter((n) => !present.has(n));
  if (available.length === 0) {
    state.api.ui.toast({
      variant: 'info',
      title: '没有更多助手',
      message: '所有已知助手都已在该预设中。',
    });
    editPresetWorkingCopy(state, presetName, working);
    return;
  }
  const options: TuiDialogSelectOption<string>[] = available.map((n) => ({
    title: n,
    value: n,
  }));
  options.push({ title: '← 返回', value: ACTION_BACK });

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: '添加助手',
        options,
        onSelect: (option) => {
          if (option.value === ACTION_BACK) {
            editPresetWorkingCopy(state, presetName, working);
            return;
          }
          // Add the agent with an empty override, then jump to Level 3.
          const next = setAgentOverride(working, option.value, {});
          editAgent(state, presetName, next, option.value);
        },
      }),
    }),
  );
}

function promptRemoveAgent(
  state: ManagerState,
  presetName: string,
  working: Preset,
): void {
  const agentNames = Object.keys(working);
  if (agentNames.length === 0) {
    state.api.ui.toast({
      variant: 'info',
      title: '没有助手',
      message: '此预设中没有可移除的助手。',
    });
    editPresetWorkingCopy(state, presetName, working);
    return;
  }
  const options: TuiDialogSelectOption<string>[] = agentNames.map((n) => ({
    title: n,
    value: n,
    description: describeOverride(working[n]),
  }));
  options.push({ title: '← 返回', value: ACTION_BACK });

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: '移除助手',
        options,
        onSelect: (option) => {
          if (option.value === ACTION_BACK) {
            editPresetWorkingCopy(state, presetName, working);
            return;
          }
          const next = removeAgentFromPreset(working, option.value);
          state.api.ui.toast({
            variant: 'success',
            title: '助手已移除',
            message: `已从预设中移除 ${option.value}。`,
          });
          editPresetWorkingCopy(state, presetName, next);
        },
      }),
    }),
  );
}

function savePreset(
  state: ManagerState,
  presetName: string,
  working: Preset,
  returnToList: boolean,
  silent = false,
): boolean {
  // Strip agents whose override is empty — they add nothing to the preset.
  const cleaned: Preset = {};
  for (const [agent, override] of Object.entries(working)) {
    if (Object.keys(override).length > 0) {
      cleaned[agent] = override;
    }
  }
  const ok = writePreset(state.directory, presetName, cleaned);
  if (!silent) {
    state.api.ui.toast({
      variant: ok ? 'success' : 'warning',
      title: ok ? '预设已保存' : '保存失败',
      message: ok
        ? `已将预设"${presetName}"保存到配置。`
        : `无法将预设"${presetName}"写入配置文件。`,
    });
  }
  if (returnToList) {
    showPresetList(state);
  }
  return ok;
}

/**
 * Level 3: edit one agent's override. Walks through model → variant →
 * temperature → options, then commits back into the working preset.
 */
function editAgent(
  state: ManagerState,
  presetName: string,
  working: Preset,
  agentName: string,
): void {
  const current = working[agentName] ?? {};
  pickModel(state, presetName, working, agentName, current);
}

interface ModelOption {
  /** Full `providerID/modelID` string used in the preset config. */
  value: string;
  title: string;
  description: string;
  /** Variant names available for this model, if any. */
  variants: string[];
}

async function fetchModelOptions(api: TuiPluginApi): Promise<ModelOption[]> {
  // Guard: the TUI's client may not expose config.providers in all builds.
  if (!api.client?.config?.providers) {
    return [];
  }
  const res = (await api.client.config.providers()) as {
    data?: {
      providers?: Array<{
        id: string;
        models: Record<
          string,
          { name?: string; variants?: Record<string, unknown> }
        >;
      }>;
    };
  };
  const providers = res.data?.providers ?? [];
  const options: ModelOption[] = [];
  for (const provider of providers) {
    if (!provider?.models) continue;
    for (const [modelId, model] of Object.entries(provider.models)) {
      if (!model) continue;
      options.push({
        value: `${provider.id}/${modelId}`,
        title: model.name ?? modelId,
        description: provider.id,
        variants: model.variants ? Object.keys(model.variants) : [],
      });
    }
  }
  return options;
}

function pickModel(
  state: ManagerState,
  presetName: string,
  working: Preset,
  agentName: string,
  current: AgentOverrideConfig,
): void {
  // Show a toast while fetching — we keep the current dialog (Level 2)
  // visible until the model list is ready, then replace. This avoids a
  // dialog state conflict where a loading dialog's onClose could fire
  // dialog.clear() while the async callback later calls dialog.replace().
  state.api.ui.toast({
    variant: 'info',
    title: '正在加载模型',
    message: `正在为 ${agentName} 获取可用模型…`,
  });

  void (async () => {
    let options: ModelOption[];
    try {
      options = await fetchModelOptions(state.api);
    } catch (err) {
      state.api.ui.toast({
        variant: 'warning',
        title: '无法加载模型',
        message: `获取提供商失败：${String(err)}`,
      });
      editPresetWorkingCopy(state, presetName, working);
      return;
    }

    if (options.length === 0) {
      state.api.ui.toast({
        variant: 'warning',
        title: '没有可用模型',
        message: '无法获取模型列表。您可以手动编辑预设配置文件。',
      });
      editPresetWorkingCopy(state, presetName, working);
      return;
    }

    try {
      // Only pass `current` if it matches an existing option, to avoid
      // DialogSelect crashing on a non-existent current value.
      const currentModel =
        typeof current.model === 'string'
          ? options.find((o) => o.value === current.model)?.value
          : undefined;

      const selectOptions: TuiDialogSelectOption<string>[] = options.map(
        (o) => ({
          title: o.title,
          value: o.value,
          description: o.description,
        }),
      );

      state.api.ui.dialog.replace(() =>
        state.api.ui.Dialog({
          size: 'large',
          onClose: () => state.api.ui.dialog.clear(),
          children: state.api.ui.DialogSelect<string>({
            title: `编辑 ${agentName} — 模型`,
            placeholder: '搜索模型',
            current: currentModel,
            options: selectOptions,
            onSelect: (option) => {
              const chosen = options.find((o) => o.value === option.value);
              const next: AgentOverrideConfig = {
                ...current,
                model: option.value,
              };
              pickVariant(
                state,
                presetName,
                working,
                agentName,
                next,
                chosen?.variants ?? [],
              );
            },
          }),
        }),
      );
    } catch (err) {
      state.api.ui.toast({
        variant: 'error',
        title: '模型选择器错误',
        message: String(err),
      });
      editPresetWorkingCopy(state, presetName, working);
    }
  })();
}

function pickVariant(
  state: ManagerState,
  presetName: string,
  working: Preset,
  agentName: string,
  current: AgentOverrideConfig,
  availableVariants: string[],
): void {
  // No variants for this model → skip to temperature.
  if (availableVariants.length === 0) {
    pickTemperature(state, presetName, working, agentName, current);
    return;
  }

  const options: TuiDialogSelectOption<string>[] = [
    { title: '无', value: '', description: '无变体' },
    ...availableVariants.map((v) => ({ title: v, value: v })),
  ];

  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogSelect<string>({
        title: `编辑 ${agentName} — 变体（思考强度）`,
        current: typeof current.variant === 'string' ? current.variant : '',
        options,
        onSelect: (option) => {
          const next: AgentOverrideConfig = { ...current };
          if (option.value) {
            next.variant = option.value;
          } else {
            delete next.variant;
          }
          pickTemperature(state, presetName, working, agentName, next);
        },
      }),
    }),
  );
}

function pickTemperature(
  state: ManagerState,
  presetName: string,
  working: Preset,
  agentName: string,
  current: AgentOverrideConfig,
): void {
  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogPrompt({
        title: `编辑 ${agentName} — 温度`,
        description: () =>
          desc(
            '输入 0–2 之间的数字，或留空以使用提供商默认值（通常为 1.0）。',
          ),
        value:
          typeof current.temperature === 'number'
            ? String(current.temperature)
            : '',
        placeholder: '无',
        onConfirm: (value) => {
          const trimmed = value.trim();
          const next: AgentOverrideConfig = { ...current };
          if (trimmed) {
            const parsed = Number(trimmed);
            if (Number.isNaN(parsed) || parsed < 0 || parsed > 2) {
              state.api.ui.toast({
                variant: 'warning',
                title: '温度无效',
                message: '温度必须是 0 到 2 之间的数字。',
              });
              pickTemperature(state, presetName, working, agentName, current);
              return;
            }
            next.temperature = parsed;
          } else {
            delete next.temperature;
          }
          pickOptions(state, presetName, working, agentName, next);
        },
        onCancel: () => editPresetWorkingCopy(state, presetName, working),
      }),
    }),
  );
}

function pickOptions(
  state: ManagerState,
  presetName: string,
  working: Preset,
  agentName: string,
  current: AgentOverrideConfig,
): void {
  const currentJson =
    current.options && typeof current.options === 'object'
      ? JSON.stringify(current.options)
      : '{}';
  state.api.ui.dialog.replace(() =>
    state.api.ui.Dialog({
      size: 'large',
      onClose: () => state.api.ui.dialog.clear(),
      children: state.api.ui.DialogPrompt({
        title: `编辑 ${agentName} — 选项（JSON）`,
        description: () =>
          desc(
            '提供商特定选项（JSON 格式），例如 {"thinking":{"type":"enabled","budgetTokens":10000}}。留空则使用 {}。',
          ),
        value: currentJson,
        placeholder: '{}',
        onConfirm: (value) => {
          const trimmed = value.trim() || '{}';
          let parsed: Record<string, unknown>;
          try {
            parsed = JSON.parse(trimmed) as Record<string, unknown>;
          } catch {
            state.api.ui.toast({
              variant: 'warning',
              title: 'JSON 无效',
              message: '选项必须是合法的 JSON。',
            });
            pickOptions(state, presetName, working, agentName, current);
            return;
          }
          const next: AgentOverrideConfig = { ...current };
          if (Object.keys(parsed).length > 0) {
            next.options = parsed;
          } else {
            delete next.options;
          }
          // Commit back into the working preset and return to Level 2.
          const updated = setAgentOverride(working, agentName, next);
          state.api.ui.toast({
            variant: 'success',
            title: '助手已更新',
            message: `${agentName} → ${describeOverride(next)}`,
          });
          editPresetWorkingCopy(state, presetName, updated);
        },
        onCancel: () => editPresetWorkingCopy(state, presetName, working),
      }),
    }),
  );
}

// --- formatting helpers (also used by the simple list view if needed) ---

function describePreset(preset: Preset): string {
  const parts = Object.entries(preset).map(
    ([agent, override]) => `${agent}: ${describeOverride(override)}`,
  );
  return parts.length > 0 ? parts.join(', ') : '（空）';
}

function describeOverride(override: AgentOverrideConfig): string {
  const bits: string[] = [];
  if (typeof override.model === 'string') {
    bits.push(override.model);
  } else if (Array.isArray(override.model) && override.model.length > 0) {
    const first = override.model[0];
    bits.push(typeof first === 'string' ? first : first.id);
  }
  if (typeof override.variant === 'string')
    bits.push(`variant=${override.variant}`);
  if (typeof override.temperature === 'number')
    bits.push(`temp=${override.temperature}`);
  if (override.options && Object.keys(override.options).length > 0)
    bits.push('options');
  return bits.length > 0 ? bits.join(', ') : '（未设置）';
}
