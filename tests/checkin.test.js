const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const todayLogs = p => p.evaluate(() => data.logs.filter(l => l.date === TODAY).map(l => l.level));
const sheetOpen = p => p.evaluate(() => !!document.querySelector('.sheet.open'));
const tap = (p, word) => p.click(`.bub:has-text("${word}")`);
module.exports = [
  { name: 'bubble sizes step by 4px on one centre line', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW, reducedMotion: true });
    const r = await p.$$eval('.bub i', x => x.map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.width), b.top + b.height / 2]; }));
    eq(r.map(x => x[0]), [40, 44, 48, 52, 56], 'diameters');
    assert(Math.max(...r.map(x => x[1])) - Math.min(...r.map(x => x[1])) <= 1, 'centres not aligned');
    eq(await p.$$eval('.bub small', x => x.map(e => e.textContent)), ['Calm', 'Settled', 'Okay', 'Tense', 'Heavy'], 'labels');
    await p.context().close();
  } },
  { name: 'first check-in of the day opens the sheet', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await tap(p, 'Tense'); await p.waitForTimeout(900);
    eq(await sheetOpen(p), true, 'sheet open');
    eq(await todayLogs(p), [4], 'logs today');
    eq(await p.evaluate(() => [data.stress, data.lastSheetDate === TODAY]), [4, true], 'stress and lastSheetDate');
    await p.context().close();
  } },
  { name: 'second check-in is quiet', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await tap(p, 'Tense'); await p.waitForTimeout(900);
    await p.click('.sheet .sheet-close'); await p.waitForTimeout(900);
    await tap(p, 'Calm'); await p.waitForTimeout(900);
    eq(await sheetOpen(p), false, 'sheet stays closed');
    eq(await p.$eval('#checkinNote', e => e.textContent), 'Updated to calm', 'note');
    eq(await todayLogs(p), [1], 'one log, updated');
    await p.context().close();
  } },
  { name: 'next day opens the sheet again', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, lastSheetDate: '2026-12-01' }, now: NOW });
    await tap(p, 'Okay'); await p.waitForTimeout(900);
    eq(await sheetOpen(p), true, 'sheet open');
    await p.context().close();
  } },
  { name: 'heavy check-in offers the pause', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await tap(p, 'Heavy'); await p.waitForTimeout(900);
    eq(await p.$eval('.sheet .sheet-primary', e => e.textContent.trim()), 'Take 90 seconds', 'primary button');
    await p.click('.sheet .sheet-primary'); await p.waitForTimeout(1000);
    eq(await p.evaluate(() => ui.page), 'pause', 'routine started');
    await p.context().close();
  } },
  { name: 'small-action reward once a day', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, coins: 5 }, now: NOW });
    await p.evaluate(() => openCheckinSheet(5)); await p.waitForTimeout(900);
    await p.click('.sheet .small-action >> nth=0'); await p.click('.sheet .claim'); await p.waitForTimeout(900);
    await p.evaluate(() => openCheckinSheet(5)); await p.waitForTimeout(900);
    await p.click('.sheet .small-action >> nth=1');
    eq(await p.$$eval('.sheet .claim', x => x.length), 0, 'no second claim button');
    eq(await p.evaluate(() => data.coins), 15, 'coins after one claim');
    await p.context().close();
  } },
  { name: 'escape closes the sheet and returns focus', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await tap(p, 'Okay'); await p.waitForTimeout(900);
    await p.keyboard.press('Escape'); await p.waitForTimeout(900);
    eq(await sheetOpen(p), false, 'sheet closed');
    eq(await p.evaluate(() => document.activeElement.closest('.bub') !== null), true, 'focus back on bubble');
    await p.context().close();
  } },
];
