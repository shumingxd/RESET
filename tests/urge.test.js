const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T15:00:00+08:00';
const text = p => p.evaluate(() => document.body.innerText);
async function show(p, page, extra = '') { await p.evaluate(([pg, ex]) => { ui.page = pg; if (ex) eval(ex); render(); }, [page, extra]); await p.waitForTimeout(100); }
module.exports = [
  { name: 'onboarding asks which urge to pause', fn: async b => {
    const p = await openApp(b, { profile: { onboarded: false }, now: NOW });
    await p.evaluate(() => { ui.survey = 1; render(); }); await p.waitForTimeout(150);
    for (const l of ['Gambling', 'Impulse spending', 'Doomscrolling', 'Gaming binges', 'Something else']) assert((await text(p)).includes(l), 'missing option ' + l);
    await p.click('label:has-text("Doomscrolling")');
    await p.evaluate(() => collectSurvey());
    eq(await p.evaluate(() => ui.onboardValues.urge), 'scrolling', 'urge');
    await p.context().close();
  } },
  { name: 'own urge needs words and is kept', fn: async b => {
    const p = await openApp(b, { profile: { onboarded: false }, now: NOW });
    await p.evaluate(() => { ui.survey = 1; render(); }); await p.waitForTimeout(150);
    await p.click('label:has-text("Something else")'); await p.fill('#obUrgeOther', '  vaping ');
    await p.evaluate(() => collectSurvey());
    eq(await p.evaluate(() => [ui.onboardValues.urge, ui.onboardValues.urgeOther]), ['other', 'vaping'], 'own urge');
    await p.context().close();
  } },
  { name: 'wording follows the chosen urge', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, urge: 'scrolling' }, now: NOW });
    assert(!/\bbet\b/i.test(await text(p)), 'mentions the bet on Today');
    await show(p, 'pause', 'ui.step=3;ui.totalSeconds=60');
    assert((await text(p)).includes('instead of doomscrolling'), 'reflect heading');
    await show(p, 'me');
    assert((await text(p)).includes('Doomscroll-free'), 'streak label');
    await show(p, 'coping');
    const t = await text(p);
    assert(!t.includes('1800-6-668-668') && !/gambling/i.test(t), 'gambling support shown to a non-gambler');
    assert(t.includes('1767'), 'crisis line kept');
    await p.context().close();
  } },
  { name: 'own urge shows in the routine', fn: async b => {
    const p = await openApp(b, { profile: { ...ONBOARDED, urge: 'other', urgeOther: 'vaping' }, now: NOW });
    await show(p, 'pause', 'ui.step=3;ui.totalSeconds=60');
    assert((await text(p)).includes('instead of vaping'), 'own urge');
    await p.context().close();
  } },
  { name: 'existing users without a choice stay on gambling', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await show(p, 'me'); assert((await text(p)).includes('Gambling-free'), 'streak label');
    await show(p, 'coping'); assert((await text(p)).includes('1800-6-668-668'), 'NCPG for gamblers');
    await p.context().close();
  } },
  { name: 'urge can be changed in settings', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    await show(p, 'settings');
    await p.selectOption('#urgeField', 'spending'); await p.evaluate(() => saveSettings());
    eq(await p.evaluate(() => data.urge), 'spending', 'urge');
    await p.context().close();
  } },
  { name: 'backup restore cleans the urge', fn: async b => {
    const p = await openApp(b, { profile: ONBOARDED, now: NOW });
    eq(await p.evaluate(() => cleanData({ urge: 'nope' }).urge), 'gambling', 'bad urge');
    eq(await p.evaluate(() => cleanData({ urge: 'other', urgeOther: { x: 1 } }).urge), 'gambling', 'own urge without words');
    eq(await p.evaluate(() => cleanData({ urge: 'other', urgeOther: 'x'.repeat(90) }).urgeOther.length), 40, 'length');
    await p.context().close();
  } },
];
