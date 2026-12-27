import { describe, expect, it, vi } from 'vitest';
import { memoize } from '../../../src/lodash';

describe('memoize', () => {
  it('memoize', () => {
    const fn = vi.fn((a: number, b: number) => a + b);
    const memoizedFn = memoize(fn);

    expect(memoizedFn(1, 2)).toBe(3);
    expect(memoizedFn(1, 2)).toBe(3);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('memoize with resolver', () => {
    const fn = vi.fn((a: number, b: number) => a + b);
    const memoizedFn = memoize(fn, (...args) => args.join(','));

    expect(memoizedFn(1, 2)).toBe(3);
    expect(memoizedFn(1, 2)).toBe(3);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('keeps resolver keys local to each wrapper of the same function', () => {
    const format = vi.fn((first: string, last: string) => `${first} ${last}`);
    const forward = memoize(format, (a, b) => `${a}:${b}`);
    const reverse = memoize(format, (a, b) => `${b}:${a}`);

    expect(forward('A', 'B')).toBe('A B');
    expect(reverse('B', 'A')).toBe('B A');
    expect(forward('A', 'B')).toBe('A B');
    expect(reverse('B', 'A')).toBe('B A');
    expect(format).toHaveBeenCalledTimes(2);
  });

  it('does not evict entries from another wrapper with a different capacity', () => {
    const compute = vi.fn((value: number) => value * 2);
    const small = memoize(compute, undefined, 1);
    const large = memoize(compute, undefined, 10);

    small(1);
    large(2);
    small(3);
    small(4);
    expect(large(2)).toBe(4);
    expect(compute).toHaveBeenCalledTimes(4);
  });

  it('keeps the final result of a recursive call local to its wrapper', () => {
    const render = vi.fn((key: string, wrap: boolean): string => {
      return wrap ? `[${wrapped(key, false)}]` : key;
    });
    const wrapped = memoize(render);
    const plain = memoize(render);

    expect(wrapped('a', true)).toBe('[a]');
    expect(wrapped('a', true)).toBe('[a]');
    expect(plain('a', false)).toBe('a');
    expect(render).toHaveBeenCalledTimes(3);
  });

  it('memoize with maxSize', () => {
    const fn = vi.fn((a: number, b: number) => a + b);
    const memoizedFn = memoize(fn, undefined, 1);

    expect(memoizedFn(1, 2)).toBe(3);
    expect(memoizedFn(1, 2)).toBe(3);
    expect(fn).toHaveBeenCalledTimes(1);

    expect(memoizedFn(2, 3)).toBe(5);
    expect(memoizedFn(2, 3)).toBe(5);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
