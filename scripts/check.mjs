// Zero-dependency repo checks: run with `node scripts/check.mjs`
// Verifies the rules every tool in this repo must follow:
//   1. One self-contained HTML file (inline CSS + JS, no external resources)
//   2. No network APIs (fetch / XHR / WebSocket / sendBeacon ...)
//   3. Listed in index.html and present in tools/
//   4. Inline scripts parse as valid JavaScript
//   5. Under the 100 KB size budget, with required meta tags
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const toolsDir = join(root, 'tools');
const MAX_BYTES = 100 * 1024;

const problems = [];
const fail = (file, msg) => problems.push(`${file}: ${msg}`);
const read = (p) => readFileSync(p, 'utf8');

// ---- 1. index.html manifest ------------------------------------------------
const indexPath = join(root, 'index.html');
if (!existsSync(indexPath)) { console.error('index.html is missing'); process.exit(1); }
const indexHtml = read(indexPath);
const entries = [...indexHtml.matchAll(/\{id:'([^']+)',\s*file:'([^']+)',\s*name:'([^']+)'/g)].map((m) => ({ id: m[1], file: m[2], name: m[3] }));
if (entries.length === 0) fail('index.html', 'no TOOLS manifest entries found');

const listed = new Set(entries.map((e) => e.file));
if (listed.size !== entries.length) fail('index.html', 'duplicate file entries in TOOLS manifest');

for (const e of entries) {
  if (!existsSync(join(root, e.file))) fail('index.html', `manifest entry "${e.name}" points to missing file ${e.file}`);
}

const diskFiles = readdirSync(toolsDir).filter((f) => f.endsWith('.html')).sort();
for (const f of diskFiles) {
  if (!listed.has(`tools/${f}`)) fail(`tools/${f}`, 'not listed in the index.html TOOLS manifest');
}
for (const e of entries) {
  if (!diskFiles.includes(e.file.replace(/^tools\//, ''))) fail('index.html', `entry ${e.name} is not in tools/`);
}

// ---- 2. per-tool checks ----------------------------------------------------
const forbidden = [
  [/<script\b[^>]*\bsrc\s*=/i, 'external <script src>'],
  [/<link\b/i, '<link> element (external stylesheet / icon)'],
  [/<iframe\b/i, '<iframe> element'],
  [/@import\s/i, 'CSS @import'],
  [/\burl\s*\(\s*['"]?https?:/i, 'remote url() in CSS'],
  [/\bfetch\s*\(/i, 'fetch() call'],
  [/XMLHttpRequest/i, 'XMLHttpRequest usage'],
  [/new\s+WebSocket/i, 'WebSocket usage'],
  [/new\s+EventSource/i, 'EventSource usage'],
  [/sendBeacon/i, 'navigator.sendBeacon usage'],
  [/importScripts\s*\(/i, 'importScripts() usage'],
  [/<form\b[^>]*\baction\s*=\s*['"]?https?:/i, 'form posting to remote URL'],
];

let totalBytes = 0;
const rows = [];
for (const f of diskFiles) {
  const p = join(toolsDir, f);
  const html = read(p);
  const bytes = statSync(p).size;
  totalBytes += bytes;
  const before = problems.length;

  if (!/^<!doctype html>/i.test(html.trimStart())) fail(f, 'missing <!doctype html>');
  if (!/<html\b[^>]*\blang=/i.test(html)) fail(f, 'missing <html lang="…">');
  if (!/<meta\s+charset="utf-8">/i.test(html)) fail(f, 'missing <meta charset="utf-8">');
  if (!/<meta\s+name="viewport"/i.test(html)) fail(f, 'missing viewport meta');
  if (!/<meta\s+name="description"/i.test(html)) fail(f, 'missing meta description');
  if (!/<title>[^<]+<\/title>/i.test(html)) fail(f, 'missing <title>');
  if (bytes > MAX_BYTES) fail(f, `too large: ${(bytes / 1024).toFixed(1)} KB (limit ${MAX_BYTES / 1024} KB)`);

  for (const [re, label] of forbidden) {
    if (re.test(html)) fail(f, `contains ${label}`);
  }

  // inline scripts must parse
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  if (scripts.length === 0) fail(f, 'no inline <script> found');
  scripts.forEach((m, i) => {
    try { new Function(m[1]); }
    catch (e) { fail(f, `inline script #${i + 1} has a syntax error: ${e.message}`); }
  });

  // inline styles: make sure there is some CSS in the file
  if (!/<style\b[^>]*>[\s\S]+?<\/style>/i.test(html)) fail(f, 'no inline <style> block found');

  rows.push({ file: f, bytes, ok: problems.length === before });
}

// ---- 3. report -------------------------------------------------------------
for (const r of rows) {
  console.log(`${r.ok ? '✓' : '✗'} tools/${r.file.padEnd(28)} ${(r.bytes / 1024).toFixed(1).padStart(6)} KB`);
}
console.log('');
if (problems.length) {
  for (const p of problems) console.error('✗ ' + p);
  console.error(`\n${problems.length} problem(s) found.`);
  process.exit(1);
}
console.log(`All ${rows.length} tools passed the single-file rules.`);
console.log(`Total ${(totalBytes / 1024).toFixed(1)} KB · average ${(totalBytes / rows.length / 1024).toFixed(1)} KB per tool.`);