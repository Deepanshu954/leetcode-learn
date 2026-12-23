// Copies every line range the guide refers to out of the project into src/data/excerpts.json.
// Usage: REPO_DIR=/path/to/Leetcode_project npm run excerpts
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIXES } from '../src/data/fixes.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const repo = resolve(process.env.REPO_DIR ?? join(root, '../Leetcode_project'));
const FOLDER = { be: 'Day09/src/', fe: '09frontend/src/', file: '' };
const CALL = /\b(be|fe|file)\(\s*'([^']+)'\s*,\s*(\d+)(?:\s*,\s*(\d+))?\s*\)/g;

const refs = FIXES.flatMap((f) => f.edits);
for (const name of globSync('src/**/*.{ts,tsx}', { cwd: root })) {
  for (const [, kind, path, from, to] of readFileSync(join(root, name), 'utf8').matchAll(CALL)) {
    refs.push({ path: FOLDER[kind] + path, from: Number(from), to: Number(to ?? from) });
  }
}

const out = {};
for (const { path, from, to } of refs) {
  const lines = readFileSync(join(repo, path), 'utf8').split('\n');
  if (to < from || to > lines.length) throw new Error(`${path} has no lines ${from} to ${to}`);
  out[`${path}#${from}-${to}`] = lines.slice(from - 1, to).join('\n');
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
writeFileSync(join(root, 'src/data/excerpts.json'), `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.keys(sorted).length} excerpts from ${repo}`);
