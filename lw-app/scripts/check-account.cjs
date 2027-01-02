// Build first. No requests leave Chromium. Use the production hostname solely
// to verify analytics suppression against the production bundle.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const path = require('node:path');
const origin = 'https://learnword.online';
const root = path.join(__dirname, '../dist/lw-app/browser');
const deadline = '2031-04-12T10:00:00Z';

async function verify(browser, width, language) {
  const page = await browser.newPage({viewport: {width, height: 740}, serviceWorkers: 'block'});
  page.setDefaultTimeout(5000);
  let errors = 0, hits = 0, deletes = 0;
  page.on('pageerror', () => errors++);
  await page.addInitScript(lang => localStorage.setItem('learnword-ui-language', lang), language);
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'mc.yandex.ru') {
      hits++;
      return route.fulfill({body: '', contentType: 'application/javascript'});
    }
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/api/account/deletion') {
      if (request.method() === 'POST') deletes++;
      return route.fulfill({json: {graceDays: 30, expiresAtUtc: deadline}});
    }
    if (url.pathname.startsWith('/api/account/restore')) return route.fulfill({json: {}});
    if (url.pathname === '/api/collections') return route.fulfill({json: {collections: []}});
    if (request.isNavigationRequest()) return route.fulfill({path: path.join(root, 'private.html')});
    if (/^\/(assets\/(bootstrap|brand)\/)?[\w.-]+\.(js|css|png)$/.test(url.pathname)) return route.fulfill({path: path.join(root, url.pathname)});
    return route.abort();
  });

  async function inspect(stage) {
    assert.equal(await page.evaluate(() => document.documentElement.lang), language);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.equal(await page.evaluate(() => typeof window.ym), 'undefined');
    if (process.env.CHECK_ACCOUNT_DIR) {
      // Only capture screens before credential entry or after inputs disappear.
      await page.screenshot({path: path.join(process.env.CHECK_ACCOUNT_DIR, language + width + stage + '.png'), fullPage:true});
    }
  }

  await page.goto(origin + '/login');
  await page.evaluate(() => sessionStorage.setItem('auth-token', 'fixture'));
  await page.goto(origin + '/collections');
  await page.waitForFunction(() => typeof window.ym === 'function');
  if (width < 992) await page.click('.navbar-toggler');
  await page.click('a[href="/profile"]');
  await page.waitForSelector('#openDeletion');
  assert.match(await page.locator('h1').innerText(), language === 'ru' ? /Настройки/ : /Account settings/);
  await inspect('settings');
  await page.click('#openDeletion');
  await page.waitForSelector('#deletePassword');
  await inspect('dialog');
  assert(await page.locator('dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth));
  await page.keyboard.press('Escape');
  assert.equal(deletes, 0);
  await page.click('#openDeletion');
  await page.fill('#deletePassword', 'fixture');
  await page.click('#confirmDeletion');
  await page.waitForSelector('#deletionScheduled');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('auth-token')), null);
  assert.equal(deletes, 1);
  await inspect('scheduled');
  await page.click('a[href="/login"]');
  await page.waitForSelector('#email');
  const before = hits;
  await page.click('a[href="/restore"]');
  await page.waitForSelector('#requestRestore');
  await inspect('request');
  await page.fill('#restoreEmail', 'fixture@example.invalid');
  await page.click('#requestRestore');
  await page.waitForSelector('#restoreSent');
  await page.goto(origin + '/restore#token=fixture');
  await page.waitForSelector('#confirmRestore');
  assert.equal(page.url(), origin + '/restore');
  await inspect('restore');
  await page.fill('#restoreEmail', 'fixture@example.invalid');
  await page.fill('#restorePassword', 'fixture');
  await page.click('#confirmRestore');
  await page.waitForSelector('#restored');
  assert.equal(hits, before);
  assert.equal(errors, 0);
  await page.close();
  console.log('PASS', language, width);
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM,
    args:['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND']});
  try {
    for (const width of [360, 1440]) for (const lang of ['ru', 'en']) await verify(browser, width, lang);
  } finally {await browser.close();}
})().catch(e => {console.error(e.name, e.stack.split('\n').filter(l => l.includes('check-account.cjs'))); process.exitCode = 1;});
