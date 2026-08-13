import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { syncBundledSkillsFromPackage } from '../hooks/auto-update-checker/skill-sync';
import {
  detectBackgroundSubagentsTarget,
  expandHomePath,
  getBackgroundSubagentsBlock,
  isBackgroundSubagentsEnabled,
  manualBackgroundSubagentsInstructions,
  writeBackgroundSubagentsBlock,
} from './background-subagents';
import { installCompanion } from './companion';
import {
  addPluginToOpenCodeConfig,
  addPluginToOpenCodeTuiConfig,
  detectCurrentConfig,
  disableDefaultAgents,
  enableLspByDefault,
  generateLiteConfig,
  getOpenCodePath,
  getOpenCodeVersion,
  isOpenCodeInstalled,
  warmOpenCodePluginCache,
  writeLiteConfig,
} from './config-manager';
import { CUSTOM_SKILLS } from './custom-skills';
import { getExistingLiteConfigPath } from './paths';
import type { ConfigMergeResult, InstallArgs, InstallConfig } from './types';

// Colors
const GREEN = '\x1b[32m';
const BLUE = '\x1b[34m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';

const SYMBOLS = {
  check: `${GREEN}[ok]${RESET}`,
  cross: `${RED}[x]${RESET}`,
  arrow: `${BLUE}->${RESET}`,
  bullet: `${DIM}-${RESET}`,
  info: `${BLUE}[i]${RESET}`,
  warn: `${YELLOW}[!]${RESET}`,
  star: `${YELLOW}★${RESET}`,
};

const GITHUB_REPO = 'alvinunreal/oh-my-opencode-slim';
const GITHUB_URL = `https://github.com/${GITHUB_REPO}`;

function printHeader(isUpdate: boolean): void {
  console.log();
  console.log(
    `${BOLD}omos-jx ${isUpdate ? '更新' : '安装'}${RESET}`,
  );
  console.log('='.repeat(30));
  console.log();
}

function printStep(step: number, total: number, message: string): void {
  console.log(`${DIM}[${step}/${total}]${RESET} ${message}`);
}

function printSuccess(message: string): void {
  console.log(`${SYMBOLS.check} ${message}`);
}

function printError(message: string): void {
  console.log(`${SYMBOLS.cross} ${RED}${message}${RESET}`);
}

function printWarning(message: string): void {
  console.log(`${SYMBOLS.warn} ${YELLOW}${message}${RESET}`);
}

function printInfo(message: string): void {
  console.log(`${SYMBOLS.info} ${message}`);
}

async function confirm(message: string, defaultYes = true): Promise<boolean> {
  const suffix = defaultYes ? ' (Y/n) ' : ' (y/N) ';
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    const answer = (await rl.question(`${message}${suffix}`))
      .trim()
      .toLowerCase();
    if (!answer) return defaultYes;
    return answer === 'y' || answer === 'yes';
  } finally {
    rl.close();
  }
}

async function askToStarRepo(config: InstallConfig): Promise<void> {
  if (!config.promptForStar || config.dryRun || !process.stdin.isTTY) return;

  console.log();
  const shouldStar = await confirm(
    `${SYMBOLS.star} 在 GitHub 上给仓库点个 Star 吗？`,
    true,
  );
  if (!shouldStar) return;

  try {
    const { execFileSync } = await import('node:child_process');
    execFileSync(
      'gh',
      ['api', '--silent', '--method', 'PUT', `/user/starred/${GITHUB_REPO}`],
      { stdio: 'ignore', timeout: 10_000 },
    );
    printSuccess('感谢点 Star！★');
  } catch {
    printInfo(
      `无法自动点 Star。您可以手动点：\n  ${BLUE}${GITHUB_URL}${RESET}`,
    );
  }
}

async function checkOpenCodeInstalled(): Promise<{
  ok: boolean;
  version?: string;
  path?: string;
}> {
  const installed = await isOpenCodeInstalled();
  if (!installed) {
    const isWindows = process.platform === 'win32';
    printError('此系统未安装 OpenCode。');
    printInfo('可通过以下方式安装：');
    if (isWindows) {
      console.log(
        `     ${BLUE}powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://opencode.ai/install.ps1 | iex"${RESET}`,
      );
      console.log();
      printInfo('或使用 winget：');
      console.log(`     ${BLUE}winget install opencode${RESET}`);
      console.log();
      printInfo('若已安装，请将其加入 PATH：');
      console.log(
        `     ${BLUE}setx PATH "%PATH%;%LOCALAPPDATA%\\Programs\\opencode"${RESET}`,
      );
    } else {
      console.log(
        `     ${BLUE}curl -fsSL https://opencode.ai/install | bash${RESET}`,
      );
      console.log();
      printInfo('若已安装，请将其加入 PATH：');
      console.log(`     ${BLUE}export PATH="$HOME/.local/bin:$PATH"${RESET}`);
      console.log(
        `     ${BLUE}export PATH="$HOME/.opencode/bin:$PATH"${RESET}`,
      );
    }
    return { ok: false };
  }
  const version = await getOpenCodeVersion();
  const path = getOpenCodePath();
  const detectedVersion = version ?? '';
  const pathInfo = path ? ` (${DIM}${path}${RESET})` : '';
  printSuccess(`检测到 OpenCode ${detectedVersion}${pathInfo}`);
  return { ok: true, version: version ?? undefined, path: path ?? undefined };
}

