import { describe, expect, it } from 'vitest';
import {
  clamp,
  endsWith,
  fixedBase,
  getType,
  identity,
  isArguments,
  isArrayLike,
  isBoolean,
  isError,
  isObject,
  isObjectLike,
  isPlainObject,
  isPositive,
  isPrototype,
  isRegExp,
  isType,
  isUndefined,
  lowerCase,
  lowerFirst,
  mod,
  noop,
  number2color,
  parseRadius,
  startsWith,
  substitute,
  toDegree,
  toInteger,
  toRadian,
  toString,
  uniqueId,
  upperCase,
  upperFirst,
} from '../../../src';

describe('numeric and visual formatting', () => {
  it.each([
    [-3, 0],
    [4, 4],
    [12, 10],
  ])('clamps %s to %s in the interval [0, 10]', (input, expected) => {
    expect(clamp(input, 0, 10)).toBe(expected);
  });

  it('uses the precision of the base and handles integer and long fractional bases', () => {
    expect(fixedBase(3.45, 1)).toBe(3);
    expect(fixedBase(3.456, '0.00')).toBe(3.46);
    expect(fixedBase(0.125, '0.000000000000000000000000000000')).toBe(0.125);
  });

  it('normalizes negative offsets and converts between angle units', () => {
    expect(mod(-5, 4)).toBe(3);
    expect(mod(5, 4)).toBe(1);
    expect(toRadian(180)).toBe(Math.PI);
    expect(toDegree(Math.PI / 2)).toBe(90);
  });

  it('parses integers using the supplied radix', () => {
    expect(toInteger('ff', 16)).toBe(255);
    expect(toInteger('11', 2)).toBe(3);
  });

  it('pads colors to six hex digits and returns stable results across calls', () => {
    expect(number2color(0)).toBe('#000000');
    expect(number2color(0xabc)).toBe('#000abc');
    expect(number2color(0xffac09)).toBe('#ffac09');
    expect(number2color(0xabc)).toBe('#000abc');
  });

  it('applies a numeric radius to every corner', () => {
    expect(parseRadius(2)).toEqual({ r1: 2, r2: 2, r3: 2, r4: 2 });
  });

  it.each([
    [[3], { r1: 3, r2: 3, r3: 3, r4: 3 }],
    [[1, 2], { r1: 1, r2: 2, r3: 1, r4: 2 }],
    [[1, 2, 3], { r1: 1, r2: 2, r3: 3, r4: 2 }],
    [[1, 2, 3, 4], { r1: 1, r2: 2, r3: 3, r4: 4 }],
  ])('expands corner radii %j in corner order', (input, expected) => {
    expect(parseRadius(input)).toEqual(expected);
  });
});

describe('text utilities', () => {
  it('coerces before changing case, with nullish values represented as empty strings', () => {
    expect(lowerCase('aBc')).toBe('abc');
    expect(upperCase('aBc')).toBe('ABC');
    expect(lowerFirst('ABC')).toBe('aBC');
    expect(upperFirst('abc')).toBe('Abc');
    expect(lowerFirst(null)).toBe('');
    expect(upperCase(undefined)).toBe('');
    expect(toString(false)).toBe('false');
  });

  it('matches one boundary character or element, not a substring', () => {
    expect(startsWith('abc', 'a')).toBe(true);
    expect(endsWith('abc', 'c')).toBe(true);
    expect(startsWith('abc', 'ab')).toBe(false);
    expect(endsWith('abc', 'bc')).toBe(false);
    expect(startsWith([1, 2], 1)).toBe(true);
    expect(endsWith([1, 2], 2)).toBe(true);
    expect(startsWith(null, 'x')).toBe(false);
    expect(endsWith(null, 'x')).toBe(false);
  });

  it('replaces known placeholders, preserves escaped placeholders, and omits missing values', () => {
    expect(substitute('{name}: {count} / {missing} / \\{name}', { name: 'A', count: 0 })).toBe('A: 0 /  / {name}');
    expect(substitute('', { name: 'A' })).toBe('');
    expect(substitute('{name}', undefined)).toBe('{name}');
  });

  it('keeps independent sequences by prefix and treats an empty prefix as the default', () => {
    expect(uniqueId('format-row-')).toBe('format-row-1');
    expect(uniqueId('format-column-')).toBe('format-column-1');
    expect(uniqueId('format-row-')).toBe('format-row-2');
    const first = uniqueId();
    expect(first).toMatch(/^g\d+$/);
    expect(uniqueId('')).toBe(`g${Number(first.slice(1)) + 1}`);
  });

  it('preserves the value of identity and returns undefined from noop', () => {
    const object = {};
    expect(identity(object)).toBe(object);
    expect(noop()).toBeUndefined();
  });
});

describe('type predicates', () => {
  it('identifies built-in categories without relying on truthiness', () => {
    const args = (function () {
      // eslint-disable-next-line prefer-rest-params -- The predicate needs a real arguments object, not an array.
      return arguments;
    })();

    expect(isArguments(args)).toBe(true);
    expect(isArguments([])).toBe(false);
    expect(isBoolean(false)).toBe(true);
    expect(isBoolean(0)).toBe(false);
    expect(isError(new TypeError())).toBe(true);
    expect(isError({ message: '' })).toBe(false);
    expect(isRegExp(/x/)).toBe(true);
    expect(isRegExp('x')).toBe(false);
    expect(isUndefined(undefined)).toBe(true);
    expect(isUndefined(null)).toBe(false);
    expect(isPositive(1)).toBe(true);
    expect(isPositive(0)).toBe(false);
    expect(isPositive('1')).toBe(false);
    expect(getType(args)).toBe('Arguments');
    expect(isType(args, 'Array')).toBe(false);
    expect(isType(new Map(), 'Map')).toBe(true);
  });

  it('distinguishes plain objects, prototypes, functions, and array-like values', () => {
    class Model {}

    expect(isPlainObject(Object.create(null))).toBe(true);
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject(new Model())).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPrototype(Model.prototype)).toBe(true);
    expect(isPrototype(new Model())).toBe(false);
    expect(isPrototype(Object.create(null))).toBe(false);
    expect(isPrototype(null)).toBe(false);
    expect(isObject(Model)).toBe(true);
    expect(isObject(3)).toBe(false);
    expect(isObject(null)).toBe(false);
    expect(isObjectLike(Model)).toBe(false);
    expect(isObjectLike([])).toBe(true);
    expect(isArrayLike(document.body.children)).toBe(true);
    expect(isArrayLike('')).toBe(true);
    expect(isArrayLike(null)).toBe(false);
    expect(isArrayLike(() => 0)).toBe(false);
    expect(isArrayLike({ length: Infinity })).toBe(false);
  });
});
