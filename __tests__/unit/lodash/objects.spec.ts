import { describe, expect, it, vi } from 'vitest';
import {
  Cache,
  assign,
  clone,
  deepMix,
  get,
  has,
  hasKey,
  hasValue,
  isEmpty,
  isEqual,
  isEqualWith,
  isMatch,
  keys,
  mapValues,
  mix,
  omit,
  pick,
  set,
  size,
  values,
} from '../../../src';
import isSegmentEqual from '../../../src/lodash/is-segment-equal';

describe('object lookup and selection', () => {
  it('enumerates own enumerable keys and checks values without including inherited ones', () => {
    const input = Object.create({ inherited: 3 });
    Object.defineProperty(input, 'hidden', { value: 4 });
    Object.assign(input, { a: 1, b: 2 });

    expect(keys(input)).toEqual(['a', 'b']);
    expect(values(input)).toEqual([1, 2]);
    expect(has(input, 'hidden')).toBe(true);
    expect(hasKey(input, 'inherited')).toBe(false);
    expect(hasKey).toBe(has);
    expect(hasValue(input, 2)).toBe(true);
    expect(hasValue(input, 3)).toBe(false);
  });

  it('creates new objects, with pick following request order and omit keeping source order', () => {
    const input = { a: 1, b: 2, c: 3 };
    const selection = pick(input, ['c', 'missing', 'a']);

    expect(selection).toEqual({ c: 3, a: 1 });
    expect(Object.keys(selection)).toEqual(['c', 'a']);
    expect(pick(null, ['a'])).toEqual({});
    expect(pick(new Date() as never, ['a'])).toEqual({});
    expect(omit(input, ['b', 'missing'])).toEqual({ a: 1, c: 3 });
    expect(mapValues(input, (value, key) => `${key}:${value}`)).toEqual({ a: 'a:1', b: 'b:2', c: 'c:3' });
    expect(mapValues(input)).toEqual(input);
    expect(mapValues(input)).not.toBe(input);
    expect(mapValues(null)).toEqual({});
    expect(input).toEqual({ a: 1, b: 2, c: 3 });
  });

  it('distinguishes an absent nested path from present falsy values', () => {
    const input = { records: [{ count: 0, active: false, name: '', note: null, label: undefined }] };

    expect(get(input, 'records.0.count', 99)).toBe(0);
    expect(get(input, ['records', 0, 'active'], true)).toBe(false);
    expect(get(input, 'records.0.name', 'fallback')).toBe('');
    expect(get(input, 'records.0.note', 'fallback')).toBeNull();
    expect(get(input, 'records.0.label', 'fallback')).toBe('fallback');
    expect(get(input, 'records.0.note.child', 'fallback')).toBe('fallback');
    expect(get(null, 'missing', 'fallback')).toBe('fallback');
    expect(get(input, [])).toBe(input);
  });

  it('writes nested paths in place and only creates arrays for numeric path components', () => {
    const child = { untouched: true };
    const input = { child, invalid: 'replace' };

    expect(set(input, 'child.enabled', false)).toBe(input);
    set(input, ['invalid', 0, 'name'], 'new');
    set(input, 'object.0', 'zero');
    expect(set(input, [], 'ignored')).toBe(input);
    expect(input).toEqual({
      child: { untouched: true, enabled: false },
      invalid: [{ name: 'new' }],
      object: { 0: 'zero' },
    });
    expect(input.child).toBe(child);
  });
});

describe('object copying and merging', () => {
  it('clones nested arrays and objects independently and leaves primitive values unchanged', () => {
    const original = { children: [{ count: 1 }, null, 'text'], metadata: { visible: false } };
    const copied = clone(original);

    expect(copied).toEqual(original);
    expect(copied.children).not.toBe(original.children);
    expect(copied.children[0]).not.toBe(original.children[0]);
    copied.metadata.visible = true;
    expect(original.metadata.visible).toBe(false);
    expect(clone(null)).toBeNull();
    expect(clone(0)).toBe(0);
  });

  it('applies shallow sources in order, skips undefined, and preserves destination identity', () => {
    const nested = { value: 3 };
    const target = { count: 1, nested: { value: 1 } };
    const source = Object.assign(Object.create({ inherited: 5 }), { count: undefined, nested });

    expect(assign).toBe(mix);
    expect(assign(target, source, undefined, { label: 'new' })).toBe(target);
    expect(target).toEqual({ count: 1, nested, label: 'new' });
    expect(target.nested).toBe(nested);
  });

  it('merges plain object fields, replaces arrays with shallow copies, and overwrites with null', () => {
    const item = { id: 'new' };
    const entries = [item];
    const target = { config: { keep: 1 }, entries: [{ id: 'old' }], replace: false, keep: 2 };

    expect(deepMix(target, { config: { add: 2 }, entries, replace: null, keep: undefined })).toBe(target);
    expect(target).toEqual({ config: { keep: 1, add: 2 }, entries, replace: null, keep: 2 });
    expect(target.entries).not.toBe(entries);
    expect(target.entries[0]).toBe(item);
  });

  it('stops recursively copying beyond the configured depth', () => {
    const leaf = { value: 'leaf' };
    const source = { a: { b: { c: { d: { e: { f: leaf } } } } } };
    const result = deepMix({}, source);

    expect(result).toEqual(source);
    expect(result.a.b.c.d.e).not.toBe(source.a.b.c.d.e);
    expect(result.a.b.c.d.e.f).toBe(leaf);
  });
});

