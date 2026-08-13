<!--
本地化: 工单 07「TUI/CLI/状态文案中文化」
对应本地化文件: src/tui.ts, src/tui-preset.ts, src/cli/install.ts,
               src/cli/index.ts, src/cli/doctor.ts, src/cli/companion.ts,
               src/cli/config-io.ts, src/cli/custom-skills.ts,
               src/cli/background-subagents.ts
-->

# 工单 07 —— TUI / CLI 用户可见文案英文原件对照

本文件集中存档工单 07 中文化改造所涉及的**英文关键文案**，便于对照中文翻译是否语义一致。

## src/tui.ts（TUI 侧栏）

| 位置 | 英文原件 | 中文译文 |
| --- | --- | --- |
| 侧栏字段标签 | `provider` / `model` / `variant` | `提供商` / `模型` / `变体` |
| 侧栏分区标题 | `Agents` | `助手` |
| 配置异常状态 | `Config invalid` | `配置无效` |
| 配置异常提示 | `Run doctor for details` | `运行 doctor 查看详情` |
| `/preset` 命令标题 | `Switch preset` | `切换预设` |
| `/preset` 命令描述 | `Switch agent presets at runtime (e.g. /preset cheap)` | `在运行时切换助手预设（例如 /preset cheap）` |

## src/tui-preset.ts（/preset 预设管理器）

| 位置 | 英文原件 | 中文译文 |
| --- | --- | --- |
| 预设列表激活标记 | `${name} (active)` | `${name}（当前）` |
| 新建预设 | `+ Create new preset` | `+ 新建预设` |
| 列表标题 | `Presets` | `预设` |
| 列表占位 | `Select a preset to apply or edit` | `选择要应用或编辑的预设` |
| 动作 | `Apply preset (reload to take effect)` | `应用预设（重新加载后生效）` |
| 动作 | `Edit agents` / `Delete preset` / `← Back` | `编辑助手` / `删除预设` / `← 返回` |
| 标题 | `Preset: ${name}` | `预设：${name}` |
| toast 标题 | `Preset saved` / `Preset switch failed` | `预设已保存` / `预设切换失败` |
| toast 消息 | `Saved preset "…". Start a new conversation (or reload OpenCode) to use it. …` | `已保存预设"…"。开启新对话（或重新加载 OpenCode）以生效。…` |
| 确认删除 | `Delete preset` / `Delete preset "…"? This cannot be undone.` | `删除预设` / `删除预设"…"？此操作无法撤销。` |
| 删除结果 | `Preset deleted` / `Delete failed` | `预设已删除` / `删除失败` |
| 新建对话框 | `Create new preset` / `preset-name` | `新建预设` / `预设名称` |
| 名称校验 | `Invalid name` / `Preset names cannot contain spaces.` | `名称无效` / `预设名称不能包含空格。` |
| 名称冲突 | `Preset exists` / `A preset named "…" already exists. Overwrite it with a new empty preset?` | `预设已存在` / `名为"…"的预设已存在。要用一个新的空预设覆盖它吗？` |
| 编辑动作 | `+ Add agent` / `− Remove agent` / `💾 Save` / `💾 Save & Apply` | `+ 添加助手` / `− 移除助手` / `💾 保存` / `💾 保存并应用` |
| 编辑标题 | `Edit preset: ${name}` | `编辑预设：${name}` |
| 保存并应用 | `Preset saved & applied` | `预设已保存并应用` |
| 保存失败 | `Save failed` / `Could not write preset "…" to the config file.` | `保存失败` / `无法将预设"…"写入配置文件。` |
| 无更多助手 | `No agents left` / `All known agents are already in this preset.` | `没有更多助手` / `所有已知助手都已在该预设中。` |
| 添加助手 | `Add agent` | `添加助手` |
| 无助手 | `No agents` / `This preset has no agents to remove.` | `没有助手` / `此预设中没有可移除的助手。` |
| 移除助手 | `Remove agent` / `Agent removed` / `Removed … from preset.` | `移除助手` / `助手已移除` / `已从预设中移除 …。` |
| 保存成功 | `Saved preset "…" to config.` | `已将预设"…"保存到配置。` |
| 加载模型 | `Loading models` / `Fetching available models for ${agent}…` | `正在加载模型` / `正在为 ${agent} 获取可用模型…` |
| 加载失败 | `Could not load models` / `Failed to fetch providers: …` | `无法加载模型` / `获取提供商失败：…` |
| 无模型 | `No models available` / `Could not retrieve the model list. You can edit the preset config file manually.` | `没有可用模型` / `无法获取模型列表。您可以手动编辑预设配置文件。` |
| 模型标题/占位 | `Edit ${agent} — model` / `Search models` | `编辑 ${agent} — 模型` / `搜索模型` |
| 选择器错误 | `Model picker error` | `模型选择器错误` |
| 无变体 | `none` / `no variant` | `无` / `无变体` |
| 变体标题 | `Edit ${agent} — variant (thinking strength)` | `编辑 ${agent} — 变体（思考强度）` |
| 温度标题/说明 | `Edit ${agent} — temperature` / `Enter a number 0–2, or leave blank for the provider default (typically 1.0).` | `编辑 ${agent} — 温度` / `输入 0–2 之间的数字，或留空以使用提供商默认值（通常为 1.0）。` |
| 温度校验 | `Invalid temperature` / `Temperature must be a number between 0 and 2.` | `温度无效` / `温度必须是 0 到 2 之间的数字。` |
| 选项标题/说明 | `Edit ${agent} — options (JSON)` / `Provider-specific options as JSON, e.g. {"thinking":…}. Use {} for none.` | `编辑 ${agent} — 选项（JSON）` / `提供商特定选项（JSON 格式），例如 {"thinking":…}。留空则使用 {}。` |
| JSON 校验 | `Invalid JSON` / `Options must be valid JSON.` | `JSON 无效` / `选项必须是合法的 JSON。` |
| 助手已更新 | `Agent updated` | `助手已更新` |
| 空/未设置 | `(empty)` / `(unset)` | `（空）` / `（未设置）` |

