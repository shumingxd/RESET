const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const profile = { ...ONBOARDED, coins: 62, petXP: 62, owned: ['none', 'hat'], equipped: 'hat', streakStart: '2026-11-20', wish: [{ id: 1, title: 'Supper with friends', cost: 120, saved: 45 }] };
async function onMe(b, extra = {}) { const p = await openApp(b, { profile: { ...profile, ...extra }, now: NOW }); await p.click('#nav .tab:has-text("Me")'); await p.waitForTimeout(1300); return p; }
const goWait = async (p, page) => { await p.evaluate(x => go(x), page); await p.waitForTimeout(1200); };
module.exports = [
  { name: 'Me lists the right rows', fn: async b => {
    const p = await onMe(b);
    eq(await p.$$eval('.me-rows .list-row .t b', x => x.map(e => e.textContent)), ['Gambling-free', 'Savings', 'Your journey', 'Support', 'Reset Hours', 'Settings'], 'rows');
    assert((await p.$eval('.me-rows', e => e.textContent)).includes('13 days'), 'gambling-free days');
    await p.context().close();
  } },
  { name: 'helplines live in Support', fn: async b => {
    const p = await onMe(b);
    await p.click('.list-row:has-text("Support")'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => ui.page), 'coping', 'page');
    const t = await p.$eval('#content', e => e.textContent);
    for (const n of ['6790 4462', '1800-6-668-668', '1767', '995']) assert(t.includes(n), 'missing ' + n);
    await p.context().close();
  } },
  { name: 'no outfit shop', fn: async b => {
    const p = await onMe(b);
    await goWait(p, 'pet');
    eq(await p.$$eval('#content button', x => x.filter(e => /Unlock|Wear|Equipped/.test(e.textContent)).length), 0, 'shop buttons');
    eq(await p.evaluate(() => typeof buy), 'undefined', 'buy()');
    await p.context().close();
  } },
  { name: 'equipped accessory still shows on Mochi', fn: async b => {
    const p = await onMe(b);
    assert((await p.$eval('.me-pet', e => e.textContent)).includes('🎩'), 'hat missing');
    await p.context().close();
  } },
  { name: 'back from a sub-page returns to Me', fn: async b => {
    const p = await onMe(b);
    await p.click('.list-row:has-text("Savings")'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => ui.page), 'savings', 'on savings');
    await p.click('#content .back'); await p.waitForTimeout(1200);
    eq(await p.evaluate(() => ui.page), 'me', 'back to me');
    await p.context().close();
  } },
  { name: 'no emoji headings on Me pages', fn: async b => {
    const p = await onMe(b);
    for (const pg of ['me', 'pet', 'savings', 'money', 'road', 'coping', 'settings', 'resetHours']) {
      await goWait(p, pg);
      const bad = await p.$$eval('#content h1, #content h2, #content h3, #content .eyebrow, #content .label', x => x.map(e => e.textContent).filter(t => /\p{Extended_Pictographic}/u.test(t)));
      eq(bad, [], 'emoji headings on ' + pg);
    }
    eq(p.__errors, [], 'page errors');
    await p.context().close();
  } },
];
