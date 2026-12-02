// Runs every tests/*.test.js (or the files given as arguments). Each exports [{name, fn: async (browser) => {}}].
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { stopServer } = require('./helpers');

(async () => {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort();
  const browser = await chromium.launch();
  let pass = 0, fail = 0;
  for (const f of files) {
    for (const t of require(path.resolve(__dirname, path.basename(f)))) {
      try { await t.fn(browser); pass++; console.log(`PASS ${path.basename(f)} › ${t.name}`); }
      catch (e) { fail++; console.log(`FAIL ${path.basename(f)} › ${t.name}\n     ${String(e.message).split('\n')[0]}`); }
    }
  }
  await browser.close(); stopServer();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