export async function configureBackgroundSubagents(
  config: InstallConfig,
): Promise<{ enabledNow: boolean; configuredTarget?: string }> {
  const backgroundSubagentsEnabled = isBackgroundSubagentsEnabled(
    process.env.OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS,
  );
  const exaEnabled = ['true', '1'].includes(
    process.env.OPENCODE_ENABLE_EXA?.toLowerCase() ?? '',
  );
  if (backgroundSubagentsEnabled && exaEnabled) {
    printSuccess(
      'OpenCode 后台子代理与 Exa 网络搜索已在环境中启用',
    );
    return { enabledNow: true };
  }

  const target =
    config.backgroundSubagentsTarget !== undefined
      ? expandHomePath(config.backgroundSubagentsTarget)
      : detectBackgroundSubagentsTarget();

  if (config.backgroundSubagents === 'no') {
    printInfo('已跳过 OpenCode 后台子代理的 shell 配置。');
    console.log(manualBackgroundSubagentsInstructions({ targetPath: target }));
    return { enabledNow: false };
  }

  if (!target) {
    printInfo('未检测到安全的 shell 启动文件。');
    console.log(manualBackgroundSubagentsInstructions());
    return { enabledNow: false };
  }

  const block = getBackgroundSubagentsBlock(target);

  if (config.dryRun) {
    printInfo(
      '干跑模式 - 将写入的后台子代理代码块如下：',
    );
    console.log(`目标：${target}`);
    console.log(`\n${block}\n`);
    return { enabledNow: false, configuredTarget: target };
  }

  if (config.backgroundSubagents === 'ask') {
    if (!process.stdin.isTTY) {
      printInfo('非 TTY 模式下已跳过后台子代理的 shell 配置。');
      console.log(
        manualBackgroundSubagentsInstructions({ targetPath: target }),
      );
      return { enabledNow: false };
    }

    console.log();
    printInfo(
      'V2 需要 OpenCode 后台子代理以支持默认编排。',
    );
    printInfo(
      `安装器可以将所需的环境变量导出写入 ${target}。`,
    );
    const shouldWrite = await confirm(
      '现在启用后台子代理与 Exa 网络搜索吗？',
      true,
    );
    if (!shouldWrite) {
      printInfo('已跳过后台子代理的 shell 配置。');
      console.log(
        manualBackgroundSubagentsInstructions({ targetPath: target }),
      );
      return { enabledNow: false };
    }
  }

  try {
    writeBackgroundSubagentsBlock(target);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    printError(`无法写入后台子代理的 shell 配置：${message}`);
    printInfo('请改为手动添加该设置：');
    console.log(manualBackgroundSubagentsInstructions({ targetPath: target }));
    return { enabledNow: false };
  }

  printSuccess(
    `已启用后台子代理与 Exa 网络搜索 ${SYMBOLS.arrow} ${DIM}${target}${RESET}`,
  );
  return { enabledNow: false, configuredTarget: target };
}

export async function shouldInstallCompanion(
  config: InstallConfig,
): Promise<boolean> {
  if (config.companion === 'yes') {
    return true;
  }
  if (config.companion === 'no') return false;

  if (config.dryRun) {
    printInfo(
      '干跑模式 - 原会询问是否安装桌面伴侣（默认：否）。',
    );
    config.companion = 'no';
    return false;
  }

  if (!process.stdin.isTTY) {
    printInfo(
      '非 TTY 模式下已跳过桌面伴侣的询问。使用 --companion=yes 来安装它。',
    );
    config.companion = 'no';
    return false;
  }

  console.log();
  printInfo('可选桌面伴侣可实时显示助手活动。');
  const shouldInstall = await confirm(
    '安装并启用桌面伴侣吗？',
    false,
  );
  config.companion = shouldInstall ? 'yes' : 'no';

  if (!shouldInstall) {
    printInfo('已跳过桌面伴侣安装。');
  }

  return shouldInstall;
}