## src/cli/install.ts（安装器）

| 英文原件 | 中文译文 |
| --- | --- |
| `omos-jx ${Update|Install}` | `omos-jx ${更新|安装}` |
| `Star the repo on GitHub?` | `在 GitHub 上给仓库点个 Star 吗？` |
| `Thanks for starring! ★` | `感谢点 Star！★` |
| `Couldn't star automatically. You can star manually:` | `无法自动点 Star。您可以手动点：` |
| `OpenCode is not installed on this system.` | `此系统未安装 OpenCode。` |
| `Install it with:` | `可通过以下方式安装：` |
| `Or with winget:` | `或使用 winget：` |
| `Or if already installed, add it to your PATH:` | `若已安装，请将其加入 PATH：` |
| `OpenCode ${version} detected` | `检测到 OpenCode ${version}` |
| `OpenCode background subagents and Exa websearch already enabled in environment` | `OpenCode 后台子代理与 Exa 网络搜索已在环境中启用` |
| `OpenCode background subagents shell setup skipped.` | `已跳过 OpenCode 后台子代理的 shell 配置。` |
| `No safe shell startup file detected.` | `未检测到安全的 shell 启动文件。` |
| `Dry run mode - background subagents block that would be written:` / `Target: ${target}` | `干跑模式 - 将写入的后台子代理代码块如下：` / `目标：${target}` |
| `Skipped background subagents shell setup in non-TTY mode.` | `非 TTY 模式下已跳过后台子代理的 shell 配置。` |
| `V2 requires OpenCode background subagents for default orchestration.` | `V2 需要 OpenCode 后台子代理以支持默认编排。` |
| `The installer can add the required environment exports to ${target}.` | `安装器可以将所需的环境变量导出写入 ${target}。` |
| `Enable background subagents and Exa websearch now?` | `现在启用后台子代理与 Exa 网络搜索吗？` |
| `Skipped background subagents shell setup.` | `已跳过后台子代理的 shell 配置。` |
| `Could not write background subagents shell config: ${msg}` / `Add the setting manually instead:` | `无法写入后台子代理的 shell 配置：${msg}` / `请改为手动添加该设置：` |
| `Background subagents and Exa websearch enabled` | `已启用后台子代理与 Exa 网络搜索` |
| `Dry run mode - would ask to install the desktop companion (default: no).` | `干跑模式 - 原会询问是否安装桌面伴侣（默认：否）。` |
| `Skipped desktop companion prompt in non-TTY mode. Use --companion=yes to install it.` | `非 TTY 模式下已跳过桌面伴侣的询问。使用 --companion=yes 来安装它。` |
| `The optional desktop companion shows live agent activity.` | `可选桌面伴侣可实时显示助手活动。` |
| `Install and enable the desktop companion?` | `安装并启用桌面伴侣吗？` |
| `Desktop companion install skipped.` | `已跳过桌面伴侣安装。` |
| `Failed: ${error}` | `失败：${error}` |
| `Companion installed` / `Desktop companion install skipped: ${error}` / `The desktop companion is optional; continuing plugin installation without it.` | `已安装桌面伴侣` / `已跳过桌面伴侣安装：${error}` / `桌面伴侣是可选的；插件安装将继续进行（不含桌面伴侣）。` |
| 步骤标题 | `Checking OpenCode installation...` / `Adding omos-jx plugin...` / `Adding TUI version badge...` / `Warming OpenCode plugin cache...` / `Disabling OpenCode default agents...` / `Enabling OpenCode LSP integration...` / `Configuring OpenCode background subagents...` / `Installing desktop companion binary...` / `Writing omos-jx configuration...` / `Synchronizing custom skills...` | `正在检查 OpenCode 安装...` / `正在添加 omos-jx 插件...` / `正在添加 TUI 版本徽标...` / `正在预热 OpenCode 插件缓存...` / `正在禁用 OpenCode 默认助手...` / `正在启用 OpenCode LSP 集成...` / `正在配置 OpenCode 后台子代理...` / `正在安装桌面伴侣二进制文件...` / `正在写入 omos-jx 配置...` / `正在同步自定义技能...` |
| 步骤成功 | `Plugin added` / `TUI badge added` / `OpenCode cache warmed` / `Default agents disabled` / `LSP enabled` / `Config reset` / `Config written` | `插件已添加` / `TUI 徽标已添加` / `OpenCode 缓存已预热` / `默认助手已禁用` / `LSP 已启用` / `配置已重置` / `配置已写入` |
| 干跑提示 | `Dry run mode - skipping …` | `干跑模式 - 跳过 …` |
| 配置已存在 | `Configuration already exists at ${path}. Use --reset to overwrite.` | `配置已存在于 ${path}。请使用 --reset 覆盖。` |
| 技能同步 | `Lock acquisition failed` / `Manifest write failed` / `Failed: ${skill}` / `Installed/Updated: ${skill}` / `Skipped/Preserved: ${skill}` / `Staged for review: ${skill}` / `Adopted: ${skill}` / `Customized: ${skill}` / `Skill synchronization complete: …` | `获取锁失败` / `清单写入失败` / `失败：${skill}` / `已安装/更新：${skill}` / `已跳过/保留：${skill}` / `待审阅：${skill}` / `已采纳：${skill}` / `已定制：${skill}` / `技能同步完成：…` |
| 完成状态 | `Configuration updated!` / `Installation complete!` | `配置已更新！` / `安装完成！` |
| 后续步骤 | `Next steps:` / `1. Log in to the provider(s)…` / `2. Refresh the models…` / `3. Review your generated config:` / `4. Start OpenCode:` / `5. Verify the agents are responding:` / `Or restart your terminal before running opencode.` | `后续步骤：` / `1. 登录您想使用的提供商：` / `2. 刷新 OpenCode 可见的模型：` / `3. 查看生成的配置：` / `4. 启动 OpenCode：` / `5. 验证助手是否正常响应：` / `或在运行 opencode 前重启您的终端。` |
| 预设说明 | `Generated OpenAI and OpenCode Go presets; ${preset} is active.` / `Generated OpenAI and OpenCode Go presets; OpenAI is active by default.` | `已生成 OpenAI 与 OpenCode Go 预设；当前启用 ${preset}。` / `已生成 OpenAI 与 OpenCode Go 预设；默认启用 OpenAI。` |
| 文档指引 | `For the full configuration reference, see:` | `完整的配置参考，请参见：` |

