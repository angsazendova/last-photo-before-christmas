import {createAudio} from './audio.js';
import {assessFamily, assessPhoto, atFamilyMark, controlsDefault, familyMark, smileAt, timerMs, visitors, walk, walkOrigin} from './game.js';
import {developPrint} from './film.js';
import {populateCredits} from './models.js';
import {createBooth} from './scene.js';

const byId = id => document.getElementById(id);
const ui = Object.fromEntries([
  'stage', 'scene', 'intro', 'start', 'finder', 'view-label', 'countdown', 'flash', 'webgl-error',
  'chapter', 'visitor-name', 'wish', 'frame-number', 'request-tags', 'standby', 'controls',
  'pan', 'pan-value', 'zoom', 'zoom-value', 'prop', 'light', 'timing', 'sweet-spot',
  'meter-needle', 'meter-hint', 'result', 'shutter', 'next', 'retry', 'prints',
  'gallery-progress', 'credits', 'credits-button', 'close-credits', 'model-credits',
  'model-note', 'mute', 'guest-bubble', 'family-marker', 'keeper-hint', 'end-card',
].map(id => [id, byId(id)]));

const audio = createAudio();
const shots = new Array(visitors.length).fill(null);
let booth, mode = 'intro', index = 0, stageStart = 0, until = 0, second = null, muted = false;
let arrivalStep = -1, walkingAt = 0, bubbleUntil = 0, keeper = {...walkOrigin};
let aim, pointer, footDistance = 0, footSide = 1;
const keys = new Set();
const directions = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
const settings = {...controlsDefault};
const active = () => visitors[index];
const labelButton = (button, label, key) => {
  button.textContent = label;
  if (key) {
    const hint = document.createElement('kbd');
    hint.textContent = key;
    hint.setAttribute('aria-hidden', 'true');
    button.append(hint);
  }
};

const displayPhoto = document.createElement('dialog');
displayPhoto.setAttribute('aria-label', 'Developed photograph');
const closePhoto = document.createElement('button');
closePhoto.type = 'button';
closePhoto.className = 'close';
closePhoto.textContent = '×';
closePhoto.setAttribute('aria-label', 'Close photograph');
closePhoto.addEventListener('click', () => displayPhoto.close());
const photoTitle = document.createElement('h2');
const photoLarge = document.createElement('img');
displayPhoto.append(closePhoto, photoTitle, photoLarge);
document.body.append(displayPhoto);

function stars(count) {
  return '★'.repeat(count) + '☆'.repeat(3 - count);
}

function buildGallery() {
  ui.prints.replaceChildren();
  shots.forEach((shot, i) => {
    const li = document.createElement('li');
    li.dataset.placeholder = `0${i + 1} · ${visitors[i].label.split(' · ')[1]}`;
    if (shot && !shot.done) {
      li.className = 'developing';
      li.dataset.placeholder = 'Developing…';
    }
    if (shot?.done) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'polaroid';
      button.setAttribute('aria-label', `View ${visitors[i].label}, ${shot.stars} out of 3 stars`);
      const img = document.createElement('img');
      img.alt = '';
      img.src = shot.url;
      const caption = document.createElement('span');
      caption.textContent = visitors[i].label;
      const rating = document.createElement('b');
      rating.textContent = stars(shot.stars);
      caption.append(rating);
      button.append(img, caption);
      button.addEventListener('click', () => {
        photoTitle.textContent = visitors[i].label;
        photoLarge.src = shot.url;
        photoLarge.alt = `Developed photo: ${visitors[i].label}`;
        displayPhoto.showModal();
      });
      li.append(button);
    }
    ui.prints.append(li);
  });
  ui['gallery-progress'].textContent = `${shots.filter(shot => shot?.done).length} / ${visitors.length} photographs`;
}

function showSummary(title, message, rating) {
  ui.result.replaceChildren();
  if (rating != null) {
    const starLine = document.createElement('strong');
    starLine.className = 'stars';
    starLine.textContent = stars(rating);
    starLine.setAttribute('aria-label', `${rating} out of 3 stars`);
    ui.result.append(starLine);
  }
  const first = document.createElement('p');
  first.textContent = title;
  ui.result.append(first);
  if (message) {
    const detail = document.createElement('p');
    detail.textContent = message;
    ui.result.append(detail);
  }
}

function syncSettings() {
  Object.assign(settings, {pan: +ui.pan.value, zoom: +ui.zoom.value, prop: ui.prop.value, light: ui.light.value});
  Object.assign(booth.selection, settings);
  ui['pan-value'].textContent = settings.pan < -20 ? 'Left' : settings.pan > 20 ? 'Right' : 'Center';
  ui['zoom-value'].textContent = settings.zoom < 35 ? 'Wide' : settings.zoom > 60 ? 'Portrait' : 'Normal';
}

