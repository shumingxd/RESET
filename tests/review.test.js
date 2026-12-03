// Regression tests for the final whole-branch review findings.
const fs = require('fs'), os = require('os'), path = require('path');
const { openApp, ONBOARDED, URL, assert, eq, SW_VERSION } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const tabXY = async (p, name) => { const r = await p.locator(`#nav .tab:has-text("${name}")`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
module.exports = [
  { name: 'a second tab tap during a transition is not dropped', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.mouse.click(...await tabXY(p, 'Pause')); await p.waitForTimeout(300);
    await p.mouse.click(...await tabXY(p, 'Plan')); await p.waitForTimeout(1500);
    eq(await p.evaluate(() => ui.page), 'planner', 'page after quick second tap');
    await p.context().close();
  } },
  { name: 'mood labels stay readable after a pick', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, lastSheetDate: '2026-12-02' }, now: NOW });
    await p.click('.bub:has-text("Tense")'); await p.waitForTimeout(1000);
    eq(await p.$$eval('.bub', x => x.map(e => [getComputedStyle(e).opacity, getComputedStyle(e.querySelector('small')).opacity])), Array(5).fill(['1', '1']), 'label opacity');
    await p.context().close();
  } },
  { name: 'streak stat updates after checking in', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, logs: [{ date: '2026-12-01', level: 2 }] }, now: NOW });
    await p.click('.bub:has-text("Okay")'); await p.waitForTimeout(300);
    eq(await p.$eval('.stats .stat b', e => e.textContent), '2', 'streak stat');
    await p.context().close();
  } },
  { name: 'check-in sheet does not open on another tab', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.click('.bub:has-text("Tense")'); await p.mouse.click(...await tabXY(p, 'Plan'));
    await p.waitForTimeout(1500);
    eq(await p.evaluate(() => [ui.page, !!document.querySelector('.sheet')]), ['planner', false], 'no sheet on Plan');
    await p.context().close();
  } },
  { name: 'tab highlight survives a resize during the routine', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => begin()); await p.waitForTimeout(300);
    await p.setViewportSize({ width: 420, height: 800 }); await p.waitForTimeout(300);
    await p.evaluate(() => go('home')); await p.waitForTimeout(1500);
    assert((await p.$eval('#nav .blob', e => e.getBoundingClientRect().width)) > 40, 'blob width');
    await p.context().close();
  } },
  { name: 'late-night mode starts while the app is open', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: '2026-12-02T21:59:00+08:00' });
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), false, 'before');
    await p.clock.setFixedTime(new Date('2026-12-02T22:01:00+08:00'));
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(300);
    eq(await p.evaluate(() => [document.body.classList.contains('dusk'), document.querySelector('#content').textContent.includes("It's late")]), [true, true], 'after');
    await p.context().close();
  } },
  { name: 'a missing page is never cached as the app', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW, offline: true });
    await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.goto(URL + 'nope/'); await p.waitForTimeout(500);
    eq(await p.evaluate(async ([u, v]) => { const m = await (await caches.open(v)).match(u + 'index.html'); return m && m.status; }, [URL, SW_VERSION]), 200, 'cached app copy status');
    await p.context().close();
  } },
  { name: 'restored backups cannot inject through ids', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    const f = path.join(os.tmpdir(), 'reset-evil-backup.json');
    fs.writeFileSync(f, JSON.stringify({ app: 'RESET', version: 1, data: { ...ONBOARDED, events: [{ id: '1);window.__pwned=1;(', date: '2026-12-04', title: 'X', stress: '5"><b>' }], spending: [{ id: '2)//', date: '2026-12-01', amount: 3, note: 'n' }], wish: [{ id: 'x', title: 'W', cost: 10, saved: 0 }] } }));
    await p.evaluate(() => go('settings')); await p.waitForTimeout(1200);
    await p.setInputFiles('#backupFile', f); await p.waitForTimeout(500);
    eq(await p.evaluate(() => [...data.events.map(e => typeof e.id), ...data.spending.map(e => typeof e.id), ...data.wish.map(e => typeof e.id), data.events[0].stress]), ['number', 'number', 'number', 5], 'sanitised');
    await p.evaluate(() => go('planner')); await p.waitForTimeout(1200);
    await p.click('.coming .icon-btn'); await p.waitForTimeout(200);
    eq(await p.evaluate(() => window.__pwned || 0), 0, 'no injection');
    await p.context().close();
  } },
];
