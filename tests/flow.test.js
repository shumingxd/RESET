const fs = require('fs'), os = require('os'), path = require('path');
const { openApp, ONBOARDED, URL, assert, eq, SW_VERSION } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const EMOJI = /\p{Extended_Pictographic}/u;
const visibleText = (p, sel) => p.$$eval(sel, x => x.filter(e => e.offsetParent !== null).map(e => e.textContent).join(' '));
module.exports = [
  { name: 'fresh user: onboarding to a finished pause', fn: async b => {
    const p = await openApp(b, { now: NOW });
    eq(await p.evaluate(() => ui.page), 'onboarding', 'starts on onboarding');
    assert(!EMOJI.test(await visibleText(p, '#content h1, #content h2, #content .eyebrow, #content button')), 'emoji in onboarding');
    await p.fill('#obName', 'Ari'); await p.click('text=Continue'); await p.click('text=Continue'); await p.click('text=Finish setup');
    await p.waitForTimeout(1200);
    eq(await p.evaluate(() => ui.page), 'home', 'home after onboarding');
    await p.click('.bub:has-text("Okay")'); await p.waitForTimeout(900); await p.keyboard.press('Escape'); await p.waitForTimeout(900);
    await p.click('.take90'); await p.waitForTimeout(600);
    eq(await p.evaluate(() => [ui.page, ui.step]), ['pause', 1], 'routine step 1');
    await p.click('.reset-skip'); await p.waitForTimeout(400);
    assert(!EMOJI.test(await visibleText(p, '.reset-trigger-tile')), 'emoji on trigger tiles');
    await p.click('.reset-trigger-tile >> nth=0'); await p.waitForTimeout(400);
    await p.click('.reset-actions button >> nth=0'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => [ui.page, data.reflections.length]), ['complete', 1], 'completed');
    assert(!EMOJI.test(await visibleText(p, '#content')), 'emoji on completion');
    eq(p.__errors, [], 'page errors');
    await p.context().close();
  } },
  { name: 'backup round trip', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => go('settings')); await p.waitForTimeout(1200);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Download a backup")')]);
    const f = path.join(os.tmpdir(), 'reset-backup-test.json'); await dl.saveAs(f);
    await p.evaluate(() => { data.name = 'Changed'; save(); });
    await p.setInputFiles('#backupFile', f); await p.waitForTimeout(500);
    eq(await p.evaluate(() => data.name), 'Sam', 'name restored');
    await p.context().close();
  } },
  { name: 'delete all data returns to onboarding', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => go('settings')); await p.waitForTimeout(1200);
    await p.click('button:has-text("Delete all my RESET data")'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => [ui.page, data.onboarded]), ['onboarding', false], 'after delete');
    await p.context().close();
  } },
  { name: 'every page renders without errors', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, events: [{ id: 1, date: '2026-12-04', title: 'Midterm', stress: 5 }] }, now: NOW });
    for (const pg of ['home', 'mind', 'planner', 'me', 'pet', 'road', 'savings', 'money', 'settings', 'coping', 'resetHours', 'forecast', 'onboarding']) { await p.evaluate(x => go(x), pg); await p.waitForTimeout(250); }
    await p.evaluate(() => begin()); await p.waitForTimeout(300);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => nextStep()); await p.waitForTimeout(200); }
    eq(p.__errors, [], 'page errors');
    await p.context().close();
  } },
  { name: 'updated app works offline in Nunito', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW, offline: true });
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller);
    eq(await p.evaluate(async () => (await caches.keys())), [SW_VERSION], 'cache name');
    await p.context().setOffline(true);
    await p.reload(); await p.waitForFunction(() => document.querySelector('#content').children.length > 0);
    await p.evaluate(() => document.fonts.ready);
    eq(await p.evaluate(() => [ui.page, document.fonts.check('16px Nunito') && [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Nunito' && f.status === 'loaded')]), ['home', true], 'offline today in Nunito');
    await p.context().close();
  } },
];
