import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
await fs.rm(dist, { recursive: true, force: true });
await fs.cp(path.join(root, 'web'), dist, { recursive: true });
const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
await fs.writeFile(path.join(dist, 'version.json'), JSON.stringify({ version: pkg.version }) + '\n');
const hash = createHash('sha256');
const entries = await fs.readdir(dist, { recursive: true, withFileTypes: true });
const files = entries.filter(entry => entry.isFile()).map(entry =>
  path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')
).sort();
for (const file of files) {
  hash.update(file + '\0');
  hash.update(await fs.readFile(path.join(dist, file)));
}
const swPath = path.join(dist, 'sw.js');
const worker = await fs.readFile(swPath, 'utf8');
await fs.writeFile(swPath, worker.replace(/const CACHE = '[^']+';/, `const CACHE = 'tagasubaybay-${pkg.version}-${hash.digest('hex').slice(0, 12)}';`));
console.log(`Built TAGASUBAYBAY ${pkg.version}: self-contained web assets in dist/`);
