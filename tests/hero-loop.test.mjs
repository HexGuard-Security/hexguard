import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runStage } from '../src/scripts/stage.ts';
import { startTeardown } from '../src/scripts/teardown.ts';

const HEROES = {
  'home page': startTeardown,
  'inner page': (root, still) => runStage(root, still, {
    yaw: 0, pitch: 0.5, pitchMin: 0, pitchMax: 1, span: [100, 100], draw() {},
  }),
};

// Starts a hero against stubbed browser objects. Frames only run when the test calls step().
function mount(t, start, still = false) {
  let frames = [], draws = 0, intersect, visibility;
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => {
      if (name === 'clearRect') draws++;
      if (name === 'measureText') return { width: args[0].length * 6 };
      if (name === 'createRadialGradient') return { addColorStop() {} };
    },
    set: () => true,
  });
  const canvas = {
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
    addEventListener() {},
  };
  const root = {
    querySelector: (selector) => (selector === 'canvas' ? canvas : null),
    classList: { add() {} },
  };
  const stubs = {
    window: { devicePixelRatio: 1, setTimeout() {} },
    document: {
      hidden: false,
      addEventListener: (type, fn) => { if (type === 'visibilitychange') visibility = fn; },
    },
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class {
      constructor(fn) { intersect = fn; }
      observe() {}
    },
    requestAnimationFrame: (fn) => frames.push(fn),
  };
  for (const [name, value] of Object.entries(stubs)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => (original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]));
  }

  start(root, still);
  return {
    scroll: (isIntersecting) => intersect([{ isIntersecting }]),
    setHidden: (hidden) => { stubs.document.hidden = hidden; visibility(new Event('visibilitychange')); },
    // Runs the queued frames and returns how many of them drew.
    step() {
      const queued = frames, before = draws;
      frames = [];
      for (const fn of queued) fn(performance.now());
      return draws - before;
    },
    queued: () => frames.length,
    draws: () => draws,
  };
}

for (const [name, start] of Object.entries(HEROES)) {
  test(`${name} hero stays stopped off screen after a tab switch, and starts on scrolling back`, (t) => {
    const hero = mount(t, start);
    hero.scroll(true);
    assert.equal(hero.step(), 1);

    hero.scroll(false);
    assert.equal(hero.step(), 0);
    hero.setHidden(true);
    hero.setHidden(false);
    assert.equal(hero.queued(), 0);

    hero.scroll(true);
    assert.equal(hero.step(), 1);
    assert.equal(hero.step(), 1);
  });

  test(`${name} hero pauses in a hidden tab and resumes on screen`, (t) => {
    const hero = mount(t, start);
    hero.scroll(true);
    hero.setHidden(true);
    assert.equal(hero.step(), 0);
    hero.scroll(true);
    assert.equal(hero.queued(), 0);

    hero.setHidden(false);
    assert.equal(hero.step(), 1);
    assert.equal(hero.step(), 1);
  });

  test(`${name} hero never queues more than one frame`, (t) => {
    const hero = mount(t, start);
    hero.scroll(true);
    // The tab hides and returns before the queued frame has run.
    hero.setHidden(true);
    hero.setHidden(false);
    hero.scroll(false);
    hero.scroll(true);
    assert.equal(hero.queued(), 1);
    assert.equal(hero.step(), 1);
    assert.equal(hero.queued(), 1);
  });

  test(`${name} hero draws a still frame and no loop for reduced motion`, (t) => {
    const hero = mount(t, start, true);
    assert.ok(hero.draws() > 0);
    assert.equal(hero.queued(), 0);
  });
}
