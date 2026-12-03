// Shared test helpers: one static server for the app, and openApp() to load it with a given profile, clock and settings.
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const PORT = 8770;
const ROOT = path.resolve(__dirname, '..');
const URL = `http://localhost:${PORT}/`;
let server = null;

const ONBOARDED = { onboarded: true, name: 'Sam', reminders: true, gamblingStart: '22:00', gamblingEnd: '03:00' };

function ping() {
  return new Promise(res => http.get(URL, r => { r.resume(); res(true); }).on('error', () => res(false)));
}
async function startServer() {
  if (await ping()) return;
  server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await ping()); i++) await new Promise(r => setTimeout(r, 100));
}
function stopServer() { if (server) server.kill(); }

// Opens the app in a fresh context. Collects page errors on page.__errors.
async function openApp(browser, { profile, now, reducedMotion, colorScheme, offline, timezoneId = 'Asia/Singapore', viewport = { width: 390, height: 844 }, context } = {}) {
  await startServer();
  const ctx = context || await browser.newContext({ viewport, timezoneId, reducedMotion: reducedMotion ? 'reduce' : 'no-preference', colorScheme: colorScheme || 'light', acceptDownloads: true, serviceWorkers: offline ? 'allow' : 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  page.__errors = [];
  page.on('pageerror', e => page.__errors.push(e.message));
  page.on('dialog', d => d.accept());
  page.on('console', m => { if (m.type() === 'error') page.__errors.push(m.text()); });
  if (now) await page.clock.setFixedTime(new Date(now));
  if (profile) await page.addInitScript(p => { try { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem('reset-app-v1', p); sessionStorage.setItem('__seeded', '1'); } } catch (e) {} }, JSON.stringify(profile));
  await page.goto(URL);
  await page.waitForFunction(() => document.querySelector('#content') && document.querySelector('#content').children.length > 0);
  return page;
}

function assert(cond, msg) { if (!cond) throw new Error(msg); }
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${msg}: expected ${e}, got ${a}`);
}

module.exports = { openApp, startServer, stopServer, ONBOARDED, URL, assert, eq };
module.exports.SW_VERSION = require('fs').readFileSync(__dirname + '/../sw.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
