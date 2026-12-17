import { describe, expect, it } from 'vitest';
import { shiftFor, targetIndex } from '../src/lib/dragSort';

// Three 40px rows with an 8px gap: tops at 0, 48, 96, middles at 20, 68, 116
const mids = [20, 68, 116];
// The dragged 40px row with its top at `top`
const at = (from: number, top: number) => targetIndex(mids, from, top, top + 40);

describe('targetIndex', () => {
  it('stays put until an edge passes a neighbour middle', () => {
    expect(at(0, 0)).toBe(0);
    expect(at(0, 27)).toBe(0); // bottom at 67, just above 68
    expect(at(1, 48)).toBe(1);
    expect(at(2, 77)).toBe(2); // top at 77, just below 68
  });

  it('moves down past one or more rows', () => {
    expect(at(0, 29)).toBe(1);
    expect(at(0, 77)).toBe(2);
  });

  it('reaches the last place at the end of the list, where dragging stops', () => {
    expect(at(0, 96)).toBe(2);
    expect(at(1, 96)).toBe(2);
    // A taller dragged row (a bigger team) also gets past a smaller last one
    expect(targetIndex(mids, 0, 56, 136)).toBe(2);
  });

  it('moves up past one or more rows, up to the first place', () => {
    expect(at(2, 67)).toBe(1);
    expect(at(2, 0)).toBe(0);
  });
});

describe('shiftFor', () => {
  it('moves the rows between up when dragging down', () => {
    expect([0, 1, 2].map((i) => shiftFor(i, 0, 2, 48))).toEqual([0, -48, -48]);
  });

  it('moves the rows between down when dragging up', () => {
    expect([0, 1, 2].map((i) => shiftFor(i, 2, 0, 48))).toEqual([48, 48, 0]);
  });

  it('moves nothing while the row is still in its place', () => {
    expect([0, 1, 2].map((i) => shiftFor(i, 1, 1, 48))).toEqual([0, 0, 0]);
  });
});
