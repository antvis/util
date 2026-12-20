import { describe, expect, it } from 'vitest';
import { getPointAtLength, PathArray } from '../../../src';
import { parsePathString } from '../../../src/path/parser/parse-path-string';

describe('get point at length', () => {
  it('keeps the start of the first subpath when another subpath follows', () => {
    const path = 'M2 3 L12 3 M30 40 L30 50';
    expect(getPointAtLength(path, -1)).toEqual({ x: 2, y: 3 });
    expect(getPointAtLength(path, 0)).toEqual({ x: 2, y: 3 });
    expect(getPointAtLength(path, 0.0005).x).toBeCloseTo(2.0005, 6);
    expect(getPointAtLength(path, 10)).toEqual({ x: 12, y: 3 });
    expect(getPointAtLength(path, 11)).toEqual({ x: 30, y: 41 });
  });

  it('clamps to the end of the last drawn segment before a trailing move', () => {
    const path = 'M2 3 L12 3 M30 40';
    expect(getPointAtLength(path, 10)).toEqual({ x: 12, y: 3 });
    expect(getPointAtLength(path, 11)).toEqual({ x: 12, y: 3 });
    expect(getPointAtLength('M2 3 M30 40', 1)).toEqual({ x: 2, y: 3 });
  });

  it('should get point in rounded rect correctly', () => {
    const segments = parsePathString('M2 0a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V2a2 2 0 00-2-2H2z') as PathArray;
    const pt = getPointAtLength(segments, 25);
    expect(pt).toEqual({ x: 8.717532406110443, y: 16 });
  });

  it('should get point in arc correctly', () => {
    const segments = parsePathString('M2 0A2 2 0 00 2 0') as PathArray;
    let pt = getPointAtLength(segments, 0);
    expect(pt).toEqual({ x: 2, y: 0 });

    pt = getPointAtLength(segments, 1000);
    expect(pt).toEqual({ x: 2, y: 0 });
  });

  it('should get point in quad bezier correctly', () => {
    const segments = parsePathString('M168 250 Q113 250 58 250') as PathArray;

    let pt = getPointAtLength(segments, 0);
    expect(pt).toEqual({ x: 168, y: 250 });

    pt = getPointAtLength(segments, 55);
    expect(pt).toEqual({ x: 113, y: 250 });

    pt = getPointAtLength(segments, 110);
    expect(pt).toEqual({ x: 58, y: 250 });
  });
});
