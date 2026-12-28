// Run the production service with a fake DOM and the counter queue, without network requests.
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/app/shared/services/analytics.service.ts', 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, experimentalDecorators: true
}});
const origin = 'https://learnword.online';
const location = new URL('/reset-password?code=secret&email=private', origin);
const scripts = [];
const context = {
  exports: {}, URL, location, window: { location },
  document: {
    title: 'Learn Word', referrer: 'https://www.google.com/search?q=private',
    createElement: () => ({}), head: { append: script => scripts.push(script) }
  },
  require: () => ({
    Injectable: () => () => {}, Inject: () => () => {}, isPlatformBrowser: () => true,
    environment: { production: true, yandexMetricaCounterId: 123 }
  })
};
vm.runInNewContext(outputText, context);
const analytics = new context.exports.AnalyticsService('browser');
analytics.hit(location.href);
assert.equal(scripts.length, 0);
location.href = origin + '/?utm_source=test&email=private#secret';
analytics.hit(location.href);
analytics.hit('/register?returnUrl=secret');
analytics.reachGoal('REGISTER_ACCEPTED');
const calls = context.window.ym.a;
assert.equal(scripts.length, 1);
assert.equal(calls.map(call => call[1]).join(','), 'init,hit,hit,reachGoal');
assert.equal(calls[0][2].defer, true);
assert.equal(calls[1][2], origin + '/?utm_source=test');
assert.equal(calls[1][3].referer, 'https://www.google.com/');
assert.equal(calls[2][3].referer, calls[1][2]);
assert.equal(calls[3][2], 'REGISTER_ACCEPTED');
assert.doesNotMatch(JSON.stringify(calls), /private|secret/);
console.log('Analytics queue checks passed');
