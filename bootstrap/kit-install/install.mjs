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
  const repo = 'https://github.com/TiMoNavi/copilot-workflow-kits.git';
  const gitOptions = [];
  if (process.platform === 'win32' && !process.env.HTTPS_PROXY && !process.env.ALL_PROXY &&
      !process.env.NO_PROXY && spawnSync('git',['config','--get-urlmatch','http.proxy',repo]).status === 1) {
    const query = "$u=[uri]'https://github.com'; $p=[Net.WebRequest]::GetSystemWebProxy().GetProxy($u); if($p -and $p.Host -ne $u.Host){$p.AbsoluteUri}";
    const result = spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',query],{encoding:'utf8'});
    const proxy = result.stdout?.trim();
    if (result.status === 0 && proxy && /^https?:\/\//i.test(proxy)) gitOptions.push('-c','http.proxy='+proxy);
  }
  run('git', [...gitOptions, 'clone', '--quiet', '--depth', '1', '--branch', 'v1.0.1', repo, temp]);
  run(process.execPath, [path.join(temp, 'scripts/deploy.mjs'), project]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
}
