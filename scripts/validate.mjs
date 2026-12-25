import { readFile, access } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(process.cwd());
const read = (name) => readFile(resolve(root, name), 'utf8');
const checks = [];
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  checks.push(message);
};

const html = await read('index.html');
const manifestText = await read('manifest.webmanifest');
const worker = await read('sw.js');
const logo = await read('oikos-mark.svg');
const manifest = JSON.parse(manifestText);

assert(/<!doctype html>/i.test(html), 'HTML document has a doctype');
assert(/<title>\s*OIKOS\s*<\/title>/i.test(html), 'Document title is OIKOS');
assert(html.includes('id="view"'), 'Main view mount exists');
assert(html.includes('id="goalDialog"') && html.includes('id="entryDialog"'), 'Goal and payment dialogs exist');
assert(html.includes('id="updateNotice"') && html.includes('OIKOS update available'), 'In-app update notification exists');
assert(html.includes('id="generatePalette"') && html.includes('id="applyPalette"'), 'Five-colour palette generator controls exist');
assert(html.includes('oikosThemePalette'), 'Theme palette persists independently of earnings data');
assert(logo.includes('fill="#71866B"') && logo.includes('oikosGold'), 'Logo uses the sage background and gold line');
assert(!/cat/i.test(logo), 'Logo has no cat');
assert(manifest.theme_color === '#71866B', 'PWA theme colour matches the sage brand');
assert(!/localStorage\.clear\s*\(/.test(html), 'App does not clear local storage during normal operation');
for (const key of ['earnGoals', 'earnEntries', 'earnSessions', 'earnActiveSession']) {
  assert(html.includes(key), 'Existing data key is present: ' + key);
}

const inlineScripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1].trim())
  .filter(Boolean);
assert(inlineScripts.length > 0, 'At least one inline application script exists');
for (let index = 0; index < inlineScripts.length; index += 1) {
  new vm.Script(inlineScripts[index], { filename: 'index.html:inline-script-' + (index + 1) });
}
new vm.Script(worker, { filename: 'sw.js' });
checks.push('Inline application JavaScript parses');
checks.push('Service worker JavaScript parses');

assert(manifest.name?.startsWith('OIKOS'), 'PWA manifest is branded OIKOS');
assert(manifest.short_name === 'OIKOS', 'PWA short name is OIKOS');
assert(manifest.display === 'standalone', 'PWA display mode is standalone');
assert(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'PWA manifest declares at least one icon');
for (const icon of manifest.icons) {
  const iconPath = icon.src.replace(/^\.\//, '');
  await access(resolve(root, iconPath));
  assert(Boolean(icon.sizes && icon.type), 'PWA icon exists and declares metadata: ' + iconPath);
}

assert(/OIKOS_SKIP_WAITING/.test(worker), 'Service worker supports explicit user-approved activation');
assert(/oikos-pwa-v\d+/.test(worker), 'Service worker cache is versioned');
assert(/addEventListener\(['"](?:install|activate|fetch)['"]/.test(worker), 'Service worker lifecycle handlers exist');

const favicon = html.match(/<link\s+[^>]*rel=["']icon["'][^>]*>/i)?.[0] || '';
if (favicon) {
  const href = favicon.match(/href=["']([^"']+)["']/i)?.[1] || '';
  const type = favicon.match(/type=["']([^"']+)["']/i)?.[1] || '';
  const actualType = extname(href) === '.svg' ? 'image/svg+xml' : extname(href) === '.png' ? 'image/png' : type;
  assert(type === actualType, 'Favicon MIME type matches its file extension (' + type + ')');
}

console.log('OIKOS static validation passed (' + checks.length + ' checks):');
for (const check of checks) console.log('  ✓ ' + check);