## src/cli/index.ts（CLI 入口 / help）

| 英文原件 | 中文译文 |
| --- | --- |
| `Unsupported --skills value: use yes, no, or force` | `不支持的 --skills 取值：请使用 yes、no 或 force` |
| `Unsupported --companion value: use ask, yes, or no` | `不支持的 --companion 取值：请使用 ask、yes 或 no` |
| `Unsupported preset: ${preset}. Available presets: ${names}` | `不支持的预设：${preset}。可用预设：${names}` |
| `Unsupported --background-subagents value: use ask, yes, or no` | `不支持的 --background-subagents 取值：请使用 ask、yes 或 no` |
| `omos-jx installer` / `Usage:` / `Options:` / `Doctor options:` / `Available presets:` / `Examples:` | `omos-jx 安装器` / `用法：` / `选项：` / `Doctor 选项：` / `可用预设：` / `示例：` |
| 各选项说明 | `Install bundled skills; force replaces existing skill directories` 等 | 各选项说明翻译（见 src/cli/index.ts） |
| `The installer generates OpenAI and OpenCode Go presets by default.` 等 | `安装器默认生成 OpenAI 与 OpenCode Go 预设。` 等 |
| `Unknown command: ${cmd}` / `Run with --help for usage information` / `Fatal error:` | `未知命令：${cmd}` / `运行 --help 查看用法信息` / `致命错误：` |

