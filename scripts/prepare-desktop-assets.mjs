import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(process.cwd(), 'data');
let compacted = 0;
let savedBytes = 0;

async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await visit(path);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const source = await readFile(path, 'utf8');
    const compact = JSON.stringify(JSON.parse(source));
    const before = Buffer.byteLength(source);
    const after = Buffer.byteLength(compact);
    if (after < before) {
      await writeFile(path, compact, 'utf8');
      compacted += 1;
      savedBytes += before - after;
      console.log(`Compacted ${path}: ${before} -> ${after} bytes`);
    }
  }
}

await visit(root);
console.log(`Desktop assets prepared: ${compacted} JSON file(s), ${savedBytes} bytes saved in the build workspace.`);
