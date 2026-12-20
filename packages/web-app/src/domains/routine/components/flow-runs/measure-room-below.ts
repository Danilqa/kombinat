// How far below an element the reader can see: down to the bottom of the screen, or of a scroll
// area around it that has reached its most height.
export function measureRoomBelow(element: HTMLElement): number {
  let bottom = window.innerHeight;
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY, maxHeight } = getComputedStyle(parent);
    if (overflowY !== 'auto' || maxHeight === 'none') continue;
    bottom = Math.min(bottom, parent.getBoundingClientRect().top + Number.parseFloat(maxHeight));
  }
  return bottom - element.getBoundingClientRect().top;
}