## src/cli/doctor.ts（doctor 诊断）

| 英文原件 | 中文译文 |
| --- | --- |
| `Project: ${path}` | `项目：${path}` |
| `[${scope}] No config file found` | `[${scope}] 未找到配置文件` |
| `Invalid JSON: ${msg}` / `Schema error:` / `Read error: ${msg}` | `无效 JSON：${msg}` / `模式错误：` / `读取错误：${msg}` |
| `Empty file is not valid JSON` | `空文件不是合法的 JSON` |
| `File was not found while reading` | `读取时未找到文件` |
| `Preset "${name}" not found in config` | `配置中未找到预设"${name}"` |
| `Usage: omos-jx doctor [OPTIONS]` / `--json Print diagnostics as JSON` / `-h, --help Show this help message` | `用法：omos-jx doctor [选项]` / `--json 以 JSON 格式输出诊断信息` / `-h, --help 显示此帮助信息` |

## src/cli/companion.ts（桌面伴侣 dry-run）

| 英文原件 | 中文译文 |
| --- | --- |
| `[dry-run] Detected companion target: ${target}` | `[dry-run] 检测到伴侣安装目标：${target}` |
| `[dry-run] Would download archive: ${url}` | `[dry-run] 将下载压缩包：${url}` |
| `[dry-run] Would extract and install to: ${path}` | `[dry-run] 将解压并安装到：${path}` |

## src/cli/config-io.ts（配置写入）

| 英文原件 | 中文译文 |
| --- | --- |
| `[config-manager] Writing to .jsonc file - comments will not be preserved` | `[config-manager] 正在写入 .jsonc 文件 - 注释将不会被保留` |

## src/cli/custom-skills.ts（自定义技能）

| 英文原件 | 中文译文 |
| --- | --- |
| `[DEPRECATED] installCustomSkill is deprecated and will be removed. Use syncBundledSkillsFromPackage instead.` | `[已弃用] installCustomSkill 已弃用并将被移除。请改用 syncBundledSkillsFromPackage。` |
| `Failed to install custom skill safely: ${name}` | `无法安全地安装自定义技能：${name}` |

## src/cli/background-subagents.ts（后台子代理手动指引）

| 英文原件 | 中文译文 |
| --- | --- |
| `Start OpenCode with background subagents and websearch enabled:` | `启用后台子代理与网络搜索后启动 OpenCode：` |
| `Or add these to your fish startup file:` / `Or add these to your shell startup file:` / `Or add the matching pair to your shell startup file:` | `或者将它们添加到您的 fish 启动文件中：` / `或者将它们添加到您的 shell 启动文件中：` / `或者将对应的环境变量对添加到您的 shell 启动文件中：` |

> 说明：shell 命令片段（`export …` / `set -gx …` / `env … opencode` 等）为可执行命令，保留英文，不译。
