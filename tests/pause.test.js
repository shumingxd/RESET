const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
async function onPause(b, opts = {}) {
  const p = await openApp(b, { profile: ONBOARDED, now: NOW, ...opts });
  await p.click('#nav .tab:has-text("Pause")'); await p.waitForTimeout(1300);
  const c = await p.locator('#sphere').boundingBox();
  p.__c = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
  return p;
}
const page = p => p.evaluate(() => ui.page);
module.exports = [
  { name: 'one sentence, no helplines', fn: async b => {
    const p = await onPause(b);
    eq(await p.$$eval('#content .page p', x => x.length), 1, 'paragraphs');
    eq(await p.$eval('#content .page p', e => e.textContent.trim()), 'Double-tap the light to begin your 90 seconds.', 'sentence');
    eq(await p.evaluate(() => /6790|1767|1800/.test(document.querySelector('#content').textContent)), false, 'helplines on pause');
    await p.context().close();
  } },
  { name: 'sentence sits at the bottom, just above the tab bar', fn: async b => {
    const p = await onPause(b);
    const gap = await p.evaluate(() => document.querySelector('#nav').getBoundingClientRect().top - document.querySelector('.pause-cap').getBoundingClientRect().bottom);
    assert(gap >= 8 && gap <= 60, `gap above tab bar ${gap}`);
    await p.context().close();
  } },
  { name: 'dusk only while on Pause', fn: async b => {
    const p = await onPause(b);
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), true, 'dusk on pause');
    await p.click('#nav .tab:has-text("Today")'); await p.waitForTimeout(1300);
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), false, 'dusk on today');
    await p.context().close();
  } },
  { name: 'single tap does nothing', fn: async b => {
    const p = await onPause(b);
    await p.mouse.click(p.__c.x, p.__c.y); await p.waitForTimeout(600);
    eq(await page(p), 'mind', 'page');
    await p.context().close();
  } },
  { name: 'drags do not start', fn: async b => {
    const p = await onPause(b);
    for (let i = 0; i < 2; i++) { await p.mouse.move(p.__c.x, p.__c.y); await p.mouse.down(); await p.mouse.move(p.__c.x + 60, p.__c.y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(80); }
    await p.waitForTimeout(500);
    eq(await page(p), 'mind', 'page');
    await p.context().close();
  } },
  { name: 'double tap starts the routine', fn: async b => {
    const p = await onPause(b);
    await p.mouse.click(p.__c.x, p.__c.y); await p.waitForTimeout(120); await p.mouse.click(p.__c.x, p.__c.y);
    await p.waitForTimeout(800);
    eq(await p.evaluate(() => [ui.page, ui.step]), ['pause', 1], 'routine');
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), false, 'dusk off in routine');
    await p.context().close();
  } },
  { name: 'Enter starts the routine', fn: async b => {
    const p = await onPause(b);
    await p.focus('#sphere'); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    eq(await page(p), 'pause', 'page');
    await p.context().close();
  } },
  { name: 'sphere stops drawing when hidden', fn: async b => {
    const p = await onPause(b);
    const a = await p.evaluate(() => window.__sphereFrames); await p.waitForTimeout(400);
    assert((await p.evaluate(() => window.__sphereFrames)) > a + 5, 'not animating on pause');
    await p.click('#nav .tab:has-text("Today")'); await p.waitForTimeout(1300);
    const c = await p.evaluate(() => window.__sphereFrames); await p.waitForTimeout(500);
    eq(await p.evaluate(() => window.__sphereFrames), c, 'frames after leaving');
    await p.context().close();
  } },
  { name: 'reduced motion draws one still frame and still starts', fn: async b => {
    const p = await onPause(b, { reducedMotion: true });
    await p.waitForTimeout(1000);
    eq(await p.evaluate(() => window.__sphereFrames), 1, 'frames');
    await p.mouse.click(p.__c.x, p.__c.y); await p.waitForTimeout(120); await p.mouse.click(p.__c.x, p.__c.y); await p.waitForTimeout(300);
    eq(await page(p), 'pause', 'page');
    await p.context().close();
  } },
];
