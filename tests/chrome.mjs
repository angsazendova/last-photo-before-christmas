import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';

const url = process.argv[2] ?? 'http://localhost:8000/';
const profile = await mkdtemp(join(tmpdir(), 'northlight-chrome-'));
const chrome = spawn(process.env.CHROME_BIN ?? 'google-chrome', [
  '--headless=new', '--remote-debugging-port=0', '--window-size=1440,1120',
  '--disable-dev-shm-usage', '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  `--user-data-dir=${profile}`, 'about:blank',
], {stdio: ['ignore','ignore','pipe']});
const exited = new Promise(resolve => chrome.once('exit', resolve));
const errors = new Set();
const sockets = [];

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  sockets.push(ws);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, {once: true});
    ws.addEventListener('error', reject, {once: true});
  });
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', ({data}) => {
    const {id, method, params, result, error} = JSON.parse(data);
    if (id) {
      const request = pending.get(id);
      pending.delete(id);
      if (error) request?.reject(new Error(`${request.method}: ${error.message}${error.data ? ' (' + error.data + ')' : ''}`));
      else request?.resolve(result);
    } else if (method === 'Runtime.exceptionThrown') {
      errors.add(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    } else if (method === 'Runtime.consoleAPICalled' && params.type === 'error') {
      errors.add(params.args.map(arg => arg.value ?? arg.description).join(' '));
    } else if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      errors.add(`${params.entry.text} ${params.entry.url ?? ''}`.trim());
    }
  });
  return (method, params) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, {method, resolve, reject});
    ws.send(JSON.stringify({id, method, params}));
  });
}

async function eventually(fn, label, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const result = await fn();
    if (result) return result;
    await delay(70);
  }
  throw new Error(`Timed out: ${label}${errors.size ? ': ' + [...errors].join(' | ') : ''}`);
}

