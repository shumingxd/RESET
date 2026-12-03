const { openApp, ONBOARDED, assert, eq } = require('./helpers');
const NOW = '2026-12-02T20:00:00+08:00';
async function onBreath(b, opts = {}) {
  const p = await openApp(b, { profile: ONBOARDED, now: NOW, ...opts });
  await p.evaluate(() => begin()); await p.waitForTimeout(400);
  return p;
}
module.exports = [
  { name: 'the RESET routine is in dusk so the light can glow', fn: async b => {
    const p = await onBreath(b);
    eq(await p.evaluate(() => document.body.classList.contains('dusk')), true, 'dusk while breathing');
    await p.context().close();
  } },
  { name: 'breathing step uses the particle sphere, not the ring', fn: async b => {
    const p = await onBreath(b);
    eq(await p.locator('.reset-breath-ring').count(), 0, 'old ring');
    eq(await p.locator('#breathSphere').count(), 1, 'sphere canvas');
    eq((await p.textContent('#breathWord')).trim(), 'Breathe in', 'word');
    const a = await p.evaluate(() => window.__sphereFrames); await p.waitForTimeout(400);
    assert((await p.evaluate(() => window.__sphereFrames)) > a + 5, 'sphere not animating');
    await p.context().close();
  } },
  { name: 'breath curve: grows for 4s, shrinks for 4s, most vigorous while growing', fn: async b => {
    const p = await onBreath(b);
    const c = await p.evaluate(() => [0, 2000, 4000, 6000, 8000].map(ms => breathCurve(ms)));
    assert(c[2].scale > c[1].scale && c[1].scale > c[0].scale, 'inhale grows ' + JSON.stringify(c));
    assert(c[3].scale < c[2].scale && c[4].scale < c[3].scale, 'exhale shrinks');
    assert(Math.abs(c[4].scale - c[0].scale) < 1e-6, 'loops');
    assert(c[2].scale / c[0].scale >= 1.35, 'visible expansion');
    assert(c[1].vigor > c[3].vigor + 0.5, 'more vigorous while growing');
    await p.context().close();
  } },
  { name: 'double-tapping the breathing sphere does not restart the routine', fn: async b => {
    const p = await onBreath(b);
    await p.evaluate(() => { ui.seconds = 30; });
    const box = await p.locator('#breathSphere').boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await p.mouse.click(x, y); await p.waitForTimeout(120); await p.mouse.click(x, y); await p.waitForTimeout(300);
    assert((await p.evaluate(() => ui.seconds)) <= 30, 'restarted');
    await p.context().close();
  } },
  { name: 'sphere stops when breathing ends', fn: async b => {
    const p = await onBreath(b);
    await p.evaluate(() => nextStep()); await p.waitForTimeout(300);
    const a = await p.evaluate(() => window.__sphereFrames); await p.waitForTimeout(400);
    eq(await p.evaluate(() => window.__sphereFrames), a, 'frames after breathing');
    await p.context().close();
  } },
];
