export function setupTalks() {
  const section = document.querySelector<HTMLElement>('#talks')!;
  const controls = section.querySelector<HTMLElement>('.controls')!;
  const track = section.querySelector<HTMLElement>('.track')!;
  const count = track.children.length;
  const position = () => Math.round(track.scrollLeft / track.clientWidth);

  for (const label of section.querySelectorAll<HTMLElement>('[data-start]')) {
    label.hidden = Date.now() >= Date.parse(label.dataset.start!);
  }

  const toggle = controls.querySelector<HTMLButtonElement>('.rotation')!;
  const counter = controls.querySelector('span')!;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let visible = false;
  // Temporary holds, separate from the Pause button.
  let hovered = false;
  let focused = false;
  let timer: number | undefined;

  function schedule() {
    window.clearTimeout(timer);
    if (!paused && !hovered && !focused && visible && !document.hidden) {
      timer = window.setTimeout(() => advance(1), 3000);
    }
  }

  function advance(step: number) {
    const current = position();
    const next = (current + step + count) % count;
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: !motion.matches && Math.abs(next - current) === 1 ? 'smooth' : 'instant',
    });
    schedule();
  }

  function setPaused(value: boolean) {
    paused = value;
    toggle.textContent = paused ? '▶' : 'Ⅱ';
    toggle.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    counter.setAttribute('aria-live', paused ? 'polite' : 'off');
    schedule();
  }

  toggle.onclick = () => {
    // Pressing Play lifts the current holds, so it plays at once. Pointing or focusing afresh holds again.
    if (paused) hovered = focused = false;
    setPaused(!paused);
  };
  controls.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
    button.onclick = () => advance(Number(button.dataset.step));
  });
  track.addEventListener('focusin', () => setPaused(true));
  // Touch has no resting pointer, so only a mouse can hold.
  for (const type of ['pointerenter', 'pointerleave'] as const) {
    section.addEventListener(type, event => {
      if (event.pointerType !== 'mouse') return;
      hovered = type === 'pointerenter';
      schedule();
    });
  }
  // A clicked or tapped button keeps focus after the visitor moves on, so only visible (keyboard) focus holds.
  section.addEventListener('focusin', event => {
    focused = (event.target as Element).matches(':focus-visible');
    schedule();
  });
  section.addEventListener('focusout', () => {
    focused = false;
    schedule();
  });
  track.addEventListener('scroll', () => {
    const value = `${position() + 1} / ${count}`;
    if (counter.textContent !== value) counter.textContent = value;
  });
  motion.addEventListener('change', () => setPaused(motion.matches));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(track);
  setPaused(paused);
  controls.hidden = false;
  section.classList.add('controls-ready');
}
