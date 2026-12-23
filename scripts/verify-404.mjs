import {readFile} from 'node:fs/promises';
import {JSDOM, VirtualConsole} from 'jsdom';
import assert from 'node:assert/strict';
const html=await readFile('dist/404.html','utf8');
assert.ok(html.includes('LAMP NOT FOUND'));
const messages=[];
const vc=new VirtualConsole();vc.on('jsdomError',e=>messages.push(e.message));
const dom=new JSDOM(html,{url:'https://test.github.io/mof-oracle/deep/missing/page',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(window){window.HTMLCanvasElement.prototype.getContext=()=>null}});
const tick=()=>new Promise(r=>setTimeout(r,25));
for(let tries=0;tries<40&&!dom.window.document.querySelector('.return-link');tries++)await tick();
const d=dom.window.document;
assert.equal(d.querySelectorAll('script[src]').length,0);
assert.equal(d.querySelectorAll('link[rel=stylesheet]').length,0);
assert.equal(d.querySelector('.return-link')?.getAttribute('href'),process.env.EXPECT_HOME||((process.env.MOF_PAGES_BASE_PATH||'').replace(/\/+$/,'')+'/'));
d.querySelector('.hidden-star').click();await tick();
async function type(command){
  const field=d.querySelector('#toy-command');assert.ok(field);
  const setter=Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set;
  setter.call(field,command);
  field.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
  await tick();return field;
}
async function enter(command){
  const field=await type(command);
  field.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,cancelable:true}));
  await tick();
  assert.equal(field.value,'', 'Enter must submit and clear the typed command');
}
await enter('cat scope.txt');
await enter('cat inventory.txt');
await enter('cat evidence.txt');
await type('cat report.txt');d.querySelector('.term-run').click();await tick();
assert.match(d.querySelector('.unlock').textContent,/Ethical hacker mof/);
assert.equal(d.querySelector('.hacker-specimen canvas').width,128);
assert.equal(d.querySelector('.hacker-specimen canvas').height,100);
const close=d.querySelector('.term-dots button');
assert.ok(close,'The first square must be an accessible close button');
assert.equal(close.getAttribute('aria-label'),'Close terminal');
close.click();await tick();
assert.ok(d.querySelector('.lost-card'));
assert.equal(d.activeElement,d.querySelector('.hidden-star'));
d.querySelector('.hidden-star').click();await tick();
assert.match(d.querySelector('.unlock').textContent,/Ethical hacker mof/);
const exitField=await type('exit');exitField.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));await tick();
assert.ok(d.querySelector('.lost-card'));
assert.equal(messages.length,0,messages.join('; '));
dom.window.close();
console.log('PASS built self-contained 404 at deep missing URL, Pages home link, and full Easter egg flow');
