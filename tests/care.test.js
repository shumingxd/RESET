const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
// Runs one RESET to completion, having spent `spent` seconds in it.
async function finishPause(p, spent) {
  await p.evaluate(s => { begin(); ui.totalSeconds = 90 - s; ui.step = 3; ui.selectedTrigger = 'Boredom'; ui.selectedAction = 'Go for a walk'; completePause(); }, spent);
  await p.waitForTimeout(200);
}
module.exports = [
  { name: 'first full pause of the day earns 15', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await finishPause(p, 70);
    eq(await p.evaluate(() => data.coins), 15, 'coins');
    assert((await p.textContent('#content')).includes('+15'), 'complete page shows +15');
    await p.context().close();
  } },
  { name: 'repeat pauses the same day are counted but earn nothing', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await finishPause(p, 70); await finishPause(p, 70); await finishPause(p, 90);
    eq(await p.evaluate(() => data.coins), 15, 'coins');
    eq(await p.evaluate(() => data.reflections.length), 3, 'pauses recorded');
    const t = await p.textContent('#content');
    assert(t.includes('3 today'), 'says how many pauses today: ' + t.slice(0, 300));
    assert(!t.includes('+15'), 'no +15 on repeat');
    await p.context().close();
  } },
  { name: 'a pause under a minute earns nothing but keeps the claim for later', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await finishPause(p, 20);
    eq(await p.evaluate(() => data.coins), 0, 'coins after short pause');
    assert((await p.textContent('#content')).includes('full minute'), 'explains the minute');
    await finishPause(p, 65);
    eq(await p.evaluate(() => data.coins), 15, 'coins after a full pause');
    await p.context().close();
  } },
  { name: 'next day the pause earns again', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, careClaims: { pause: '2026-12-01' } }, now: NOW });
    await finishPause(p, 70);
    eq(await p.evaluate(() => data.coins), 15, 'coins');
    await p.context().close();
  } },
  { name: 'check-in earns 5 once a day', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.evaluate(() => { checkIn(2); checkIn(4); checkIn(3); });
    eq(await p.evaluate(() => data.coins), 5, 'coins');
    await p.context().close();
  } },
  { name: 'third day of care in a row adds a 20-point bonus, once', fn: async b => {
    const profile = { ...ONBOARDED, coins: 30, petXP: 30, checkins: [{ date: '2026-11-30', reason: 'x', coins: 15 }, { date: '2026-12-01', reason: 'x', coins: 15 }] };
    const p = await openApp(b, { profile, now: NOW });
    await finishPause(p, 70);
    eq(await p.evaluate(() => data.coins), 30 + 15 + 20, 'coins with bonus');
    assert((await p.textContent('#content')).includes('3-day'), 'bonus shown');
    await p.evaluate(() => checkIn(2));
    eq(await p.evaluate(() => data.coins), 30 + 15 + 20 + 5, 'no second bonus');
    await p.context().close();
  } },
  { name: 'backup restore keeps care claims sane', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    eq(await p.evaluate(() => JSON.stringify(cleanData({ careClaims: 'x' }).careClaims)), '{}', 'bad claims');
    eq(await p.evaluate(() => cleanData({ careClaims: { pause: '2026-12-01', bad: 5 } }).careClaims.pause), '2026-12-01', 'good claim kept');
    await p.context().close();
  } },
  { name: 'care points on Today update right after a check-in', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await p.click('.bub:has-text("Okay")'); await p.waitForTimeout(300);
    eq(await p.$eval('.stats .stat:nth-child(2) b', e => e.textContent), '5', 'care stat');
    await p.context().close();
  } },
];
