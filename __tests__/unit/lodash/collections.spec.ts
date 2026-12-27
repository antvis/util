import { describe, expect, it, vi } from 'vitest';
import {
  contains,
  difference,
  each,
  every,
  filter,
  find,
  findIndex,
  firstValue,
  flatten,
  flattenDeep,
  forIn,
  getRange,
  group,
  groupBy,
  groupToMap,
  head,
  indexOf,
  last,
  map,
  maxBy,
  min,
  minBy,
  pull,
  pullAt,
  reduce,
  remove,
  some,
  sortBy,
  toArray,
  union,
  uniq,
  valuesOfKey,
} from '../../../src';
import merge from '../../../src/lodash/merge';

describe('collection iteration', () => {
  it('passes indexes, visits sparse slots, and returns new arrays from transformations', () => {
    const input = Array<number>(3);
    input[1] = 7;
    const mapper = vi.fn((value, index) => value ?? index);

    expect(map(input, mapper)).toEqual([0, 7, 2]);
    expect(mapper.mock.calls).toEqual([
      [undefined, 0],
      [7, 1],
      [undefined, 2],
    ]);
    expect(filter(input, (value, index) => value === undefined && index < 2)).toEqual([undefined]);
    expect(0 in input).toBe(false);
    expect(reduce(input, (sum, value) => sum + (value ?? 0), 0)).toBe(7);
  });

  it('iterates own properties and stops only when the callback returns false', () => {
    const input = Object.assign(Object.create({ inherited: 99 }), { a: 1, b: 2, c: 3 });
    const arrayVisit = vi.fn((value: number) => value !== 2);
    const objectVisit = vi.fn((value: number) => (value === 2 ? false : 0));
    const noVisit = vi.fn();

    each([1, 2, 3], arrayVisit);
    forIn(input, objectVisit);
    each(null, noVisit);
    each(7 as never, noVisit);

    expect(arrayVisit.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(objectVisit.mock.calls).toEqual([
      [1, 'a'],
      [2, 'b'],
    ]);
    expect(noVisit).not.toHaveBeenCalled();
    expect(forIn).toBe(each);
    expect(reduce({ a: 'one', b: 'two' }, (out, value, key) => `${out}${key}:${value};`, '')).toBe('a:one;b:two;');
  });

  it('accepts array-like input where supported without treating ordinary objects as arrays', () => {
    const arrayLike = { 0: 'a', 1: 'b', length: 2 };
    const object = { a: 1 };
    const callback = vi.fn();

    expect(toArray(arrayLike)).toEqual(['a', 'b']);
    expect(head(arrayLike)).toBe('a');
    expect(last(arrayLike)).toBe('b');
    expect(indexOf(arrayLike as never, 'b')).toBe(1);
    expect(toArray(object)).toEqual([]);
    expect(head(object)).toBeUndefined();
    expect(last(object)).toBeUndefined();
    expect(indexOf(object as never, 1)).toBe(-1);
    expect(contains(object as never, 1)).toBe(false);
    expect(map(object as never, callback)).toBe(object);
    expect(filter(object as never, callback)).toBe(object);
    expect(reduce(null, callback, 0)).toBeNull();
    expect(callback).not.toHaveBeenCalled();
  });

  it('short-circuits quantifiers and defines the result on empty arrays', () => {
    const lessThanTwo = vi.fn((value: number) => value < 2);
    const greaterThanOne = vi.fn((value: number) => value > 1);

    expect(every([1, 2, 3], lessThanTwo)).toBe(false);
    expect(lessThanTwo.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(some([1, 2, 3], greaterThanOne)).toBe(true);
    expect(greaterThanOne.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(every([], lessThanTwo)).toBe(true);
    expect(some([], greaterThanOne)).toBe(false);
  });
});

describe('getRange numeric domains', () => {
  it('returns the domain of the documented multi-series dataset', () => {
    const data: number[][] = [
      [1.1, 2.2, 3.3],
      [2.5, 4.5],
      [0.5, 5.5],
    ];

    expect(getRange(data)).toEqual({ min: 0.5, max: 5.5 });
    expect(data).toEqual([
      [1.1, 2.2, 3.3],
      [2.5, 4.5],
      [0.5, 5.5],
    ]);
  });

  it('keeps negative and positive endpoints when every row has multiple values', () => {
    expect(
      getRange([
        [-4, -2],
        [3, 7],
      ]),
    ).toEqual({ min: -4, max: 7 });
  });

  it('ignores a NaN-only row without dropping another row with multiple values', () => {
    expect(getRange([[NaN], [2, 3]])).toEqual({ min: 2, max: 3 });
  });

  it('ignores NaN inside a row when a singleton row is also present', () => {
    expect(getRange([[8], [NaN, -4, 7]])).toEqual({ min: -4, max: 8 });
  });

  it('returns the empty numeric domain when every row is empty', () => {
    expect(getRange([[], []])).toEqual({ min: 0, max: 0 });
  });

  it('preserves the empty and NaN-only flat numeric domains', () => {
    expect(getRange([])).toEqual({ min: 0, max: 0 });
    expect(getRange([NaN, NaN])).toEqual({ min: 0, max: 0 });
  });

  it('handles flat numeric arrays beyond the argument-spreading limit', () => {
    const values = Array<number>(150_001).fill(1);
    values[0] = -2;
    values[values.length - 1] = 5;

    expect(getRange(values)).toEqual({ min: -2, max: 5 });
  });
});

describe('collection selection and ordering', () => {
  const rows = [
    { id: 'first', category: 'a', score: 2 },
    { id: 'second', category: 'b', score: 1 },
    { id: 'third', category: 'a', score: 2 },
  ];

  it('finds the first matching value or index and respects the starting index', () => {
    expect(find(rows, { category: 'a' })).toBe(rows[0]);
    expect(find(rows, (row: (typeof rows)[number]) => row.score === 1)).toBe(rows[1]);
    expect(find(rows, { category: 'missing' })).toBeNull();
    expect(find(rows, null)).toBeNull();
    expect(find(null, {})).toBeNull();
    expect(findIndex(rows, (row) => row.category === 'a')).toBe(0);
    expect(findIndex(rows, (row) => row.category === 'a', 1)).toBe(2);
    expect(findIndex(rows, (row) => row.category === 'a', rows.length)).toBe(-1);
  });

  it('chooses the original row and keeps the first tie for extrema', () => {
    expect(minBy(rows, 'score')).toBe(rows[1]);
    expect(minBy(rows, (row) => row.score)).toBe(rows[1]);
    expect(maxBy(rows, 'score')).toBe(rows[0]);
    expect(maxBy(rows, (row) => row.score)).toBe(rows[0]);
    expect(minBy([{ score: Infinity }], 'score')).toBeUndefined();
    expect(maxBy([{ score: -Infinity }], 'score')).toBeUndefined();
    expect(minBy(null, 'score')).toBeUndefined();
    expect(maxBy(null, 'score')).toBeUndefined();
    expect(min([7, 0, -3])).toBe(-3);
    expect(min([])).toBeUndefined();
    expect(min(null)).toBeUndefined();
  });

  it('sorts in place by a property, ordered properties, or a numeric iteratee', () => {
    const input = rows.slice();
    expect(sortBy(input, 'score')).toBe(input);
    expect(input).toEqual([rows[1], rows[0], rows[2]]);
    expect(sortBy(rows.slice(), ['category', 'id'])).toEqual([rows[0], rows[2], rows[1]]);
    expect(sortBy(rows.slice(), (row: (typeof rows)[number]) => -row.score)).toEqual([rows[0], rows[2], rows[1]]);
  });

  it('shares row references across groups and keeps composite groups in encounter order', () => {
    expect(groupBy(rows, 'category')).toEqual({ a: [rows[0], rows[2]], b: [rows[1]] });
    expect(groupBy(rows, (row) => String(row.score))).toEqual({ 1: [rows[1]], 2: [rows[0], rows[2]] });
    expect(groupBy(rows, '')).toEqual({});
    expect(groupBy(null, 'category')).toEqual({});
    expect(groupToMap(rows, ' category * score ')).toEqual({ _a2: [rows[0], rows[2]], _b1: [rows[1]] });
    expect(groupToMap(rows, ['category', 'score'])).toEqual({ _a2: [rows[0], rows[2]], _b1: [rows[1]] });
    expect(group(rows, (row) => row.category)).toEqual([[rows[0], rows[2]], [rows[1]]]);
    expect(groupToMap(rows, '')[0]).toBe(rows);
    expect(group(rows, '')[0]).toBe(rows);
  });

  it('reads the first usable field and collects distinct field values in encounter order', () => {
    const data = [{}, { value: null }, { value: ['x', 'y'] }, { value: 'x' }, { value: 0 }];

    expect(firstValue(data, 'value')).toBe('x');
    expect(firstValue([{ value: 0 }, ...data], 'value')).toBe(0);
    expect(firstValue(data, 'missing')).toBeNull();
    expect(valuesOfKey(data, 'value')).toEqual(['x', 'y', 0]);
    expect(getRange([NaN, -2, 5])).toEqual({ min: -2, max: 5 });
    expect(getRange([NaN])).toEqual({ min: 0, max: 0 });
    expect(getRange([[8], [-4, 7]] as never)).toEqual({ min: -4, max: 8 });
  });
});

describe('collection construction and mutation', () => {
  it('flattens to the requested depth without modifying the source', () => {
    const source = [0, [1, [2]], 3];
    const result = ['prefix'];

    expect(flatten(source)).toEqual([0, 1, [2], 3]);
    expect(flattenDeep(source, result)).toBe(result);
    expect(result).toEqual(['prefix', 0, 1, 2, 3]);
    expect(merge(source)).toEqual(flatten(source));
    expect(flatten({ 0: ['x'], length: 1 } as never)).toEqual([]);
    expect(merge({ 0: ['x'], length: 1 } as never)).toEqual(['x']);
    expect(source).toEqual([0, [1, [2]], 3]);
  });

  it('keeps set operations ordered and respects the caller-provided seen map', () => {
    const item = {};
    const seen = new Map();

    expect(contains([item], item)).toBe(true);
    expect(contains([NaN], NaN)).toBe(false);
    expect(difference([3, 2, 2, 1], [2])).toEqual([3, 1]);
    expect(difference([2, 2])).toEqual([2, 2]);
    expect(union([2, 1], [1, 3])).toEqual([2, 1, 3]);
    expect(uniq([NaN, item, NaN, item], seen)).toEqual([NaN, item]);
    expect(uniq([item, 1], seen)).toEqual([1]);
    expect(uniq(null)).toEqual([]);
  });

  it('compacts repeated pull matches without losing holes or changing equality', () => {
    const keep = { value: 1 };
    const remove = { value: 1 };
    const values = new Array(8);
    values[0] = remove;
    values[2] = keep;
    values[3] = undefined;
    values[4] = NaN;
    values[5] = -0;
    values[7] = remove;

    expect(pull(values, remove, undefined, NaN, 0, remove)).toBe(values);
    expect(values).toHaveLength(4);
    expect(0 in values).toBe(false);
    expect(values[1]).toBe(keep);
    expect(values[2]).toBeNaN();
    expect(3 in values).toBe(false);
  });

  it('removes dense runs of matches while keeping the original order', () => {
    const values = Array.from({ length: 10000 }, (_, i) => i % 10);
    pull(values, 1, 2, 3, 4, 5, 6, 7, 8);
    expect(values).toEqual(Array.from({ length: 2000 }, (_, i) => (i % 2 ? 9 : 0)));
  });

  it('removes values and indexes in place, while remove returns the matched values in source order', () => {
    const values = [1, 2, 3, 2, 4];
    const predicate = vi.fn((value: number) => value % 2 === 0);

    expect(pull(values, 2)).toBe(values);
    expect(values).toEqual([1, 3, 4]);
    expect(pullAt(values, [0, 2])).toBe(values);
    expect(values).toEqual([3]);
    const mixed = [4, 1, 2, 3];
    expect(remove(mixed, predicate)).toEqual([4, 2]);
    expect(predicate.mock.calls).toEqual([
      [4, 0, mixed],
      [1, 1, mixed],
      [2, 2, mixed],
      [3, 3, mixed],
    ]);
    expect(mixed).toEqual([1, 3]);
    expect(remove({} as never, predicate)).toEqual([]);
    expect(pullAt({} as never, [0])).toEqual([]);
  });
});

describe('getRange one-dimensional compatibility', () => {
  it('finds the endpoints of an unsorted flat numeric array', () => {
    const values = [8, 1, 4, 2];

    expect(getRange(values)).toEqual({ min: 1, max: 8 });
    expect(values).toEqual([8, 1, 4, 2]);
  });

  it('keeps negative fractional endpoints in a flat array', () => {
    expect(getRange([-2.5, -0.5, -1.25])).toEqual({ min: -2.5, max: -0.5 });
  });

  it('keeps the domain of singleton and repeated flat values', () => {
    expect(getRange([7])).toEqual({ min: 7, max: 7 });
    expect(getRange([2, 2, 2])).toEqual({ min: 2, max: 2 });
  });

  it('filters flat NaNs without changing the caller array', () => {
    const values = [NaN, 3, NaN, -2, 0];

    expect(getRange(values)).toEqual({ min: -2, max: 3 });
    expect(values).toEqual([NaN, 3, NaN, -2, 0]);
  });
});