function showMode() {
  const final = active().id === 'dad';
  ui.intro.hidden = mode !== 'intro';
  ui.standby.hidden = mode !== 'intro';
  ui.finder.hidden = mode === 'intro' || mode === 'end';
  ui.controls.hidden = mode !== 'compose' && mode !== 'arrival';
  ui.timing.hidden = final || mode === 'arrival';
  ui.countdown.hidden = mode !== 'timer';
  ui['keeper-hint'].hidden = mode !== 'timer';
  ui['family-marker'].hidden = mode !== 'timer';
  ui.stage.classList.toggle('steering', mode === 'timer');
  ui['end-card'].hidden = mode !== 'end';
  ui.result.hidden = !['developing', 'result', 'missed', 'end'].includes(mode);
  ui.shutter.hidden = mode !== 'compose' && mode !== 'arrival';
  ui.shutter.disabled = mode === 'arrival';
  ui.next.hidden = !['result', 'end'].includes(mode);
  ui.retry.hidden = mode !== 'missed' && (mode !== 'result' || final);
  ui['view-label'].textContent = mode === 'timer' ? '◉ SELF TIMER' : '◉ LIVE VIEW';
  labelButton(ui.shutter, mode === 'arrival' ? 'Guest approaching…' : final ? 'Set 10-second timer' : 'Take photo', mode === 'arrival' ? null : 'SPACE');
  labelButton(ui.next, mode === 'end' ? 'Play again' : final ? 'See the whole evening' : 'Next visitor');
  ui.retry.textContent = mode === 'missed' ? 'Reset timer' : 'Retake photo';
}

function say(text, duration = 3800) {
  ui['guest-bubble'].textContent = text;
  bubbleUntil = performance.now() + duration;
}

function showVisitor(i, reset = true) {
  index = i;
  mode = reset ? 'arrival' : 'compose';
  stageStart = performance.now();
  arrivalStep = -1;
  bubbleUntil = 0;
  keeper = {...walkOrigin};
  aim = pointer = undefined;
  keys.clear();
  const visitor = active();
  Object.assign(booth.selection, {
    visitor: visitor.id, preview: false, keeper: null, timer: false, moving: 0,
    entrance: reset ? 0 : 1, entranceSide: i % 2 ? -1 : 1, reaction: 0, glow: false,
  });
  if (reset) {
    for (const [key, value] of Object.entries(controlsDefault)) ui[key].value = value;
    syncSettings();
  }
  ui.chapter.textContent = visitor.id === 'dad' ? 'ONE LAST KNOCK' : 'A CHRISTMAS WISH';
  ui['visitor-name'].textContent = visitor.name;
  ui.wish.textContent = visitor.id === 'dad' ? visitor.wish : `“${visitor.wish}”`;
  ui['frame-number'].textContent = `0${i + 1} / 0${visitors.length}`;
  ui['request-tags'].replaceChildren(...visitor.tags.map(tag => {
    const chip = document.createElement('span');
    chip.textContent = tag;
    return chip;
  }));
  if (visitor.beat) {
    ui['sweet-spot'].style.left = `${100 * (visitor.beat - visitor.band)}%`;
    ui['sweet-spot'].style.width = `${200 * visitor.band}%`;
  }
  showMode();
  ui.stage.focus({preventScroll: true});
}

function flashShutter() {
  ui.flash.classList.remove('fire');
  ui.stage.classList.remove('snapshot');
  void ui.flash.offsetWidth;
  ui.flash.classList.add('fire');
  ui.stage.classList.add('snapshot');
  audio.sound('shutter');
}

function savePhoto(result) {
  const canvas = booth.capture();
  const i = index;
  const shot = {stars: result.stars, url: canvas.toDataURL('image/jpeg', .91), done: false};
  shots[i] = shot;
  buildGallery();
  flashShutter();
  mode = 'developing';
  showMode();
  const arrive = () => {
    shot.done = true;
    booth.setPrint(i, canvas);
    buildGallery();
    mode = 'result';
    showMode();
  };
  developPrint(shot.url, visitors[i].label, ui.stage, ui.prints.children[i]).then(arrive, arrive);
}

