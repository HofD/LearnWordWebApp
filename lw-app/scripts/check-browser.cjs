// Run against a local production container. Never forward traffic to production.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const pages = require('../src/app/pages.json');
const origin = 'https://learnword.online';
const base = 'http://127.0.0.1:' + Number(process.env.PORT || 8099);
const storage = 'learnword-ui-language';
const errors = [];
const topics = Object.keys(pages).filter(path => !['home','about'].includes(pages[path].topic));
async function run(browser) {
  for (const width of [360, 1440]) {
    const snapshots = {};
    for (const javaScriptEnabled of [false, true]) {
      const p = await browser.newPage({javaScriptEnabled, viewport:{width,height:900}});
      p.setDefaultTimeout(5000);
      p.on('pageerror', e => errors.push(e.message));
      p.on('console', m => { if (m.type() === 'error' && !m.text().includes('400 (Bad Request)')) errors.push(m.text()); });
      await p.route('**/*', async r => {
        const u = new URL(r.request().url());
        if (u.hostname === 'mc.yandex.ru') return r.fulfill({contentType:'application/javascript', body:''});
        assert.equal(u.origin, origin);
        if (u.pathname.startsWith('/api/')) return r.fulfill({json:{enabled:false}});
        return r.fulfill({response:await p.request.get(base+u.pathname+u.search,{maxRedirects:0})});
      });
      await p.addInitScript(key => localStorage.setItem(key, location.pathname.startsWith('/ru')||location.pathname==='/register'?'en':'ru'), storage);
      const ready = async path => {
        await p.waitForURL(origin + path);
        if (javaScriptEnabled) await p.waitForSelector('app-header');
        await p.waitForSelector('html[lang="'+pages[path].lang+'"] main h1');
      };
      const snapshot = () => p.evaluate(() => ({
        links:[...document.querySelectorAll('main a[href]')].map(a=>a.getAttribute('href')),
        body:document.querySelector('main').textContent.replace(/\s+/g,' ').trim(),
        head:[...document.head.querySelectorAll('title,meta[name=description],meta[name=robots],meta[property],meta[name^="twitter:"],link[rel=canonical],link[rel=alternate],script[type="application/ld+json"]')]
          .map(n=>n.outerHTML).sort()
      }));
      for (const [path,page] of Object.entries(pages)) {
        await p.goto(origin+path);
        await ready(path);
        const state = await snapshot();
        if (!javaScriptEnabled) snapshots[path] = state;
        else {
          assert.deepEqual(state,snapshots[path]);
          assert.notEqual(await p.evaluate(k=>localStorage.getItem(k),storage),page.lang);
        }
        assert.equal(await p.title(),page.title);
        assert.equal(await p.locator('h1').count(),1);
        assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),origin+path);
        const translated = ['home','about'].includes(page.topic);
        assert.equal(await p.locator('link[rel=alternate]').count(),translated ? 3 : 0);
        const ld = JSON.parse(await p.locator('script[type="application/ld+json"]').textContent());
        assert.equal(ld['@type'],page.topic==='home'?'EducationalApplication':page.topic==='about'?'AboutPage':'WebPage');
        assert.equal(ld.name,page.topic==='home'?'Learn Word':page.title);
        assert.equal(ld.description,page.description);
        if (!translated) {
          const en = p.locator('header a[hreflang=en]');
          assert.equal(await en.getAttribute('href'),'/');
          assert.match(await en.textContent(),/Home/);
          assert.ok(await p.locator('main a[href="/ru/"]').isVisible());
          assert.ok(topics.some(other => other !== path && state.links.includes(other)));
        }
        if (path === '/ru/') for (const topic of topics) assert.ok(state.links.includes(topic));
        for (const lang of translated ? ['en','ru','x-default'] : []) {
          const pair = Object.entries(pages).find(([,item])=>item.topic===page.topic && item.lang===(lang==='ru'?'ru':'en'));
          assert.equal(await p.locator('link[hreflang="'+lang+'"]').getAttribute('href'),origin+pair[0]);
        }
        for (const [name,value] of Object.entries({
          description:page.description,'og:title':page.title,'twitter:title':page.title,
          'og:description':page.description,'twitter:description':page.description,
          'og:url':origin+path,'og:locale':page.lang==='ru'?'ru_RU':'en_US',
          'twitter:card':'summary_large_image','og:image':origin+page.image,'twitter:image':origin+page.image
        })) {
          const attr=name.startsWith('og:')?'property':'name';
          assert.equal(await p.locator('meta['+attr+'="'+name+'"]').getAttribute('content'),value);
        }
        assert.equal(ld.url,origin+path);
        assert.equal(ld.inLanguage,page.lang);
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
        assert.ok(await p.locator('main a[href="/register"]').isVisible());
        if (path === '/ru/english-flashcards') {
          const cards = p.locator('main details');
          assert.equal(await cards.count(),4);
          for (const card of await cards.all()) {
            const answer = card.locator('p');
            assert.ok(await answer.isHidden());
            await card.locator('summary').press('Enter');
            await answer.waitFor({state:'visible'});
          }
          await p.evaluate(()=>window.scrollTo(0,0));
        }
        if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+page.contentKey+'-'+width+'-'+(javaScriptEnabled?'js':'static')+'.png',fullPage:true});
        console.log(width,javaScriptEnabled,path);
      }
      if (javaScriptEnabled) {
        for (const topic of topics) {
          await p.goto(origin+topic+'?utm_source=test&code=secret#private');
          await p.waitForSelector('app-header');
          assert.deepEqual(await snapshot(), snapshots[topic]);
          const related = topics.find(other => other !== topic && snapshots[topic].links.includes(other));
          await p.locator('main a[href="'+related+'"]').focus();
          await p.keyboard.press('Enter');
          await ready(related);
          assert.deepEqual(await snapshot(), snapshots[related]);
          await p.click('main a[href="/register"]');
          await p.waitForSelector('html[lang=ru] #email');
          const queue = await p.evaluate(()=>window.ym.a);
          assert.deepEqual(queue.filter(c=>c[1]==='hit').map(c=>c[2]),
            [origin+topic+'?utm_source=test', origin+related, origin+'/register']);
          assert.doesNotMatch(JSON.stringify(queue), /secret|private/);
          await p.goBack();
          await ready(related);
          assert.deepEqual(await snapshot(), snapshots[related]);
          await p.click('header a[hreflang=en]');
          await ready('/');
          assert.deepEqual(await snapshot(), snapshots['/']);
        }
        await p.goto(origin+'/ru/about?utm_source=test&code=secret');
        await p.waitForSelector('app-header');
        assert.deepEqual(await snapshot(),snapshots['/ru/about']);
        assert.deepEqual(await p.evaluate(()=>window.ym.a.filter(c=>c[1]==='hit').map(c=>c[2])),[origin+'/ru/about?utm_source=test']);
        await p.goto(origin+'/?utm_source=test&code=secret');
        await p.locator('header a[hreflang=ru]').focus();
        await p.keyboard.press('Enter');
        await ready('/ru/');
        assert.equal(await p.evaluate(k=>localStorage.getItem(k),storage),'ru');
        await p.click('main a[href="/ru/about"]');
        await ready('/ru/about');
        assert.deepEqual(await snapshot(),snapshots['/ru/about']);
        await p.click('main a[href="/register"]');
        await p.waitForSelector('html[lang=ru] #email');
        assert.equal(await p.locator('link[rel=canonical],link[rel=alternate],script[type="application/ld+json"],meta[property],meta[name^="twitter:"]').count(),0);
        await p.goBack();
        await ready('/ru/about');
        const calls = await p.evaluate(()=>window.ym.a);
        assert.deepEqual(calls.filter(c=>c[1]==='hit').map(c=>c[2]),['/?utm_source=test','/ru/','/ru/about','/register','/ru/about'].map(s=>origin+s));
        assert.doesNotMatch(JSON.stringify(calls),/secret/);
        await p.goForward();
        await p.reload();
        await p.waitForSelector('html[lang=ru] #email');
        await p.goto(origin+'/login');
        await p.goto(origin+'/register');
        await p.waitForSelector('html[lang=en] #email');
        if(width===360) await p.click('.navbar-toggler');
        await p.click('header a[href="/about"]');
        await ready('/about');
        assert.deepEqual(await snapshot(),snapshots['/about']);
        await p.goto(origin+'/collections');
        await p.waitForURL('**/login?**');
        await p.goto(origin+'/register');
        await p.route('**/api/account/register', r=>r.fulfill({status:400,json:{code:'invalid'}}));
        await p.fill('#email','test@example.invalid');
        for (const selector of ['#password','#confirmPassword']) await p.fill(selector,'Example!123');
        await p.click('button[type=submit]');
        await p.waitForSelector('main [role=alert]');
        assert.ok(!JSON.stringify(await p.evaluate(()=>window.ym.a)).includes('REGISTER_ACCEPTED'));
        for (const path of ['/reset-password','/confirm']) {
          await p.goto(origin+path+'?code=secret');
          await p.waitForSelector('app-header');
          if (path === '/confirm') {
            await p.waitForURL(origin+'/login');
            const queue=await p.evaluate(()=>window.ym.a);
            assert.deepEqual(queue.filter(c=>c[1]==='hit').map(c=>c[2]),[origin+'/login']);
            assert.doesNotMatch(JSON.stringify(queue),/secret/);
          } else assert.equal(await p.evaluate(()=>typeof window.ym),'undefined');
        }
        await p.addInitScript(()=>{
          for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw new Error('blocked')}});
        });
        await p.goto(origin+'/');
        await p.click('header a[hreflang=ru]');
        await ready('/ru/');
        await p.click('main a[href="/login"]');
        await p.waitForSelector('html[lang=ru] #email');
        await p.goto(origin+'/ru/');
        await ready('/ru/');
        await p.click('main a[href="/register"]');
        await p.waitForSelector('html[lang=ru] #email');
      }
      await p.close();
    }
  }
  assert.deepEqual(errors,[]);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try {await run(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e,errors);process.exitCode=1;});
