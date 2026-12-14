import { describe, expect, it } from 'vitest';
import { clonePath, path2Absolute, path2Array, path2String } from '../../../src';
import { parsePathString } from '../../../src/path/parser/parse-path-string';
import type { PathArray, PathSegment } from '../../../src/path/types';

describe('SVG path syntax', () => {
  it('parses sign-separated numbers, exponents, and repeated coordinate pairs', () => {
    expect(path2Array('M+.5-.25 1e2,-2.5E-1 12.e+1,3 L4 5 6 7')).toEqual([
      ['M', 0.5, -0.25],
      ['L', 100, -0.25],
      ['L', 120, 3],
      ['L', 4, 5],
      ['L', 6, 7],
    ]);
    expect(path2Array('m1 2 3 4 z')).toEqual([['m', 1, 2], ['l', 3, 4], ['z']]);
  });

  it('accepts both compact arc flags and path whitespace separators', () => {
    expect(path2Array('\uFEFF\tM0\r\n0\u1680A5 3 0 0110 3\u2028Z')).toEqual([
      ['M', 0, 0],
      ['A', 5, 3, 0, 0, 1, 10, 3],
      ['Z'],
    ]);
    expect(path2Array(' \t\n')).toEqual([]);
  });

  it.each([
    ['unknown command', 'M0 0 X1 2', /"X" is not a path command/],
    ['missing coordinate', 'M0', /index 2.*missing param/],
    ['non-numeric coordinate', 'M0 nope', /index 3.*"n" is not a number/],
    ['leading zero', 'M09 0', /index 1.*illegal number/],
    ['exponent without a mantissa', 'M.e2 0', /index 2.*invalid float exponent/],
    ['non-numeric exponent', 'M2e+x 0', /index 4.*invalid integer exponent/],
    ['invalid arc flag', 'M0 0 A2 2 0 2 1 4 4', /invalid Arc flag "2", expecting 0 or 1/],
  ])('returns an informative error for %s', (_name, input, diagnostic) => {
    const parsed = parsePathString(input);

    expect(typeof parsed).toBe('string');
    expect(parsed).toMatch(diagnostic);
  });

  it('round-trips parsed commands without modifying their coordinates and applies explicit precision', () => {
    const path: PathArray = [['M', 1.234, -2.345], ['L', 3.456, 4.567], ['Z']];

    expect(path2Array(path2String(path))).toEqual(path);
    expect(path2String(path, 2)).toBe('M1.23 -2.35L3.46 4.57Z');
    expect(path2String(path, 0)).toBe('M1 -2L3 5Z');
    expect(path[0]).toEqual(['M', 1.234, -2.345]);
  });
});

describe('path arrays', () => {
  it('copies the outer array for parsed input and copies individual segments when cloning', () => {
    const path: PathArray = [['M', 1, 2], ['L', 3, 4], ['Z']];
    const parsed = parsePathString(path);
    const copy = clonePath(path);

    expect(parsed).toEqual(path);
    expect(parsed).not.toBe(path);
    expect(parsed[0]).toBe(path[0]);
    expect(copy).toEqual(path);
    expect(copy[0]).not.toBe(path[0]);
    copy[0][1] = 9;
    expect(path[0][1]).toBe(1);
    const single: PathSegment = ['M', 1, 2];
    expect(clonePath(single)).toEqual(single);
    expect(clonePath(single)).not.toBe(single);
  });

  it('resolves relative commands against the latest subpath start after closing', () => {
    expect(path2Absolute('M1 2 l4 4 z m10 20 l3 6 z h5 v4')).toEqual([
      ['M', 1, 2],
      ['L', 5, 6],
      ['Z'],
      ['M', 11, 22],
      ['L', 14, 28],
      ['Z'],
      ['H', 16],
      ['V', 26],
    ]);
  });
});
