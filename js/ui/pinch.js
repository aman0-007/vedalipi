/**
 * Pinch inside the text changes the text size instead of zooming the page.
 * @param {HTMLElement} element
 * @param {() => number} getSize
 * @param {(size: number) => void} setSize
 */
export function bindPinch(element, getSize, setSize) {
  let start = null;
  const distance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  element.addEventListener('touchstart', (e) => {
    start = e.touches.length === 2 ? { distance: distance(e.touches), size: getSize() } : null;
  }, { passive: true });

  element.addEventListener('touchmove', (e) => {
    if (!start || e.touches.length !== 2) return;
    e.preventDefault();
    const size = Math.round(start.size * distance(e.touches) / start.distance);
    if (size !== getSize()) setSize(size);
  }, { passive: false });

  ['touchend', 'touchcancel'].forEach((type) => {
    element.addEventListener(type, () => { start = null; }, { passive: true });
  });
}
