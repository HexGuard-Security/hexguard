export function setupTalks() {
  const section = document.querySelector<HTMLElement>('#talks')!;
  const controls = section.querySelector<HTMLElement>('.controls')!;
  const track = section.querySelector<HTMLElement>('.track')!;
  const count = track.children.length;
  const position = () => Math.round(track.scrollLeft / track.clientWidth);

  for (const label of section.querySelectorAll<HTMLElement>('[data-start]')) {
    label.hidden = Date.now() >= Date.parse(label.dataset.start!);
  }

  controls.querySelectorAll('button').forEach((button, index) => {
    button.onclick = () => {
      const next = (position() + (index ? 1 : -1) + count) % count;
      track.scrollLeft = next * track.clientWidth;
    };
  });
  const counter = controls.querySelector('span')!;
  track.addEventListener('scroll', () => {
    const value = `${position() + 1} / ${count}`;
    if (counter.textContent !== value) counter.textContent = value;
  });
  controls.hidden = false;
  section.classList.add('controls-ready');
}
