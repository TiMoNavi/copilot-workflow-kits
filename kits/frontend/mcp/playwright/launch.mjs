import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(here, '../../..');
const version = JSON.parse(fs.readFileSync(path.join(here, 'package.json'))).dependencies['@playwright/mcp'];
const cache = path.join(os.homedir(), '.cache', 'copilot-workflow-kits', 'playwright-' + version);
const cliAt = root => path.join(root, '@playwright', 'mcp', 'cli.js');
function npm(args, cwd) {
  // Only fixed npm commands pass through cmd.exe. Paths are passed as cwd.
  return process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/c', 'npm.cmd', ...args], {cwd, encoding:'utf8'})
    : spawnSync('npm', args, {cwd, encoding:'utf8'});
}
function findCli() {
  const roots = [path.join(project, 'node_modules'), path.join(cache, 'node_modules')];
  const global = npm(['root', '-g'], project);
  if (global.status === 0) roots.push(global.stdout.trim());
  return roots.map(cliAt).find(f => fs.existsSync(f));
}
function ensureCli() {
  const found = findCli();
  if (found) return found;
  fs.mkdirSync(path.dirname(cache), {recursive:true});
  const stage = fs.mkdtempSync(cache + '-');
  try {
    for (const file of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(here,file),path.join(stage,file));
    const result = npm(['ci','--ignore-scripts','--no-audit','--no-fund','--registry=https://registry.npmjs.org'], stage);
    if (result.status !== 0) throw Error(result.stderr || 'npm ci failed. Verify Node.js, npm and network access.');
    try { fs.renameSync(stage, cache); } catch (error) {
      if (!fs.existsSync(cliAt(path.join(cache,'node_modules')))) throw error;
    }
    return cliAt(path.join(cache,'node_modules'));
  } finally { fs.rmSync(stage,{recursive:true,force:true,maxRetries:3}); }
}
function findBrowser(cli) {
  const require = createRequire(cli);
  const { chromium } = require('playwright');
  const roots = [process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean);
  const candidates = [
    ...roots.flatMap(r => [path.join(r,'Microsoft/Edge/Application/msedge.exe'),path.join(r,'Google/Chrome/Application/chrome.exe')]),
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/microsoft-edge','/usr/bin/chromium','/usr/bin/chromium-browser',
    chromium.executablePath()
  ];
  const browser = candidates.find(f => fs.existsSync(f));
  if (browser) return browser;
  const playwrightCli = path.join(path.dirname(require.resolve('playwright/package.json')), 'cli.js');
  const install = spawnSync(process.execPath,[playwrightCli,'install','chromium'],{stdio:['ignore',2,2]});
  if (install.status !== 0) throw Error('Chromium installation failed. Check network and OS browser dependencies.');
  return chromium.executablePath();
}
try {
  const cli = ensureCli();
  const browser = findBrowser(cli);
  if (process.argv.includes('--check')) console.log(JSON.stringify({cli,browser}));
  else {
    const result = spawnSync(process.execPath,[cli,'--headless','--isolated','--executable-path',browser],{stdio:'inherit'});
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
