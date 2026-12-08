import { describe, expect, it } from 'vitest';
import { shiftFor, targetIndex } from '../src/lib/dragSort';

// Three 40px rows with an 8px gap: middles at 20, 68, 116
const mids = [20, 68, 116];

describe('targetIndex', () => {
  it('stays put until the dragged middle passes a neighbour middle', () => {
    expect(targetIndex(mids, 0, 20)).toBe(0);
    expect(targetIndex(mids, 0, 67)).toBe(0);
    expect(targetIndex(mids, 1, 69)).toBe(1);
  });

  it('moves down past one or more rows', () => {
    expect(targetIndex(mids, 0, 69)).toBe(1);
    expect(targetIndex(mids, 0, 200)).toBe(2);
  });

  it('moves up past one or more rows', () => {
    expect(targetIndex(mids, 2, 60)).toBe(1);
    expect(targetIndex(mids, 2, -50)).toBe(0);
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
