import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [kit, destination] = process.argv.slice(2);
if (kit !== 'frontend' || !destination || Number(process.versions.node.split('.')[0]) < 20) {
  console.error('Usage: node install.mjs frontend <project-root> (Node.js 20+ and Git required)');
  process.exit(2);
}
const project = realpathSync(destination);
const temp = mkdtempSync(path.join(os.tmpdir(), 'copilot-kit-'));
const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error || result.status !== 0) throw result.error ?? Error(command + ' failed');
};
try {
  run('git', ['clone', '--quiet', '--depth', '1', '--branch', 'v1.0.0',
    'https://github.com/TiMoNavi/copilot-workflow-kits.git', temp]);
  run(process.execPath, [path.join(temp, 'scripts/deploy.mjs'), project]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
}