function normalPhoto() {
  const visitor = active();
  const smile = smileAt(performance.now() - stageStart, visitor.period);
  booth.selection.pose = smile;
  const result = assessPhoto(visitor, settings, smile);
  savePhoto(result);
  booth.selection.reaction = result.stars === 3 ? 1 : result.stars === 1 ? -1 : .46;
  booth.selection.reactionAt = performance.now() / 1000;
  say(result.stars === 3 ? 'That’s the one!' : result.stars === 2 ? 'Can I see it?' : 'Oh! Maybe one more?', 2450);
  const tips = [];
  if (!result.framing) tips.push('adjust the frame and lens');
  if (!result.styling) tips.push('match the requested styling');
  if (!result.timing) tips.push('catch the gold smile band');
  showSummary(visitor.thanks, tips.length ? `For a stronger print: ${tips.join(' · ')}.` : 'You got the frame, the warmth, and the smile.', result.stars);
}

function completeTimer() {
  const result = assessFamily(keeper, settings);
  booth.selection.timer = false;
  booth.selection.moving = 0;
  keys.clear();
  aim = pointer = undefined;
  if (result.together) {
    booth.selection.pose = .9;
    booth.selection.glow = true;
    booth.selection.keeper = familyMark;
    showSummary(active().thanks, 'Outside, the snow keeps falling. Inside, there’s a place for this one on the wall.', result.stars);
    savePhoto(result);
    booth.familyBurst();
    audio.sound('swell');
    say('There you are.', 2300);
  } else {
    flashShutter();
    showSummary('Dad holds the pose, then laughs.', '“We can take another.” Follow the gold mark with the arrow keys or drag on the snow.');
    mode = 'missed';
    say('There’s still time.');
    showMode();
  }
}

function timerTick(now) {
  const count = Math.ceil(Math.max(0, Math.min(timerMs, until - now)) / 1000);
  if (!count) {
    completeTimer();
    return;
  }
  if (count !== second) {
    second = count;
    audio.sound('timer', count);
  }
  const ready = atFamilyMark(keeper);
  const label = ready ? `${count} · Hold that pose` : `${count} · Get beside Dad`;
  if (ui.countdown.textContent !== label) ui.countdown.textContent = label;
  ui.countdown.classList.toggle('urgent', count <= 3);
  ui['family-marker'].classList.toggle('ready', ready);
}

function shutter() {
  if (mode === 'compose' && active().id !== 'dad') {
    normalPhoto();
  } else if (mode === 'compose') {
    mode = 'timer';
    walkingAt = performance.now();
    until = walkingAt + timerMs;
    second = null;
    keeper = {...walkOrigin};
    footDistance = 0;
    Object.assign(booth.selection, {keeper, timer: true});
    showMode();
    ui.stage.focus({preventScroll: true});
    timerTick(walkingAt);
  }
}

function showEnd() {
  mode = 'end';
  ui.chapter.textContent = 'CHRISTMAS MORNING';
  ui['visitor-name'].textContent = 'Five memories on the wall';
  ui.wish.textContent = '“Of all the nights to remember, I’m glad we get this one.”';
  ui['request-tags'].replaceChildren();
  const total = shots.reduce((sum, shot) => sum + (shot?.stars ?? 0), 0);
  showSummary(`${total} / ${visitors.length * 3} stars · Five memories kept.`, 'The booth is closed. Click a print below to take one more look.');
  audio.sound('bell');
  showMode();
}

function replay() {
  for (let i = 0; i < shots.length; i++) booth.setPrint(i, null);
  booth.clearFootprints();
  shots.fill(null);
  buildGallery();
  audio.sound('bell');
  showVisitor(0);
}

ui.start.addEventListener('click', () => {
  audio.start();
  audio.sound('bell');
  showVisitor(0);
});
ui.shutter.addEventListener('click', shutter);
ui.next.addEventListener('click', () => {
  if (mode === 'end') replay();
  else if (index === visitors.length - 1) showEnd();
  else {
    audio.sound('bell');
    showVisitor(index + 1);
  }
});
ui.retry.addEventListener('click', () => {
  if (mode === 'result') {
    shots[index] = null;
    booth.setPrint(index, null);
    buildGallery();
  }
  showVisitor(index, false);
});
for (const input of [ui.pan, ui.zoom, ui.prop, ui.light]) input.addEventListener('input', syncSettings);

