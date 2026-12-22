import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setupTalks } from '../src/scripts/talks.ts';

const WAIT = 3000;

// A stub element: fire() runs its listeners for one event type.
function element(props = {}) {
  const listeners = {};
  return {
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener: (type, fn) => (listeners[type] ??= []).push(fn),
    fire: (type, event = {}) => listeners[type]?.forEach((fn) => fn(event)),
    ...props,
  };
}

// Starts the slideshow on screen against stubbed browser objects. Time only moves when the test calls wait().
function mount(t, reduced = false) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let intersect, moves = 0;
  const toggle = element(), counter = element();
  const previous = element({ dataset: { step: '-1' } }), next = element({ dataset: { step: '1' } });
  const track = element({
    children: { length: 5 }, clientWidth: 100, scrollLeft: 0,
    scrollTo({ left }) { this.scrollLeft = left; moves++; this.fire('scroll'); },
  });
  const controls = element({
    hidden: true,
    querySelector: (selector) => (selector === '.rotation' ? toggle : counter),
    querySelectorAll: () => [previous, next],
  });
  const section = element({
    querySelector: (selector) => (selector === '.controls' ? controls : track),
    querySelectorAll: () => [],
    classList: { add() {} },
  });
  const motion = element({ matches: reduced });
  const document = element({ hidden: false, querySelector: () => section });
  const stubs = {
    window: {
      matchMedia: () => motion,
      setTimeout: (...args) => setTimeout(...args),
      clearTimeout: (id) => clearTimeout(id),
    },
    document,
    IntersectionObserver: class {
      constructor(fn) { intersect = fn; }
      observe() {}
    },
  };
  for (const [name, value] of Object.entries(stubs)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => (original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]));
  }

  setupTalks();
  const scroll = (isIntersecting) => intersect([{ isIntersecting }]);
  scroll(true);
  return {
    toggle, previous, next, track, scroll,
    enter: (pointerType = 'mouse') => section.fire('pointerenter', { pointerType }),
    leave: (pointerType = 'mouse') => section.fire('pointerleave', { pointerType }),
    // Focus events bubble, so the track hears them before the section.
    focus(target, keyboard = true) {
      const event = { target: { matches: (selector) => selector === ':focus-visible' && keyboard } };
      if (target === track) track.fire('focusin', event);
      section.fire('focusin', event);
    },
    blur: () => section.fire('focusout'),
    setHidden(hidden) { document.hidden = hidden; document.fire('visibilitychange'); },
    setReduced(matches) { motion.matches = matches; motion.fire('change'); },
    // Lets time pass and returns how many times the slideshow moved.
    wait(ms = WAIT) {
      const before = moves;
      t.mock.timers.tick(ms);
      return moves - before;
    },
    button: () => [toggle.textContent, toggle.attributes['aria-label'], counter.attributes['aria-live']],
    counter: () => counter.textContent,
  };
}

const PLAYING = ['Ⅱ', 'Pause slideshow', 'off'];
const PAUSED = ['▶', 'Play slideshow', 'polite'];

test('talks move every 3 seconds, and hold while a mouse is over the section', (t) => {
  const talks = mount(t);
  assert.equal(talks.wait(), 1);
  assert.equal(talks.counter(), '2 / 5');

  talks.wait(WAIT - 1);
  talks.enter();
  assert.equal(talks.wait(WAIT * 3), 0);
  assert.deepEqual(talks.button(), PLAYING);

  // Leaving starts a full new wait.
  talks.leave();
  assert.equal(talks.wait(WAIT - 1), 0);
  assert.equal(talks.wait(1), 1);
  assert.equal(talks.wait(), 1);
});

test('talks hold while keyboard focus is on a control', (t) => {
  const talks = mount(t);
  talks.focus(talks.previous);
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.blur();
  talks.focus(talks.next);
  talks.next.onclick();
  assert.equal(talks.counter(), '2 / 5');
  assert.equal(talks.wait(WAIT * 3), 0);
  assert.deepEqual(talks.button(), PLAYING);

  talks.blur();
  assert.equal(talks.wait(WAIT - 1), 0);
  assert.equal(talks.wait(1), 1);
});

test('talks restart only when both the mouse and keyboard focus have left', (t) => {
  const talks = mount(t);
  talks.enter();
  talks.focus(talks.next);
  talks.leave();
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.enter();
  talks.blur();
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.leave();
  assert.equal(talks.wait(), 1);
});

test('Pause survives the mouse and focus leaving', (t) => {
  const talks = mount(t);
  talks.enter();
  talks.focus(talks.toggle);
  talks.toggle.onclick();
  assert.deepEqual(talks.button(), PAUSED);
  talks.leave();
  talks.blur();
  assert.equal(talks.wait(WAIT * 3), 0);
  assert.deepEqual(talks.button(), PAUSED);
});

test('Play works while the mouse and focus are still on the section', (t) => {
  const talks = mount(t);
  talks.enter();
  talks.focus(talks.toggle);
  talks.toggle.onclick();
  talks.toggle.onclick();
  assert.deepEqual(talks.button(), PLAYING);
  assert.equal(talks.wait(), 1);
  assert.equal(talks.wait(), 1);

  // Pointing at the section again is a new hold.
  talks.leave();
  talks.enter();
  assert.equal(talks.wait(WAIT * 3), 0);
});

test('a tap or a mouse click on a control does not hold the talks after the visitor moves on', (t) => {
  const talks = mount(t);
  talks.enter('touch');
  talks.leave('touch');
  talks.focus(talks.next, false);
  talks.next.onclick();
  assert.equal(talks.wait(), 1);

  // Some touch browsers may never report the finger leaving.
  talks.enter('touch');
  assert.equal(talks.wait(), 1);

  talks.enter();
  talks.next.onclick();
  assert.equal(talks.wait(), 0);
  talks.leave();
  assert.equal(talks.wait(), 1);
});

test('focus in the track still presses Pause', (t) => {
  const talks = mount(t);
  talks.focus(talks.track);
  assert.deepEqual(talks.button(), PAUSED);
  talks.blur();
  assert.equal(talks.wait(WAIT * 3), 0);
});

test('releasing a hold does not start the talks off screen or in a hidden tab', (t) => {
  const talks = mount(t);
  talks.enter();
  talks.scroll(false);
  talks.leave();
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.setHidden(true);
  talks.scroll(true);
  talks.enter();
  talks.leave();
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.setHidden(false);
  assert.equal(talks.wait(), 1);
});

test('reduced motion never starts the timer', (t) => {
  const talks = mount(t, true);
  assert.deepEqual(talks.button(), PAUSED);
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.enter();
  talks.leave();
  talks.focus(talks.next);
  talks.blur();
  assert.equal(talks.wait(WAIT * 3), 0);
});

test('turning reduced motion off does not lift a hold', (t) => {
  const talks = mount(t, true);
  talks.enter();
  talks.setReduced(false);
  assert.equal(talks.wait(WAIT * 3), 0);
  talks.leave();
  assert.equal(talks.wait(), 1);
});
