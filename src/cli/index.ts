#!/usr/bin/env node
import { doctor, parseDoctorArgs } from './doctor';
import { install } from './install';
import { getGeneratedPresetNames, isGeneratedPresetName } from './providers';
import type {
  BackgroundSubagentsArg,
  CompanionArg,
  InstallArgs,
  SkillsArg,
} from './types';

export function parseArgs(args: string[]): InstallArgs {
  const result: InstallArgs = {
    tui: true,
    skills: 'yes',
    companion: 'ask',
  };

  for (const arg of args) {
    if (arg === '--no-tui') {
      result.tui = false;
    } else if (arg.startsWith('--skills=')) {
      const mode = arg.split('=')[1] as SkillsArg;
      if (!['yes', 'no', 'force'].includes(mode)) {
        console.error('不支持的 --skills 取值：请使用 yes、no 或 force');
        process.exit(1);
      }
      result.skills = mode;
    } else if (arg.startsWith('--companion=')) {
      const mode = arg.split('=')[1] as CompanionArg;
      if (!['ask', 'yes', 'no'].includes(mode)) {
        console.error('不支持的 --companion 取值：请使用 ask、yes 或 no');
        process.exit(1);
      }
      result.companion = mode;
    } else if (arg.startsWith('--preset=')) {
      const preset = arg.split('=')[1];
      if (!isGeneratedPresetName(preset)) {
        console.error(
          `不支持的预设：${preset}。可用预设：${getGeneratedPresetNames().join(', ')}`,
        );
        process.exit(1);
      }
      result.preset = preset;
    } else if (arg.startsWith('--background-subagents=')) {
      const mode = arg.split('=')[1] as BackgroundSubagentsArg;
      if (!['ask', 'yes', 'no'].includes(mode)) {
        console.error(
          '不支持的 --background-subagents 取值：请使用 ask、yes 或 no',
        );
        process.exit(1);
      }
      result.backgroundSubagents = mode;
    } else if (arg.startsWith('--background-subagents-target=')) {
      result.backgroundSubagentsTarget = arg.split('=')[1];
    } else if (arg === '--dry-run') {
      result.dryRun = true;
    } else if (arg === '--reset') {
      result.reset = true;
    } else if (arg === '-h' || arg === '--help') {
      printHelp();
      process.exit(0);
    }
  }

  result.backgroundSubagents ??= 'ask';

  return result;
}

function printHelp(): void {
  console.log(`
omos-jx 安装器

用法：
  bunx omos-jx install [选项]
  bunx omos-jx doctor [选项]

选项：
  --skills=yes|no|force  安装内置技能；force 会替换已存在的技能目录
                         （默认：yes）
  --companion=ask|yes|no 安装桌面伴侣二进制文件并启用配置
                         （默认：ask；提示默认选择 no）
  --preset=<名称>        启用的生成配置预设（默认：openai）
  --background-subagents=ask|yes|no
                         持久化所需的 OpenCode 后台子代理环境变量
                         （默认：ask；提示默认选择 yes）
  --background-subagents-target=<路径>
                         要更新的 shell 启动文件
  --no-tui               非交互模式
  --dry-run              模拟安装而不写入文件
  --reset                强制覆盖已有配置
  -h, --help             显示此帮助信息

Doctor 选项：
  --json                 以 JSON 格式输出诊断信息

可用预设：${getGeneratedPresetNames().join(', ')}

安装器默认生成 OpenAI 与 OpenCode Go 预设。
除非使用 --preset 选择其他生成的预设，否则默认启用 OpenAI。
完整的配置参考，请参见 docs/configuration.md。

示例：
  bunx omos-jx install
  bunx omos-jx install --no-tui --skills=yes
  bunx omos-jx install --background-subagents=yes
  bunx omos-jx install --preset=opencode-go
  bunx omos-jx install --reset
  bunx omos-jx doctor
`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === 'install') {
    const hasSubcommand = args[0] === 'install';
    const installArgs = parseArgs(args.slice(hasSubcommand ? 1 : 0));
    const exitCode = await install(installArgs);
    process.exit(exitCode);
  } else if (args[0] === 'doctor') {
    const doctorArgs = parseDoctorArgs(args.slice(1));
    const exitCode = await doctor(doctorArgs);
    process.exit(exitCode);
  } else if (args[0] === '-h' || args[0] === '--help') {
    printHelp();
    process.exit(0);
  } else {
    console.error(`未知命令：${args[0]}`);
    console.error('运行 --help 查看用法信息');
    process.exit(1);
  }
}

if (import.meta.main) {
  main().catch((err) => {
    console.error('致命错误：', err);
    process.exit(1);
  });
}