async function setup(cdp) {
  await Promise.all([cdp('Runtime.enable'), cdp('Log.enable'), cdp('Page.enable')]);
  const get = async expression => {
    const {result, exceptionDetails} = await cdp('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true, userGesture: true});
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const visible = selector => get(`!!document.querySelector(${JSON.stringify(selector)})?.getClientRects().length`);
  const waitFor = selector => eventually(() => visible(selector), selector);
  const point = async selector => {
    await waitFor(selector);
    return get(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({block:'nearest'}); const r=e.getBoundingClientRect(); return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2} })()`);
  };
  const click = async selector => {
    const pos = await point(selector);
    await cdp('Input.dispatchMouseEvent', {type:'mousePressed',button:'left',clickCount:1,...pos});
    await cdp('Input.dispatchMouseEvent', {type:'mouseReleased',button:'left',clickCount:1,...pos});
  };
  const press = async (key, code, windowsVirtualKeyCode) => {
    const event = {key, code, windowsVirtualKeyCode};
    await cdp('Input.dispatchKeyEvent', {type:'keyDown',...event});
    await cdp('Input.dispatchKeyEvent', {type:'keyUp',...event});
  };
  const set = (selector, value) => get(`(() => { const input=document.querySelector(${JSON.stringify(selector)}); input.value=${JSON.stringify(value)}; input.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  const screenshot = async name => {
    const {data} = await cdp('Page.captureScreenshot', {format:'png',fromSurface:true,captureBeyondViewport:false});
    const path = new URL(`../assets/proof/${name}.png`, import.meta.url);
    await writeFile(path, Buffer.from(data,'base64'));
    console.log(`Screenshot: ${path.pathname}`);
  };
  return {get,visible,waitFor,point,click,press,set,screenshot};
}

try {
  let stderr = '';
  chrome.stderr.on('data', chunk => { stderr += chunk; });
  const endpoint = await eventually(() => stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1], 'Chrome startup');
  const host = endpoint.replace('ws:', 'http:').split('/devtools')[0];
  const tabs = await fetch(host + '/json/list').then(r => r.json());
  const cdp = await connect(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  const ui = await setup(cdp);
  await cdp('Page.navigate', {url});
  await ui.waitFor('#start:enabled');
  await ui.waitFor('canvas');
  await eventually(() => ui.get(`['camera', 'lantern'].every(id => performance.getEntriesByName(
    new URL('./assets/models/' + id + '.glb', location.href).href
  ).some(entry => entry.responseStatus === 200))`), 'both Meshy GLBs loaded over HTTP');
  await ui.screenshot('title');
  await ui.click('#mute');
  assert.equal(await ui.get("document.querySelector('#mute').getAttribute('aria-pressed')"), 'true');
  await ui.click('#mute');
  await ui.click('#start');
  await ui.waitFor('#finder');
  await ui.press('ArrowLeft', 'ArrowLeft', 37);
  assert.equal(await ui.get("document.querySelector('#pan').value"), '-5');
  await ui.press('=', 'Equal', 187);
  assert.equal(await ui.get("document.querySelector('#zoom').value"), '50');
  await ui.set('#pan', '0');
  await ui.set('#zoom', '70');
  await ui.set('#prop', 'gift');
  await ui.waitFor('#shutter:enabled');
  await ui.waitFor('#guest-bubble');
  await ui.screenshot('gameplay');
  await ui.get(`new Promise((resolve, reject) => {
    const deadline = performance.now() + 4500;
    function check() {
      const pose = parseFloat(document.querySelector('#meter-needle').style.left);
      if (pose > 72 && pose < 86) { document.querySelector('#shutter').click(); resolve(true); }
      else if (performance.now() > deadline) reject(new Error('Pip gold window timeout'));
      else requestAnimationFrame(check);
    }
    requestAnimationFrame(check);
  })`);
  assert.equal(await ui.get("document.querySelector('.stars')?.getAttribute('aria-label')"), '3 out of 3 stars');
  await ui.waitFor('.ejected-print');
  await delay(620);
  await ui.screenshot('developing');
  await ui.click('#retry');
  assert.equal(await ui.get("document.querySelectorAll('.polaroid').length"), 0);
  await ui.press(' ', 'Space', 32);
  await ui.waitFor('.polaroid');
  assert.ok(await ui.get("document.querySelector('.polaroid img').naturalWidth > 0"));
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelector('#visitor-name').textContent"), 'Mira');
  await ui.set('#pan', '-55');
  await ui.set('#zoom', '20');
  await ui.set('#light', 'moon');
  await ui.click('#shutter:enabled');
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelector('#visitor-name').textContent"), 'Noel');
  await ui.set('#pan', '30');
  await ui.set('#light', 'rose');
  await ui.set('#prop', 'lantern');
  await ui.click('#shutter:enabled');
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelector('#visitor-name').textContent"), 'Tess');
  await ui.set('#prop', 'snowman');
  await ui.set('#light', 'moon');
  await ui.set('#pan', '25');
  await ui.set('#zoom', '70');
  await ui.click('#shutter:enabled');
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelector('#visitor-name').textContent"), 'Dad');
  await ui.click('#shutter:enabled');
  assert.match(await ui.get("document.querySelector('#countdown').textContent"), /^10 ·/);
  await ui.waitFor('#retry');
  assert.match(await ui.get("document.querySelector('#result').textContent"), /Dad holds the pose/);
  await ui.click('#retry');
  await ui.click('#shutter:enabled');
  const arrows = [{key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37}, {key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38}];
  for (const key of arrows) await cdp('Input.dispatchKeyEvent', {type:'keyDown',...key});
  await ui.waitFor('#family-marker.ready');
  for (const key of arrows) await cdp('Input.dispatchKeyEvent', {type:'keyUp',...key});
  await ui.screenshot('finale-timer');
  await ui.waitFor('#next');
  assert.equal(await ui.get("document.querySelector('.stars').getAttribute('aria-label')"), '3 out of 3 stars');
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelector('#gallery-progress').textContent"), '5 / 5 photographs');
  assert.match(await ui.get("document.querySelector('#result').textContent"), /Five memories kept/);
  assert.match(await ui.get("document.querySelector('#end-card h2').textContent"), /Merry Christmas, Dad/);
  await ui.get('window.scrollTo(0,0)');
  await delay(800);
  await ui.screenshot('finale-gallery');
  await ui.click('#prints li:last-child .polaroid');
  await ui.waitFor('dialog[open] img');
  assert.match(await ui.get("document.querySelector('dialog[open] h2').textContent"), /Dad & me/);
  await ui.press('Escape', 'Escape', 27);
  await ui.click('#credits-button');
  await ui.waitFor('#credits[open]');
  assert.match(await ui.get("document.querySelector('#model-credits').textContent"), /pending/);
  assert.deepEqual(await ui.get(`Array.from(document.querySelectorAll('#model-credits a[download]'), link =>
    [link.textContent, link.getAttribute('download')])`), [
    ['Vintage Studio Camera on Tripod', 'camera.glb'],
    ['Gilded Lotus Lantern', 'lantern.glb'],
  ]);
  assert.equal(await ui.get("document.querySelector('#model-note a[href*=\"creativecommons.org\"]').textContent"), 'CC BY 4.0');
  await ui.click('#close-credits');
  await ui.click('#next');
  assert.equal(await ui.get("document.querySelectorAll('.polaroid').length"), 0);
  console.log('Desktop: four guests, star scoring, developing prints, failed and successful keyboard-steered 10-second timer, five-print recap, credits, mute and replay OK');

  const mobileTab = await fetch(host + '/json/new?about:blank', {method: 'PUT'}).then(r => r.json());
  await cdp('Page.navigate', {url:'about:blank'});
  const mobileCdp = await connect(mobileTab.webSocketDebuggerUrl);
  const mobile = await setup(mobileCdp);
  await mobileCdp('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:1,mobile:true});
  await mobileCdp('Emulation.setTouchEmulationEnabled', {enabled:true});
  await mobileCdp('Page.navigate', {url});
  async function tap(selector) {
    const point = await mobile.point(selector);
    await mobileCdp('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[point]});
    await mobileCdp('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  }
  await tap('#start:enabled');
  await tap('#shutter:enabled');
  await mobile.waitFor('.polaroid');
  await tap('#next');
  for (let i = 0; i < 3; i++) {
    await tap('#shutter:enabled');
    await tap('#next');
  }
  await tap('#shutter:enabled');
  await mobile.waitFor('#family-marker');
  await mobile.get(`new Promise(resolve => {
    const marker = document.querySelector('#family-marker');
    let last;
    function settle() {
      const x = parseFloat(marker.style.left);
      if (Math.abs(x - last) < .02) resolve(true);
      else { last = x; requestAnimationFrame(settle); }
    }
    requestAnimationFrame(settle);
  })`);
  const drag = await mobile.get(`(() => {
    const stage = document.querySelector('#stage');
    stage.scrollIntoView({block:'center'});
    const r = stage.getBoundingClientRect(), marker = document.querySelector('#family-marker');
    return { start: {x:r.left+r.width*.86,y:r.top+r.height*.90},
      end: {x:r.left+r.width*parseFloat(marker.style.left)/100,y:r.top+r.height*parseFloat(marker.style.top)/100} };
  })()`);
  await mobileCdp('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[drag.start]});
  await mobileCdp('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[drag.end]});
  await mobileCdp('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  await mobile.waitFor('#family-marker.ready');
  await mobile.waitFor('#next');
  assert.equal(await mobile.get('document.documentElement.scrollWidth === window.innerWidth'), true);
  assert.equal(await mobile.get("document.querySelector('#gallery-progress').textContent"), '5 / 5 photographs');
  console.log('Mobile: touch shutter, real touch drag finale, all five photos, and no horizontal overflow OK');
  assert.deepEqual([...errors], []);
  console.log('Chrome console errors: 0');
} finally {
  sockets.forEach(ws => ws.close());
  chrome.kill();
  await exited;
  await rm(profile, {recursive:true,force:true,maxRetries:4,retryDelay:150});
}
