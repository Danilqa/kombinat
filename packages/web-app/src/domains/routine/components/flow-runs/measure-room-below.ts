export function measureRoomBelow(element: HTMLElement): number {
  let bottom = window.innerHeight;
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY, maxHeight } = getComputedStyle(parent);
    if (overflowY !== 'auto' || maxHeight === 'none') continue;
    bottom = Math.min(bottom, parent.getBoundingClientRect().top + Number.parseFloat(maxHeight));
  }
  return bottom - element.getBoundingClientRect().top;
}
