import { describe, expect, it } from 'vitest';
import { tablePassed } from '../src/pass';

describe('tablePassed at 70%', () => {
  const rows: Array<[number, number]> = [
    // total hands, correct needed
    [3, 3],
    [4, 3],
    [5, 4],
    [6, 5],
    [8, 6],
    [10, 7],
  ];

  it.each(rows)('with %s hands you need %s correct', (total, needed) => {
    expect(tablePassed(needed, total)).toBe(true);
    expect(tablePassed(needed - 1, total)).toBe(false);
    expect(tablePassed(total, total)).toBe(true);
    expect(tablePassed(0, total)).toBe(false);
  });

  it('supports another pass percentage', () => {
    expect(tablePassed(3, 5, 60)).toBe(true);
    expect(tablePassed(2, 5, 60)).toBe(false);
  });

  it('rejects tables with fewer than 3 hands', () => {
    expect(() => tablePassed(1, 2)).toThrow(RangeError);
  });

  it('rejects non-integer inputs and out-of-range values', () => {
    expect(() => tablePassed(2.5, 5)).toThrow(RangeError);
    expect(() => tablePassed(2, 5.5)).toThrow(RangeError);
    expect(() => tablePassed(2, 5, 70.5)).toThrow(RangeError);
    expect(() => tablePassed(-1, 5)).toThrow(RangeError);
    expect(() => tablePassed(6, 5)).toThrow(RangeError);
    expect(() => tablePassed(3, 5, 0)).toThrow(RangeError);
    expect(() => tablePassed(3, 5, 101)).toThrow(RangeError);
  });
});
