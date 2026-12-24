import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'overdrive-check-'));
let checkedScripts = 0;

function checkJavaScript(source, label) {
  const file = join(temp, `check-${checkedScripts}.js`);
  writeFileSync(file, source, 'utf8');
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`Syntax error in ${label}:\n${result.stderr || result.stdout}`);
    process.exitCode = 1;
  } else {
    checkedScripts += 1;
    console.log(`OK JavaScript: ${label}`);
  }
}

try {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  if (Buffer.byteLength(html, 'utf8') > 500_000) throw new Error('index.html is unexpectedly large; keep bulk map data in external assets.');
  const tags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (const [, attributes, body] of tags) {
    if (/\bsrc\s*=/.test(attributes) || !body.trim()) continue;
    const type = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1];
    if (type && !/(javascript|ecmascript|module)/i.test(type)) continue;
    checkJavaScript(body, 'index.html inline script');
  }
  checkJavaScript(readFileSync(join(root, 'js', 'world.js'), 'utf8'), 'js/world.js');
  checkJavaScript(readFileSync(join(root, 'js', 'main.js'), 'utf8'), 'js/main.js');
  checkJavaScript(readFileSync(join(root, 'sw.js'), 'utf8'), 'sw.js service worker');
  checkJavaScript(readFileSync(join(root, 'adventure.js'), 'utf8'), 'adventure.js');
  checkJavaScript(readFileSync(join(root, 'electron', 'main.cjs'), 'utf8'), 'electron/main.cjs');
  const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  if (packageJson.main !== 'electron/main.cjs') throw new Error('Desktop entry point is not configured in package.json');

  const territoryDir = join(root, 'data', 'territories');
  const manifests = readdirSync(territoryDir).filter(name => name.endsWith('.json'));
  if (manifests.length === 0) throw new Error('No territory manifest found');
  for (const name of manifests) {
    const manifest = JSON.parse(readFileSync(join(territoryDir, name), 'utf8'));
    const b = manifest.bounds;
    if (manifest.schemaVersion !== 1 || !manifest.id || !manifest.displayName ||
        !b || ![b.south, b.west, b.north, b.east].every(Number.isFinite) ||
        b.south >= b.north || b.west >= b.east ||
        !manifest.data?.roads || !manifest.data?.buildings) {
      throw new Error(`Invalid territory manifest: ${name}`);
    }
    console.log(`OK territory manifest: ${name}`);
  }
  if (process.exitCode) throw new Error('JavaScript syntax validation failed');
  console.log(`Validation passed: ${checkedScripts} JavaScript blocks, ${manifests.length} territory manifest(s).`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
