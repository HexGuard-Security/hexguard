import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { startAssemble } from '../src/scripts/assemble.ts';
import { startGlitch } from '../src/scripts/glitch.ts';
import { startSignal } from '../src/scripts/signal.ts';
import { runStage } from '../src/scripts/stage.ts';
import { startTeardown } from '../src/scripts/teardown.ts';

const HEROES = {
  'home page': startTeardown,
  // Draws one line that turns with the stage's yaw at one end and counts updates at the other.
  // A tap moves the counting end a long way, so it shows in the picture.
  'inner page': (root, still) => {
    let updates = 0;
    runStage(root, still, {
      yaw: 0, pitch: 0.5, pitchMin: 0, pitchMax: 1, span: [100, 100],
      update() { updates++; },
      tap() { updates += 1000; },
      draw(s) { s.line(s.project(10, 0, 0), { x: updates, y: 0 }, ''); },
    });
  },
};

// Starts a hero against stubbed browser objects. Frames only run when the test calls step().
// The caption is the one the page is built with.
function mount(t, start, still = false, caption = '') {
  let frames = [], timers = [], picture = [], draws = 0, intersect, visibility;
  let clock = 0, lastTimer = 0; // timer time in milliseconds, moved on by wait(), and the last timer id
  const listeners = {}, label = { textContent: caption };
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
    addEventListener(type, fn) { (listeners[type] ??= []).push(fn); },
    setPointerCapture() {},
    style: {},
  };
  const root = {
    querySelector: (selector) => ({ canvas, '[data-coord]': label })[selector] ?? null,
    classList: { add() {} },
  };
  const stubs = {
    window: {
      devicePixelRatio: 1,
      setTimeout(fn, delay = 0) { timers.push({ id: ++lastTimer, fn, at: clock + delay }); return lastTimer; },
      clearTimeout(id) { timers = timers.filter((timer) => timer.id !== id); },
    },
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
    // Sends the canvas a pointer event, from the first finger or the main mouse button unless told otherwise.
    fire(type, clientX, clientY, options = {}) {
      const event = { clientX, clientY, isPrimary: true, button: 0, pointerId: 1, ...options };
      for (const fn of listeners[type] ?? []) fn(event);
    },
    // Runs the timers set so far, such as the one that opens the home page device, without waiting.
    runTimers() { for (const { fn } of timers.splice(0)) fn(); },
    // Lets this many milliseconds pass for the timers, and runs the ones that come due, in order.
    wait(ms) {
      const until = clock + ms;
      for (;;) {
        const next = timers.filter(({ at }) => at <= until).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        timers = timers.filter((timer) => timer !== next);
        clock = next.at;
        next.fn();
      }
      clock = until;
    },
    label: () => label.textContent,
    // The cursor the script sets on the canvas, if any. The stylesheet's is grab.
    cursor: () => canvas.style.cursor,
    listening: () => Object.keys(listeners),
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

// Plays a script of pointer events and frames on a new hero, with the time under the test's
// control, and returns everything the last frame drew. Scripts with the same number of frames
// draw the same picture if they leave the model turned the same way.
function handle(start, script) {
  const undo = [];
  let now = START;
  const time = mock.method(performance, 'now', () => now);
  try {
    const hero = mount({ after: (fn) => undo.push(fn) }, start);
    hero.scroll(true);
    hero.runTimers();
    script({
      fire: hero.fire,
      // Presses, then moves once by this many pixels. Every drag ends mid-canvas, where the
      // model does not lean towards the pointer.
      drag([dx, dy]) {
        hero.fire('pointerdown', 200 - dx, 200 - dy);
        hero.fire('pointermove', 200, 200);
      },
      press: () => hero.fire('pointerdown', 200, 200),
      release: (type = 'pointerup') => hero.fire(type, 200, 200),
      frames(count) {
        for (let i = 0; i < count; i++) assert.equal(hero.step(now += STEP), 1);
      },
    });
    return JSON.parse(hero.picture()).flat(Infinity);
  } finally {
    for (const fn of undo) fn();
    time.mock.restore();
  }
}

// Whether two pictures match, allowing for rounding.
const same = (a, b) => a.length === b.length
  && a.every((v, i) => (typeof v === 'number' ? Math.abs(v - b[i]) < 1e-6 : v === b[i]));

const FLICK = [40, 2];
// The drag that puts the model where a flick has spun it to after this many updates. The spin
// loses 5% of its sideways speed and 10% of its up and down speed at each one.
const spun = ([dx, dy], updates) => [
  dx * (1 + (1 - 0.95 ** updates) / 0.05),
  dy * (1 + (1 - 0.9 ** updates) / 0.1),
];

for (const [name, start] of Object.entries(HEROES)) {
  for (const type of ['pointerup', 'pointercancel']) {
    test(`${name} hero keeps spinning at full strength after a flick ends with ${type}`, () => {
      // Let go at once, and after 5 frames (83 ms).
      for (const wait of [0, 5]) {
        const flicked = handle(start, (hand) => {
          hand.drag(FLICK); hand.frames(wait); hand.release(type); hand.frames(60);
        });
        const expected = handle(start, (hand) => { hand.drag(spun(FLICK, 60)); hand.frames(wait + 60); });
        assert.ok(same(flicked, expected), `let go after ${wait} frames`);
      }
    });

    test(`${name} hero stays where it was put when a drag held still ends with ${type}`, () => {
      // Hold for 7 frames (117 ms), and for a second.
      for (const wait of [7, 60]) {
        const letGo = handle(start, (hand) => {
          hand.drag(FLICK); hand.frames(wait); hand.release(type); hand.frames(60);
        });
        const stillHeld = handle(start, (hand) => { hand.drag(FLICK); hand.frames(wait + 60); });
        assert.ok(same(letGo, stillHeld), `held for ${wait} frames`);
      }
    });

    test(`${name} hero stops when pressed while spinning, and the press ends with ${type}`, () => {
      const pressed = handle(start, (hand) => {
        hand.drag(FLICK); hand.release(); hand.frames(20);
        hand.press(); hand.release(type); hand.frames(60);
      });
      // The same press on a model already at rest in that position.
      const atRest = handle(start, (hand) => {
        hand.drag(spun(FLICK, 20)); hand.frames(20); hand.release();
        hand.press(); hand.release(type); hand.frames(60);
      });
      assert.ok(same(pressed, atRest));
    });
  }

  test(`${name} hero still takes a press and release as a tap, but not a cancelled press`, () => {
    const press = (type) => handle(start, (hand) => { hand.press(); hand.release(type); hand.frames(60); });
    const untouched = handle(start, (hand) => hand.frames(60));
    assert.ok(!same(press('pointerup'), untouched));
    assert.ok(same(press('pointercancel'), untouched));
  });

  const IGNORED = {
    'the right button': { button: 2 },
    'the middle button': { button: 1 },
    'a pointer that is not the primary one': { isPrimary: false, pointerId: 2 },
  };
  for (const [what, options] of Object.entries(IGNORED)) {
    test(`${name} hero ignores a press with ${what}`, () => {
      // Long enough to show if the press put off the slow drift, which starts after 2.5 seconds.
      const untouched = handle(start, (hand) => hand.frames(180));
      for (const type of ['pointerup', 'pointercancel']) {
        for (const [dx, dy] of [[0, 0], FLICK]) {
          const pressed = handle(start, (hand) => {
            hand.frames(60);
            hand.fire('pointerdown', 200 - dx, 200 - dy, options);
            hand.fire('pointermove', 200, 200, options);
            hand.fire(type, 200, 200, options);
            hand.frames(120);
          });
          assert.ok(same(pressed, untouched), `moved by ${dx}, ${dy}, then ${type}`);
        }
      }

      // A release that never arrives leaves nothing stuck to the pointer.
      const swallowed = handle(start, (hand) => {
        hand.fire('pointerdown', 160, 198, options);
        hand.fire('pointermove', 200, 200, options);
        hand.frames(180);
      });
      assert.ok(same(swallowed, untouched), 'no release');
    });
  }

  // The second one is primary too, as a mouse or pen is when it joins a finger.
  for (const isPrimary of [false, true]) {
    const second = { isPrimary, pointerId: 2 };
    const which = isPrimary ? 'second primary pointer' : 'second finger';

    for (const type of ['pointerup', 'pointercancel']) {
      test(`${name} hero ignores a ${which} during a drag, ending with ${type}`, () => {
        const drag = (join) => handle(start, (hand) => {
          hand.fire('pointerdown', 100, 200);
          hand.fire('pointermove', 130, 200); // off centre, so the model leans
          if (join) hand.fire('pointerdown', 300, 260, second);
          hand.frames(5);
          if (join) hand.fire('pointermove', 340, 220, second);
          hand.frames(5);
          if (join) {
            hand.fire(type, 340, 220, second);
            hand.fire('pointerleave', 340, 220, second);
          }
          hand.frames(5);
          hand.fire('pointermove', 160, 201);
          hand.fire('pointermove', 200, 202);
          hand.release();
          hand.frames(60);
        });
        assert.ok(same(drag(true), drag(false)));
      });

      test(`${name} hero leaves the tap to the first pointer when a ${which} ends with ${type}`, () => {
        const press = (join, letGo) => handle(start, (hand) => {
          hand.press();
          if (join) {
            hand.fire('pointerdown', 300, 260, second);
            hand.fire(type, 300, 260, second);
          }
          hand.frames(30);
          if (letGo) hand.release();
          hand.frames(60);
        });
        assert.ok(same(press(true, false), press(false, false)), 'no tap while the first is down');
        assert.ok(same(press(true, true), press(false, true)), 'a tap when the first lifts');
        assert.ok(!same(press(true, true), press(true, false)));
      });
    }
  }

  test(`${name} hero still drags and taps after an ignored press`, () => {
    const play = (ignored, act) => handle(start, (hand) => {
      if (ignored) {
        hand.fire('pointerdown', 200, 200, { button: 2 });
        hand.fire('pointerup', 200, 200, { button: 2 });
      }
      act(hand);
      hand.frames(60);
    });
    const untouched = play(false, () => {});
    const acts = {
      drag: (hand) => { hand.drag(FLICK); hand.release(); },
      tap: (hand) => { hand.press(); hand.release(); },
    };
    for (const [what, act] of Object.entries(acts)) {
      assert.ok(!same(play(true, act), untouched), `a ${what} works`);
      assert.ok(same(play(true, act), play(false, act)), `a ${what} is the same as ever`);
    }
  });
}

const OPEN = 'TEARDOWN · DRAG TO ROTATE · TAP TO CLOSE';
const CLOSED = 'TEARDOWN · TAP TO OPEN';

// Starts the home page device and lets it open, as it does on page load.
function openDevice(t) {
  const hero = mount(t, startTeardown);
  assert.equal(hero.label(), CLOSED);
  hero.wait(650);
  assert.equal(hero.label(), OPEN);
  const tap = () => { hero.fire('pointerdown', 200, 200); hero.fire('pointerup', 200, 200); };
  return { ...hero, tap };
}

test('home page device reopens 1.8 seconds after a tap closes it', (t) => {
  const hero = openDevice(t);
  hero.tap();
  assert.equal(hero.label(), CLOSED);
  hero.wait(1799);
  assert.equal(hero.label(), CLOSED);
  hero.wait(1);
  assert.equal(hero.label(), OPEN);
});

test('home page device reopens 1.8 seconds after the latest close, not an earlier one', (t) => {
  const hero = openDevice(t);
  hero.tap();
  hero.wait(500);
  hero.tap();
  assert.equal(hero.label(), OPEN);
  hero.wait(500);
  hero.tap();
  assert.equal(hero.label(), CLOSED);
  // The first close was 1 second ago, so its timer would come due in the middle of this wait.
  hero.wait(1799);
  assert.equal(hero.label(), CLOSED);
  hero.wait(1);
  assert.equal(hero.label(), OPEN);
});

test('home page device still reopens on time when it is dragged while closed', (t) => {
  const hero = openDevice(t);
  hero.tap();
  hero.wait(500);
  hero.fire('pointerdown', 160, 200);
  hero.fire('pointermove', 200, 200);
  hero.fire('pointerup', 200, 200);
  hero.wait(1299);
  assert.equal(hero.label(), CLOSED);
  hero.wait(1);
  assert.equal(hero.label(), OPEN);
});

// The scenes keep their state between mounts, so the normal captions are checked before the
// still ones, which start with a glitch already landed and the mark already built.
test('research hero offers drag and tap, and says when a glitch lands', (t) => {
  t.mock.method(Math, 'random', () => 0); // makes the tapped glitch land
  const hero = mount(t, startGlitch);
  assert.equal(hero.label(), 'FAULT INJECTION · DRAG TO ROTATE · TAP TO FIRE');
  hero.scroll(true);
  hero.fire('pointerdown', 200, 200);
  hero.fire('pointerup', 200, 200);
  for (let i = 0; i < 100; i++) hero.step(START + i * STEP);
  assert.equal(hero.label(), 'FAULT INJECTION · GLITCH LANDED · TAP TO FIRE');
  assert.equal(hero.cursor(), undefined);
});

// Starts the research hero from a fresh copy of its module, so TRY and HITS start from the
// beginning. Every random number the scene asks for is `roll`: 0 makes a sweep land, 0.99 makes it fail.
let copies = 0;
async function openGlitch(t, still = false) {
  const { startGlitch: start } = await import(`../src/scripts/glitch.ts?copy=${++copies}`);
  let roll = 0.99, frames = 0;
  t.mock.method(Math, 'random', () => roll);
  const hero = mount(t, start, still);
  if (!still) hero.scroll(true);
  const readout = () => {
    const text = JSON.parse(hero.picture()).filter(([name]) => name === 'fillText').map(([, words]) => words);
    const after = (name) => Number(text[text.indexOf(name) + 1]);
    return { tries: after('TRY'), hits: after('HITS'), result: text.find((words) => words.startsWith('> ')) };
  };
  const next = () => { hero.step(START + frames++ * STEP); return readout(); };
  return {
    readout,
    next,
    setRoll(value) { roll = value; },
    tap(value) {
      roll = value;
      hero.fire('pointerdown', 200, 200);
      hero.fire('pointerup', 200, 200);
    },
    // Runs to the end of the sweep in progress. Returns its readouts, one per update, and leaves
    // the next sweep on its first frame.
    sweep() {
      const seen = [next()];
      for (let now = next(); now.tries === seen[0].tries; now = next()) {
        seen.push(now);
        assert.ok(seen.length < 1000, 'the sweep ends');
      }
      return seen;
    },
  };
}

// Checks that a sweep is armed first and then shows one result to its end, with these HITS.
function checkSweep(seen, result, armedHits, finalHits) {
  const shown = seen.findIndex((now) => now.result !== '> ARMED');
  assert.ok(shown > 0, 'the sweep starts armed and then shows a result');
  for (const now of seen.slice(0, shown)) assert.equal(now.hits, armedHits);
  for (const now of seen.slice(shown)) assert.deepEqual([now.result, now.hits], [result, finalHits]);
}

test('research hero counts a tapped hit once, when the result line shows it', async (t) => {
  const hero = await openGlitch(t);
  hero.tap(0);
  hero.next();
  hero.setRoll(0.99); // the sweep after this one fails
  checkSweep(hero.sweep(), '> CHECK SKIPPED', 0, 1);
  checkSweep(hero.sweep(), '> NO EFFECT', 1, 1);
});

test('research hero counts a hit on a sweep it starts itself in the same way', async (t) => {
  const hero = await openGlitch(t);
  hero.setRoll(0); // the first sweep always fails; the ones after it land
  checkSweep(hero.sweep(), '> NO EFFECT', 0, 0);
  checkSweep(hero.sweep(), '> CHECK SKIPPED', 0, 1);
  checkSweep(hero.sweep(), '> CHECK SKIPPED', 1, 2);
});

test('research hero adds no hit for a failed glitch', async (t) => {
  const hero = await openGlitch(t);
  hero.tap(0.99);
  checkSweep(hero.sweep(), '> NO EFFECT', 0, 0);
});

test('research hero adds no hit for a glitch replaced by a tap before it lands', async (t) => {
  // How many updates a tapped sweep that will succeed stays armed for.
  const first = await openGlitch(t);
  first.tap(0);
  const armed = first.sweep().filter((now) => now.result === '> ARMED').length;

  // Replace it straight away, part-way, and on the last update before it lands.
  for (const updates of [0, 1, 40, armed]) {
    const hero = await openGlitch(t);
    const { tries } = hero.next();
    hero.tap(0);
    for (let i = 0; i < updates; i++) assert.equal(hero.next().result, '> ARMED');
    hero.tap(0.99);
    const seen = hero.sweep();
    assert.equal(seen[0].tries, tries + 2, 'both taps count as tries');
    checkSweep(seen, '> NO EFFECT', 0, 0);
  }
});

test('research hero keeps a hit that has landed when the next tap comes', async (t) => {
  const hero = await openGlitch(t);
  hero.tap(0);
  while (hero.next().result === '> ARMED');
  hero.tap(0);
  checkSweep(hero.sweep(), '> CHECK SKIPPED', 1, 2);
});

test('research hero still picture shows one hit with reduced motion', async (t) => {
  const { hits, result } = (await openGlitch(t, true)).readout();
  assert.deepEqual([result, hits], ['> CHECK SKIPPED', 1]);
});

test('about hero offers drag while it builds, and tap once it is built', (t) => {
  const hero = mount(t, startAssemble);
  assert.equal(hero.label(), 'ASSEMBLING · DRAG TO ROTATE');
  hero.scroll(true);
  hero.runTimers();
  for (let i = 0; i < 200; i++) hero.step(START + i * STEP);
  assert.equal(hero.label(), 'SINCE 2020 · DRAG TO ROTATE · TAP TO SCATTER');
  assert.equal(hero.cursor(), undefined);
});

test('contact hero offers drag and tap', (t) => {
  const hero = mount(t, startSignal);
  assert.equal(hero.label(), 'FOUR WAYS IN · DRAG TO ROTATE · TAP TO PING');
  assert.equal(hero.cursor(), undefined);
});

test('home page hero leaves the grab cursor alone', (t) => {
  assert.equal(mount(t, startTeardown).cursor(), undefined);
});

// The captions here match the built pages: heroes.test.mjs checks the inner ones.
const STILL = {
  'home page': [startTeardown, '0x00 · HEXGUARD'],
  research: [startGlitch, 'FAULT INJECTION'],
  about: [startAssemble, 'SINCE 2020'],
  contact: [startSignal, 'FOUR WAYS IN'],
};

for (const [name, [start, caption]] of Object.entries(STILL)) {
  test(`${name} hero offers no drag or tap with reduced motion`, (t) => {
    const hero = mount(t, start, true, caption);
    assert.ok(hero.draws() > 0);
    assert.doesNotMatch(hero.label(), /DRAG|TAP/);
    assert.equal(hero.label(), caption);
    assert.equal(hero.cursor(), 'default');
    assert.deepEqual(hero.listening(), []);
  });
}
