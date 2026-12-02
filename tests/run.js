// Runs every tests/*.test.js (or the files given as arguments). Each exports [{name, fn: async (browser) => {}}].
// Several files run in parallel child processes sharing one local server; a single file runs in this process.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const { startServer, stopServer } = require('./helpers');

async function runFile(f) {
  const browser = await chromium.launch();
  let pass = 0, fail = 0;
  for (const t of require(path.resolve(__dirname, path.basename(f)))) {
    try { await t.fn(browser); pass++; console.log(`PASS ${path.basename(f)} › ${t.name}`); }
    catch (e) { fail++; console.log(`FAIL ${path.basename(f)} › ${t.name}\n     ${String(e.message).split('\n')[0]}`); }
  }
  await browser.close();
  return { pass, fail };
}

function child(f) {
  return new Promise(res => {
    let out = '';
    const c = spawn(process.execPath, [__filename, '--child', f], { cwd: __dirname });
    c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
    c.on('close', () => { process.stdout.write(out); res({ pass: (out.match(/^PASS /gm) || []).length, fail: (out.match(/^FAIL /gm) || []).length + (out.includes('PASS') || out.includes('FAIL') ? 0 : 1) }); });
  });
}

(async () => {
  const args = process.argv.slice(2);
  if (args[0] === '--child') { const r = await runFile(args[1]); process.exit(r.fail ? 1 : 0); }
  const files = args.length ? args : fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort();
  await startServer();
  let pass = 0, fail = 0;
  if (files.length === 1) ({ pass, fail } = await runFile(files[0]));
  else {
    const queue = [...files];
    await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const r = await child(queue.shift()); pass += r.pass; fail += r.fail; } }));
  }
  stopServer();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
