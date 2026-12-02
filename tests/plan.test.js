const fs = require('fs'), os = require('os'), path = require('path');
const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
const profile = { ...ONBOARDED, events: [{ id: 1, date: '2026-12-01', title: 'Yesterday quiz', stress: 3 }, { id: 2, date: '2026-12-03', title: 'Lab report', stress: 4 }] };
async function onPlan(b) { const p = await openApp(b, { profile, now: NOW }); await p.click('#nav .tab:has-text("Plan")'); await p.waitForTimeout(1300); return p; }
module.exports = [
  { name: 'week strip is Monday-first with today marked', fn: async b => {
    const p = await onPlan(b);
    eq(await p.$$eval('.strip .sday span', x => x.map(e => e.textContent)), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], 'strip days');
    eq(await p.$eval('.strip .sday.today b', e => e.textContent), '2', 'today');
    await p.context().close();
  } },
  { name: 'coming up hides past events', fn: async b => {
    const p = await onPlan(b);
    const t = await p.$eval('.coming', e => e.textContent);
    assert(t.includes('Lab report') && !t.includes('Yesterday quiz'), t);
    await p.context().close();
  } },
  { name: 'add a deadline', fn: async b => {
    const p = await onPlan(b);
    await p.fill('#eventTitle', 'Discrete maths quiz'); await p.fill('#eventDate', '2026-12-05');
    await p.click('button:has-text("Add deadline")'); await p.waitForTimeout(400);
    assert((await p.$eval('.coming', e => e.textContent)).includes('Discrete maths quiz'), 'not listed');
    eq(await p.evaluate(() => plansAhead()), 2, 'plans ahead');
    await p.context().close();
  } },
  { name: 'timetable import uses local dates', fn: async b => {
    const p = await onPlan(b);
    const f = path.join(os.tmpdir(), 'reset-plan-test.ics');
    fs.writeFileSync(f, 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:20261209T230000Z\r\nSUMMARY:Early lab\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261211\r\nSUMMARY:Essay\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n');
    await p.setInputFiles('#icsFile', f); await p.waitForTimeout(500);
    const ev = await p.evaluate(() => data.events.filter(e => e.title === 'Early lab' || e.title === 'Essay').map(e => e.date));
    eq(ev, ['2026-12-10', '2026-12-11'], 'imported dates');
    await p.context().close();
  } },
  { name: 'old forecast page lands on Plan', fn: async b => {
    const p = await onPlan(b);
    await p.evaluate(() => go('forecast')); await p.waitForTimeout(1200);
    eq(await p.$$eval('.strip', x => x.length), 1, 'one strip');
    eq(await p.$$eval('#content h1', x => x.length), 1, 'one heading');
    await p.context().close();
  } },
];
