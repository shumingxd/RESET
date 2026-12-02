const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00'; // a Wednesday
const profile = { ...ONBOARDED, coins: 62,
  logs: ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map(date => ({ date, level: 2 })),
  events: [{ id: 1, date: '2026-12-04', title: 'Midterm revision', stress: 5 }, { id: 2, date: '2026-12-07', title: 'Assignment', stress: 3 }, { id: 3, date: '2026-11-28', title: 'Old quiz', stress: 4 }] };
module.exports = [
  { name: 'stats show streak, care points, plans ahead', fn: async b => {
    const p = await openApp(b, { profile, now: NOW });
    eq(await p.$$eval('.stats .stat b', x => x.map(e => e.textContent.trim())), ['4', '62', '2'], 'stat values');
    eq(await p.$$eval('.stats .stat small', x => x.map(e => e.textContent.trim())), ['day streak', 'care points', 'plans ahead'], 'stat labels');
    await p.context().close();
  } },
  { name: 'week is Monday-first on a Wednesday', fn: async b => {
    const p = await openApp(b, { profile, now: NOW });
    const d = await p.evaluate(() => weekDays(TODAY));
    eq([d[0], d[6], d.length], ['2026-11-30', '2026-12-06', 7], 'week range');
    eq(await p.$$eval('.graph .col small', x => x.map(e => e.textContent)), ['M', 'T', 'W', 'T', 'F', 'S', 'S'], 'graph labels');
    await p.context().close();
  } },
  { name: 'week on a Sunday ends today', fn: async b => {
    const p = await openApp(b, { profile, now: '2026-12-06T21:00:00+08:00' });
    const d = await p.evaluate(() => weekDays(TODAY));
    eq([d[0], d[6]], ['2026-11-30', '2026-12-06'], 'week range');
    await p.context().close();
  } },
  { name: 'week on a Monday starts today', fn: async b => {
    const p = await openApp(b, { profile, now: '2026-12-07T09:00:00+08:00' });
    eq(await p.evaluate(() => weekDays(TODAY)[0]), '2026-12-07', 'week start');
    await p.context().close();
  } },
  { name: 'heavy day is coloured and named in the hint', fn: async b => {
    const p = await openApp(b, { profile, now: NOW });
    eq(await p.$$eval('.graph .col', x => x.map(e => e.classList.contains('hot'))), [false, false, false, false, true, false, false], 'hot columns');
    assert((await p.$eval('.week-hint', e => e.textContent)).includes('Friday'), 'hint names Friday');
    eq(await p.evaluate(() => weekHint(weekLoads(weekDays('2026-12-14')))), 'A lighter week. Keep your evenings calm.', 'empty week hint');
    await p.context().close();
  } },
  { name: 'check-in moods do not make a day busy', fn: async b => {
    const p = await openApp(b, { profile, now: NOW });
    eq(await p.$$eval('.graph .col', x => x.map(e => e.classList.contains('mid') || e.classList.contains('hot'))), [false, false, false, false, true, false, false], 'only deadline days coloured');
    await p.context().close();
  } },
  { name: 'goal line opens settings with goal focused', fn: async b => {
    const p = await openApp(b, { profile, now: NOW });
    await p.click('.goal'); await p.waitForTimeout(1300);
    eq(await p.evaluate(() => [ui.page, document.activeElement && document.activeElement.id]), ['settings', 'settingsGoal'], 'page and focus');
    await p.context().close();
  } },
];
