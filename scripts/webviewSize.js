const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BASELINE_PATH = path.join(__dirname, 'webviewSizeBaseline.json');
const DIST_DIR = path.join(__dirname, '..', 'dist', 'webview');
const BUNDLES = ['tool', 'dashboard', 'sidebar'];
const BUDGET_BYTES = 10 * 1024;

function gzipSizeBytes(filePath) {
  return zlib.gzipSync(fs.readFileSync(filePath), { level: 9 }).length;
}

function readSizes() {
  const sizes = {};
  for (const name of BUNDLES) {
    const filePath = path.join(DIST_DIR, `${name}.js`);
    if (!fs.existsSync(filePath)) {
      console.error(`Missing bundle: ${filePath}`);
      process.exit(1);
    }
    sizes[name] = gzipSizeBytes(filePath);
  }
  return sizes;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

const writeBaseline = process.argv.includes('--write-baseline');

if (writeBaseline) {
  const sizes = readSizes();
  fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(sizes, null, 2)}\n`);
  console.log('Wrote baseline:', BASELINE_PATH);
  for (const name of BUNDLES) {
    console.log(`  ${name}.js gzip: ${formatKb(sizes[name])}`);
  }
  process.exit(0);
}

if (!fs.existsSync(BASELINE_PATH)) {
  console.error(`No baseline at ${BASELINE_PATH}. Run with --write-baseline after npm run build.`);
  process.exit(1);
}

const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
const current = readSizes();

let failed = false;
console.log('Webview bundle gzip sizes (level 9):');
console.log('Bundle      Baseline    Current     Delta     Limit');
for (const name of BUNDLES) {
  const base = baseline[name];
  const cur = current[name];
  const delta = cur - base;
  const limit = base + BUDGET_BYTES;
  const ok = cur <= limit;
  if (!ok) {
    failed = true;
  }
  const status = ok ? 'ok' : 'OVER';
  console.log(
    `${name.padEnd(11)} ${formatKb(base).padStart(10)} ${formatKb(cur).padStart(11)} ${formatKb(delta).padStart(10)} ${formatKb(limit).padStart(10)}  ${status}`,
  );
}

if (failed) {
  console.error(`One or more bundles exceed baseline + ${BUDGET_BYTES / 1024} KB gzip.`);
  process.exit(1);
}