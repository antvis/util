import { describe, expect, it } from 'vitest';
import { isPolygonsIntersect } from '../../../src/math';

describe('is polygons intersect', () => {
  const points = [
    [0, 0],
    [0, 100],
    [20, 100],
    [20, 0],
  ];

  it('length < 2', () => {
    expect(isPolygonsIntersect(points, [])).toEqual(false);
    expect(isPolygonsIntersect([], points)).toEqual(false);
    expect(isPolygonsIntersect([[0, 0]], points)).toEqual(false);
  });

  it('length = 2', () => {
    const points1 = [
      [0, 0],
      [20, 0],
    ];
    expect(isPolygonsIntersect(points, points1)).toEqual(true);
  });

  it('no intersect', () => {
    const points1 = [
      [10, 120],
      [10, 120],
      [30, 98],
    ];
    expect(isPolygonsIntersect(points, points1)).toEqual(false);
    expect(isPolygonsIntersect(points1, points)).toEqual(false);
  });

  it('intersect', () => {
    const points1 = [
      [10, 120],
      [10, 120],
      [30, 98],
      [-10, 98],
    ];
    expect(isPolygonsIntersect(points, points1)).toEqual(true);
    expect(isPolygonsIntersect(points1, points)).toEqual(true);
  });

  it('one in one', () => {
    const points1 = [
      [1, 10],
      [8, 20],
      [14, 10],
    ];
    expect(isPolygonsIntersect(points, points1)).toEqual(true);
    expect(isPolygonsIntersect(points1, points)).toEqual(true);
  });

  it('detects crossing edges even when every vertex is outside the other polygon', () => {
    const horizontal = [
      [-3, -1],
      [3, -1],
      [3, 1],
      [-3, 1],
    ];
    const vertical = [
      [-1, -3],
      [1, -3],
      [1, 3],
      [-1, 3],
    ];

    expect(isPolygonsIntersect(horizontal, vertical)).toBe(true);
    expect(isPolygonsIntersect(vertical, horizontal)).toBe(true);
  });

  it('detects long, thin polygons crossing at a shallow angle', () => {
    const horizontal = [
      [-150, -1],
      [150, -1],
      [150, 1],
      [-150, 1],
    ];
    const tilted = [
      [-150, -4],
      [150, 2],
      [150, 4],
      [-150, -2],
    ];

    expect(isPolygonsIntersect(horizontal, tilted)).toBe(true);
    expect(isPolygonsIntersect(tilted, horizontal)).toBe(true);
  });

  it('rejects parallel segments with overlapping bounding boxes', () => {
    const first = [
      [0, 0],
      [300, 6],
    ];
    const second = [
      [0, 1],
      [300, 7],
    ];

    expect(isPolygonsIntersect(first, second)).toBe(false);
  });

  it('rejects disjoint bounding boxes in either argument order', () => {
    const far = [
      [30, 30],
      [40, 30],
      [40, 40],
      [30, 40],
    ];

    expect(isPolygonsIntersect(points, far)).toBe(false);
    expect(isPolygonsIntersect(far, points)).toBe(false);
  });
});
