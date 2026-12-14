import { isNormalizedArray } from '../util/is-normalized-array';
import { paramsParser } from '../parser/params-parser';
import { path2Absolute } from '../convert/path-2-absolute';
import type { PathArray, NormalArray } from '../types';
import { normalizeSegment } from './normalize-segment';

/**
 * @example
 * const path = 'M0 0 H50';
 * const normalizedPath = SVGPathCommander.normalizePath(path);
 * // result => [['M', 0, 0], ['L', 50, 0]]
 */
export function normalizePath(pathInput: string | PathArray): NormalArray {
  if (isNormalizedArray(pathInput)) {
    return [].concat(pathInput) as NormalArray;
  }

  const path = path2Absolute(pathInput);
  const params = { ...paramsParser };

  for (let i = 0; i < path.length; i += 1) {
    // Save current path command
    path[i] = normalizeSegment(path[i], params);

    const segment = path[i];
    const seglen = segment.length;

    if (segment[0] === 'M') {
      params.x = +segment[1];
      params.y = +segment[2];
      params.x1 = params.x;
      params.y1 = params.y;
    } else if (segment[0] === 'Z') {
      // Z has no coordinates: it moves the current point back to the start of the subpath,
      // which is where a following command without its own M starts
      params.x1 = params.x;
      params.y1 = params.y;
    } else {
      params.x1 = +segment[seglen - 2];
      params.y1 = +segment[seglen - 1];
    }
    // Only a cubic segment has a second control point that a following S reflects.
    // After any other segment, S uses the current point as its first control point.
    params.x2 = segment[0] === 'C' ? +segment[3] : params.x1;
    params.y2 = segment[0] === 'C' ? +segment[4] : params.y1;
  }

  return path as NormalArray;
}
