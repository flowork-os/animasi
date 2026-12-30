#!/usr/bin/env node
/**
 * Monolith audit & line-budget ratchet guard (doc/goldenrules.md Bagian 0).
 * Scans non-test, non-generated source files under `src/` and `scripts/`.
 * - Soft cap: 150 lines | Hard ceiling: 250 lines | Monolith violation: >= 300 lines
 * - Usage:
 *   node scripts/audit-monoliths.mjs                 # report & verify against baseline
 *   node scripts/audit-monoliths.mjs --write-baseline # lock current sizes as ratchet ceiling
 *   node scripts/audit-monoliths.mjs --json           # print JSON summary
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = ['src', 'scripts'];
const BASELINE_PATH = path.join(ROOT, 'scripts', 'monolith-baseline.json');
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs']);
const HARD_CEILING = 250;
const MONOLITH_THRESHOLD = 300;
const HEAVY_THRESHOLD = 500;
const MEGA_THRESHOLD = 1000;

function isSkippedFile(relPath) {
  const name = path.basename(relPath);
  if (name.endsWith('.generated.ts') || name.endsWith('.generated.js')) return true;
  if (name.endsWith('.test.ts') || name.endsWith('.test.tsx') || name.endsWith('.test.mjs')) return true;
  if (name === 'monolith-baseline.json') return true;
  return false;
}

function collectFiles(dirAbs, out = []) {
  if (!fs.existsSync(dirAbs)) return out;
  for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const full = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      collectFiles(full, out);
      continue;
    }
    const ext = path.extname(entry.name);
    if (!CODE_EXTS.has(ext)) continue;
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    if (isSkippedFile(rel)) continue;
    const content = fs.readFileSync(full, 'utf8');
    const lines = content.length === 0 ? 0 : content.split(/\r?\n/).length;
    out.push({ path: rel, lines });
  }
  return out;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const files = SCAN_DIRS.flatMap((d) => collectFiles(path.join(ROOT, d)));
  files.sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path));

  const mega = files.filter((f) => f.lines >= MEGA_THRESHOLD);
  const heavy = files.filter((f) => f.lines >= HEAVY_THRESHOLD && f.lines < MEGA_THRESHOLD);
  const oversized = files.filter((f) => f.lines >= MONOLITH_THRESHOLD && f.lines < HEAVY_THRESHOLD);
  const monoliths = files.filter((f) => f.lines >= MONOLITH_THRESHOLD);
  const overHard = files.filter((f) => f.lines > HARD_CEILING);

  if (args.has('--write-baseline')) {
    const ceilings = Object.fromEntries(overHard.map((f) => [f.path, f.lines]));
    const payload = {
      updatedAt: new Date().toISOString(),
      hardCeiling: HARD_CEILING,
      monolithThreshold: MONOLITH_THRESHOLD,
      totalScanned: files.length,
      monolithCount: monoliths.length,
      ceilings,
    };
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`Baseline written: ${path.relative(ROOT, BASELINE_PATH)} (${monoliths.length} >=${MONOLITH_THRESHOLD}L, ${overHard.length} >${HARD_CEILING}L)`);
    return;
  }

  if (args.has('--json')) {
    console.log(JSON.stringify({
      totalScanned: files.length,
      megaCount: mega.length,
      heavyCount: heavy.length,
      oversizedCount: oversized.length,
      monolithCount: monoliths.length,
      overHardCeilingCount: overHard.length,
      top20: files.slice(0, 20),
    }, null, 2));
    return;
  }

  console.log(`Scanned ${files.length} files | >=1000: ${mega.length} | 500-999: ${heavy.length} | 300-499: ${oversized.length} | Total >=300: ${monoliths.length} | >${HARD_CEILING}: ${overHard.length}`);

  if (!fs.existsSync(BASELINE_PATH)) {
    console.log('No baseline found. Run with --write-baseline to lock the line-budget ratchet.');
    return;
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const ceilings = baseline.ceilings ?? {};
  const regressions = [];
  for (const f of overHard) {
    const allowed = ceilings[f.path];
    if (allowed === undefined) {
      regressions.push(`NEW VIOLATION: ${f.path} (${f.lines} lines > ${HARD_CEILING} ceiling)`);
    } else if (f.lines > allowed) {
      regressions.push(`GREW: ${f.path} (${allowed} -> ${f.lines} lines, +${f.lines - allowed})`);
    }
  }

  if (regressions.length > 0) {
    console.error('\nMonolith ratchet FAILED (doc/goldenrules.md Bagian 0):');
    for (const r of regressions) console.error(`  - ${r}`);
    process.exitCode = 1;
    return;
  }

  const shrunk = Object.entries(ceilings).filter(([p, max]) => {
    const cur = files.find((f) => f.path === p);
    return !cur || cur.lines < max;
  });
  console.log(`Ratchet OK (0 regressions). ${shrunk.length} legacy file(s) shrunk or removed since baseline.`);
}

main();
