// Drag-to-reorder for vertical lists, with pointer events (HTML5 drag and drop does not work
// with touch). No Svelte here: the list's own component commits the move in `onDrop`.
//
// Markup: every reorderable item carries `data-drag-item` and they are siblings in one parent
// (other children, like an "Add" button, are ignored). The handle calls `startDrag` from
// `onpointerdown` and needs `touch-action: none`, so the browser does not scroll instead.

// Where the dragged item lands. Moving down, it passes an item once its bottom edge is below
// that item's middle; moving up, once its top edge is above it. (Comparing middles instead
// would never reach the last place: the dragged item stops at the end of the list, which is
// exactly where its middle meets the last item's middle.) `mids` are the items' vertical
// middles when the drag started.
export function targetIndex(
  mids: number[],
  from: number,
  draggedTop: number,
  draggedBottom: number,
): number {
  let to = from;
  mids.forEach((mid, i) => {
    if (i > from && mid < draggedBottom) to += 1;
    if (i < from && mid > draggedTop) to -= 1;
  });
  return to;
}

// How far item `i` moves aside while the dragged item hovers at `to`. `size` is the dragged
// item's height plus the gap, the room it leaves behind.
export function shiftFor(i: number, from: number, to: number, size: number): number {
  if (from < to && i > from && i <= to) return -size;
  if (to < from && i >= to && i < from) return size;
  return 0;
}

const EDGE = 64; // px from the top/bottom of the screen where dragging scrolls the page
const MAX_SCROLL = 16; // px per frame
const TAP_SLOP = 6; // px a finger may wander and still count as a tap

export function startDrag(event: PointerEvent, onDrop: (from: number, to: number) => void) {
  if (event.button !== 0) return;
  if (!(event.currentTarget instanceof HTMLElement)) return;
  const handle: HTMLElement = event.currentTarget;
  const found = handle.closest<HTMLElement>('[data-drag-item]');
  const list = found?.parentElement;
  if (!found || !list) return;
  const item: HTMLElement = found;
  // Set below when the press turns into a drag; the click that follows is then not a tap
  delete handle.dataset.dragged;

  const items = [...list.children].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute('data-drag-item'),
  );
  if (items.length < 2) return;
  const from = items.indexOf(item);

  // No focus or text selection from the press; the drag is pointer-only (arrow keys do the rest)
  event.preventDefault();
  handle.setPointerCapture?.(event.pointerId);

  const startY = event.clientY;
  const startScroll = window.scrollY;
  const rects = items.map((el) => el.getBoundingClientRect());
  const mids = rects.map((r) => r.top + startScroll + r.height / 2);
  const own = rects[from];
  const ownTop = own.top + startScroll;
  const neighbour = rects[from + 1] ?? rects[from - 1];
  const gap = Math.abs(
    from + 1 < rects.length ? neighbour.top - own.bottom : own.top - neighbour.bottom,
  );
  const size = own.height + gap;
  // The dragged item stays within the list
  const minDy = rects[0].top - own.top;
  const maxDy = rects[rects.length - 1].bottom - own.bottom;

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  for (const el of items) {
    if (el !== item && !reduceMotion) el.style.transition = 'transform 150ms ease';
  }
  // A see-through item gets the card colour while lifted; one with its own (an active team's
  // tint) keeps it
  const seeThrough = getComputedStyle(item).backgroundColor === 'rgba(0, 0, 0, 0)';
  Object.assign(item.style, {
    position: 'relative',
    zIndex: '1',
    background: seeThrough ? 'var(--surface)' : '',
    boxShadow: 'var(--shadow-raised)',
    borderRadius: 'var(--radius-sm)',
  });

  let pointerY = startY;
  let to = from;
  let frame = 0;

  function update() {
    // The sticky saved card covers the top of the screen; scroll before reaching under it
    const top = parseFloat(document.documentElement.style.scrollPaddingTop) || 0;
    const up = top + EDGE - pointerY;
    const down = pointerY - (window.innerHeight - EDGE);
    if (up > 0) window.scrollBy(0, -Math.min(MAX_SCROLL, Math.ceil(up / 4)));
    else if (down > 0) window.scrollBy(0, Math.min(MAX_SCROLL, Math.ceil(down / 4)));

    const dy = Math.min(maxDy, Math.max(minDy, pointerY - startY + window.scrollY - startScroll));
    to = targetIndex(mids, from, ownTop + dy, ownTop + dy + own.height);
    items.forEach((el, i) => {
      const offset = i === from ? dy : shiftFor(i, from, to, size);
      el.style.transform = offset ? `translateY(${offset}px)` : '';
    });
    frame = requestAnimationFrame(update);
  }

  function onMove(e: PointerEvent) {
    pointerY = e.clientY;
    if (Math.abs(pointerY - startY) > TAP_SLOP) handle.dataset.dragged = 'true';
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') finish(false);
  }

  function finish(commit: boolean) {
    cancelAnimationFrame(frame);
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', onUp);
    handle.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('keydown', onKey);
    for (const el of items) {
      el.style.transition = '';
      el.style.transform = '';
    }
    Object.assign(item.style, {
      position: '',
      zIndex: '',
      background: '',
      boxShadow: '',
      borderRadius: '',
    });
    if (commit && to !== from) onDrop(from, to);
  }
  const onUp = () => finish(true);
  const onCancel = () => finish(false);

  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onCancel);
  window.addEventListener('keydown', onKey);
  frame = requestAnimationFrame(update);
}
