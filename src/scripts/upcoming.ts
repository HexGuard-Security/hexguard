/** Show each "Upcoming" tag while its event is still ahead. The tags are hidden in the HTML. */
export function showUpcoming() {
  for (const tag of document.querySelectorAll<HTMLElement>('.tag[data-start]')) {
    tag.hidden = Date.now() >= Date.parse(tag.dataset.start!);
  }
}
