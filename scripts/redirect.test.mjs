import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const origin = 'https://leonid-korobkov.github.io';
const dest = 'https://dev.bykorro.ru';
const redirect = route => {
  let target;
  runInNewContext(script, { URL, location:{href: origin+route,replace: href => target=href} });
  return target;
};
for(const [input,output] of [
  ['/', '/'], ['/index.html','/'], ['/#work','/portfolio/'], ['/#about','/about/'], ['/#contact','/contacts/'],
  ['/?project=1','/project/skynora/'], ['/?project=32','/project/activebox/'],
  ['/?project=13&utm_source=telegram&utm_medium=share','/project/quiz-history/?utm_source=telegram&utm_medium=share'],
  ['/?project=999','/'], ['/?project=constructor&redirect=https://wrong.example','/'], ['/#__proto__','/'],
  ['/?utm_source=foo%2Fbar','/?utm_source=foo%2Fbar']
]) assert.equal(redirect(input),dest+output,input);
assert.ok(html.includes('<link rel="canonical" href="https://dev.bykorro.ru/">'));
assert.ok(html.includes('<noscript><meta http-equiv="refresh" content="0; url=https://dev.bykorro.ru/"></noscript>'));
assert.ok(html.includes('<a href="https://dev.bykorro.ru/">'));
for(let i=1;i<=32;i++) assert.match(redirect('/?project='+i), /^https:\/\/dev\.bykorro\.ru\/project\/[a-z\d-]+\/$/);
console.log('Legacy root, sections, all 32 projects, UTM, safe fallback and noscript passed.');
