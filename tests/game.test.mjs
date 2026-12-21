import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessFamily, assessPhoto, controlsDefault, familyMark, smileAt, timerMs, visitors, walk, walkOrigin} from '../js/game.js';

test('each guest offers a reachable gold-band timing window', () => {
  const guests = visitors.slice(0, -1);
  assert.equal(visitors.length, 5);
  for (const [i, guest] of guests.entries()) {
    const samples = Array.from({length: 100}, (_, frame) => smileAt(frame * guest.period / 100, guest.period));
    assert.ok(samples.some(pose => Math.abs(pose - guest.beat) <= guest.band), guest.name);
    assert.ok(samples.every(pose => pose >= 0 && pose <= 1));
    if (i > 0) assert.ok(guest.period < guests[i - 1].period, guest.name);
  }
});

test('framing, styling, and timing independently affect the portrait rating', () => {
  const [pip, mira] = visitors;
  assert.deepEqual(assessPhoto(pip, {pan: 0, zoom: 70, prop: 'gift', light: 'amber'}, .8), {
    stars: 3, framing: true, styling: true, timing: true,
  });
  assert.deepEqual(assessPhoto(pip, {pan: 0, zoom: 70, prop: 'gift', light: 'amber'}, .34), {
    stars: 2, framing: true, styling: true, timing: false,
  });
  assert.deepEqual(assessPhoto(mira, controlsDefault, .34), {
    stars: 1, framing: false, styling: false, timing: false,
  });
  assert.equal(assessPhoto(mira, {pan: -55, zoom: 20, prop: 'snowman', light: 'moon'}, .62).stars, 3);
});

test('the ten-second family print requires standing by Dad and rewards centered amber framing', () => {
  assert.equal(timerMs, 10000);
  assert.deepEqual(assessFamily(walkOrigin, controlsDefault), {together: false, stars: 0});
  assert.deepEqual(assessFamily(familyMark, controlsDefault), {together: true, stars: 3});
  assert.deepEqual(assessFamily(familyMark, {...controlsDefault, light: 'moon', pan: 65}), {together: true, stars: 1});
  assert.deepEqual(assessFamily({x:familyMark.x + .43,z:familyMark.z}, controlsDefault), {together:false,stars:0});
});

test('steering has the same speed diagonally, stops at a drag target, and obeys walk bounds', () => {
  const a = walk(walkOrigin, -1, -1, .1);
  assert.ok(Math.abs(Math.hypot(a.x - walkOrigin.x, a.z - walkOrigin.z) - .21) < .0001);
  assert.deepEqual(walk({x:familyMark.x + .03,z:familyMark.z}, -.03, 0, .1), familyMark);
  assert.deepEqual(walk({x:-2.2,z:2.8}, -1, 1, 1), {x:-2.2,z:2.8});
});
