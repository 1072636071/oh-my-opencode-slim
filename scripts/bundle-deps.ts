import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distDir = path.join(repoRoot, 'dist');
const pkgPath = path.join(repoRoot, 'package.json');
const distPkgPath = path.join(distDir, 'package.json');
const depsDir = path.join(distDir, 'omos_deps');

// 1. 合并 runtime + peer 依赖，生成 dist/package.json（仅依赖字段，足够 bun install）
const root = JSON.parse(readFileSync(pkgPath, 'utf8')) as Record<string, any>;
const merged: Record<string, string> = {
  ...(root.dependencies ?? {}),
  ...(root.peerDependencies ?? {}),
};
const distPkg = {
  name: 'omos-jx-runtime-deps',
  version: '0.0.0',
  private: true,
  dependencies: merged,
};
mkdirSync(distDir, { recursive: true });
writeFileSync(distPkgPath, JSON.stringify(distPkg, null, 2));

// 2. 在 dist 内安装依赖 -> dist/node_modules
const install = spawnSync('bun', ['install', '--production'], {
  cwd: distDir,
  encoding: 'utf8',
  stdio: 'inherit',
});
if (install.status !== 0) {
  throw new Error('bun install for bundled deps failed');
}

// 3. 重命名为 omos_deps，规避 electron-builder 对 node_modules 目录的默认忽略
const nodeModules = path.join(distDir, 'node_modules');
if (existsSync(depsDir)) rmSync(depsDir, { recursive: true, force: true });
renameSync(nodeModules, depsDir);

// dist/package.json 仅用于安装，无需随包发布
rmSync(distPkgPath, { force: true });

console.log(`Bundled runtime deps into dist/omos_deps (${Object.keys(merged).length} entries)`);
