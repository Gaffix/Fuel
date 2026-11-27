import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const out = join(root, 'www');

const FILES = [
  'index.html',
  'styles.css',
  'polish.css',
  'app.js',
  'mobile.js',
  'logo.svg',
  'favicon.svg',
  'manifest.json',
  'sw.js',
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const file of FILES) {
  cpSync(join(root, file), join(out, file));
}

console.log(`Synced ${FILES.length} web assets into www/`);
