const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const WEBVIEW_SRC = path.join(ROOT, 'src', 'ui', 'webview');
const OUT_DIR = path.join(ROOT, '.test-webview');

function findDomTests(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findDomTests(full));
    } else if (entry.name.endsWith('.dom.test.tsx')) {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  const tests = findDomTests(WEBVIEW_SRC);
  if (tests.length === 0) {
    console.error('No *.dom.test.tsx files found under src/ui/webview');
    process.exit(1);
  }

  try {
    fs.rmSync(OUT_DIR, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch {
    for (const name of fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR) : []) {
      fs.rmSync(path.join(OUT_DIR, name), { force: true, maxRetries: 3, retryDelay: 100 });
    }
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const entryPoints = {};
  for (const testPath of tests) {
    const rel = path.relative(WEBVIEW_SRC, testPath);
    const outName = rel.replace(/[\\/]/g, '__').replace(/\.dom\.test\.tsx$/, '.test');
    entryPoints[outName] = testPath;
  }

  await esbuild.build({
    entryPoints,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    outdir: OUT_DIR,
    logLevel: 'warning',
    sourcemap: 'inline',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    external: ['jsdom', 'node:test', 'node:assert', 'node:assert/strict', 'node:path', 'node:fs', 'node:vm', 'esbuild'],
    alias: {
      preact: path.join(ROOT, 'node_modules', 'preact'),
      'preact/hooks': path.join(ROOT, 'node_modules', 'preact', 'hooks'),
    },
  });

  const files = fs.readdirSync(OUT_DIR).filter((name) => name.endsWith('.test.js'));
  if (files.length === 0) {
    console.error('No bundled DOM test files found in .test-webview/');
    process.exit(1);
  }
  execFileSync(process.execPath, ['--test', '--test-concurrency=1', ...files.map((name) => path.join(OUT_DIR, name))], {
    cwd: OUT_DIR,
    stdio: 'inherit',
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});