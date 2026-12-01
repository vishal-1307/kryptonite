import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as anim from '../visuals/anim.js';

// Minimal stand-in for an Element with the Web Animations API (Node has no DOM).
function fakeEl() {
  const calls = [];
  return {
    calls,
    animate(keyframes, opts) {
      const a = { keyframes, opts, finished: new Promise(() => {}), finishedCalled: false, finish() { this.finishedCalled = true; }, cancel() {} };
      calls.push(a);
      return a;
    },
  };
}

// The OS prefers-reduced-motion setting is the only switch (no in-app toggle). Node has no matchMedia,
// so the tests install a stand-in whose answer they control.
let osReduce = false;
globalThis.matchMedia = (q) => ({ media: q, matches: q.includes('prefers-reduced-motion') && osReduce, addEventListener() {} });
const setOS = (on) => { osReduce = on; };

test('motion is on by default; only the OS reduced-motion setting turns it down', () => {
  setOS(false);
  assert.equal(anim.reduced(), false, 'animations on by default');
  setOS(true);
  assert.equal(anim.reduced(), true);
  setOS(false);
  assert.equal(anim.reduced(), false);
  assert.equal('setMotionPreference' in anim, false, 'no manual motion toggle any more');
});

test('reduced motion: every animation is skipped, including a visual\'s entrance', () => {
  setOS(true);
  const el = fakeEl();
  assert.equal(anim.animate(el, [{ transform: 'translateX(40px)' }, { transform: 'none' }], { duration: 800, delay: 300 }), null, 'default: skipped, shown instantly');
  assert.equal(anim.animate(el, [{ opacity: 0 }, { opacity: 1 }], { reduce: 'none' }), null);
  assert.equal(anim.animate(el, [{ opacity: 0 }, { opacity: 1 }], { reduce: 'fade' }), null, 'even reduce: fade is instant');
  assert.equal(anim.stagger([el, el, el], [{ opacity: 0 }, { opacity: 1 }], { each: 200 }).filter(Boolean).length, 0, 'nested reveals never stack');
  assert.equal(anim.enter(el), null, 'enter() is instant too, so a step is final on the first frame');
  assert.equal(el.calls.length, 0, 'no WAAPI calls under reduced motion');
  anim.settle();
  setOS(false);
  const el2 = fakeEl();
  anim.setSpeed(2);
  anim.animate(el2, [{ transform: 'scale(.5)' }, { transform: 'none' }], { duration: 800, delay: 100 });
  assert.equal(el2.calls[0].opts.duration, 400, 'durations scale with playback speed');
  assert.equal(el2.calls[0].opts.delay, 50);
  anim.setSpeed(1);
  anim.settle();
  assert.equal(el2.calls[0].finishedCalled, true, 'settle() finishes running animations');
  assert.equal(anim.activeCount(), 0);
});

// Fake animation with real-looking timing, for the settle cap.
function timedAnim(delay, duration) {
  return { playbackRate: 1, currentTime: 0, effect: { getComputedTiming: () => ({ endTime: delay + duration }) }, finished: new Promise(() => {}), finish() {}, cancel() {} };
}
function timedEl(delay, duration) { return { animate: () => timedAnim(delay, duration) }; }

test('settle cap: a step longer than 1.0 s is sped up uniformly; shorter steps are untouched', () => {
  setOS(false); anim.setSpeed(1); anim.settle();
  assert.equal(anim.STEP_CAP, 1000);
  const a = anim.animate(timedEl(0, 400), [{}, {}]), b = anim.animate(timedEl(1100, 400), [{}, {}]); // ends at 1500 ms
  const r = anim.fitStep();
  assert.equal(r, 1.5);
  assert.equal(a.playbackRate, 1.5); assert.equal(b.playbackRate, 1.5, 'same factor for all keeps them in sync');
  anim.settle();
  const c = anim.animate(timedEl(200, 600), [{}, {}]); // ends at 800 ms
  assert.equal(anim.fitStep(), 1);
  assert.equal(c.playbackRate, 1);
  anim.settle();
  anim.setSpeed(2); // at 2× the cap is 500 ms
  const d = anim.animate(timedEl(0, 1000), [{}, {}]);
  assert.equal(anim.fitStep(), 2);
  assert.equal(d.playbackRate, 2);
  anim.settle(); anim.setSpeed(1);
  assert.equal(anim.fitStep(), 1, 'nothing running → nothing to do');
});
