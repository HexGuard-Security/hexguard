import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runStage } from '../src/scripts/stage.ts';
import { startTeardown } from '../src/scripts/teardown.ts';

const HEROES = {
  'home page': startTeardown,
  // Draws one line that turns with the stage's yaw at one end and counts updates at the other.
  'inner page': (root, still) => {
    let updates = 0;
    runStage(root, still, {
      yaw: 0, pitch: 0.5, pitchMin: 0, pitchMax: 1, span: [100, 100],
      update() { updates++; },
      draw(s) { s.line(s.project(10, 0, 0), { x: updates, y: 0 }, ''); },
    });
  },
};

// Starts a hero against stubbed browser objects. Frames only run when the test calls step().
function mount(t, start, still = false) {
  let frames = [], timers = [], picture = [], draws = 0, intersect, visibility;
  const ctx = new Proxy({}, {
    get: (_, name) => (...args) => {
      if (name === 'clearRect') { draws++; picture = []; }
      picture.push([name, ...args]);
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
    window: { devicePixelRatio: 1, setTimeout: (fn) => timers.push(fn) },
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
    // Runs the timers set so far, such as the one that opens the home page device.
    runTimers() { for (const fn of timers.splice(0)) fn(); },
    // Runs the queued frames at a timestamp and returns how many of them drew.
    step(now = performance.now()) {
      const queued = frames, before = draws;
      frames = [];
      for (const fn of queued) fn(now);
      return draws - before;
    },
    queued: () => frames.length,
    draws: () => draws,
    // Everything the last frame drew, except colours.
    picture: () => JSON.stringify(picture),
  };
}

const STEP = 1000 / 60;
// Late enough that both heroes drift from the first frame, as if untouched for a while.
const START = performance.now() + 60_000;

// Starts a hero on screen and learns what it looks like after each update, by drawing one
// frame every 1/60 second. Then play() can tell how many updates a hero has had from its picture.
async function countUpdates(t, start, check) {
  const looks = [];
  const begin = (t) => {
    const hero = mount(t, start);
    hero.scroll(true);
    hero.runTimers();
    return hero;
  };
  await t.test('one update per frame at 60 frames per second', (t) => {
    const hero = begin(t);
    for (let i = 0; i < 100; i++) {
      assert.equal(hero.step(START + i * STEP), 1);
      looks.push(hero.picture());
    }
    assert.equal(new Set(looks).size, looks.length);
  });
  const play = (hero, now) => {
    assert.equal(hero.step(now), 1);
    const updates = looks.indexOf(hero.picture()) + 1;
    assert.ok(updates > 0, 'the picture matches a whole number of updates');
    return updates;
  };
  await check(begin, play);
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

  test(`${name} hero moves at the same speed on every display`, (t) => countUpdates(t, start, async (begin, play) => {
    for (const fps of [30, 60, 120]) {
      await t.test(`${fps} frames per second`, (t) => {
        const hero = begin(t);
        const first = play(hero, START);
        let updates;
        for (let i = 1; i <= fps; i++) updates = play(hero, START + (i * 1000) / fps);
        assert.ok(Math.abs(updates - first - 60) <= 1, `${updates - first} updates in one second`);
      });
    }
    await t.test('uneven frame times at 60 frames per second', (t) => {
      const hero = begin(t);
      for (let i = 0; i < 60; i++) assert.equal(play(hero, START + i * STEP + (i % 2 ? 2 : 0)), i + 1);
    });
  }));

  test(`${name} hero never replays a long pause`, (t) => countUpdates(t, start, async (begin, play) => {
    await t.test('a long frame catches up by a few updates only', (t) => {
      const hero = begin(t);
      const before = play(hero, START);
      const after = play(hero, START + 10_000);
      assert.ok(after - before <= 5, `${after - before} updates after a long frame`);
      assert.equal(play(hero, START + 10_000 + STEP), after + 1);
    });

    const pauses = {
      'off screen': [(hero) => hero.scroll(false), (hero) => hero.scroll(true)],
      'in a hidden tab': [(hero) => hero.setHidden(true), (hero) => hero.setHidden(false)],
    };
    for (const [where, [leave, comeBack]] of Object.entries(pauses)) {
      for (const ran of [true, false]) {
        await t.test(`${where}, ${ran ? 'loop stopped' : 'queued frame still waiting'}`, (t) => {
          const hero = begin(t);
          const before = play(hero, START);
          leave(hero);
          if (ran) assert.equal(hero.step(START + STEP), 0);
          comeBack(hero);
          assert.equal(play(hero, START + 10_000), before + 1);
          assert.equal(play(hero, START + 10_000 + STEP), before + 2);
        });
      }
    }
  }));
}