function handleStepResult(
  result: ConfigMergeResult,
  successMsg: string,
): boolean {
  if (!result.success) {
    printError(`失败：${result.error}`);
    return false;
  }
  printSuccess(
    `${successMsg} ${SYMBOLS.arrow} ${DIM}${result.configPath}${RESET}`,
  );
  return true;
}

function handleOptionalCompanionResult(result: ConfigMergeResult): void {
  if (result.success) {
    printSuccess(
      `已安装桌面伴侣 ${SYMBOLS.arrow} ${DIM}${result.configPath}${RESET}`,
    );
    return;
  }

  printWarning(`已跳过桌面伴侣安装：${result.error}`);
  printInfo(
    '桌面伴侣是可选的；插件安装将继续进行（不含桌面伴侣）。',
  );
}

async function runInstall(config: InstallConfig): Promise<number> {
  const detected = detectCurrentConfig();
  const isUpdate = detected.isInstalled;

  printHeader(isUpdate);

  const companionInstall = await shouldInstallCompanion(config);

  let totalSteps = 7;
  if (config.installCustomSkills) totalSteps += 1;
  if (companionInstall) totalSteps += 1;
  totalSteps += 1;

  let step = 1;

  printStep(step++, totalSteps, '正在检查 OpenCode 安装...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过 OpenCode 检查');
  } else {
    const { ok } = await checkOpenCodeInstalled();
    if (!ok) return 1;
  }
  printStep(step++, totalSteps, '正在添加 omos-jx 插件...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过插件安装');
  } else {
    const pluginResult = await addPluginToOpenCodeConfig();
    if (!handleStepResult(pluginResult, '插件已添加')) return 1;
  }

  printStep(step++, totalSteps, '正在添加 TUI 版本徽标...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过 TUI 插件安装');
  } else {
    const tuiResult = await addPluginToOpenCodeTuiConfig();
    if (!tuiResult.success) {
      printInfo(`已跳过 TUI 徽标：${tuiResult.error}`);
    } else {
      handleStepResult(tuiResult, 'TUI 徽标已添加');
    }
  }

  printStep(step++, totalSteps, '正在预热 OpenCode 插件缓存...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过缓存预热');
  } else {
    const cacheResult = await warmOpenCodePluginCache();
    if (cacheResult === null) {
      printInfo('本地开发安装 - 无需预热缓存');
    } else if (!cacheResult.success) {
      printInfo(`已跳过缓存预热：${cacheResult.error}`);
    } else {
      handleStepResult(cacheResult, 'OpenCode 缓存已预热');
    }
  }

  printStep(step++, totalSteps, '正在禁用 OpenCode 默认助手...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过禁用助手');
  } else {
    const agentResult = disableDefaultAgents();
    if (!handleStepResult(agentResult, '默认助手已禁用')) return 1;
  }

  printStep(step++, totalSteps, '正在启用 OpenCode LSP 集成...');
  if (config.dryRun) {
    printInfo('干跑模式 - 跳过 LSP 配置');
  } else {
    const lspResult = enableLspByDefault();
    if (!handleStepResult(lspResult, 'LSP 已启用')) return 1;
  }

  printStep(step++, totalSteps, '正在配置 OpenCode 后台子代理...');
  const backgroundSubagents = await configureBackgroundSubagents(config);

  if (companionInstall) {
    printStep(step++, totalSteps, '正在安装桌面伴侣二进制文件...');
    const companionResult = await installCompanion(config);
    handleOptionalCompanionResult(companionResult);
    if (!companionResult.success) config.companion = 'no';
  }

  printStep(step++, totalSteps, '正在写入 omos-jx 配置...');
  if (config.dryRun) {
    const liteConfig = generateLiteConfig(config);
    printInfo('干跑模式 - 将写入的配置如下：');
    console.log(`\n${JSON.stringify(liteConfig, null, 2)}\n`);
  } else {
    const configPath = getExistingLiteConfigPath();
    const configExists = existsSync(configPath);

    if (configExists && !config.reset) {
      printInfo(
        `配置已存在于 ${configPath}。` +
          '请使用 --reset 覆盖。',
      );
    } else {
      const liteResult = writeLiteConfig(
        config,
        configExists ? configPath : undefined,
      );
      if (
        !handleStepResult(
          liteResult,
          configExists ? '配置已重置' : '配置已写入',
        )
      )
        return 1;
    }
  }

  // Install custom skills if requested
  if (config.installCustomSkills) {
    printStep(step++, totalSteps, '正在同步自定义技能...');
    if (config.dryRun) {
      printInfo('干跑模式 - 将同步的自定义技能如下：');
      for (const skill of CUSTOM_SKILLS) {
        printInfo(`  - ${skill.name}`);
      }
    } else {
      try {
        const packageRoot = fileURLToPath(new URL('../..', import.meta.url));
        const result = syncBundledSkillsFromPackage(packageRoot, {
          force: config.forceSkillSync,
        });
        const categorizedSkipped = new Set([
          ...result.staged,
          ...result.adopted,
          ...result.customized,
        ]);
        const preservedSkills = result.skippedExisting.filter(
          (skill) => !categorizedSkipped.has(skill),
        );

        if (result.installed.length > 0) {
          for (const skill of result.installed) {
            printSuccess(`已安装/更新：${skill}`);
          }
        }
        if (preservedSkills.length > 0) {
          for (const skill of preservedSkills) {
            printInfo(`已跳过/保留：${skill}`);
          }
        }
        if (result.failed.length > 0) {
          for (const skill of result.failed) {
            if (skill === '__lock__') {
              printError('获取锁失败');
            } else if (skill === '__manifest__') {
              printError('清单写入失败');
            } else {
              printError(`失败：${skill}`);
            }
          }
        }
        if (result.staged.length > 0) {
          for (const skill of result.staged) {
            printInfo(`待审阅：${skill}`);
          }
        }
        if (result.adopted.length > 0) {
          for (const skill of result.adopted) {
            printInfo(`已采纳：${skill}`);
          }
        }
        if (result.customized.length > 0) {
          for (const skill of result.customized) {
            printInfo(`已定制：${skill}`);
          }
        }

        const realFailed = result.failed.filter(
          (skill) => skill !== '__lock__' && skill !== '__manifest__',
        );
        printSuccess(
          `技能同步完成：` +
            `${result.installed.length} 个已安装/更新，` +
            `${preservedSkills.length} 个已跳过/保留，` +
            `${result.staged.length} 个待审阅，` +
            `${result.adopted.length} 个已采纳，` +
            `${result.customized.length} 个已定制，` +
            `${realFailed.length} 个失败。`,
        );
      } catch (err) {
        printError(`同步自定义技能失败：${err}`);
      }
    }
  }

  const statusMsg = isUpdate
    ? '配置已更新！'
    : '安装完成！';
  console.log(`${SYMBOLS.star} ${BOLD}${GREEN}${statusMsg}${RESET}`);
  console.log();
  console.log(`${BOLD}后续步骤：${RESET}`);
  console.log();

  const configPath = getExistingLiteConfigPath();

  console.log('  1. 登录您想使用的提供商：');
  console.log(`     ${BLUE}$ opencode auth login${RESET}`);
  console.log();
  console.log('  2. 刷新 OpenCode 可见的模型：');
  console.log(`     ${BLUE}$ opencode models --refresh${RESET}`);
  console.log();
  console.log('  3. 查看生成的配置：');
  console.log(`     ${BLUE}${configPath}${RESET}`);
  console.log();
  console.log('  4. 启动 OpenCode：');
  if (backgroundSubagents.enabledNow) {
    console.log(`     ${BLUE}$ opencode${RESET}`);
  } else if (backgroundSubagents.configuredTarget) {
    console.log(
      `     ${BLUE}$ source ${backgroundSubagents.configuredTarget}${RESET}`,
    );
    console.log(`     ${BLUE}$ opencode${RESET}`);
    console.log(
      `     ${DIM}或在运行 opencode 前重启您的终端。${RESET}`,
    );
  } else {
    console.log(
      `     ${BLUE}$ OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS=true OPENCODE_ENABLE_EXA=1 opencode${RESET}`,
    );
  }
  console.log();
  console.log('  5. 验证助手是否正常响应：');
  console.log(`     ${BLUE}> ping all agents${RESET}`);
  console.log();

  const modelsInfo =
    config.preset && config.preset !== 'openai'
      ? `已生成 OpenAI 与 OpenCode Go 预设；当前启用 ${config.preset}。`
      : '已生成 OpenAI 与 OpenCode Go 预设；默认启用 OpenAI。';
  console.log(`${modelsInfo}`);
  const altProviders = '完整的配置参考，请参见：';
  console.log(altProviders);
  const docsUrl =
    'https://github.com/alvinunreal/oh-my-opencode-slim/' +
    'blob/master/docs/configuration.md';
  console.log(`  ${BLUE}${docsUrl}${RESET}`);
  console.log();

  await askToStarRepo(config);

  return 0;
}

export async function install(args: InstallArgs): Promise<number> {
  const config: InstallConfig = {
    installCustomSkills: args.skills === 'yes' || args.skills === 'force',
    forceSkillSync: args.skills === 'force',
    preset: args.preset,
    promptForStar: args.tui,
    dryRun: args.dryRun,
    reset: args.reset ?? false,
    backgroundSubagents: args.backgroundSubagents ?? 'ask',
    backgroundSubagentsTarget: args.backgroundSubagentsTarget,
    companion: args.companion,
  };

  return runInstall(config);
}
