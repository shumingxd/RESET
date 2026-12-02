const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const at = t => `2026-12-03T${t}:00+08:00`;
const state = p => p.evaluate(() => [document.body.classList.contains('dusk'), document.querySelector('#content').textContent.includes("It's late")]);
async function check(b, now, profile = ONBOARDED) { const p = await openApp(b, { profile, now }); const r = await state(p); await p.context().close(); return r; }
const week = { ...ONBOARDED, logs: ['2026-11-30', '2026-12-02', '2026-12-05'].map(date => ({ date, level: 3 })), reflections: [{ date: '2026-12-03', trigger: 'Boredom', action: 'Rest' }], events: [{ id: 1, date: '2026-12-04', title: 'Midterm', stress: 5 }] };
module.exports = [
  { name: 'late-night mode at 01:30', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: at('01:30') });
    eq(await state(p), [true, true], 'dusk and prompt');
    eq(await p.evaluate(() => document.querySelector('.take90').compareDocumentPosition(document.querySelector('.stats')) & Node.DOCUMENT_POSITION_FOLLOWING ? 'first' : 'later'), 'first', 'take 90 comes first');
    await p.click('#nav .tab:has-text("Plan")'); await p.waitForTimeout(1300);
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), true, 'dusk on other tabs');
    await p.context().close();
  } },
  { name: 'off at 03:00', fn: async b => eq(await check(b, at('03:00')), [false, false], 'state') },
  { name: 'off at 21:59', fn: async b => eq(await check(b, at('21:59')), [false, false], 'state') },
  { name: 'equal start and end is never late', fn: async b => eq(await check(b, at('22:30'), { ...ONBOARDED, gamblingStart: '22:00', gamblingEnd: '22:00' }), [false, false], 'state') },
  { name: 'reminders off disables late-night mode', fn: async b => eq(await check(b, at('01:30'), { ...ONBOARDED, reminders: false }), [false, false], 'state') },
  { name: 'Sunday look-back', fn: async b => {
    const p = await openApp(b, { profile: week, now: '2026-12-06T19:00:00+08:00' });
    const t = await p.$eval('.lookback', e => e.textContent);
    assert(t.includes('3 check-ins') && t.includes('1 pause') && t.includes('Friday'), t);
    await p.click('.lookback .dismiss'); await p.waitForTimeout(300);
    eq(await p.$$eval('.lookback', x => x.length), 0, 'dismissed');
    await p.reload(); await p.waitForTimeout(600);
    eq(await p.$$eval('.lookback', x => x.length), 0, 'stays dismissed');
    await p.context().close();
  } },
  { name: 'no look-back on Saturday', fn: async b => {
    const p = await openApp(b, { profile: week, now: '2026-12-05T19:00:00+08:00' });
    eq(await p.$$eval('.lookback', x => x.length), 0, 'card');
    eq(await p.evaluate(() => weekLookback(TODAY)), null, 'weekLookback');
    await p.context().close();
  } },
];
