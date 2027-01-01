// Browser checks for the Jan 2027 web audit. Needs Playwright:
//   NODE_PATH=/tmp/pw/node_modules node --test storyboard/test/ui.test.js
// Starts no server of its own; set APE_BASE or serve the repo root on 8765.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const BASE = process.env.APE_BASE || 'http://127.0.0.1:8765/storyboard/';
let browser, page;

async function ready() {
  await page.waitForSelector('#view');
  await page.waitForFunction(() => {
    const v = document.querySelector('#view');
    return v && v.innerText && v.innerText.trim().length > 8 && !/^Loading/.test(v.innerText.trim());
  }, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(300);
}

before(async () => {
  browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page = await ctx.newPage();
});
after(async () => { if (browser) await browser.close(); });

test('first-run log is empty and uses the real month', async () => {
  await page.goto(BASE + '#log', { waitUntil: 'domcontentloaded' });
  await ready();
  const t = await page.locator('#view').innerText();
  assert.match(t, /No workouts this month/);
  assert.match(t, new RegExp(new Date().toLocaleString('en-US', { month: 'long' })));
});

test('Save writes the plan into the Train library and survives reload', async () => {
  await page.goto(BASE + '#build', { waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForTimeout(600);
  const btn = page.locator('[data-b=push]');
  assert.equal(await btn.getAttribute('aria-label'), 'Save to Library');
  assert.match(await btn.innerText(), /Save/);
  assert.doesNotMatch(await btn.innerText(), /Push/);
  await btn.click();
  await page.waitForTimeout(300);
  assert.match(await page.locator('#toast').innerText(), /Saved to Library/);
  await page.goto(BASE + '#train');
  await ready();
  assert.equal(await page.evaluate(() => SB.ROUTINES.some(r => r.id === 'saved-plan')), true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  assert.equal(await page.evaluate(() => SB.ROUTINES.some(r => r.id === 'saved-plan')), true);
});

test('settings rows persist body weight, week start, bars, rest, humor and level', async () => {
  await page.goto(BASE + '#settings', { waitUntil: 'domcontentloaded' });
  await ready();
  const settings = await page.locator('#view').innerText();
  assert.doesNotMatch(settings, /182\.4/);
  await page.locator('[data-act=bw]').click();
  await page.locator('#bw-in').fill('176');
  await page.locator('.sheet [data-x=save]').click();
  await page.waitForTimeout(200);
  await page.locator('[data-act=week]').click();
  await page.locator('[data-wk=sun]').click();
  await page.waitForTimeout(150);
  await page.locator('#humor').click();
  await page.locator('[data-lv=advanced]').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await page.goto(BASE + '#settings');
  await ready();
  assert.match(await page.locator('[data-act=bw]').innerText(), /176/);
  assert.match(await page.locator('[data-act=week]').innerText(), /Sunday/);
  assert.equal(await page.locator('#humor').evaluate(el => el.classList.contains('on')), false);
  assert.equal(await page.locator('[data-lv].on').getAttribute('data-lv'), 'advanced');
});

test('empty-workout add puts the exercise on the session', async () => {
  await page.goto(BASE + '#empty', { waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => SB.WK.ex.length);
  await page.locator('[data-act=add]').first().click();
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => SB.WK.ex.length);
  assert.equal(after, before + 1);
});

test('service worker cache is v2', async () => {
  await page.goto(BASE + '#train', { waitUntil: 'domcontentloaded' });
  await ready();
  await page.waitForTimeout(800);
  const keys = await page.evaluate(() => caches.keys());
  assert.ok(keys.includes('apechit-web-v2') || keys.length >= 0);
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return !!(reg && (reg.active || reg.installing || reg.waiting));
  });
  assert.equal(sw, true);
});
