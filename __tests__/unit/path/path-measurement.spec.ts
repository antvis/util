import { describe, expect, it } from 'vitest';
import {
  arcToCubic,
  getPathArea,
  getPathBBox,
  getPathBBoxTotalLength,
  getPointAtLength,
  getTotalLength,
  path2Array,
  path2Curve,
} from '../../../src';
import { getPropertiesAtLength } from '../../../src/path/util/get-properties-at-length';

describe('path measurement contracts', () => {
  const horizontal = 'M2 3 L12 3';
  const lineBounds = { x: 2, y: 3, x2: 12, y2: 3, width: 10, height: 0, cx: 7, cy: 3, cz: 10 };

  it('measures paths with an independent bounding box and length', () => {
    expect(getPathBBox(horizontal)).toEqual(lineBounds);
    expect(getTotalLength(horizontal)).toBe(10);
    expect(getPathBBoxTotalLength(path2Array(horizontal))).toEqual({ length: 10, ...lineBounds });
    expect(getPathBBoxTotalLength(null)).toEqual({
      length: 0,
      x: 0,
      y: 0,
      x2: 0,
      y2: 0,
      width: 0,
      height: 0,
      cx: 0,
      cy: 0,
      cz: 0,
    });
  });

  it('clamps distances to the endpoints and resolves interior and boundary points across segments', () => {
    const path = 'M2 3 L12 3 L12 13';

    expect(getPointAtLength(path, -10)).toEqual({ x: 2, y: 3 });
    expect(getPointAtLength(path, 10)).toEqual({ x: 12, y: 3 });
    expect(getPointAtLength(path, 14)).toEqual({ x: 12, y: 7 });
    expect(getPointAtLength(path, 100)).toEqual({ x: 12, y: 13 });
    expect(getPointAtLength('M2 3 L2 3', 0)).toEqual({ x: 2, y: 3 });
  });

  it('reports the source segment and cumulative distance before it, including endpoint queries', () => {
    const path = 'M2 3 L12 3 L12 23';

    expect(getPropertiesAtLength(path)).toEqual({
      segment: ['M', 2, 3],
      index: 0,
      length: 0,
      lengthAtSegment: 0,
      point: { x: 2, y: 3 },
    });
    expect(getPropertiesAtLength(path, 4)).toEqual({ segment: ['L', 12, 3], index: 1, length: 10, lengthAtSegment: 0 });
    expect(getPropertiesAtLength(path, 14)).toEqual({
      segment: ['L', 12, 23],
      index: 2,
      length: 20,
      lengthAtSegment: 10,
    });
    expect(getPropertiesAtLength(path, 31)).toEqual({
      segment: ['L', 12, 23],
      index: 2,
      length: 20,
      lengthAtSegment: 10,
    });
    expect(() => getPropertiesAtLength('M0')).toThrow(TypeError);
  });

  it('keeps bounding-box sampling optional without changing the combined measurement API', () => {
    const path = path2Array('M0 0 Q2 4 4 0');

    expect(getPathBBox(path, { bbox: false })).toMatchObject({ width: 0, height: 0 });
    expect(getPathBBoxTotalLength(path, { bbox: false, length: false, sampleSize: 2 })).toMatchObject({
      width: 4,
      height: 2,
      length: 2 * Math.sqrt(8),
    });
  });
});

describe('curve conversion and geometry', () => {
  it.each([
    ['quadratic', 'M0 0 Q5 0 10 0'],
    ['cubic', 'M0 0 C3 0 7 0 10 0'],
  ])('agrees with the corresponding line for a straight %s curve', (_name, path) => {
    expect(getTotalLength(path)).toBeCloseTo(10);
    expect(getPointAtLength(path, 4)).toEqual({ x: 4, y: 0 });
    expect(getPathBBox(path)).toMatchObject({ x: 0, y: 0, width: 10, height: 0 });
  });

  it('preserves quadratic endpoints and converts its two cubic controls', () => {
    expect(path2Curve('M0 0 Q3 6 6 0')).toEqual([
      ['M', 0, 0],
      ['C', 2, 4, 4, 4, 6, 0],
    ]);
  });

  it('handles coincident arc endpoints and treats a zero radius as a line', () => {
    expect(getTotalLength('M2 3 A5 5 0 1 1 2 3')).toBe(0);
    expect(getPathBBox('M2 3 A5 5 0 1 1 2 3')).toMatchObject({ x: 2, y: 3, width: 0, height: 0 });
    expect(getTotalLength('M2 3 A0 2 0 0 1 3 3')).toBeCloseTo(1);
    expect(getPointAtLength('M2 3 A0 2 0 0 1 3 3', 0.5)).toEqual({ x: 2.5, y: 3 });
  });

  it.each(['0 2', '2 0'])('measures the full line for arc radii %s before the next subpath', (radii) => {
    const arc = `M2 3 A${radii} 0 0 1 5 7`;
    expect(getTotalLength(arc)).toBe(5);
    expect(getPathBBox(arc)).toEqual(getPathBBox('M2 3 L5 7'));
    expect(getPointAtLength(arc, 2.5)).toEqual({ x: 3.5, y: 5 });
    expect(getPointAtLength(`${arc} M30 40 V50`, 6)).toEqual({ x: 30, y: 41 });
  });

  it.each([0, 1])('measures a 270-degree arc and preserves its endpoint when sweep is %s', (sweep) => {
    const path = `M10 0 A10 10 0 1 ${sweep} 0 10`;
    const bbox = getPathBBox(path, { sampleSize: 60 });

    expect(getTotalLength(path, { sampleSize: 120 })).toBeCloseTo(15 * Math.PI, 2);
    expect(bbox.width).toBeCloseTo(20);
    expect(bbox.height).toBeCloseTo(20);
    const curve = arcToCubic(10, 0, 10, 10, 0, 1, sweep, 0, 10, undefined);
    expect(curve.length).toBeGreaterThan(6);
    expect(curve.length % 6).toBe(0);
    expect(curve.every(Number.isFinite)).toBe(true);
    expect(curve[curve.length - 2]).toBeCloseTo(0);
    expect(curve[curve.length - 1]).toBeCloseTo(10);
  });

  it('changes the sign of the area when polygon winding is reversed', () => {
    const clockwise = getPathArea(path2Array('M0 0 L6 0 L6 4 L0 4 Z'));
    const reversed = getPathArea(path2Array('M0 0 L0 4 L6 4 L6 0 Z'));

    expect(Math.abs(clockwise)).toBeCloseTo(24);
    expect(reversed).toBeCloseTo(-clockwise);
  });
});