describe('comparison and emptiness', () => {
  it.each([
    ['same primitive', 4, 4, true],
    ['different primitives', 4, 5, false],
    ['null and object', null, {}, false],
    ['strings', 'ab', 'ac', false],
    ['arrays of different lengths', [1], [1, 2], false],
    ['arrays with different values', [1, 2], [1, 3], false],
    ['nested records', { a: [{ b: 1 }] }, { a: [{ b: 1 }] }, true],
    ['records with different key counts', { a: 1 }, { a: 1, b: 2 }, false],
    ['records with different values', { a: 1 }, { a: 2 }, false],
  ])('compares %s', (_name, value, other, expected) => {
    expect(isEqual(value, other)).toBe(expected);
  });

  it('delegates comparison to a customizer when provided', () => {
    const compare = vi.fn((left: string, right: string) => left.toLowerCase() === right.toLowerCase());

    expect(isEqualWith('Red', 'red', compare)).toBe(true);
    expect(compare).toHaveBeenCalledWith('Red', 'red');
    expect(isEqualWith('Red', 'red', undefined)).toBe(false);
    expect(isSegmentEqual(['L', 5, 6], ['L', 5, 6])).toBe(true);
    expect(isSegmentEqual(['L', 5, 6], ['L', 5, 7])).toBe(false);
    expect(isSegmentEqual(['Z'], ['L', 5, 6])).toBe(false);
  });

  it('matches presence as well as values, including inherited keys', () => {
    const input = Object.assign(Object.create({ inherited: 3 }), { own: undefined, value: 7 });

    expect(isMatch(input, { inherited: 3, own: undefined })).toBe(true);
    expect(isMatch(input, { missing: undefined })).toBe(false);
    expect(isMatch(input, { value: 8 })).toBe(false);
    expect(isMatch(null, {})).toBe(true);
    expect(isMatch(null, { value: 7 })).toBe(false);
  });

  it.each([
    ['null', null, true],
    ['a sparse array with length', Array(1), false],
    ['an empty array', [], true],
    ['an empty string', '', true],
    ['an empty map', new Map(), true],
    ['a non-empty set', new Set([1]), false],
    ['a prototype without enumerable members', Object.prototype, true],
    ['only inherited data', Object.create({ a: 1 }), true],
    ['own data', { a: 1 }, false],
  ])('classifies %s', (_name, input, expected) => {
    expect(isEmpty(input)).toBe(expected);
  });

  it('measures array-like length or own enumerable string keys', () => {
    expect(size(null)).toBe(0);
    expect(size('abc')).toBe(3);
    expect(size(Array(2))).toBe(2);
    expect(size(Object.assign(Object.create({ inherited: 1 }), { own: 2 }))).toBe(1);
  });
});

describe('Cache', () => {
  it('treats object method names as ordinary cache keys', () => {
    const cache = new Cache<number>();
    for (const key of ['toString', 'valueOf', 'constructor']) {
      expect(cache.has(key)).toBe(false);
      expect(cache.get(key, 7)).toBe(7);
      cache.set(key, 0);
      expect(cache.get(key, 7)).toBe(0);
      expect(cache.size()).toBe(1);
      cache.delete(key);
      expect(cache.has(key)).toBe(false);
      expect(cache.size()).toBe(0);
    }

    cache.set('toString', 1);
    cache.clear();
    expect(cache.get('toString', 7)).toBe(7);
  });

  it('supports overwrite, lookup defaults, deletion, and reuse after clearing', () => {
    const cache = new Cache<number>();

    expect(cache.has('id')).toBe(false);
    expect(cache.get('id', 9)).toBe(9);
    expect(cache.size()).toBe(0);
    cache.set('id', 0);
    cache.set('other', 1);
    expect(cache.has('id')).toBe(true);
    expect(cache.get('id', 9)).toBe(0);
    cache.set('id', 2);
    expect(cache.get('id')).toBe(2);
    expect(cache.size()).toBe(2);
    cache.delete('id');
    expect(cache.has('id')).toBe(false);
    expect(cache.size()).toBe(1);
    cache.clear();
    expect(cache.size()).toBe(0);
    cache.set('id', 3);
    expect(cache.get('id')).toBe(3);
  });
});
