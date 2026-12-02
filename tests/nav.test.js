const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const tabText = p => p.$$eval('#nav .tab', b => b.map(x => x.textContent.trim()));
const activeTab = p => p.$eval('#nav .tab[aria-current="page"]', b => b.textContent.trim());
module.exports = [
  { name: 'four tabs with svg icons, no emoji', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    eq(await tabText(p), ['Today', 'Pause', 'Plan', 'Me'], 'tab labels');
    eq(await p.$$eval('#nav .tab', b => b.every(x => x.querySelector('svg'))), true, 'svg icons');
    eq(await p.$$eval('#nav .tab', b => b.some(x => /\p{Extended_Pictographic}/u.test(x.textContent))), false, 'emoji in tabs');
    await p.context().close();
  } },
  { name: 'sub-page highlights Me and back returns to Me', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => go('settings')); await p.waitForTimeout(1200);
    eq(await activeTab(p), 'Me', 'active tab on settings');
    await p.click('#content .back'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => ui.page), 'me', 'page after back');
    await p.context().close();
  } },
  { name: 'blob lands on active tab', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.click('#nav .tab:has-text("Plan")'); await p.waitForTimeout(1500);
    const [blob, tab] = await p.evaluate(() => { const n = document.querySelector('#nav').getBoundingClientRect(), bl = document.querySelector('#nav .blob').getBoundingClientRect(), t = document.querySelector('#nav .tab[aria-current="page"]').getBoundingClientRect(); return [[bl.left - n.left, bl.width], [t.left - n.left, t.width]]; });
    assert(Math.abs(blob[0] - tab[0]) <= 1 && Math.abs(blob[1] - tab[1]) <= 1, `blob ${blob} vs tab ${tab}`);
    eq(await activeTab(p), 'Plan', 'active tab');
    await p.context().close();
  } },
  { name: 'rapid taps settle on last', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    for (const t of ['Pause', 'Plan', 'Me']) { await p.click(`#nav .tab:has-text("${t}")`); await p.waitForTimeout(50); }
    await p.waitForTimeout(2000);
    eq(await p.evaluate(() => ui.page), 'me', 'final page');
    eq(await activeTab(p), 'Me', 'active tab');
    eq(p.__errors, [], 'page errors');
    await p.context().close();
  } },
  { name: 'reduced motion switches without animation', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW, reducedMotion: true });
    await p.click('#nav .tab:has-text("Plan")');
    eq(await p.evaluate(() => ui.page), 'planner', 'page');
    eq(await p.evaluate(() => document.querySelector('#nav .blob').getAnimations().length), 0, 'blob animations');
    await p.context().close();
  } },
];
