import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import jsonc from './vendor/jsonc-parser/main.js';

const kit = fileURLToPath(new URL('../kits/frontend/', import.meta.url));
const root = fs.realpathSync(process.argv[2]);
if (!fs.statSync(root).isDirectory()) throw Error('Expected a project directory');
const planned = [];
const conflicts = [];
function destination(rel) {
  let at = root;
  for (const part of rel.split('/')) {
    at = path.join(at, part);
    if (fs.lstatSync(at, {throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Linked destination: ' + at);
  }
  return at;
}
function planTree(source, relative) {
  for (const e of fs.readdirSync(source, {withFileTypes:true})) {
    const src = path.join(source,e.name), rel = relative + '/' + e.name;
    if (e.isDirectory()) { planTree(src, rel); continue; }
    const dest = destination(rel), bytes = fs.readFileSync(src);
    if (!fs.existsSync(dest)) planned.push({dest, bytes});
    else if (!fs.readFileSync(dest).equals(bytes)) conflicts.push(rel);
  }
}
planTree(path.join(kit, 'skills'), '.github/skills');
const mcp = destination('.vscode/mcp.json');
const previous = fs.existsSync(mcp) ? fs.readFileSync(mcp,'utf8') : null;
const source = previous?.replace(/^\uFEFF/,'') ?? '{}';
const errors = [];
const config = jsonc.parse(source, errors, {allowTrailingComma:true});
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
if (errors.length || !object(config) || ('servers' in config && !object(config.servers))) throw Error('Invalid .vscode/mcp.json');
const serverId = 'frontend-playwright';
const launcher = '${workspaceFolder}/.copilot-kits/frontend/playwright/launch.mjs';
const spec = {type:'stdio', command:'node', args:[launcher]};
const servers = config.servers ?? {};
const existing = Object.entries(servers).find(([,s]) =>
  object(s) && (/(?:^|[\\/])playwright-mcp(?:\.cmd|\.exe)?$/i.test(s.command ?? '') ||
  s.args?.some?.(a => typeof a === 'string' && /(?:^|[\\/])@playwright[\\/]mcp(?:@[^\\/]+|[\\/]cli\.js)?$/.test(a)) ||
  (s.command === 'node' && s.args?.includes(launcher))));
const needsLauncher = !existing || existing[1].args?.includes(launcher);
if (needsLauncher) planTree(path.join(kit,'mcp/playwright'), '.copilot-kits/frontend/playwright');
if (!existing && Object.hasOwn(servers,serverId)) conflicts.push('.vscode/mcp.json servers.' + serverId);
if (conflicts.length) throw Error('Resolve conflicting files before installation:\n' + conflicts.join('\n'));
const created = [];
let tmp;
try {
  for (const {dest,bytes} of planned) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes,{flag:'wx'});
    created.push(dest);
  }
  if (!existing) {
    const edits = jsonc.modify(source,['servers',serverId],spec,{formattingOptions:{insertSpaces:true,tabSize:2,eol:source.includes('\r\n')?'\r\n':'\n'}});
    const content = (previous?.startsWith('\uFEFF')?'\uFEFF':'') + jsonc.applyEdits(source,edits);
    fs.mkdirSync(path.dirname(mcp),{recursive:true});
    tmp = mcp + '.' + randomUUID() + '.tmp';
    fs.writeFileSync(tmp,content);
    if ((fs.existsSync(mcp)?fs.readFileSync(mcp,'utf8'):null)!==previous) throw Error('MCP configuration changed during installation');
    fs.renameSync(tmp,mcp);
  }
} catch (error) {
  for (const f of created.reverse()) fs.unlinkSync(f);
  throw error;
} finally { if (tmp && fs.existsSync(tmp)) fs.unlinkSync(tmp); }
console.log('Frontend kit v1.0.1: ' + root + '\nNew files: ' + planned.length +
  '\nMCP: ' + (existing ? 'using existing ' + existing[0] : 'registered ' + serverId) +
  '\nVS Code: MCP: List Servers -> select server -> Start.');