function bump(input, delta) {
  input.value = Math.min(+input.max, Math.max(+input.min, +input.value + delta));
  syncSettings();
}
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
  if (mode === 'timer' && directions[event.key]) {
    event.preventDefault();
    keys.add(event.key);
    aim = undefined;
    return;
  }
  if (event.target.matches?.('select,input,button,textarea,a')) return;
  if (event.code === 'Space' && mode === 'compose') {
    event.preventDefault();
    if (!event.repeat) shutter();
  }
  if (mode !== 'compose' && mode !== 'arrival') return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    bump(ui.pan, event.key === 'ArrowLeft' ? -5 : 5);
  }
  if (['-', '+', '='].includes(event.key)) {
    event.preventDefault();
    bump(ui.zoom, event.key === '-' ? -5 : 5);
  }
});
window.addEventListener('keyup', event => keys.delete(event.key));
window.addEventListener('blur', () => { keys.clear(); });
function pointKeeper(event) {
  const point = booth.groundAt(event.clientX, event.clientY);
  if (point) aim = {x: Math.max(-2.2, Math.min(3.6, point.x)), z: Math.max(-.55, Math.min(2.8, point.z))};
}
ui.stage.addEventListener('pointerdown', event => {
  if (mode !== 'timer' || pointer !== undefined || event.button !== 0) return;
  pointer = event.pointerId;
  ui.stage.setPointerCapture(pointer);
  pointKeeper(event);
});
ui.stage.addEventListener('pointermove', event => {
  if (mode === 'timer' && pointer === event.pointerId) pointKeeper(event);
});
for (const key of ['pointerup','pointercancel','lostpointercapture']) {
  ui.stage.addEventListener(key, event => { if (event.pointerId === pointer) pointer = undefined; });
}

ui.mute.addEventListener('click', () => {
  muted = !muted;
  audio.setMuted(muted);
  ui.mute.textContent = muted ? 'Sound off' : 'Sound on';
  ui.mute.setAttribute('aria-pressed', String(muted));
});
populateCredits(ui['model-credits'], ui['model-note']);
ui['credits-button'].addEventListener('click', () => ui.credits.showModal());
ui['close-credits'].addEventListener('click', () => ui.credits.close());
buildGallery();

function enter(now) {
  const duration = active().id === 'dad' ? 2600 : 1940;
  const progress = Math.min(1, (now - stageStart) / duration);
  booth.selection.entrance = progress;
  const step = Math.floor(progress * 8);
  if (step !== arrivalStep && step < 8) {
    arrivalStep = step;
    audio.sound('footstep');
  }
  if (progress >= 1) {
    mode = 'compose';
    stageStart = now;
    showMode();
    say(active().hello);
  }
}

function steer(now) {
  const dt = Math.max(0, Math.min(.09, (now - walkingAt) / 1000));
  walkingAt = now;
  let dx = 0, dz = 0;
  for (const key of keys) {
    dx += directions[key][0];
    dz += directions[key][1];
  }
  if (aim && !keys.size) {
    dx = aim.x - keeper.x;
    dz = aim.z - keeper.z;
  }
  const next = walk(keeper, dx, dz, dt);
  const moved = Math.hypot(next.x - keeper.x, next.z - keeper.z);
  footDistance += moved;
  if (footDistance > .33) {
    footDistance = 0;
    footSide *= -1;
    booth.footprint(next.x, next.z, Math.atan2(next.x - keeper.x, next.z - keeper.z), footSide);
    audio.sound('footstep');
  }
  keeper = next;
  booth.selection.keeper = keeper;
  booth.selection.moving = moved > .002 ? 1 : 0;
  const mark = booth.project(familyMark.x, .025, familyMark.z);
  ui['family-marker'].style.left = `${100 * mark.x}%`;
  ui['family-marker'].style.top = `${100 * mark.y}%`;
  timerTick(now);
}

function update(now) {
  if (mode === 'arrival') enter(now);
  if (mode === 'compose' && active().period) {
    const visitor = active();
    const pose = smileAt(now - stageStart, visitor.period);
    booth.selection.pose = pose;
    ui['meter-needle'].style.left = `${pose * 100}%`;
    const ready = Math.abs(pose - visitor.beat) <= visitor.band;
    const hint = ready ? 'Now!' : 'Hit the gold band';
    if (ui['meter-hint'].textContent !== hint) ui['meter-hint'].textContent = hint;
  }
  if (mode === 'timer') steer(now);
  const at = mode !== 'end' && mode !== 'timer' && now < bubbleUntil ? booth.guestScreen() : null;
  ui['guest-bubble'].hidden = !at || at.x < 0 || at.x > 1 || at.y < 0 || at.y > 1;
  if (!ui['guest-bubble'].hidden) {
    ui['guest-bubble'].style.left = `${Math.max(20, Math.min(80, at.x * 100))}%`;
    ui['guest-bubble'].style.top = `${Math.max(20, at.y * 100)}%`;
  }
  requestAnimationFrame(update);
}

try {
  booth = createBooth(ui.scene);
  ui.start.disabled = false;
  requestAnimationFrame(update);
} catch {
  ui['webgl-error'].hidden = false;
}
