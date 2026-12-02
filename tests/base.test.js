const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
module.exports = [
  { name: 'light tokens', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    eq(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(248, 244, 241)', 'body background');
    await p.context().close();
  } },
  { name: 'dark tokens', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW, colorScheme: 'dark' });
    eq(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(26, 22, 24)', 'body background');
    await p.context().close();
  } },
  { name: 'nunito self-hosted', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => document.fonts.ready);
    assert(await p.evaluate(() => document.fonts.check('16px Nunito') && [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Nunito' && f.status === 'loaded')), 'Nunito not loaded');
    assert(!(await p.evaluate(() => performance.getEntriesByType('resource').some(r => /fonts\.googleapis|gstatic/.test(r.name)))), 'still uses Google Fonts');
    await p.context().close();
  } },
  { name: 'upgrade keeps data', fn: async b => {
    const profile = { ...ONBOARDED, coins: 85, petXP: 140, owned: ['none', 'bow', 'hat'], equipped: 'hat', logs: [{ date: '2026-12-01', level: 2 }], events: [{ id: 1, date: '2026-12-04', title: 'Midterm', stress: 5 }], streakStart: '2026-11-20' };
    const p = await openApp(b, { profile, now: NOW });
    eq(p.__errors, [], 'page errors');
    eq(await p.evaluate(() => ui.page), 'home', 'start page');
    eq(await p.evaluate(() => data.coins), 85, 'coins');
    assert((await p.evaluate(() => JSON.parse(localStorage.getItem('reset-app-v1')).owned)).includes('hat'), 'owned lost');
    await p.context().close();
  } },
];
